/**
 * After `vite build`, copy dist/index.html to dist/verify-student/index.html
 * so https://.../campus_verification_panel/verify-student?id= works on Apache
 * without relying on mod_rewrite for that path (physical file = no 404).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, "..", "dist");
const indexHtml = path.join(dist, "index.html");
const outDir = path.join(dist, "verify-student");
const outFile = path.join(outDir, "index.html");

if (!fs.existsSync(indexHtml)) {
  console.error("copy-spa-fallback: dist/index.html missing — run vite build first.");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
fs.copyFileSync(indexHtml, outFile);
console.log("copy-spa-fallback: wrote", path.relative(dist, outFile));
