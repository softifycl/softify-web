// Genera sitemap.xml y robots.txt de cada sitio a partir de los .html (canonical = URL pública).
// Uso: node scripts/generate-sitemaps.mjs   (lastmod = fecha del último commit que tocó el archivo)
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { SITES, rootDir, walkHtml, canonicalFor } from "./lib.mjs";
for (const host of SITES) {
  const dir = path.join(rootDir, host);
  const urls = walkHtml(dir).map((f) => {
    const rel = path.relative(dir, f);
    let last = "";
    try { last = execFileSync("git", ["log", "-1", "--format=%cs", "--", path.join(host, rel)], { cwd: rootDir }).toString().trim(); } catch {}
    return { loc: canonicalFor(host, rel), lastmod: last };
  }).sort((a, b) => a.loc.localeCompare(b.loc));
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => "  <url>\n    <loc>" + u.loc + "</loc>\n" + (u.lastmod ? "    <lastmod>" + u.lastmod + "</lastmod>\n" : "") + "  </url>").join("\n") + "\n</urlset>\n";
  fs.writeFileSync(path.join(dir, "sitemap.xml"), xml);
  fs.writeFileSync(path.join(dir, "robots.txt"), "User-agent: *\nAllow: /\n\nSitemap: https://" + host + "/sitemap.xml\n");
  console.log(host, urls.length, "urls");
}
