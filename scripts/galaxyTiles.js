// Pack square crops of the catalogue previews into one texture for Galaxy.
// Run with ImageMagick 7 after adding or replacing catalogue images.
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"

const works = JSON.parse(readFileSync("data/artworks.json", "utf8"))
const images = works.flatMap(work => work.image?.thumb ? [work.image.thumb] : [])
const columns = Math.ceil(Math.sqrt(images.length))
const size = "128x128"
const files = images.flatMap(path => [
  "(", "public" + path, "-thumbnail", size + "^", "-gravity", "Center", "-extent", size, ")",
])
execFileSync("magick", [
  "montage", ...files, "-tile", columns + "x" + columns, "-geometry", "+0+0",
  "-background", "#16151e", "-strip", "-quality", "80", "src/assets/galaxy.webp",
])
writeFileSync("src/assets/galaxy.json", JSON.stringify({ columns, images }, null, 2) + "\n")
