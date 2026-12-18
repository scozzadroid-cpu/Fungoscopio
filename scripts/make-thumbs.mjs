// Miniature quadrate delle foto dei funghi per il menu delle specie e il pannello della zona:
// dalla foto "insieme" di ogni voce di lib/lookalike-photos.json a public/img/sosia/mini/<slug>.jpg.
// Le foto intere pesano 100–200 kB, le miniature pochi kB: il menu ne mostra una trentina.
//
//   node scripts/make-thumbs.mjs          (rifà solo quelle mancanti o più vecchie della foto)
//   node scripts/make-thumbs.mjs --all

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { ROOT } from "./lib/util.mjs";

const sharp = createRequire(import.meta.url)("sharp");
const SIZE = 88; // 44 px a schermo sui display 2x
const all = process.argv.includes("--all");

const photos = JSON.parse(fs.readFileSync(path.join(ROOT, "lib", "lookalike-photos.json"), "utf8"));
const outDir = path.join(ROOT, "public", "img", "sosia", "mini");
fs.mkdirSync(outDir, { recursive: true });

let made = 0;
for (const [slug, list] of Object.entries(photos)) {
  const photo = list.find((p) => p.view === "insieme") ?? list[0];
  if (!photo) continue;
  const src = path.join(ROOT, "public", photo.src);
  const dest = path.join(outDir, `${slug}.jpg`);
  if (!all && fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(src).mtimeMs) continue;
  await sharp(src).resize(SIZE, SIZE, { fit: "cover", position: sharp.strategy.attention }).jpeg({ quality: 74, mozjpeg: true }).toFile(dest);
  made++;
}
console.log(`${made} miniature in public/img/sosia/mini`);
