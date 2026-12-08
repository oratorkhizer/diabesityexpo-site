// Premium layer (8 Dec 2026). Run by vercel.json buildCommand.
// Copies the static site into public/ (api/ stays where it is; Vercel builds it in place) and
// links /assets/premium.css last in the <head> of every page. Idempotent.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from "node:fs";
import { join } from "node:path";
const OUT = "public";
const SKIP = new Set(["api", "scripts", "node_modules", "public", ".git", ".github", ".vercel", "package.json", "package-lock.json", "vercel.json", "README.md", "middleware.js"]);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const n of readdirSync(".")) { if (!SKIP.has(n) && !n.startsWith(".")) cpSync(n, join(OUT, n), { recursive: true }); }
const TAG = '<link rel="stylesheet" href="/assets/premium.css?v=2">';
let n = 0;
for (const f of readdirSync(OUT)) {
  if (!f.endsWith(".html")) continue;
  const p = join(OUT, f);
  const h = readFileSync(p, "utf8");
  if (h.includes("/assets/premium.css") || !h.includes("</head>")) continue;
  writeFileSync(p, h.replace("</head>", TAG + "</head>"));
  n++;
}
console.log("premium: linked on " + n + " pages");
