import type { Artwork, Connection } from "../types"
import { createGraphSimulation } from "./graphSimulation.ts"
import { createRng } from "./seed.ts"

export type Point = { x: number; y: number; z: number }
export type Edge = { a: number; b: number }
export type Position = { x: number; y: number }
export type View = Position & { zoom: number; yaw: number; pitch: number; roll: number }
export const home: View = { x: 0, y: 0, zoom: 1, yaw: 0, pitch: 0, roll: 0 }

export function prepareGalaxy(works: Artwork[], connections: Connection[], seed: string) {
  const rng = createRng(seed)
  const nodes = works.map(({ id }) => ({
    id, x: rng.float(-700, 700), y: rng.float(-540, 540), z: rng.float(-1, 1),
  }))
  const index = new Map(nodes.map(({ id }, i) => [id, i]))
  const edges: Edge[] = []
  const links = connections.flatMap(({ source, target, score }) => {
    const a = index.get(source)
    const b = index.get(target)
    if (a == null || b == null) return []
    edges.push({ a, b })
    // d3 replaces the endpoints in place. Keep the original records immutable.
    return [{ source, target, score }]
  })
  const simulation = createGraphSimulation(nodes, links, { w: 0, h: 0 }).stop()
  return { nodes, edges, simulation }
}

// Fit the settled layout once. Camera movements only change the projection.
export function fitGalaxy(nodes: Point[], width: number, height: number) {
  const xs = nodes.map(p => p.x)
  const ys = nodes.map(p => p.y)
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)]
  const [minY, maxY] = [Math.min(...ys), Math.max(...ys)]
  const dx = Math.max(1, maxX - minX)
  const dy = Math.max(1, maxY - minY)
  const xFit = Math.max(1, width - 76) / (dx + 104)
  const yFit = Math.max(1, height - 120) / (dy + 104)
  const scale = Math.min(xFit, yFit)
  const sx = Math.min(xFit, scale * 2.15)
  const sy = Math.min(yFit, scale * 2.15)
  const points = nodes.map(p => ({
    x: (p.x - (maxX + minX) / 2) * sx,
    y: (p.y - (maxY + minY) / 2) * sy,
    z: p.z * Math.min(width, height) * .28,
  }))
  return { points, size: Math.min(88, Math.max(15, 112 * scale)), width, height }
}

export function projectGalaxy(fit: ReturnType<typeof fitGalaxy>, view: View) {
  const { width, height } = fit
  const { zoom } = view
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw)
  const cx = Math.cos(view.pitch), sx = Math.sin(view.pitch)
  const cr = Math.cos(view.roll), sr = Math.sin(view.roll)
  const size = Math.min(132, fit.size * zoom)
  return fit.points.map(p => {
    const depth = cy * p.z - sy * p.x
    // Rotate the projected centres so the artwork and labels stay upright.
    const x = cy * p.x + sy * p.z
    const y = cx * p.y - sx * depth
    return {
      x: width / 2 + view.x + (cr * x - sr * y) * zoom,
      y: (height - 44) / 2 + view.y + (sr * x + cr * y) * zoom,
      z: cx * depth + sx * p.y,
      size,
    }
  })
}

// The zoom anchor is relative to the centre of the usable area.
export function zoomAt(view: View, factor: number, x = 0, y = 0): View {
  const zoom = Math.min(10, Math.max(.35, view.zoom * factor))
  const ratio = zoom / view.zoom
  return { ...view, x: x + (view.x - x) * ratio, y: y + (view.y - y) * ratio, zoom }
}

// Both fingers use the same centre-relative coordinates as the wheel anchor.
export function fingerSpan(a: Position, b: Position) {
  const dx = b.x - a.x, dy = b.y - a.y
  return {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    distance: Math.hypot(dx, dy), angle: Math.atan2(dy, dx),
  }
}

type Span = ReturnType<typeof fingerSpan>

export function pinchAt(view: View, from: Span, to: Span): View {
  // A near-zero span has no reliable direction or scale.
  if (from.distance < 8 || to.distance < 8) return view
  const next = zoomAt(view, to.distance / from.distance, from.x, from.y)
  const angle = to.angle - from.angle
  const c = Math.cos(angle), s = Math.sin(angle)
  const dx = next.x - from.x, dy = next.y - from.y
  return {
    ...next, roll: view.roll + angle,
    x: to.x + c * dx - s * dy,
    y: to.y + s * dx + c * dy,
  }
}
