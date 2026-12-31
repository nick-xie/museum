import assert from "node:assert/strict"
import { readFileSync, existsSync } from "node:fs"
import { test } from "node:test"
import { chronology, groups, hashFor, matches, readRoute, results } from "../src/lib/collection.ts"

const works = [
  { id: "a", title: "One", artist: "A", themes: ["sea", "sky", "sea"], year: 1900 },
  { id: "b", title: "Two", artist: "B", museum: "Musée de l'Orangerie", themes: ["sea"], personalNote: "A note" },
  { id: "c", title: "Three", artist: "A", personalNote: " ", year: 1700 },
]

test("groups count each work once per value, even with missing or repeated values", () => {
  assert.deepEqual(groups(works, "themes"), [["sea", 2], ["sky", 1]])
  assert.equal(matches(works, {}).length, 3)
  assert.equal(matches(works, { themes: "sea" }).length, 2)
  assert.deepEqual(matches(works, { themes: "sea", artist: "A" }), [works[0]])
  assert.deepEqual(matches(works, { notes: true }), [works[1]])
})

test("search tolerates accents and punctuation, and respects the active filters", () => {
  assert.deepEqual(matches(works, { q: "musee de l’orangerie" }), [works[1]])
  assert.deepEqual(matches(works, { q: "oNe", artist: "B" }), [])
  assert.deepEqual(matches(works, { q: "ONE" }), [works[0]])
})

test("sorting keeps missing dates last and leaves collection order intact", () => {
  const order = sort => results(works, { view: "works", sort }).map(w => w.id)
  assert.deepEqual(order("oldest"), ["c", "a", "b"])
  assert.deepEqual(order("newest"), ["a", "c", "b"])
  assert.deepEqual(order(), ["a", "b", "c"])
})

test("links restore the view, group, filters, order and work", () => {
  const route = { view: "works", group: "themes", themes: "sea", q: "a #1 & b?", sort: "oldest", notes: true, work: "a" }
  assert.deepEqual(readRoute(hashFor(route)), route)
  assert.deepEqual(readRoute("#galaxy"), { view: "galaxy" })
  assert.deepEqual(readRoute(""), { view: "explore" })
})

test("public records, image credits, local media and graph endpoints agree", () => {
  const read = file => JSON.parse(readFileSync(file, "utf8"))
  const records = read("data/artworks.json")
  assert.deepEqual(read("public/data/artworks.json"), records)
  const ids = new Set(records.map(work => work.id))
  assert.equal(ids.size, records.length)
  for (const { image } of records) {
    if (!image) continue
    assert.ok(image.sourceUrl && image.credit && image.rights)
    assert.ok(existsSync("public" + image.src))
    if (image.thumb) assert.ok(existsSync("public" + image.thumb))
  }
  for (const { source, target } of read("public/data/connections.json")) {
    assert.ok(ids.has(source) && ids.has(target))
  }
})

test("the tour visits dated works by year then title and preserves a stop in the URL", () => {
  const sameYear = { ...works[0], title: "Another", id: "d" }
  assert.deepEqual(chronology([...works, sameYear]), [works[2], sameYear, works[0]])
  assert.deepEqual(chronology([works[1]]), [])
  const route = {view: "timeline", work: "a"}
  assert.deepEqual(readRoute(hashFor(route)), route)
})
