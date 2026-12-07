/**
 * Beschreibungs-Renderer fuer Vintage-ModDB-Texte (D-049).
 *
 * Die offizielle API liefert die Beschreibung als WordPress-HTML mit
 * Inline-Styles, Bildern und Links. Fruehere Fassungen warfen alles weg und
 * zeigten nur Plaintext. Dieser Parser erzeugt ein kleines, typisiertes AST aus
 * einer festen Whitelist (Ueberschriften, Absaetze, Listen, Zitate, Code,
 * Links, Bilder) - ohne HTML-Injection, ohne Skripte, ohne Inline-Styles.
 *
 * Er laeuft serverseitig; die UI rendert das AST als React-Baum.
 */
import type { DescriptionBlock, DescriptionInline } from "@/contracts/vintage-moddb";

export type { DescriptionBlock, DescriptionInline };

const MAX_BLOCKS = 400;
const MAX_INLINE_NODES = 6000;
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "svg", "noscript", "form"]);

/** Nur absolute http(s)-Links; relative Angaben werden gegen die ModDB aufgeloest. */
export function safeDescriptionHref(raw: string): string | null {
  const value = raw.trim();
  if (!value || value.startsWith("#")) return null;
  try {
    const url = new URL(value, "https://mods.vintagestory.at");
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Bilder nur ueber https; data:, javascript: und relative Pfade werden verworfen. */
export function safeDescriptionImage(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Pixelangaben aus dem Upstream-HTML; Prozente und Unsinn werden ignoriert. */
function imageDimension(raw: string | null): number | undefined {
  if (!raw) return undefined;
  const value = raw.trim();
  if (!/^\d{1,5}$/.test(value)) return undefined;
  const size = Number(value);
  return size > 0 && size <= 10_000 ? size : undefined;
}

/**
 * ModDB-Beschreibungen setzen Icon-Groessen oft nur im Inline-Style
 * (`style="width: 22px; height: 22px"`). Wir lesen ausschliesslich diese
 * Pixelmasse aus - der Style selbst wird weiterhin nicht uebernommen.
 */
function styleDimension(tag: string, property: "width" | "height"): number | undefined {
  const style = attr(tag, "style");
  if (!style) return undefined;
  const match = style.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*(\\d{1,5})px`, "i"));
  return match ? imageDimension(match[1]) : undefined;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#(x[\da-f]+|\d+);?/gi, (_entity, code: string) => {
      const point = code[0]?.toLowerCase() === "x" ? Number.parseInt(code.slice(1), 16) : Number.parseInt(code, 10);
      return Number.isInteger(point) && point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
}

function attr(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i"));
  if (!match) return null;
  return decodeEntities(match[1] ?? match[2] ?? match[3] ?? "");
}

function cleanInlineText(value: string): string {
  return value.replace(/[\t\f\v ]+/g, " ").replace(/ *\n */g, "\n");
}

/** Entfernt fuehrende/schliessende Leerraum-Textknoten aus Bloecken und Items. */
function trimInline(nodes: DescriptionInline[]): DescriptionInline[] {
  const trimmed = [...nodes];
  while (trimmed.length > 0) {
    const first = trimmed[0];
    if (first.type !== "text") break;
    const text = first.text.replace(/^[\s]+/, "");
    if (text) { trimmed[0] = { ...first, text }; break; }
    trimmed.shift();
  }
  while (trimmed.length > 0) {
    const last = trimmed[trimmed.length - 1];
    if (last.type !== "text") break;
    const text = last.text.replace(/[\s]+$/, "");
    if (text) { trimmed[trimmed.length - 1] = { ...last, text }; break; }
    trimmed.pop();
  }
  return trimmed;
}

interface ListFrame { ordered: boolean; items: DescriptionInline[][]; current: DescriptionInline[] }

/**
 * Parst ModDB-Beschreibungs-HTML in Bloecke. Unbekannte Tags werden entfernt,
 * ihr Text bleibt erhalten; Skript-/Style-Bloecke verschwinden komplett.
 */
export function parseDescriptionHtml(html: string): DescriptionBlock[] {
  if (!html.trim()) return [];

  const blocks: DescriptionBlock[] = [];
  let inlineCount = 0;

  // Aktueller Inline-Zielcontainer (Absatz, Item, Zitat, Ueberschrift).
  type InlineTarget = { node: DescriptionInline | null; children: DescriptionInline[] };
  let target: InlineTarget = { node: null, children: [] };
  // Wurzel des offenen Blocks (Absatz/Heading/Zitat/ListItem). Format-Tags
  // (strong, em, a) schachteln in `target`; nach dem Schliessen schreibt der
  // Parser wieder in diese Wurzel, nicht in den zuletzt gepushten Block.
  let baseChildren: DescriptionInline[] = target.children;
  const formatStack: InlineTarget[] = [];
  let paragraphOpen = false;
  let quoteOpen = false;
  let headingLevel: 2 | 3 | null = null;
  const listStack: ListFrame[] = [];

  const append = (node: DescriptionInline) => {
    if (inlineCount >= MAX_INLINE_NODES) return;
    inlineCount += 1;
    target.children.push(node);
  };

  const appendText = (raw: string) => {
    const text = cleanInlineText(decodeEntities(raw));
    if (!text) return;
    const last = target.children[target.children.length - 1];
    if (last && last.type === "text") last.text += text;
    else append({ type: "text", text });
  };

  const flush = () => {
    const children = trimInline(baseChildren.filter((node) => node.type !== "text" || node.text.trim().length > 0));
    target = { node: null, children: [] };
    formatStack.length = 0;
    baseChildren = target.children;
    if (children.length === 0) { paragraphOpen = false; quoteOpen = false; headingLevel = null; return; }
    if (blocks.length >= MAX_BLOCKS) return;
    if (headingLevel) blocks.push({ type: "heading", level: headingLevel, children });
    else if (quoteOpen) blocks.push({ type: "quote", children });
    else blocks.push({ type: "paragraph", children });
    paragraphOpen = false;
    quoteOpen = false;
    headingLevel = null;
  };

  const startParagraph = () => {
    if (listStack.length > 0) return; // Absaetze innerhalb eines Listeneintrags bleiben im Item
    if (paragraphOpen || headingLevel || quoteOpen) flush();
    paragraphOpen = true;
  };

  const currentItem = (): DescriptionInline[] | null => listStack[listStack.length - 1]?.current ?? null;

  // Text ausserhalb eines offenen Blocks landet in einem Absatz.
  const ensureTarget = () => {
    if (target.children.length > 0 || formatStack.length > 0) return;
    const item = currentItem();
    if (item && item.length > 0) {
      baseChildren = item;
      target = { node: null, children: item };
      return;
    }
    if (!paragraphOpen && !headingLevel && !quoteOpen && listStack.length === 0) startParagraph();
  };

  const pushFormat = (node: DescriptionInline & { children: DescriptionInline[] }) => {
    append(node);
    formatStack.push({ node, children: node.children });
    target = formatStack[formatStack.length - 1];
  };

  const popFormat = () => {
    if (formatStack.length === 0) return;
    formatStack.pop();
    // Nach dem Schliessen eines Formats weiter in die offene Blockwurzel
    // schreiben (D-049: frueher wurde hier faelschlich der letzte Block
    // wieder geoeffnet und Text aus dem Folgeabsatz hineingezogen).
    target = formatStack.length > 0
      ? formatStack[formatStack.length - 1]
      : { node: null, children: baseChildren };
  };

  const tokens = html.replace(/<!--[\s\S]*?-->/g, "").match(/<[^>]*>|[^<]+/g) ?? [];

  for (let index = 0; index < tokens.length; index += 1) {
    if (blocks.length >= MAX_BLOCKS) break;
    const token = tokens[index];

    if (!token.startsWith("<")) { ensureTarget(); appendText(token); continue; }

    const closing = /^<\s*\//.test(token);
    const tagName = token.replace(/^<\s*\/?\s*/, "").replace(/[\s/>].*$/, "").toLowerCase();
    if (!tagName) continue;

    if (DROP_WITH_CONTENT.has(tagName) && !closing) {
      // Bis zum passenden Ende ueberspringen.
      let depth = 1;
      while (index + 1 < tokens.length && depth > 0) {
        index += 1;
        const inner = tokens[index];
        const innerName = inner.startsWith("<") ? inner.replace(/^<\s*\/?\s*/, "").replace(/[\s/>].*$/, "").toLowerCase() : "";
        if (innerName === tagName) depth += /^<\s*\//.test(inner) ? -1 : 1;
      }
      continue;
    }

    if (tagName === "pre" && !closing) {
      const parts: string[] = [];
      while (index + 1 < tokens.length) {
        index += 1;
        const inner = tokens[index];
        if (inner.startsWith("<") && /^<\s*\/\s*pre\b/i.test(inner)) break;
        parts.push(inner.startsWith("<") ? (inner.match(/>$/) ? "" : inner.replace(/<[^>]*>/g, "")) : decodeEntities(inner));
      }
      flush();
      if (blocks.length < MAX_BLOCKS) {
        const text = parts.join("").replace(/\u00a0/g, " ").trim();
        if (text) blocks.push({ type: "code", text });
      }
      continue;
    }

    if (tagName === "img" && !closing) {
      ensureTarget();
      const src = safeDescriptionImage(attr(token, "src") ?? "");
      if (src) {
        const width = imageDimension(attr(token, "width")) ?? styleDimension(token, "width");
        const height = imageDimension(attr(token, "height")) ?? styleDimension(token, "height");
        append({ type: "image", src, alt: (attr(token, "alt") ?? "").trim(), ...(width ? { width } : {}), ...(height ? { height } : {}) });
      }
      continue;
    }

    if (tagName === "br") {
      ensureTarget();
      appendText("\n");
      continue;
    }

    if (tagName === "hr") {
      flush();
      if (blocks.length < MAX_BLOCKS) blocks.push({ type: "divider" });
      continue;
    }

    if (["h1", "h2", "h3", "h4", "h5", "h6"].includes(tagName)) {
      if (closing) { if (headingLevel) flush(); continue; }
      flush();
      headingLevel = ["h1", "h2"].includes(tagName) ? 2 : 3;
      continue;
    }

    if (tagName === "ul" || tagName === "ol") {
      if (closing) {
        const frame = listStack.pop();
        if (frame) {
          const pending = trimInline(frame.current);
          if (pending.length > 0) frame.items.push(pending);
          if (frame.items.length > 0 && blocks.length < MAX_BLOCKS) blocks.push({ type: "list", ordered: frame.ordered, items: frame.items });
        }
        target = { node: null, children: [] };
        baseChildren = target.children;
        paragraphOpen = false;
      } else {
        flush();
        listStack.push({ ordered: tagName === "ol", items: [], current: [] });
        target = { node: null, children: listStack[listStack.length - 1].current };
        baseChildren = target.children;
      }
      continue;
    }

    if (tagName === "li") {
      const frame = listStack[listStack.length - 1];
      if (!frame) continue;
      if (closing) {
        target = { node: null, children: frame.current };
        baseChildren = frame.current;
        continue;
      }
      if (frame.current.length > 0) {
        const pending = trimInline(frame.current);
        if (pending.length > 0) frame.items.push(pending);
        frame.current = [];
      }
      target = { node: null, children: frame.current };
      baseChildren = frame.current;
      paragraphOpen = false;
      continue;
    }

    if (tagName === "blockquote" && !closing) { flush(); quoteOpen = true; continue; }
    if (tagName === "blockquote" && closing) { if (quoteOpen) flush(); continue; }

    if (["p", "div", "section", "article", "header", "footer", "figure", "figcaption", "table", "thead", "tbody", "tr", "td", "th", "center"].includes(tagName)) {
      if (closing) flush();
      else startParagraph();
      continue;
    }

    if (tagName === "a") {
      if (closing) { popFormat(); continue; }
      const href = safeDescriptionHref(attr(token, "href") ?? "");
      if (!href) continue; // Link ohne sicheres Ziel: Inhalt bleibt als Text
      ensureTarget();
      pushFormat({ type: "link", href, children: [] });
      continue;
    }

    if (tagName === "strong" || tagName === "b") {
      if (closing) popFormat();
      else { ensureTarget(); pushFormat({ type: "strong", children: [] }); }
      continue;
    }

    if (tagName === "em" || tagName === "i") {
      if (closing) popFormat();
      else { ensureTarget(); pushFormat({ type: "em", children: [] }); }
      continue;
    }

    if (tagName === "code") {
      if (closing) popFormat();
      else {
        ensureTarget();
        // Inline-Code: Text bis zum Schliessen einsammeln.
        const parts: string[] = [];
        while (index + 1 < tokens.length) {
          index += 1;
          const inner = tokens[index];
          if (inner.startsWith("<") && /^<\s*\/\s*code\b/i.test(inner)) break;
          parts.push(inner.startsWith("<") ? "" : decodeEntities(inner));
        }
        const text = parts.join("").replace(/\s+/g, " ").trim();
        if (text) append({ type: "code", text });
      }
      continue;
    }

    // Alle uebrigen Tags (span, font, u, small, ...) werden entfernt, Inhalt bleibt.
  }

  flush();
  return blocks;
}
