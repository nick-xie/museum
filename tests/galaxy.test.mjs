import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { fitGalaxy, home, prepareGalaxy, projectGalaxy, zoomAt } from "../src/lib/galaxy.ts"

const read = path => JSON.parse(readFileSync(path, "utf8"))
const works = read("data/artworks.json")
const connections = read("public/data/connections.json")

test("the Galaxy image sheet covers every preview once", () => {
  const { columns, images } = read("src/assets/galaxy.json")
  const thumbs = works.flatMap(w => w.image?.thumb ? [w.image.thumb] : [])
  assert.deepEqual(images, thumbs, "Run node scripts/galaxyTiles.js after changing previews")
  assert.ok(columns * columns >= images.length)
  const sheet = readFileSync("src/assets/galaxy.webp")
  assert.equal(sheet.toString("ascii", 8, 12), "WEBP")
})

test("the daily layout keeps the source data and fits the whole collection on reset", () => {
  const original = read("public/data/connections.json")
  const { nodes, edges, simulation } = prepareGalaxy(works, connections, "daily")
  simulation.tick(100)
  assert.deepEqual(connections, original)
  assert.equal(edges.length, connections.length)
  for (const [i, { a, b }] of edges.entries()) {
    assert.equal(nodes[a].id, connections[i].source)
    assert.equal(nodes[b].id, connections[i].target)
  }
  for (const [width, height] of [[390, 724], [1440, 844], [3440, 1344]]) {
    const fit = fitGalaxy(nodes, width, height)
    const initial = projectGalaxy(fit, home)
    assert.equal(initial.length, works.length)
    for (const { x, y, size } of initial) {
      assert.ok(x >= size / 2 && x <= width - size / 2)
      assert.ok(y >= size / 2 && y <= height - size / 2)
    }
    const rotated = projectGalaxy(fit, { ...home, yaw: Math.PI / 2, pitch: .1, zoom: 3 })
    assert.ok(rotated.every(p => Number.isFinite(p.x + p.y + p.z)))
    assert.deepEqual(projectGalaxy(fit, home), initial)
  }
})

test("zoom anchors stay fixed while panning and the camera has bounds", () => {
  const camera = { ...home, x: 20, y: 30 }
  const next = zoomAt(camera, 2, 50, 40)
  assert.deepEqual(next, { ...home, x: -10, y: 20, zoom: 2 })
  assert.deepEqual(zoomAt(next, .5, 50, 40), camera)
  assert.equal(zoomAt(camera, 1000).zoom, 10)
  assert.equal(zoomAt(camera, 0).zoom, .35)
})
