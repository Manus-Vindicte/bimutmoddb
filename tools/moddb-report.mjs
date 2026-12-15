import { readFileSync, writeFileSync } from "node:fs";

export function renderReview(template, rows) {
  return template.replace("/*DATA*/[]", () => JSON.stringify(rows).replaceAll("<", "\\u003c"));
}

export function report(root, inventory, currentDetail) {
  const rows = inventory.items.map(({ id, name, summary, author, tags, side, versions }) => {
    const d = currentDetail(inventory, id);
    const tagged = tags.some(t => t.trim().toLowerCase() === "server-specific");
    return { id, name, summary, author, side, versions, tagged, loaded: !!d, text: d?.text ?? "" };
  });
  const count = test => rows.filter(test).length;
  const stats = {
    snapshot: inventory.fetched, total: rows.length, loaded: count(m => m.loaded),
    empty: count(m => m.loaded && !m.text), tagged: count(m => m.tagged),
    serverOnlyInTextUntagged: count(m => !m.tagged && /\bserver\b/i.test(m.text) && !/\bserver\b/i.test(m.name + " " + m.summary)),
    groups: Object.fromEntries(["1.21", "1.22", "unstable"].map(v => [v, count(m => m.versions.includes(v))])),
  };
  const template = readFileSync(new URL("./moddb-review.html", import.meta.url), "utf8");
  writeFileSync(root + "review.html", renderReview(template, rows));
  writeFileSync(root + "stats.json", JSON.stringify(stats, null, 2));
  console.log(stats);
}
