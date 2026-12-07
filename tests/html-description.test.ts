import { describe, expect, it } from "vitest";
import { parseDescriptionHtml, safeDescriptionHref, safeDescriptionImage } from "@/services/html-description";

describe("ModDB-Beschreibung: sicherer HTML-Parser (D-049)", () => {
  it("uebersetzt Ueberschriften, Absaetze, Auszeichnungen und Links in ein AST", () => {
    const blocks = parseDescriptionHtml(
      '<h2>Features</h2><p>Hello <strong>world</strong>, <em>really</em> and <a href="https://example.com/docs">docs</a>.</p>',
    );

    expect(blocks).toEqual([
      { type: "heading", level: 2, children: [{ type: "text", text: "Features" }] },
      {
        type: "paragraph",
        children: [
          { type: "text", text: "Hello " },
          { type: "strong", children: [{ type: "text", text: "world" }] },
          { type: "text", text: ", " },
          { type: "em", children: [{ type: "text", text: "really" }] },
          { type: "text", text: " and " },
          { type: "link", href: "https://example.com/docs", children: [{ type: "text", text: "docs" }] },
          { type: "text", text: "." },
        ],
      },
    ]);
  });

  it("behaelt https-Bilder aus dem Beschreibungstext", () => {
    const blocks = parseDescriptionHtml('<p><img src="https://cdn.example.org/shot.png" alt="Screenshot" width="640" height="360"></p>');

    expect(blocks).toEqual([
      {
        type: "paragraph",
        children: [{ type: "image", src: "https://cdn.example.org/shot.png", alt: "Screenshot", width: 640, height: 360 }],
      },
    ]);
  });

  it("ignoriert Prozentangaben als Bildmasse", () => {
    const blocks = parseDescriptionHtml('<p><img src="https://cdn.example.org/shot.png" width="100%" alt=""></p>');

    expect(blocks).toEqual([
      { type: "paragraph", children: [{ type: "image", src: "https://cdn.example.org/shot.png", alt: "" }] },
    ]);
  });

  it("liest reine Pixelmasse aus dem Inline-Style, ohne den Style zu uebernehmen", () => {
    const blocks = parseDescriptionHtml(
      '<p><img src="https://cdn.example.org/icon.png" alt="Discord" style="width: 22px; height: 22px; object-fit: contain;"></p>',
    );

    expect(blocks).toEqual([
      { type: "paragraph", children: [{ type: "image", src: "https://cdn.example.org/icon.png", alt: "Discord", width: 22, height: 22 }] },
    ]);
  });

  it("verwirft unsichere Bilder, Skripte und Inline-Styles", () => {
    const blocks = parseDescriptionHtml(
      '<script>alert(1)</script><p><img src="http://insecure.example/x.png"><span style="color:red">Safe</span></p>',
    );

    expect(blocks).toEqual([{ type: "paragraph", children: [{ type: "text", text: "Safe" }] }]);
  });

  it("baut Listen, Zitate, Code und Trennlinien", () => {
    const blocks = parseDescriptionHtml(
      "<ul><li>One</li><li>Two</li></ul><blockquote>Note</blockquote><pre>const a = 1;</pre><hr>",
    );

    expect(blocks).toEqual([
      { type: "list", ordered: false, items: [[{ type: "text", text: "One" }], [{ type: "text", text: "Two" }]] },
      { type: "quote", children: [{ type: "text", text: "Note" }] },
      { type: "code", text: "const a = 1;" },
      { type: "divider" },
    ]);
  });

  it("entfernt Formatierungs-Leerraum an Block- und Listengrenzen", () => {
    const blocks = parseDescriptionHtml("<ul>\n<li>\n  One\n</li>\n</ul><h2>\n Title \n</h2>");

    expect(blocks).toEqual([
      { type: "list", ordered: false, items: [[{ type: "text", text: "One" }]] },
      { type: "heading", level: 2, children: [{ type: "text", text: "Title" }] },
    ]);
  });

  it("erhaelt Zeilenumbrueche als Text", () => {
    const blocks = parseDescriptionHtml("<p>Line<br>Break</p>");

    expect(blocks).toEqual([
      { type: "paragraph", children: [{ type: "text", text: "Line\nBreak" }] },
    ]);
  });

  it("laesst Links ohne sicheres Ziel als Text stehen", () => {
    const blocks = parseDescriptionHtml('<p><a href="javascript:alert(1)">Click</a></p>');

    expect(blocks).toEqual([{ type: "paragraph", children: [{ type: "text", text: "Click" }] }]);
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
