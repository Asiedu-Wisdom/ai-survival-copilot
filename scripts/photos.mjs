// Prepares photos for the site: node scripts/photos.mjs
// Reads every .jpg/.jpeg/.png/.webp in photos-in/ (git-ignored), applies the EXIF rotation, removes
// all metadata (GPS, camera, dates), fits it inside 2000x2000 px and saves it as JPEG quality 80 in
// assets/photos/ under the same name. Then add it to data/photos.ts. Uses sharp, which Next.js installs.
import { readdirSync, mkdirSync, statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const IN = "photos-in";
const OUT = "assets/photos";
mkdirSync(OUT, { recursive: true });

for (const file of readdirSync(IN).filter((f) => /\.(jpe?g|png|webp)$/i.test(f))) {
  const src = join(IN, file);
  const dest = join(OUT, `${parse(file).name.toLowerCase()}.jpg`);
  const before = await sharp(src).metadata();
  const info = await sharp(src)
    .rotate() // apply the EXIF orientation, then drop it with the rest of the metadata
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(dest); // sharp writes no metadata unless asked (no EXIF, GPS, XMP or ICC text)
  const after = await sharp(dest).metadata();
  console.log(
    `${file}: ${before.width}x${before.height}, orientation ${before.orientation ?? "-"}, exif ${before.exif ? before.exif.length + " B" : "none"}` +
      ` -> ${dest}: ${info.width}x${info.height}, ${Math.round(statSync(dest).size / 1024)} KB, exif ${after.exif ? "KEPT" : "none"}, gps ${after.exif ? "?" : "none"}`,
  );
}
