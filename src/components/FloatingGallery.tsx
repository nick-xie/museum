import { useEffect, useRef, useState, type CSSProperties } from "react"
import { ImageOff, TextQuote } from "lucide-react"
import type { Artwork, Connection } from "../types"
import {
  fingerSpan, fitGalaxy, home, orbit, pinchAt, prepareGalaxy, projectGalaxy, zoomAt,
  type Edge, type Point, type Position,
} from "../lib/galaxy"
import atlas from "../assets/galaxy.webp"
import { columns, images } from "../assets/galaxy.json"
import styles from "./FloatingGallery.module.css"

type Props = {
  active: boolean
  visible: boolean
  artworks: Artwork[]
  connections: Connection[]
  seed: string
  onSelect: (id: string) => void
}

type Layout = { nodes: Point[]; edges: Edge[] }

const tiles = new Map(images.map((path, index) => {
  const step = 100 / Math.max(1, columns - 1)
  return [path, {
    backgroundImage: 'url("' + atlas + '")',
    backgroundSize: columns * 100 + "%",
    backgroundPosition: (index % columns) * step + "% " + Math.floor(index / columns) * step + "%",
  } satisfies CSSProperties]
}))

// All connections share one backing store. Draw the highlighted paths last.
function drawLinks(ctx: CanvasRenderingContext2D, points: Point[], edges: Edge[], selected: number) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  for (const highlight of [false, true]) {
    if (highlight && selected < 0) break
    ctx.beginPath()
    for (const { a, b } of edges) {
      if ((a === selected || b === selected) !== highlight) continue
      ctx.moveTo(points[a].x, points[a].y)
      ctx.lineTo(points[b].x, points[b].y)
    }
    ctx.lineWidth = highlight ? 1.8 : 1
    ctx.strokeStyle = highlight ? "#dabaff" : selected < 0 ? "#cbabff37" : "#cbabff16"
    ctx.stroke()
  }
}

