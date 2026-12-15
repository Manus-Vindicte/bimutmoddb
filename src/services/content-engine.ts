import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import { sanitizeDescriptionHtml } from "./html-description";

type Element = DefaultTreeAdapterMap["element"];
type Node = DefaultTreeAdapterMap["childNode"];
export const palette = {
  heading: "editorial", text: "editorial", list: "editorial", quote: "editorial",
  table: "editorial", disclosure: "editorial", installation: "technical",
  dependencies: "technical", compatibility: "technical", configuration: "technical",
  code: "technical", warning: "technical", issues: "technical", screenshot: "media",
  gallery: "media", banner: "media", linkedImage: "media", icon: "media", video: "media",
  server: "community", discord: "community", support: "community", credits: "community",
  license: "community", source: "community", changelog: "release",
} as const;
type Kind = keyof typeof palette;
export type ContentBlock = {
  kind: Kind;
  family: typeof palette[Kind];
  source: string;
  ordinal: number;
  tag: string;
  confidence: "structure" | "explicit" | "fallback";
  context?: Kind;
};
const headings: Partial<Record<Kind, RegExp>> = {
  installation: /^(installation( guide| instructions)?|install|how to install|einrichtung|установка|安装)$/,
  dependencies: /^(dependencies|required mods|requirements|abhängigkeiten|voraussetzungen|зависимости|依赖)$/,
  compatibility: /^(compatibility|kompatibilität|incompatibilities|совместимость|兼容性)$/,
  configuration: /^(config(uration)?|settings|konfiguration|einstellungen|настройки|配置)$/,
  warning: /^(warning[s]?|achtung|warnung|important|wichtig|внимание|注意)$/,
  issues: /^(known (issues|bugs)|bekannte (probleme|fehler)|известные проблемы)$/,
  credits: /^(credits|danksagung|contributors|acknowledgements|mitwirkende)$/,
  license: /^(licen[cs]e|lizenz|лицензия)$/,
  source: /^(source code|quellcode|github)$/,
  server: /^(our server|unser server|server project|serverprojekt)$/,
  discord: /^discord$/, support: /^(support me|donations|unterstützen|spenden)$/,
  changelog: /^(change ?log|release notes|änderungsprotokoll|versionsverlauf)$/,
  gallery: /^(screenshots|gallery|galerie)$/,
};
const tags: Record<string, Kind> = {
  p:"text", ul:"list", ol:"list", dl:"list", blockquote:"quote", table:"table",
  details:"disclosure", pre:"code", code:"code", figure:"gallery",
};
const attr = (el: Element, key: string) => el.attrs.find(a=>a.name===key)?.value;
const set = (el: Element, name: string, value: string) => {
  if (attr(el,name) === undefined) el.attrs.push({name,value});
};
function label(nodes: Node[]): string {
  return nodes.map(n => "value" in n ? n.value : "childNodes" in n ? label(n.childNodes) : "").join("");
}
function contextFor(text: string): Kind | undefined {
  const name = text.trim().toLowerCase().replace(/[:!：]+$/,"").trim();
  return (Object.keys(headings) as Kind[]).find(k => headings[k]?.test(name));
}
function destination(href: string): Kind | undefined {
  const host = new URL(href).hostname.toLowerCase();
  if (/(^|\.)(discord\.gg|discord\.com)$/.test(host)) return "discord";
  if (/(^|\.)(ko-fi\.com|patreon\.com|buymeacoffee\.com)$/.test(host)) return "support";
  if (/(^|\.)(github\.com|gitlab\.com|codeberg\.org)$/.test(host)) return "source";
  if (/(^|\.)(youtube\.com|youtu\.be|vimeo\.com)$/.test(host)) return "video";
}

function plain(nodes: Node[]): string {
  const values: string[] = [];
  for (const n of nodes) {
    if ("value" in n) values.push(n.value);
    else if ("tagName" in n) {
      const boundary = /^(br|hr|p|div|li|ul|ol|h[1-6]|blockquote|tr|td|th|figure|figcaption|details|summary|pre|dl|dt|dd|article|section|header|footer)$/.test(n.tagName);
      if (boundary) values.push("\n");
      values.push(plain(n.childNodes));
      if (boundary) values.push("\n");
    }
  }
  return values.join("");
}

/** Only trusted palette keys reach attributes. Source and ordinal remain metadata. */
export function compileContent(raw: string, source: string) {
  // Parse before the allowlist so '>' in pasted CSS cannot end a tag early.
  const input = parseFragment(raw);
  const stack: Node[] = [...input.childNodes];
  while (stack.length) {
    const node = stack.pop()!;
    if (!("tagName" in node)) continue;
    // Keep pixel dimensions but discard markup-like attribute fragments.
    node.attrs = node.attrs.filter(a => !/[<>]/.test(a.value));
    for (const child of node.childNodes) stack.push(child);
  }
  const tree = parseFragment(sanitizeDescriptionHtml(serialize(input)));
  const blocks: ContentBlock[] = [];
  function visit(nodes: Node[], inherited?: Kind, link?: Element, depth = 0) {
    if (depth > 180) return;
    let context = inherited;
    for (const el of nodes) {
      if (!("tagName" in el)) continue;
      const tag = el.tagName;
      let kind: Kind | undefined = tags[tag];
      let explicit = false;
      const heading = /^h[1-6]$/.test(tag);
      const boldLabel = tag==="p" && el.childNodes.some(c=>"tagName" in c && /^(strong|b)$/.test(c.tagName));
      if (heading || boldLabel || tag==="summary") {
        const match = contextFor(label(el.childNodes));
        if (heading || match) {
          context = match;
          kind = match ?? "heading";
          explicit = !!match;
        }
      }
      if (tag==="a" && attr(el,"href")) {
        const target = destination(attr(el,"href")!);
        if (target) { kind=target; explicit=true; }
        if (label(el.childNodes).trim()==="Externes Medium öffnen ↗") kind="video";
      }
      if (tag==="span" && attr(el,"class")==="mod-image-frame") {
        const img = el.childNodes.find((c): c is Element => "tagName" in c && c.tagName==="img");
        if (img && link) {
          kind = ["support","discord","source"].includes(attr(link,"data-content") ?? "") ? "banner" : "linkedImage";
          if (!label(link.childNodes).trim()) set(link,"aria-label",attr(img,"alt") || new URL(attr(link,"href")!).hostname);
          el.childNodes = [img];
        } else if (img) {
          kind = "screenshot";
          set(el,"role","button");
          set(el,"tabindex","0");
          set(el,"aria-label","Bild vergrößern" + (attr(img,"alt") ? " · " + attr(img,"alt") : ""));
        }
      }
      if (tag==="img" && attr(el,"data-icon")) kind="icon";
      if (kind) {
        if (kind !== "text") set(el,"data-content",kind);
        if (context && !heading && kind!==context) set(el,"data-context",context);
        blocks.push({kind,family:palette[kind],tag,source,ordinal:blocks.length,context,
          confidence:explicit ? "explicit" : kind==="text" ? "fallback" : "structure"});
      }
      visit(el.childNodes,context,tag==="a" ? el : link,depth+1);
    }
  }
  visit(tree.childNodes);
  return {html:serialize(tree),blocks,text:plain(tree.childNodes).replace(/[ \t\u00a0]+/g," ").replace(/ *\n+ */g,"\n").trim()};
}
