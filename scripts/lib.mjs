import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
export const SITES = ["softify.cl", "freshstockfifo.softify.cl", "eboletas.softify.cl", "bot.softify.cl"];
export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export function walkHtml(d) {
  let out = [];
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) out.push(...walkHtml(p)); else if (f.name.endsWith(".html")) out.push(p);
  }
  return out.sort();
}
export function canonicalFor(host, rel) {
  rel = rel.split(path.sep).join("/");
  if (rel === "index.html") return "https://" + host + "/";
  if (rel.endsWith("/index.html")) return "https://" + host + "/" + rel.slice(0, -"index.html".length);
  return "https://" + host + "/" + rel;
}
