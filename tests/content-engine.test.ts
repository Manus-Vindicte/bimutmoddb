import { describe, expect, it } from "vitest";
import { compileContent } from "@/services/content-engine";

const compile = (raw:string) => compileContent(raw,"mod:42");
const img = '<img src="https://moddbcdn.vintagestory.at/a.png" alt="Logo">';
describe("BMD-CE-001",()=>{
  it("preserves table, disclosure, code and caption boundaries in analysis",()=>{
    const result = compile("<table><tr><th>Mod</th><th>Status</th></tr><tr><td>A</td><td>Required</td></tr></table><details><summary>More</summary><pre>test</pre></details><figure><figcaption>&copy; Author</figcaption></figure>");
    expect(result.text).toBe("Mod\nStatus\nA\nRequired\nMore\ntest\n© Author");
    expect(result.html).toContain("<tbody>");
  });
  it("does not display pasted CSS selectors as prose",()=>{
    expect(compile('<article class="x [&amp;>p]:inline">Intro</article>').text).toBe("Intro");
    expect(compile('<p>Before</p><p>After</p>').text).toBe("Before\nAfter");
  });
  it("recognizes explicit sections, preserves source and resets on unknown headings",()=>{
    const {blocks,html}=compile("<h2>Installation</h2><ol><li>Install</li></ol><h2>Server tools</h2><p>For your server</p>");
    expect(blocks[1]).toMatchObject({kind:"list",source:"mod:42",ordinal:1,context:"installation"});
    expect(blocks.at(-1)?.context).toBeUndefined();
    expect(html).not.toContain('data-content="server"');
  });
  it.each([["Konfiguration","configuration"],["Known issues","issues"],["Requirements","dependencies"],["Compatibility","compatibility"],["Warning","warning"],["Unser Server","server"],["Credits","credits"],["Lizenz","license"],["Changelog","changelog"]])("maps %s",(name,kind)=>{
    expect(compile("<p><strong>"+name+":</strong></p>").blocks[0]).toMatchObject({kind,confidence:"explicit"});
  });
  it("preserves banner navigation and exposes keyboard zoom only for screenshots",()=>{
    const {html}=compile('<a href="https://ko-fi.com/example">'+img+'</a>'+img);
    expect(html).toContain('data-content="support"');
    expect(html).toContain('data-content="banner"');
    expect(html.match(/role="button"/g)).toHaveLength(1);
    expect(html.match(/mod-image-zoom/g)).toHaveLength(1);
    expect(html).toContain('src="/media/');
  });
  it("retains safe media references and drops active content",()=>{
    const result=compile('<video><source src="https://example.org/a.mp4"></video><script>noise</script><img src="javascript:bad"><a href="javascript:alert(1)">Text</a>');
    expect(result.html).toContain('href="https://example.org/a.mp4"');
    expect(result.html).not.toMatch(/<video|<script|javascript:|noise|<img/);
    expect(result.text).toContain("Text");
  });
  it("never promotes inline labels or misleading hostnames",()=>{
    expect(compile('<p>Install <b>server</b> first</p><a href="https://ko-fi.com.invalid/">Help</a>').html).not.toContain("data-content");
  });
});
