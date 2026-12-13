// Chequeos estáticos del sitio (sin dependencias): SEO técnico, enlaces/recursos internos, JSON-LD y sitemap.
// Uso: node scripts/check-site.mjs   (sale con código 1 si hay errores)
import fs from "node:fs"; import path from "node:path";
import { SITES, rootDir, walkHtml, canonicalFor } from "./lib.mjs";
const errors = [], warns = [];
const err = (f, m) => errors.push(f + ": " + m);
const warn = (f, m) => warns.push(f + ": " + m);
for (const host of SITES) {
  const dir = path.join(rootDir, host);
  const pages = walkHtml(dir);
  const sm = fs.existsSync(path.join(dir, "sitemap.xml")) ? fs.readFileSync(path.join(dir, "sitemap.xml"), "utf8") : null;
  if (!sm) err(host, "falta sitemap.xml");
  const robots = fs.existsSync(path.join(dir, "robots.txt")) ? fs.readFileSync(path.join(dir, "robots.txt"), "utf8") : "";
  if (!robots.includes("Sitemap: https://" + host + "/sitemap.xml")) err(host, "robots.txt sin Sitemap");
  for (const f of ["favicon.png", "apple-touch-icon.png", "og-image.png"]) if (!fs.existsSync(path.join(dir, f))) err(host, "falta " + f);
  for (const file of pages) {
    const rel = path.relative(dir, file); const id = host + "/" + rel; const html = fs.readFileSync(file, "utf8");
    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
    if (!title) err(id, "sin <title>"); else if (title.length > 90) warn(id, "title largo (" + title.length + ")");
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    if (!desc) err(id, "sin meta description"); else if (desc.length > 320) warn(id, "description larga (" + desc.length + ")");
    const canon = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
    if (!canon) err(id, "sin canonical"); else if (canon !== canonicalFor(host, rel)) err(id, "canonical " + canon + " != " + canonicalFor(host, rel));
    for (const p of ["og:title", "og:description", "og:url", "og:image"]) if (!html.includes('property="' + p + '"')) err(id, "falta " + p);
    if (!/name="twitter:card"/.test(html)) err(id, "falta twitter:card");
    if (!/<html lang="/.test(html)) err(id, "sin lang en <html>");
    if ((html.match(/<h1[\s>]/g) || []).length !== 1) warn(id, "debería haber exactamente un <h1>");
    if (!/name="viewport"/.test(html)) err(id, "sin viewport");
    if (sm && !sm.includes("<loc>" + canonicalFor(host, rel) + "</loc>")) err(id, "no está en sitemap.xml");
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try { JSON.parse(m[1]); } catch (e) { err(id, "JSON-LD inválido: " + e.message); }
    }
    for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt="/.test(m[0])) err(id, "img sin alt: " + m[0].slice(0, 80));
    for (const m of html.matchAll(/\b(?:href|src)="([^"#?]+)(?:[#?][^"]*)?"/g)) {
      const u = m[1];
      if (/^(https?:|mailto:|tel:|data:|javascript:|\/\/)/.test(u)) {
        const mm = u.match(/^https:\/\/(softify\.cl|[a-z]+\.softify\.cl)(\/[^"]*)?$/);
        if (mm && SITES.includes(mm[1])) { // enlace absoluto entre sitios propios: debe existir
          let p = mm[2] || "/"; if (p.endsWith("/")) p += "index.html";
          if (!fs.existsSync(path.join(rootDir, mm[1], p))) err(id, "enlace interno roto: " + u);
        }
        continue;
      }
      const target = u.startsWith("/") ? path.join(dir, u) : path.join(path.dirname(file), u);
      let t = target; if (fs.existsSync(t) && fs.statSync(t).isDirectory()) t = path.join(t, "index.html");
      if (!fs.existsSync(t)) err(id, "enlace/recurso roto: " + u);
    }
  }
}
for (const w of warns) console.warn("WARN  " + w);
for (const e of errors) console.error("ERROR " + e);
console.log(errors.length ? errors.length + " errores" : "OK", "(" + warns.length + " avisos)");
process.exit(errors.length ? 1 : 0);
