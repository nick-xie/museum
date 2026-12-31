import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { isDeepStrictEqual } from "node:util"
import { readSheet } from "read-excel-file/node"
import { buildConnections } from "./connections.js"
import { mergeRows } from "./importWorks.js"

const source = "data/artworks.json"

async function main(args) {
  const dryRun = args.includes("--dry-run")
  const options = args.filter(arg => arg !== "--dry-run")
  if (options.length && (options.length !== 2 || options[0] !== "--import" || !/\.xlsx$/i.test(options[1]))) {
    throw new Error("Usage: npm run import:works -- path/to/Works.xlsx [--dry-run]")
  }

  const original = JSON.parse(await readFile(source, "utf8"))
  const works = options.length ? mergeRows(original, await readSheet(options[1])) : original
  const connections = buildConnections(works)
  const added = works.slice(original.length)
  const updated = original.filter((work, i) => !isDeepStrictEqual(work, works[i]))
  for (const work of added) console.log("Added", work.id)
  for (const work of updated) console.log("Updated", work.id)
  console.log(works.length, "works,", added.length, "added,", updated.length, "updated,", connections.length, "connections")
  if (dryRun) return console.log("Dry run. No files changed.")

  await mkdir("public/data", { recursive: true })
  if (added.length || updated.length) {
    // Match the compact lists in the source so individual edits stay easy to review.
    const json = JSON.stringify(works, null, 2).replace(/\[\n(?:\s+"(?:[^"\\]|\\.)*",?\n)+\s*\]/g,
      list => "[" + JSON.parse(list).map(item => JSON.stringify(item)).join(", ") + "]")
    await writeFile(source, json + "\n")
  }
  await copyFile(source, "public/data/artworks.json")
  await writeFile("public/data/connections.json", JSON.stringify(connections, null, 2))
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
