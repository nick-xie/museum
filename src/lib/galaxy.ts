import type { Artwork, Connection } from "../types"
import { createGraphSimulation } from "./graphSimulation.ts"
import { createRng } from "./seed.ts"

export type Point = { x: number; y: number; z: number }
export type Edge = { a: number; b: number }
export type Position = { x: number; y: number }
// The three local axes of the web, expressed in camera coordinates.
export type View = Position & { zoom: number; axes: readonly [Point, Point, Point] }
export const home: View = {
  x: 0, y: 0, zoom: 1,
  axes: [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
}

// Turn towards the drag along the screen plane and through depth. Composing
// these turns keeps each new drag screen-relative, even after a full flip.
export function orbit(view: View, right: number, down: number): View {
  const angle = Math.hypot(right, down)
  if (!angle) return view
  const dx = right / angle, dy = down / angle
  const c = Math.cos(angle), s = Math.sin(angle)
  function turn({ x, y, z }: Point): Point {
    const along = x * dx + y * dy
    const delta = (c - 1) * along + s * z
    return { x: x + dx * delta, y: y + dy * delta, z: c * z - s * along }
  }
  const [xAxis, yAxis, zAxis] = view.axes
  return { ...view, axes: [turn(xAxis), turn(yAxis), turn(zAxis)] }
}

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
  const radius = Math.max(1, ...points.map(p => Math.hypot(p.x, p.y, p.z)))
  return { points, radius, size: Math.min(88, Math.max(15, 112 * scale)), width, height }
}

export function projectGalaxy(fit: ReturnType<typeof fitGalaxy>, view: View) {
  const { width, height, radius } = fit
  const { zoom, axes: [a, b, c] } = view
  return fit.points.map(p => {
    const x = a.x * p.x + b.x * p.y + c.x * p.z
    const y = a.y * p.x + b.y * p.y + c.y * p.z
    const z = a.z * p.x + b.z * p.y + c.z * p.z
    return {
      x: width / 2 + view.x + x * zoom,
      y: (height - 44) / 2 + view.y + y * zoom,
      z,
      // Keep previews upright and make nearer works a little larger.
      size: Math.min(132, fit.size * zoom * (1 + .3 * z / radius)),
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

export function pinchAt(view: View, from: Span, to: Span, radiansPerPixel: number): View {
  // A near-zero span has no reliable direction or scale.
  if (from.distance < 8 || to.distance < 8) return view
  const dx = to.x - from.x, dy = to.y - from.y
  const ux = Math.cos(from.angle), uy = Math.sin(from.angle)
  // With one finger held still, the midpoint moves by half the change in
  // separation. Use that part of the motion for zoom, leaving the rest for orbit.
  const spread = to.distance - from.distance
  const offset = spread ? Math.max(-.5, Math.min(.5, (dx * ux + dy * uy) / spread)) : 0
  const next = zoomAt(view, to.distance / from.distance,
    from.x - ux * offset * from.distance, from.y - uy * offset * from.distance)
  // A twist spins the web around its vertical axis. Sliding both fingers
  // orbits in any direction. Use the shorter turn across the ±π seam.
  const delta = to.angle - from.angle
  const twist = Math.atan2(Math.sin(delta), Math.cos(delta))
  return orbit(next, twist + (dx - ux * offset * spread) * radiansPerPixel,
    (dy - uy * offset * spread) * radiansPerPixel)
}
