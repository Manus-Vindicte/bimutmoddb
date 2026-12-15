import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const stage = process.argv[2] === "before" ? "before" : "after";
const base = "http://127.0.0.1:" + Number(process.argv[3] || 20020);
const dir = ".cache/moddb-analysis/" + stage;
mkdirSync(dir, {recursive:true});
const browser = await chromium.launch();
const rows = [], errors = [];
try {
  const page = await browser.newPage({reducedMotion:"reduce"});
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(7000);
  for (const id of [322,890,8900]) {
    await page.goto(base + "/vintage-mods/" + id, {waitUntil:"domcontentloaded",timeout:60000});
    const body = page.locator(".mod-description").first();
    await body.waitFor();
    await page.waitForTimeout(1000);
    const expand = page.locator('button[aria-expanded="false"][aria-controls]').filter({hasText:"Vollständige Beschreibung"});
    if (await expand.count()) await expand.first().click();
    for (const theme of ["dark","light"]) for (const width of [320,390,768,1143,1280,1920,2560]) {
      const density = width===390 ? "compact" : width===1920 ? "comfortable" : "balanced";
      await page.setViewportSize({width,height:width===1143 ? 640 : 900});
      await page.evaluate(({theme,density})=>Object.assign(document.documentElement.dataset,{theme,density}),{theme,density});
      await body.evaluate(d=>d.scrollIntoView({block:"center"}));
      await page.waitForTimeout(220);
      const metrics = await body.evaluate(d=>({
        text:d.textContent.length, tables:d.querySelectorAll("table").length,
        wrapped:d.querySelectorAll(".mod-table-scroll > table").length,
        overflow:Math.max(document.documentElement.scrollWidth-innerWidth,d.scrollWidth-d.clientWidth),
        blocks:d.querySelectorAll("[data-content]").length,
        media:[...d.querySelectorAll("img")].filter(i=>i.complete && i.naturalWidth>0).length,
        links:d.querySelectorAll("a[href]").length
      }));
      rows.push({id,width,theme,density,...metrics});
      await page.screenshot({path:dir+"/"+[id,width,theme].join("-")+".png",animations:"disabled"});
    }
    if(id===890){
      const linked=body.locator('a[href*="ko-fi.com"] img').first();
      const intercepted=await linked.evaluate(img=>{
        let prevented;
        window.addEventListener("click",e=>{prevented=e.defaultPrevented;e.preventDefault()},{once:true});
        img.click();return prevented;
      });
      if(stage==="after" && intercepted) errors.push("Support link intercepted");
      if(intercepted) await page.keyboard.press("Escape");
      console.log({intercepted});
    }
    if(stage==="after" && id===322){
      const preview=body.locator('.mod-image-frame[role="button"]').first();
      await preview.evaluate(el=>{
        for(let n=el.parentElement;n;n=n.parentElement) if(n.tagName==="DETAILS") n.open=true;
        el.scrollIntoView({block:"center"});
      });
      // Decode-Fehler durch unerreichbare Fremdhosts (z. B. imgbb in dieser
      // Umgebung) darf die Fokus-/Dialog-Prüfung nicht kippen; die
      // Medienzählung läuft gesondert über die Zeilen-Metriken.
      await preview.locator("img").evaluate(img=>img.decode().catch(()=>undefined));
      await preview.focus();
      if(!await preview.evaluate(e=>e.matches(":focus-visible")||document.activeElement===e)) errors.push("No preview focus");
      await page.keyboard.press("Enter");
      await page.getByRole("dialog").first().waitFor();
      await page.keyboard.press("Escape");
      await page.getByRole("dialog").first().waitFor({state:"hidden"});
    }
  }
  if(stage==="after"){
    await page.goto(base+"/vintage-mods/890?tab=versions");
    const log=page.locator("details[data-release] summary").first();
    await log.focus();
    await page.keyboard.press("Enter");
    await page.locator("details[data-release][open] .mod-description").first().waitFor();
    await page.screenshot({path:dir+"/release.png"});
  }
} catch(e){errors.push(String(e));} finally {
  await browser.close();
  writeFileSync(dir+"/audit.json",JSON.stringify({rows,errors},null,2));
  const failures=rows.filter(r=>r.overflow||!r.text||r.tables!==r.wrapped);
  console.log(rows.length,errors,failures.slice(0,2));
  if(errors.length||failures.length||rows.length!==42) process.exitCode=1;
}
