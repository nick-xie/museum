import { readFileSync } from "node:fs"
import { groups, labels } from "../src/lib/collection.ts"

// Keep suggestions aligned with the actual filters as the collection grows.
const works = JSON.parse(readFileSync("data/artworks.json", "utf8"))
for (const key of ["movement", "themes", "mood", "personalTags", "colors", "category"]) {
  const counts = groups(works, key)
  console.log(labels[key] + " (" + counts.length + ")")
  console.log(counts.map(([value, n]) => value + " (" + n + ")").join(" | ") + "\n")
}
