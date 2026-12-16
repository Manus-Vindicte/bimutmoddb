/**
 * Beschreibungs-Import der Vintage-ModDB (D-056).
 *
 * Die API liefert die Beschreibung als WordPress-HTML mit Inline-Styles,
 * fremden Klassen, Bildern, Tabellen und gelegentlich Embeds. Wir importieren
 * das Roh-HTML, bereinigen es einmal serverseitig (Whitelist, keine Skripte,
 * keine Styles/Klassen, sichere Links, Bilder ueber den lokalen Proxy) und
 * rendern es anschliessend in `.mod-description` mit unserem eigenen Layout.
 *
 * Damit bleiben Struktur und Inhalt der Community-Beschreibung erhalten,
 * waehrend Farben, Schriften und wilde Layouts konsequent ersetzt werden.
 */
import { buildMediaProxyPath } from "@/services/media-url";

const MAX_HTML_CHARS = 120_000;
const MAX_SKIP_TOKENS = 20_000;

const ALLOWED_TAGS = new Set([
  "a", "abbr", "article", "b", "blockquote", "br", "caption", "code",
  "dd", "del", "details", "div", "dl", "dt", "em", "figcaption", "figure",
  "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "i", "img",
  "ins", "kbd", "li", "mark", "ol", "p", "pre", "q", "s", "samp", "section",
  "small", "span", "strike", "strong", "sub", "summary", "sup", "table",
  "tbody", "td", "tfoot", "th", "thead", "time", "tr", "u", "ul", "var", "wbr",
]);

const VOID_TAGS = new Set(["br", "hr", "img", "wbr"]);

/** Tags, deren kompletter Inhalt verschwindet (Skripte, Styles, Embeds ...). */
const DROP_WITH_CONTENT = new Set([
  "script", "style", "object", "embed", "svg", "math", "noscript", "form",
  "button", "select", "option", "optgroup", "textarea", "video", "audio",
  "canvas", "template", "frame", "frameset", "applet",
]);

/** Leere Elemente, die ohne Inhalt einfach uebersprungen werden. */
const VOID_DROP = new Set(["input", "link", "meta", "base", "source", "track", "param"]);

const ALLOWED_ATTRIBUTES: Record<string, Set<string>> = {
  a: new Set(["href", "title"]),
  abbr: new Set(["title"]),
  details: new Set(["open"]),
  img: new Set(["src", "alt", "title", "width", "height"]),
  ol: new Set(["start"]),
  td: new Set(["colspan", "rowspan"]),
  th: new Set(["colspan", "rowspan", "scope"]),
  time: new Set(["datetime"]),
};

const ATTRIBUTE_PATTERN = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Nur absolute http(s)-Links; relative Angaben werden gegen die ModDB aufgeloest. */
export function safeDescriptionHref(raw: string): string | null {
  const value = raw.trim();
  if (!value || /[<>]/.test(value) || value.startsWith("#")) return null;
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
  if (!value || /[<>]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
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

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function pixelValue(raw: string | undefined): number | undefined {
  if (!raw || !/^\d{1,5}$/.test(raw.trim())) return undefined;
  const size = Number(raw);
  return size > 0 && size <= 10_000 ? size : undefined;
}

function parseAttributes(token: string): Map<string, string> {
  const attributes = new Map<string, string>();
  const body = token.replace(/^<\s*\/?\s*[^\s/>]+/, "").replace(/\/\s*>$|>$/, "");
  ATTRIBUTE_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ATTRIBUTE_PATTERN.exec(body))) {
    const name = match[1].toLowerCase();
    if (attributes.has(name)) continue;
    attributes.set(name, decodeEntities(match[2] ?? match[3] ?? match[4] ?? ""));
  }
  return attributes;
}