export function FloatingGallery({ active, visible, artworks, connections, seed, onSelect }: Props) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const thumbnails = useRef<HTMLDivElement>(null)
  const caption = useRef<HTMLDivElement>(null)
  const camera = useRef(home)
  const [layout, setLayout] = useState<Layout>()

  // The collection and daily seed are fixed for this page. Yield between small
  // batches, then keep only the settled coordinates across visits and resizes.
  useEffect(() => {
    if (!active || layout) return
    const { nodes, edges, simulation } = prepareGalaxy(artworks, connections, seed)
    let remaining = 100
    function settle() {
      const deadline = performance.now() + 7
      do {
        simulation.tick()
        remaining--
      } while (remaining > 0 && performance.now() < deadline)
      if (remaining) frame = requestAnimationFrame(settle)
      else setLayout({ nodes, edges })
    }
    let frame = requestAnimationFrame(settle)
    return () => cancelAnimationFrame(frame)
  }, [active, layout, artworks, connections, seed])

  useEffect(() => {
    const root = stage.current
    const layer = thumbnails.current
    const ctx = canvas.current?.getContext("2d")
    const label = caption.current
    if (!active || !layout || !root || !ctx || !label || !layer) return
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-node]"))
    const { nodes, edges } = layout
    let fit: ReturnType<typeof fitGalaxy>
    let points: ReturnType<typeof projectGalaxy> = []
    let frame = 0
    let moved = true
    let previous: typeof home | undefined
    let hovered = -1
    const pointers = new Map<number, Position>()
    let center: Position
    let drag: { origin: Position; orbit: boolean; start: typeof home } | undefined
    let pinch: ReturnType<typeof fingerSpan> | undefined
    let dragged = false

    // Sample both fingers together once per frame, even when their events interleave.
    function applyPinch() {
      if (!pinch) return
      const [a, b] = pointers.values()
      const next = fingerSpan(a, b)
      // About half a turn across a phone. Keep tablet gestures within reach.
      const sensitivity = Math.PI / Math.min(540, Math.max(320, fit.width))
      camera.current = pinchAt(camera.current, pinch, next, sensitivity)
      pinch = next
    }

    function paint() {
      frame = 0
      if (!fit || !ctx || !label || !root || !layer) return
      if (moved) {
        applyPinch()
        const view = camera.current
        points = projectGalaxy(fit, view)
        // A pan only moves the parent. Leave all thumbnail transforms alone.
        const reposition = !previous || previous.axes !== view.axes || previous.zoom !== view.zoom
        layer.style.transform = `translate(${view.x}px, ${view.y}px)`
        for (let i = 0; i < points.length; i++) {
          const { x, y, z, size } = points[i]
          const button = buttons[i]
          const outside = x < -size || x > fit.width + size || y < -size || y > fit.height + size
          if (outside !== (button.tabIndex === -1)) button.tabIndex = outside ? -1 : 0
          if (!reposition) continue
          button.style.transform = `translate(${x - view.x - 48}px, ${y - view.y - 48}px) scale(${size / 96})`
          button.style.zIndex = String(Math.round(2000 + z))
        }
        const showLabels = String(fit.size * view.zoom >= 70)
        if (root.dataset.labels !== showLabels) root.dataset.labels = showLabels
        previous = view
        moved = false
      }
      drawLinks(ctx, points, edges, hovered)
      const point = points[hovered]
      label.hidden = !point
      if (point) {
        const item = artworks[hovered]
        label.textContent = item.title + " · " + (item.artist || item.category || "")
        const half = Math.min(fit.width / 2, 162)
        label.style.left = Math.max(half, Math.min(fit.width - half, point.x)) + "px"
        const above = point.y > fit.height / 2
        label.style.top = point.y + (above ? -1 : 1) * (point.size / 2 + 12) + "px"
        label.style.transform = above ? "translate(-50%, -100%)" : "translateX(-50%)"
      }
    }
    function redraw(cameraChanged = true) {
      moved ||= cameraChanged
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function resize() {
      if (!root || !ctx) return
      const w = root.clientWidth, h = root.clientHeight
      if (!w || !h) return
      fit = fitGalaxy(nodes, w, h)
      previous = undefined
      // Bound canvas memory on high-DPI displays and very large monitors.
      const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3500000 / (w * h)))
      ctx.canvas.width = Math.round(w * ratio)
      ctx.canvas.height = Math.round(h * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      redraw()
    }
    function highlight(target: EventTarget | null) {
      const node = target instanceof Element ? target.closest<HTMLElement>("[data-node]") : null
      const next = node ? Number(node.dataset.index) : -1
      if (next === hovered) return
      hovered = next
      redraw(false)
    }
    function hover(e: PointerEvent | FocusEvent) {
      if (!pointers.size) highlight(e.target)
    }
    function clear() { highlight(null) }
    function stageCenter() {
      const rect = root!.getBoundingClientRect()
      return { x: rect.left + fit.width / 2, y: rect.top + (fit.height - 44) / 2 }
    }
    function wheel(e: WheelEvent) {
      if (!fit) return
      e.preventDefault()
      const anchor = stageCenter()
      const amount = e.deltaY * (e.deltaMode ? 16 : 1)
      camera.current = zoomAt(camera.current, Math.exp(-Math.max(-200, Math.min(200, amount)) * .002),
        e.clientX - anchor.x, e.clientY - anchor.y)
      redraw()
    }
    function position(e: PointerEvent) {
      return { x: e.clientX - center.x, y: e.clientY - center.y }
    }
    function captureDrag() {
      // Capture on the stage so finishing a gesture cannot open a thumbnail.
      for (const id of pointers.keys()) root!.setPointerCapture(id)
      clear()
      dragged = true
    }
    function down(e: PointerEvent) {
      if (!fit || e.button !== 0 || !(e.target instanceof Element) || e.target.closest("[data-controls]")) return
      if (pointers.size >= 2 || (pointers.size && (e.isPrimary || e.pointerType !== "touch"))) return
      if (!pointers.size) center = stageCenter()
      const origin = position(e)
      pointers.set(e.pointerId, origin)
      if (pointers.size === 2) {
        const [a, b] = pointers.values()
        pinch = fingerSpan(a, b)
        drag = undefined
        captureDrag()
      } else {
        dragged = false
        drag = { origin, start: camera.current, orbit: e.shiftKey }
        const target = e.target.closest("[data-node]") || root!
        target.setPointerCapture(e.pointerId)
      }
    }
    function move(e: PointerEvent) {
      if (!pointers.has(e.pointerId)) return
      const point = position(e)
      pointers.set(e.pointerId, point)
      if (!drag) return redraw()
      const dx = point.x - drag.origin.x, dy = point.y - drag.origin.y
      if (!dragged) {
        if (Math.hypot(dx, dy) < 6) return
        captureDrag()
      }
      const v = drag.start
      camera.current = drag.orbit
        ? orbit(v, dx * .007, dy * .004)
        : { ...v, x: v.x + dx, y: v.y + dy }
      redraw()
    }
    function up(e: PointerEvent) {
      if (!pointers.has(e.pointerId)) return
      // Moving capture from a thumbnail to the stage also sends a loss event.
      if (e.type === "lostpointercapture" && root!.hasPointerCapture(e.pointerId)) return
      applyPinch()
      pinch = undefined
      pointers.delete(e.pointerId)
      // Either finger can lift first. Start a fresh pan at the remaining finger.
      const [origin] = pointers.values()
      drag = origin ? { origin, start: camera.current, orbit: false } : undefined
    }
    function click(e: MouseEvent) {
      if (dragged && e.detail > 0 && e.target instanceof Element && e.target.closest("[data-node]")) {
        e.stopPropagation()
        return
      }
      const action = e.target instanceof HTMLElement ? e.target.dataset.action : null
      if (action) adjust(action)
    }
    function adjust(action: string) {
      const v = camera.current
      camera.current = action === "reset" ? home : zoomAt(v, action === "in" ? 1.4 : 1 / 1.4)
      clear()
      redraw()
    }
    function keyboard(e: KeyboardEvent) {
      const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")
      const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")
      if (dx || dy) {
        const v = camera.current
        camera.current = e.shiftKey
          ? orbit(v, dx * .17, dy * .07)
          : { ...v, x: v.x + dx * 40, y: v.y + dy * 40 }
        redraw()
      } else if (e.key === "Home") adjust("reset")
      else if (e.key === "+" || e.key === "=" || e.key === "-") adjust(e.key === "-" ? "out" : "in")
      else return
      e.preventDefault()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(root)
    const events = new AbortController()
    const options = { signal: events.signal }
    root.addEventListener("wheel", wheel, { ...options, passive: false })
    root.addEventListener("pointerdown", down, options)
    root.addEventListener("pointermove", move, options)
    root.addEventListener("pointerup", up, options)
    root.addEventListener("pointercancel", up, options)
    root.addEventListener("lostpointercapture", up, options)
    root.addEventListener("pointerover", hover, options)
    root.addEventListener("pointerleave", clear, options)
    root.addEventListener("click", click, options)
    root.addEventListener("keydown", keyboard, options)
    root.addEventListener("focusin", hover, options)
    root.addEventListener("focusout", clear, options)
    return () => {
      events.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [active, layout, artworks])

  if (!visible) return null
  if (!layout) return <div className={styles.loading} role="status">Arranging the collection…</div>
  return (
    <div ref={stage} className={styles.stage}>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={thumbnails} className={styles.nodes}>
        {artworks.map((item, i) => {
          const tile = item.image?.thumb && tiles.get(item.image.thumb)
          const text = item.category === "Wall text"
          return (
            <button key={item.id} type="button" id={"node-" + item.id} data-node="true"
              data-index={i} data-artwork-id={item.id} className={styles.node}
              aria-label={[item.title, item.artist || item.category].filter(Boolean).join(" · ")}
              onClick={() => onSelect(item.id)}>
              <span className={styles.thumb} style={tile || undefined}>
                {!tile && (text ? <TextQuote size={44} /> : item.image?.thumb ?
                  <img alt="" src={item.image.thumb} draggable={false} /> : <ImageOff size={40} />)}
              </span>
              <span className={styles.title}>{item.title}</span>
            </button>
          )
        })}
      </div>
      <div ref={caption} className={styles.caption} aria-hidden="true" hidden />
      <div className={styles.hint} data-controls="">
        <span className={styles.mouseHint}>Drag to pan · Shift+drag to orbit · Scroll to zoom</span>
        <span className={styles.touchHint}>Drag 2 fingers to orbit<br />Pinch to zoom</span>
        <button data-action="out" aria-label="Zoom out">−</button>
        <button data-action="in" aria-label="Zoom in">+</button>
        <button data-action="reset">Reset<span className={styles.resetSuffix}> View</span></button>
      </div>
    </div>
  )
}
