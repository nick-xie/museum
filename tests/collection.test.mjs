import assert from "node:assert/strict"
import { URL } from "node:url"
import { readFileSync, existsSync } from "node:fs"
import { test } from "node:test"
import { groups, hashFor, matches, readRoute, results, styleTimeline, tourPosition } from "../src/lib/collection.ts"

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

test("old type links resolve to broader groups while techniques remain searchable", () => {
  const records = JSON.parse(readFileSync("data/artworks.json", "utf8"))
  const cases = [
    ["Watercolour", "Painting", "watercolour", "art-0004"],
    ["Print", "Prints & drawings", "etching", "art-0137"],
    ["Poster design", "Prints & drawings", "poster design", "art-0159"],
    ["Drawing", "Prints & drawings", "architectural drawing", "art-0165"],
  ]
  for (const [oldType, category, q, id] of cases) {
    const route = readRoute(hashFor({ view: "works", group: "category", category: oldType, q }))
    assert.equal(route.category, category)
    assert.equal(readRoute(hashFor(route)).category, category)
    assert.ok(results(records, route).some(work => work.id === id))
  }
})

test("public records, image credits, local media and graph endpoints agree", () => {
  const read = file => JSON.parse(readFileSync(file, "utf8"))
  const records = read("data/artworks.json")
  assert.deepEqual(read("public/data/artworks.json"), records)
  const ids = new Set(records.map(work => work.id))
  assert.equal(ids.size, records.length)
  for (const { image } of records) {
    if (!image) continue
    assert.ok(image.credit)
    if (image.src.startsWith("/")) {
      assert.ok(image.sourceUrl && image.rights)
      assert.ok(existsSync("public" + image.src))
    } else {
      assert.equal(new URL(image.src).protocol, "https:")
      assert.ok(image.thumb, "External images need a local preview")
    }
    if (image.thumb) assert.ok(existsSync("public" + image.thumb))
  }
  for (const { source, target } of read("public/data/connections.json")) {
    assert.ok(ids.has(source) && ids.has(target))
  }
})

test("the timeline lists represented styles by starting year, with stable spans and overlaps", () => {
  const list = [
    { ...works[0], movement: ["Baroque", "Baroque", "Renaissance"] },
    { ...works[1], movement: ["Baroque"] },
    { ...works[2], movement: ["Dutch Golden Age", "Baroque"] },
  ]
  const stops = styleTimeline(list)
  assert.deepEqual(stops.map(s => s.name), ["Renaissance", "Baroque", "Dutch Golden Age"])
  assert.equal(stops[1].dates, "c. 1600–1750")
  assert.equal(stops[2].dates, "c. 1600–1700")
  assert.deepEqual(stops[1].works, [list[2], list[0], list[1]])
  assert.deepEqual(stops[0].works, [list[0]])
  assert.deepEqual(styleTimeline(works), [])
})

test("the timeline scales with styles, even when a style has 1,000 works", () => {
  const list = Array.from({length: 1000}, (_, i) => ({...works[0], id: String(i), movement: ["Baroque"]}))
  const stops = styleTimeline(list)
  assert.equal(stops.length, 1)
  assert.equal(stops[0].works.length, list.length)
  assert.equal(stops[0].dates, "c. 1600–1750")
})

test("new styles distinguish collection dates from historical spans and handle missing years", () => {
  const list = works.map(w => ({...w, movement: ["New", w.id]}))
  const stops = styleTimeline(list)
  assert.equal(stops.find(s => s.name === "New").dates, "Collection · 1700–1900")
  assert.equal(stops.find(s => s.name === "a").dates, "Collection · 1900")
  assert.equal(stops.at(-1).dates, "Undated")
  assert.equal(stops[0].period, undefined)
})

test("tour links restore a style and work, including legacy links to an artwork", () => {
  const stops = styleTimeline([
    {...works[0], movement: ["Baroque", "Dutch Golden Age"]},
    {...works[2], movement: ["Baroque"]},
  ])
  const route = {view: "timeline", style: "Dutch Golden Age", work: "a"}
  assert.deepEqual(readRoute(hashFor(route)), route)
  assert.equal(tourPosition(stops, route).index, 1)
  assert.equal(tourPosition(stops, readRoute("#timeline?work=a")).member, 1)
  assert.equal(tourPosition(stops, {...route, work:"missing"}).member, 0)
  assert.equal(tourPosition([], route).stop, undefined)
  assert.equal(hashFor({...route, view:"works"}), "#works?work=a")
})

test("historical spans in the style reference are in chronological order", () => {
  const periods = JSON.parse(readFileSync("data/styles.json", "utf8"))
  for (const [style, {start, end, intro}] of Object.entries(periods)) {
    assert.ok(Number.isInteger(start) && Number.isInteger(end) && start < end && intro.trim(), style)
  }
})

test("the museum uses broad, documented styles and only publishes months of visits", () => {
  const records = JSON.parse(readFileSync("data/artworks.json", "utf8"))
  for (const stop of styleTimeline(records)) {
    assert.ok(stop.period, stop.name)
    assert.ok(stop.works.length >= 4, stop.name)
  }
  for (const key of ["themes", "mood", "personalTags"]) {
    for (const [name, count] of groups(records, key)) {
      assert.ok(count > 1, `Review one-off value in ${key} — ${name}`)
    }
  }
  for (const work of records) {
    if (work.dateSeen) assert.match(work.dateSeen, /^\d{4}(-\d{2})?$/)
    if (work.category === "Wall text") assert.ok(work.placard?.trim())
  }
})

test("wall texts and subject filters survive search and deep links", () => {
  const panel = {
    title: "Exhibition", category: "Wall text", artist: "", placard: "Lumière du soir",
    mood: ["calm"], personalTags: ["evening"], locationSeen: "Bogotá, Colombia",
  }
  const filters = {view:"works", group:"mood", mood:"calm", personalTags:"evening", category:"Wall text"}
  const route = readRoute(hashFor(filters))
  assert.deepEqual(results([...works, panel], { ...route, q:"lumiere" }), [panel])
  assert.deepEqual(results([panel], { ...route, q:"bogota" }), [panel])
  assert.deepEqual(results([panel], { ...route, mood:"tense" }), [])
})
