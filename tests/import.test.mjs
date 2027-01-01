import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { mergeRows } from "../scripts/importWorks.js"
import { buildConnections } from "../scripts/connections.js"

const header = ["ID", "Title", "Artist", "Year", "Date seen", "Style", "Personal note", "Themes", "Museum URL"]
const source = [
  { id: "a", title: "Old", artist: "One", personalNote: "My note", themes: ["light"], image: { credit: "Museum" } },
  { id: "b", title: "Second", artist: "Two", themes: ["light", "sea"] },
]

test("an import edits and adds by ID while retaining omitted works, notes, dates and media", () => {
  const rows = [
    ["Works"], [], header,
    ["a", "New", "One", 1900, "2024-05", "Style A | Style B", null, "land"],
    ["c", "Third", "Three", null, new Date("2024-02-29"), null, null, "sea | sea | land"],
  ]
  const merged = mergeRows(source, rows)
  assert.equal(merged.length, 3)
  assert.deepEqual(merged[0], { ...source[0], title: "New", year: 1900, dateSeen: "2024-05",
    movement: ["Style A", "Style B"], themes: ["land"] })
  assert.equal(source[0].title, "Old")
  assert.deepEqual(merged[1], source[1])
  assert.deepEqual(merged[2].themes, ["sea", "land"])
  assert.equal(merged[2].dateSeen, "2024-02")
  assert.equal(mergeRows([], [header, ["c", "Third", "Three", null, "2024-02-29"]])[0].dateSeen, "2024-02")
  assert.deepEqual(mergeRows(merged, rows), merged)
  assert.deepEqual(buildConnections(merged), [
    {source: "a", target: "c", score: 3, reasons: ["land"]},
    {source: "b", target: "c", score: 3, reasons: ["sea"]},
  ])
  assert.deepEqual(buildConnections(source), [{source: "a", target: "b", score: 3, reasons: ["light"]}])
})

test("columns can be rearranged and only explicit clears remove a field", () => {
  const [work] = mergeRows(source, [
    ["Title", "ID", "Artist", "Personal note"], ["Old", "a", "One", "[clear]"],
  ])
  assert.ok(!("personalNote" in work))
  assert.deepEqual(work.themes, ["light"])
})

test("malformed sheets are rejected before writing", () => {
  const row = ["a", "One", "Two"]
  assert.throws(() => mergeRows(source, [header, row, row]), /Duplicate ID/)
  assert.throws(() => mergeRows(source, [[...header, "Style"], row]), /Duplicate column/)
  assert.throws(() => mergeRows(source, [[...header, "Styles"], row]), /Unknown column/)
  assert.throws(() => mergeRows(source, [header, ["a", "One"]]), /Artist is required/)
  assert.throws(() => mergeRows(source, [header, [...row, "ca. 1700"]]), /creation year/)
  assert.throws(() => mergeRows(source, [header, [...row, null, "2023-02-29"]]), /valid YYYY/)
  assert.throws(() => mergeRows(source, [header, [...row, null, null, null, null, null, "file:///a"]]), /museum link/)
})

test("matching normalizes tags and counts each shade group once in either direction", () => {
  const a = { id: "a", themes: ["Sea", "sea"], colors: ["blue", "navy"] }
  const b = { id: "b", themes: ["sea"], colors: ["azure"] }
  for (const order of [[a, b], [b, a]]) {
    const [match] = buildConnections(order)
    assert.equal(match.score, 4)
    assert.deepEqual(match.reasons, ["sea", "blue"])
  }
  assert.deepEqual(buildConnections([{artist:"Unknown"}, {artist:"Unknown"}]), [])
})

test("published connections agree with the whole collection", () => {
  const json = path => JSON.parse(readFileSync(path, "utf8"))
  assert.deepEqual(buildConnections(json("data/artworks.json")), json("public/data/connections.json"))
})

test("the example workbook imports through the actual Excel reader", async () => {
  const {readSheet} = await import("read-excel-file/node")
  const rows = await readSheet("examples/Museum-Collection.xlsx")
  const works = mergeRows([], rows)
  assert.equal(works.length, 12)
  assert.equal(works[0].dateSeen, "2024-05")
  assert.equal(works[0].year, 1889)
  assert.deepEqual(works.find(w => w.id === "the-kiss").movement, ["Symbolism", "Vienna Secession"])
  assert.equal(buildConnections(works).length, 36)
})

test("a popular style keeps a bounded graph with connections for every member", () => {
  const works = Array.from({length:60}, (_, i) => ({
    id: String(i), movement:["Realism"], themes:["city life"], artist:String(Math.floor(i / 2)),
  }))
  const edges = buildConnections(works)
  assert.deepEqual(buildConnections([...works].reverse()), edges)
  assert.ok(edges.length <= works.length * 4)
  for (let i = 0; i < works.length; i += 2) {
    assert.ok(edges.some(e => e.source === String(i) && e.target === String(i + 1)))
  }
})