/** Liest nur Pixelmasse aus einem Inline-Style; der Style selbst wird verworfen. */
function styleDimension(attributes: Map<string, string>, property: "width" | "height"): number | undefined {
  const style = attributes.get("style");
  if (!style) return undefined;
  const match = style.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*(\\d{1,5})px`, "i"));
  return match ? pixelValue(match[1]) : undefined;
}

function tagNameOf(token: string): string {
  return token.replace(/^<\s*\/?\s*/, "").replace(/[\s/>].*$/, "").toLowerCase();
}

function isClosing(token: string): boolean {
  return /^<\s*\//.test(token);
}

function sanitizeTag(tagName: string, attributes: Map<string, string>, proxyMedia = true): string | null {
  const allowed = ALLOWED_ATTRIBUTES[tagName];
  const parts: string[] = [tagName];

  if (tagName === "img") {
    const source = safeDescriptionImage(attributes.get("src") ?? "");
    if (!source) return null;
    const resolvedSrc = proxyMedia ? (buildMediaProxyPath(source) || source) : source;
    parts.push(`src="${escapeAttribute(resolvedSrc)}"`);
    parts.push(`alt="${escapeAttribute(attributes.get("alt") ?? "")}"`);
    const width = pixelValue(attributes.get("width")) ?? styleDimension(attributes, "width");
    const height = pixelValue(attributes.get("height")) ?? styleDimension(attributes, "height");
    if (width) parts.push(`width="${width}"`);
    if (height) parts.push(`height="${height}"`);
    if (width !== undefined && height !== undefined && width <= 96 && height <= 96) parts.push('data-icon="true"');
    const title = attributes.get("title");
    if (title) parts.push(`title="${escapeAttribute(title)}"`);
    parts.push('loading="lazy"', 'decoding="async"');
    return `<${parts.join(" ")}>`;
  }

  if (tagName === "a") {
    const href = safeDescriptionHref(attributes.get("href") ?? "");
    if (!href) return null;
    parts.push(`href="${escapeAttribute(href)}"`, 'target="_blank"', 'rel="noreferrer noopener"');
    const title = attributes.get("title");
    if (title) parts.push(`title="${escapeAttribute(title)}"`);
    return `<${parts.join(" ")}>`;
  }

  if (!allowed) return `<${tagName}>`;

  for (const [name, value] of attributes) {
    if (!allowed.has(name)) continue;
    if (name === "colspan" || name === "rowspan" || name === "start") {
      if (!/^\d{1,3}$/.test(value.trim())) continue;
    }
    if (name === "open") {
      parts.push("open");
      continue;
    }
    parts.push(`${name}="${escapeAttribute(value)}"`);
  }

  return `<${parts.join(" ")}>`;
}

/**
 * Bereinigt ModDB-Beschreibungs-HTML fuer die Ausgabe in `.mod-description`.
 * Unbekannte Tags werden entfernt, ihr Text bleibt; Skript-/Style-Bloecke
 * verschwinden komplett; `style`, `class` und `id` werden nie uebernommen.
 * Anschliessend normalisiert (D-061): bedeutungslose Spans werden entfernt
 * (mit Trenner, wo Zeilen ohne Leerzeichen aneinanderstossen), leere Bloecke
 * mit `&nbsp;`/`<br>` entfallen, `<center>` wird nicht uebernommen (links).
 */
export function sanitizeDescriptionHtml(html: string, options?: { proxyMedia?: boolean }): string {
  if (!html.trim()) return "";
  const proxyMedia = options?.proxyMedia ?? true;

  const tokens = html.replace(/<!--[\s\S]*?-->/g, "").match(/<[^>]*>|[^<]+/g) ?? [];
  let output = "";
  // Verworfene Start-Tags (z. B. <a> ohne sicheres Ziel) merken sich ihren
  // Zaehler, damit das passende End-Tag nicht als verwaistes "&lt;/a&gt;"
  // in der Ausgabe landet.
  const droppedOpen = new Map<string, number>();
  const append = (value: string): boolean => {
    if (!value) return true;
    if (output.length + value.length > MAX_HTML_CHARS) return false;
    output += value;
    return true;
  };

  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token.startsWith("<")) {
      // Text bleibt als HTML-Text erhalten: Entities werden NICHT dekodiert,
      // sonst wuerde aus "&lt;script&gt;" ein echtes Tag. Nur nackte "&" werden
      // escaped, damit sie gueltiges HTML bleiben.
      const text = token
        .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
        .replace(/&(?!#[0-9]+;|#x[0-9a-f]+;|[a-z][a-z0-9]*;)/gi, "&amp;");
      if (!append(text)) break;
      continue;
    }

    const tagName = tagNameOf(token);
    if (!tagName) continue;
    const closing = isClosing(token);

    if (tagName === "iframe" || tagName === "video" || tagName === "audio") {
      if (closing) continue;
      let source = safeDescriptionHref(parseAttributes(token).get("src") ?? "");
      let depth = /\/\s*>$/.test(token) ? 0 : 1;
      let guard = 0;
      while (index + 1 < tokens.length && depth > 0 && guard < MAX_SKIP_TOKENS) {
        index += 1;
        guard += 1;
        const inner = tokens[index];
        if (!inner.startsWith("<")) continue;
        const innerName = tagNameOf(inner);
        if (innerName === "source" && tagName !== "iframe" && !source) {
          source = safeDescriptionHref(parseAttributes(inner).get("src") ?? "");
        }
        if (innerName !== tagName) continue;
        depth += isClosing(inner) ? -1 : 1;
      }
      if (source) {
        const href = escapeAttribute(source);
        if (!append(`<p><a href="${href}" target="_blank" rel="noreferrer noopener">Externes Medium öffnen ↗</a></p>`)) break;
      }
      continue;
    }

    if (!closing && (DROP_WITH_CONTENT.has(tagName) || VOID_DROP.has(tagName))) {
      if (VOID_DROP.has(tagName) || /\/\s*>$/.test(token)) continue;
      let depth = 1;
      let guard = 0;
      while (index + 1 < tokens.length && depth > 0 && guard < MAX_SKIP_TOKENS) {
        index += 1;
        guard += 1;
        const inner = tokens[index];
        if (!inner.startsWith("<")) continue;
        const innerName = tagNameOf(inner);
        if (innerName !== tagName) continue;
        depth += isClosing(inner) ? -1 : 1;
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) continue;

    if (closing) {
      const dropped = droppedOpen.get(tagName) ?? 0;
      if (dropped > 0) {
        if (dropped === 1) droppedOpen.delete(tagName);
        else droppedOpen.set(tagName, dropped - 1);
        continue;
      }
      if (!VOID_TAGS.has(tagName)) {
        if (!append(`</${tagName}>`)) break;
      }
      continue;
    }

    if (tagName === "img") {
      const image = sanitizeTag(tagName, parseAttributes(token), proxyMedia);
      if (image && !append(image)) break;
      continue;
    }

    const open = sanitizeTag(tagName, parseAttributes(token), proxyMedia);
    if (!open) {
      // Start-Tag verworfen (z. B. <a> ohne sicheres Ziel): Inhalt bleibt,
      // das zugehoerige End-Tag wird spaeter uebersprungen.
      droppedOpen.set(tagName, (droppedOpen.get(tagName) ?? 0) + 1);
      continue;
    }
    if (!append(open)) break;
  }

  // Community-Beschreibungen bestehen aus WordPress-Resten: bedeutungslose
  // <span>-Wrapper, leere Absaetze mit &nbsp; und Zeilenketten ohne Trenner.
  // 1) Wo zwei Spans ohne Leerzeichen aneinanderstossen (typisch fuer Quellzeilen
  //    ohne <br>), wird ein Trenner eingefuegt - nur Text, nichts erfunden.
  let cleaned = output.replace(/<\/span>(\s*)<span>/gi, (match, space: string) => (space ? match : "</span> <span>"));
  // 2) Danach tragen die Spans keine Information mehr (Attribute sind entfernt).
  cleaned = cleaned.replace(/<\/?span>/gi, "");
  // 3) Leere Bloecke (nur Whitespace, &nbsp; oder <br>) mehrfach entfernen, weil
  //    sie verschachtelt sind. Elemente mit Bildern bleiben erhalten.
  const emptyBlock = /<(p|div|span|strong|em|b|i|u|s|small|section|header|footer|li|ul|ol|blockquote|details|summary|figure|figcaption)>((?:\s|&nbsp;|&#160;|&#xa0;|<br\s*\/?>)*)<\/\1>/gi;
  for (let pass = 0; pass < 4; pass += 1) {
    const next = cleaned.replace(emptyBlock, "");
    if (next === cleaned) break;
    cleaned = next;
  }
  // 4) Fette Zwischentitel enden in ModDB-Texten oft ohne Leerzeichen direkt vor
  //    dem Fliesstext ("<strong>Titel</strong>Text"). Nur vor Buchstaben/Zahlen
  //    einfuegen, nie vor Satzzeichen.
  cleaned = cleaned.replace(/<\/strong>(?=[A-Za-z0-9ÄÖÜäöüß])/g, "</strong> ");

  // 5) Zoom-Hinweis: Block-Bilder bekommen einen Rahmen mit Vergroessern-Icon
  //    (das Icon selbst zeichnet CSS). Bewusst NACH der Normalisierung, damit
  //    der Wrapper nicht als bedeutungsloser Span entfernt wird. Community-
  //    Icons bleiben inline und ohne Rahmen.
  cleaned = cleaned.replace(/<img\b[^>]*>/gi, (image) =>
    image.includes('data-icon="true"')
      ? image
      : `<span class="mod-image-frame">${image}<span class="mod-image-zoom" aria-hidden="true"></span></span>`,
  );

  return cleaned.trim();
}
