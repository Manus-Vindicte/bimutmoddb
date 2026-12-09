import { describe, expect, it } from "vitest";
import { buildMediaProxyPath, decodeMediaProxyKey, isProxyableMediaUrl } from "@/services/media-url";
import { safeDescriptionHref, safeDescriptionImage, sanitizeDescriptionHtml } from "@/services/html-description";

describe("ModDB-Beschreibung: Roh-HTML-Sanitizer (D-056)", () => {
  it("erhaelt Struktur und Text der Community-Beschreibung", () => {
    const html = sanitizeDescriptionHtml(
      '<h2>Features</h2><p>Hello <strong>world</strong>, <em>really</em> and <a href="https://example.com/docs">docs</a>.</p>',
    );

    expect(html).toBe(
      '<h2>Features</h2><p>Hello <strong>world</strong>, <em>really</em> and <a href="https://example.com/docs" target="_blank" rel="noreferrer noopener">docs</a>.</p>',
    );
  });

  it("leitet Beschreibungsbilder durch den lokalen Proxy und verwirft unsichere Quellen", () => {
    const html = sanitizeDescriptionHtml(
      '<p><img src="https://cdn.example.org/shot.png" alt="Screenshot" width="640" height="360"><img src="http://insecure.example/x.png" alt="nope"></p>',
    );

    expect(html).toBe(
      `<p><span class="mod-image-frame"><img src="${buildMediaProxyPath("https://cdn.example.org/shot.png")}" alt="Screenshot" width="640" height="360" loading="lazy" decoding="async"><span class="mod-image-zoom" aria-hidden="true"></span></span></p>`,
    );
  });

  it("liest Pixelmasse aus Inline-Styles, ohne den Style zu uebernehmen, und markiert Icons", () => {
    const html = sanitizeDescriptionHtml(
      '<p><img src="https://cdn.example.org/icon.png" alt="Discord" style="width: 22px; height: 22px; object-fit: contain;"><span style="color:red">Safe</span></p>',
    );

    expect(html).toBe(
      `<p><img src="${buildMediaProxyPath("https://cdn.example.org/icon.png")}" alt="Discord" width="22" height="22" data-icon="true" loading="lazy" decoding="async">Safe</p>`,
    );
  });

  it("entfernt leere Bloecke mit &nbsp; oder <br> (D-061)", () => {
    const html = sanitizeDescriptionHtml(
      '<p>Eins</p><p>&nbsp;</p><div>&nbsp;</div><p><strong>&nbsp;</strong></p><div><br></div><p>Zwei</p>',
    );

    expect(html).toBe("<p>Eins</p><p>Zwei</p>");
  });

  it("behaelt Bloecke mit Bildern, auch wenn kein Text darin steht", () => {
    const html = sanitizeDescriptionHtml(
      `<div><img src="https://cdn.example.org/shot.png" alt="Screenshot"></div>`,
    );

    expect(html).toBe(
      `<div><span class="mod-image-frame"><img src="${buildMediaProxyPath("https://cdn.example.org/shot.png")}" alt="Screenshot" loading="lazy" decoding="async"><span class="mod-image-zoom" aria-hidden="true"></span></span></div>`,
    );
  });

  it("trennt aneinandergeklebte Spans und entfernt die bedeutungslosen Wrapper", () => {
    const glued = sanitizeDescriptionHtml("<p><span>Steam lines</span><span>Road, rail</span><span>Sea</span></p>");
    const spaced = sanitizeDescriptionHtml("<p><span>I</span><span>The Workshop</span></p>");
    const existing = sanitizeDescriptionHtml("<p><span>A</span> <span>B</span></p>");

    expect(glued).toBe("<p>Steam lines Road, rail Sea</p>");
    expect(spaced).toBe("<p>I The Workshop</p>");
    expect(existing).toBe("<p>A B</p>");
  });

  it("setzt ein Leerzeichen zwischen fetten Zwischentitel und Fliesstext (D-061)", () => {
    expect(sanitizeDescriptionHtml("<p><strong>Titel</strong>Text</p>")).toBe("<p><strong>Titel</strong> Text</p>");
    expect(sanitizeDescriptionHtml("<p><strong>Titel</strong> Text</p>")).toBe("<p><strong>Titel</strong> Text</p>");
    expect(sanitizeDescriptionHtml("<p><strong>Titel</strong>, Text</p>")).toBe("<p><strong>Titel</strong>, Text</p>");
  });

  it("uebernimmt <center> nicht: Text bleibt linksbuendig (D-061)", () => {
    expect(sanitizeDescriptionHtml("<center>Mitte</center>")).toBe("Mitte");
  });

  it("entfernt Skripte, Styles, Klassen, IDs und Inline-Attribute komplett", () => {
    const html = sanitizeDescriptionHtml(
      '<script>alert(1)</script><style>.x{color:red}</style><p class="wp-block" id="top" onclick="alert(1)">Safe</p><!-- comment -->',
    );

    expect(html).toBe("<p>Safe</p>");
  });

  it("ersetzt iframes durch einen Link und verwirft den Rest", () => {
    const html = sanitizeDescriptionHtml(
      '<p>Before</p><iframe src="https://www.youtube.com/embed/abc" width="560" height="315"><span>inner</span></iframe><p>After</p>',
    );

    expect(html).toBe(
      '<p>Before</p><p><a href="https://www.youtube.com/embed/abc" target="_blank" rel="noreferrer noopener">Externes Medium öffnen ↗</a></p><p>After</p>',
    );
  });

  it("laesst Links ohne sicheres Ziel als reinen Text stehen", () => {
    const html = sanitizeDescriptionHtml('<p><a href="javascript:alert(1)">Click</a> weiter</p>');

    expect(html).toBe("<p>Click weiter</p>");
  });

  it("erhaelt Tabellen mit colspan/rowspan, Listen und Code", () => {
    const html = sanitizeDescriptionHtml(
      '<table class="data"><thead><tr><th scope="col">Name</th><th>Wert</th></tr></thead><tbody><tr><td colspan="2">All</td></tr></tbody></table><ol start="2"><li>Two</li></ol><pre>const a = 1;</pre><hr>',
    );

    expect(html).toBe(
      '<table><thead><tr><th scope="col">Name</th><th>Wert</th></tr></thead><tbody><tr><td colspan="2">All</td></tr></tbody></table><ol start="2"><li>Two</li></ol><pre>const a = 1;</pre><hr>',
    );
  });

  it("dekodiert HTML-Text nicht doppelt: Entities bleiben escapet", () => {
    const html = sanitizeDescriptionHtml("<p>5 &lt; 6 &amp; 7 &gt; 4 &quot;q&quot; &#39;a&#39;</p>");

    expect(html).toBe("<p>5 &lt; 6 &amp; 7 &gt; 4 &quot;q&quot; &#39;a&#39;</p>");
  });

  it("entfernt unzulaessige Attribute und unbekannte Tags, aber behaelt den Text", () => {
    const html = sanitizeDescriptionHtml('<div data-x="1" align="center"><font color="red">Text</font><custom-tag>More</custom-tag></div>');

    expect(html).toBe("<div>TextMore</div>");
  });

  it("kuerzt endlos lange Eingaben ab", () => {
    const html = sanitizeDescriptionHtml(`<p>${"a".repeat(200_000)}</p>`);

    expect(html.length).toBeLessThanOrEqual(120_000);
    expect(html.endsWith("</p>")).toBe(false);
  });

  it("akzeptiert nur https-Bilder und http(s)-Links", () => {
    expect(safeDescriptionImage("https://cdn.example.org/a.png")).toBe("https://cdn.example.org/a.png");
    expect(safeDescriptionImage("http://cdn.example.org/a.png")).toBeNull();
    expect(safeDescriptionImage("javascript:alert(1)")).toBeNull();
    expect(safeDescriptionHref("/relative")).toBe("https://mods.vintagestory.at/relative");
    expect(safeDescriptionHref("https://example.com")).toBe("https://example.com/");
    expect(safeDescriptionHref("javascript:alert(1)")).toBeNull();
  });
});

