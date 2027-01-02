import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { fingerSpan, fitGalaxy, home, orbit, pinchAt, prepareGalaxy, projectGalaxy, zoomAt } from "../src/lib/galaxy.ts"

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
    const rotated = projectGalaxy(fit, orbit(zoomAt(home, 3), Math.PI / 2, .1))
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

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} should be near ${expected}`)
}

const sensitivity = Math.PI / 360
const fingers = (x, y, spread = 40) => fingerSpan({ x: x - spread, y }, { x: x + spread, y })
const frontBack = fitGalaxy([{ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }], 360, 724)

test("two fingers orbit in screen space, bringing hidden works to the front", () => {
  const start = fingers(0, 0)
  const first = projectGalaxy(frontBack, home)
  assert.ok(first[0].size > first[1].size)
  for (const [dx, dy] of [[180, 0], [0, 180], [108, 144]]) {
    const quarter = pinchAt(home, start, fingers(dx, dy), sensitivity)
    const side = projectGalaxy(frontBack, quarter)
    near(side[0].x - first[0].x, first[0].z * dx / 180)
    near(side[0].y - first[0].y, first[0].z * dy / 180)
    near(side[0].z, 0)
    const half = pinchAt(quarter, start, fingers(dx, dy), sensitivity)
    const back = projectGalaxy(frontBack, half)
    near(back[0].z, first[1].z)
    assert.ok(back[0].size < back[1].size)
  }
})

test("twisting changes depth, and a subsequent vertical drag tilts even after a quarter turn", () => {
  const start = fingers(0, 0)
  const twist = fingerSpan({ x: 0, y: -40 }, { x: 0, y: 40 })
  const turned = pinchAt(home, start, twist, sensitivity)
  const fit = fitGalaxy([{ x: 10, y: 0, z: 0 }, { x: -10, y: 0, z: 0 }], 360, 724)
  const right = projectGalaxy(fit, home)[0]
  const behind = projectGalaxy(fit, turned)[0]
  near(behind.x, 180)
  near(behind.z, 180 - right.x)
  const tilted = pinchAt(turned, start, fingers(0, 180), sensitivity)
  const above = projectGalaxy(fit, tilted)[0]
  near(above.z, 0)
  near(above.y, right.y + behind.z)
})

test("an off-centre pinch stays anchored after an orbit and pan", () => {
  const view = orbit({ ...home, x: 35, y: -42, zoom: 1.5 }, .5, -.2)
  const next = pinchAt(view, fingers(-40, 70), fingers(-40, 70, 80), sensitivity)
  assert.deepEqual(next, zoomAt(view, 2, -40, 70))
  const oneFingerFixed = pinchAt(view, fingers(-40, 70), fingers(0, 70, 80), sensitivity)
  assert.deepEqual(oneFingerFixed, zoomAt(view, 2, -80, 70))
})

test("a pinch and twist across the angle seam zoom and turn together", () => {
  const start = fingerSpan({ x: 50, y: -1 }, { x: -50, y: 1 })
  const end = fingerSpan({ x: 100, y: 2 }, { x: -100, y: -2 })
  const view = pinchAt(home, start, end, sensitivity)
  near(view.zoom, 2)
  near(view.axes[2].x, Math.sin(2 * Math.atan(1 / 50)))
  near(view.axes[2].z, Math.cos(2 * Math.atan(1 / 50)))
})

test("pinch respects the zoom limits and ignores coincident fingers", () => {
  const span = radius => fingerSpan({ x: 60 - radius, y: 10 }, { x: 60 + radius, y: 10 })
  for (const zoom of [.35, 10]) {
    const view = { ...home, zoom }
    assert.deepEqual(pinchAt(view, span(30), span(zoom === 10 ? 90 : 10), sensitivity), view)
  }
  assert.deepEqual(pinchAt(home, span(0), span(60), sensitivity), home)
  assert.deepEqual(pinchAt(home, span(30), span(0), sensitivity), home)
})
