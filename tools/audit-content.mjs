// Offline only. Run from the repository root with Node 24.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { parseFragment } from "parse5";

registerHooks({resolve(id,context,next) {
  if (id.startsWith("@/")) return next(pathToFileURL("src/"+id.slice(2)+".ts").href, context);
  if (id === "./html-description") return next(id+".ts",context);
  return next(id,context);
}});
const {compileContent} = await import("../src/services/content-engine.ts");
const {safeDescriptionHref,safeDescriptionImage}=await import("../src/services/html-description.ts");
const {buildMediaProxyPath}=await import("../src/services/media-url.ts");
const root = ".cache/moddb-analysis/";
const read = file=>JSON.parse(readFileSync(root+file+".json","utf8"));
const inventory = read("inventory");
const stats = {snapshot:inventory.fetched,total:inventory.items.length, loaded:0, descriptions:0,
  logs:0,withLogs:0,missing:[],errors:[],differences:[],unsafe:[],lostTargets:[],markupTargets:0,excludedTargets:0,links:0,images:0,removed:{},patterns:{},languages:{},contexts:{},examples:{},maxLength:0};
const inc = (obj,key)=>obj[key]=(obj[key]??0)+1;
const dropped = new Set("script style object embed svg math noscript form button select option optgroup textarea video audio canvas template frame frameset applet iframe".split(" "));
function scan(html,raw){
  const tags = new Set();
  const text=[],targets=[];
  const walk = nodes=>{
    for(const n of nodes){
      if(n.nodeName==="#text") text.push(n.value);
      if(!n.tagName) continue;
      tags.add(n.tagName);
      if(dropped.has(n.tagName)){
        if(raw) inc(stats.removed,n.tagName);
        continue;
      }
      if(n.tagName==="a"||n.tagName==="img"){
        const image=n.tagName==="img";
        const value=n.attrs.find(a=>a.name===(image?"src":"href"))?.value??"";
        const target=raw?(image?buildMediaProxyPath(safeDescriptionImage(value)??""):safeDescriptionHref(value)):value;
        if(target) targets.push(target);
        if(raw && !target) stats.excludedTargets++;
        if(raw && /[<>]/.test(value)) stats.markupTargets++;
        if(raw && target) inc(stats,image?"images":"links");
      }
      if(n.childNodes) walk(n.childNodes);
    }
  };
  walk(parseFragment(html).childNodes);
  return {tags, targets, text:text.join("").replaceAll("Externes Medium öffnen ↗","").replace(/[\s\u200b\u00ad]+/gu,"")};
}
function audit(html,key,description){
  stats.maxLength=Math.max(stats.maxLength,html.length);
  try{
    const before=scan(html,true);
    const result=compileContent(html,key);
    const after=scan(result.html,false);
    for(const t of before.targets){
      const index=after.targets.indexOf(t);
      if(index===-1)stats.lostTargets.push(key);
      else after.targets.splice(index,1);
    }
    if(before.text!==after.text) stats.differences.push({key,from:before.text.length,to:after.text.length});
    if([...after.tags].some(t=>dropped.has(t))) stats.unsafe.push(key);
    if(description){
      for(const tag of before.tags) if(/^(h[1-6]|a|img|table|details|pre|code|ul|ol|iframe|video|blockquote|strong|p)$/.test(tag))inc(stats.patterns,tag);
      for(const kind of new Set(result.blocks.map(b=>b.kind))){
        inc(stats.contexts,kind);
        if((stats.examples[kind]??=[]).length<4)stats.examples[kind].push(key);
      }
      for(const [lang,re] of Object.entries({
        en:/\b(the|this|with|for|your)\b/i,de:/\b(und|für|dieser|diese|nicht)\b/i,
        fr:/\b(avec|pour|cette|dans)\b/i,es:/\b(para|este|esta|juego)\b/i,
        Cyrillic:/\p{Script=Cyrillic}{3}/u,Han:/\p{Script=Han}{2}/u
      })) if(re.test(html.replace(/<[^>]*>/g," "))) inc(stats.languages,lang);
    }
  }catch(e){stats.errors.push({key,error:e.name});}
}
for(const {id} of inventory.items){
  const file="raw/"+id;
  if(!existsSync(root+file+".json")){stats.missing.push(id);continue;}
  const raw=read(file);
  if(raw.id!==id||raw.fetched<inventory.fetched){stats.missing.push(id);continue;}
  stats.loaded++;
  if(raw.html)stats.descriptions++;
  audit(raw.html,String(id),true);
  if(raw.logs.length)stats.withLogs++;
  for(const log of raw.logs){stats.logs++;audit(log.html,id+"/"+log.id,false);}
}
writeFileSync(root+"content-audit.json",JSON.stringify(stats,null,2));
console.log({...stats,lostTargets:stats.lostTargets.length,missing:stats.missing.length,examples:undefined,differences:stats.differences.length,errors:stats.errors.length});
if(stats.lostTargets.length||stats.errors.length||stats.unsafe.length||stats.missing.length||stats.differences.length)process.exitCode=1;