describe("Lokaler Bild-Proxy: URL-Kodierung (D-054)", () => {
  it("kodiert nur oeffentliche https-URLs und round-trippt exakt", () => {
    const source = "https://moddbcdn.vintagestory.at/media/Uploads/screenshots/shot_55_60.png?v=2";
    const path = buildMediaProxyPath(source);

    expect(path.startsWith("/media/")).toBe(true);
    expect(decodeMediaProxyKey(path.slice("/media/".length))).toBe(source);
  });

  it("lehnt unsichere Ziele vor dem Kodieren ab", () => {
    expect(buildMediaProxyPath("http://moddbcdn.vintagestory.at/logo.png")).toBe("");
    expect(buildMediaProxyPath("javascript:alert(1)")).toBe("");
    expect(buildMediaProxyPath("https://user:pass@example.com/logo.png")).toBe("");
    expect(buildMediaProxyPath("https://localhost/logo.png")).toBe("");
    expect(buildMediaProxyPath("https://intranet.internal/logo.png")).toBe("");
    expect(buildMediaProxyPath("not a url")).toBe("");
  });

  it("verwirft manipulierte Proxy-Keys", () => {
    expect(decodeMediaProxyKey("short")).toBeNull();
    expect(decodeMediaProxyKey("!!!!invalid!!!!")).toBeNull();
    expect(decodeMediaProxyKey(Buffer.from("http://insecure.example/x.png").toString("base64url"))).toBeNull();
  });

  it("klassifiziert Proxy-faehige URLs", () => {
    expect(isProxyableMediaUrl("https://i.imgur.com/abc.png")).toBe(true);
    expect(isProxyableMediaUrl("https://example.com:8443/img.png")).toBe(false);
    expect(isProxyableMediaUrl("https://example.com:443/img.png")).toBe(true);
  });
});
