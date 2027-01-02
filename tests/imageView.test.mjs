import assert from "node:assert/strict"
import { test } from "node:test"
import { fitted, transformImage } from "../src/lib/imageView.ts"

const bounds = { width: 1200, height: 900, imageWidth: 1000, imageHeight: 800 }

test("zoom anchors the chosen detail, including when two fingers move together", () => {
  const point = { x: 120, y: 50 }
  const zoomed = transformImage(fitted, bounds, 2, point)
  assert.deepEqual(zoomed, { x: -120, y: -50, zoom: 2 })
  const moved = transformImage(zoomed, bounds, 3, point, { x: 90, y: 120 })
  assert.deepEqual(moved, { x: -270, y: -30, zoom: 3 })
  assert.equal(transformImage(moved, bounds, 1, point), fitted)
})

test("an image shorter than the phone stays centred and cannot pan beyond its edges", () => {
  const phone = { width: 390, height: 844, imageWidth: 390, imageHeight: 285 }
  const centre = { x: 0, y: 0 }
  const edge = { x: 500, y: 500 }
  const right = transformImage(fitted, phone, 2, centre, edge)
  assert.deepEqual(right, { zoom: 2, x: 195, y: 0 })
  assert.deepEqual(transformImage(right, phone, 2, edge, centre), { zoom: 2, x: -195, y: 0 })
  assert.equal(transformImage(right, phone, 0.1, centre), fitted)
  assert.equal(transformImage(right, phone, 8, centre).zoom, 5)
})
