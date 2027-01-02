import { useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Maximize2, X } from "lucide-react"
import type { Artwork } from "../types"
import { fitted, transformImage, type Location } from "../lib/imageView"
import { ArtImage, Modal } from "./Shared"
import styles from "./ArtworkImage.module.css"

type Photo = { src: string; alt: string; ratio: number }

export function ArtworkImage({ work }: { work: Artwork }) {
  const [photo, setPhoto] = useState<Photo>()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <>
      <button type="button" ref={trigger} className={styles.trigger} disabled={!photo}
        aria-label={"Enlarge " + work.title} aria-haspopup="dialog"
        onClick={() => { trigger.current?.focus({ preventScroll: true }); setOpen(true) }}>
        <ArtImage work={work} full onLoad={img => setPhoto({
          src: img.currentSrc, alt: img.alt, ratio: img.naturalWidth / img.naturalHeight,
        })} />
        {photo && <span className={styles.expand}><Maximize2 size={17} aria-hidden="true" /></span>}
      </button>
      {open && photo && createPortal(
        <ImageViewer photo={photo} onClose={() => setOpen(false)} />, document.body,
      )}
    </>
  )
}

function ImageViewer({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const image = useRef<HTMLButtonElement>(null)

  // Keep the gesture state local to this dialog. Loading the higher-resolution
  // image swaps the pixels without resetting an in-progress zoom or drag.
  useLayoutEffect(() => {
    const target = image.current!
    const viewer = target.closest("dialog")!
    const pointers = new Map<number, Location>()
    const centre = { x: 0, y: 0 }
    let moved = false
    let view = fitted
    const measure = () => ({
      width: viewer.clientWidth, height: viewer.clientHeight,
      imageWidth: target.offsetWidth, imageHeight: target.offsetHeight,
    })
    let bounds = measure()

    function update(zoom: number, from = centre, to = from) {
      view = transformImage(view, bounds, zoom, from, to)
      target.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`
      if (target.dataset.zoomed !== String(view.zoom > 1)) {
        target.dataset.zoomed = String(view.zoom > 1)
        target.setAttribute("aria-label", view.zoom > 1 ? "Fit image to screen" : "Zoom in")
      }
    }
    const resize = new ResizeObserver(() => {
      const next = measure()
      const resized = bounds.width !== next.width || bounds.height !== next.height
      bounds = next
      update(resized ? 1 : view.zoom)
    })
    resize.observe(viewer)
    resize.observe(target)

    function position(e: MouseEvent) {
      return { x: e.clientX - bounds.width / 2, y: e.clientY - bounds.height / 2 }
    }
    function span() {
      const [a, b] = pointers.values()
      return {
        x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
        length: Math.hypot(b.x - a.x, b.y - a.y),
      }
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || pointers.size >= 2) return
      moved = pointers.size > 0
      target.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, position(e))
    }
    function move(e: PointerEvent) {
      const start = pointers.get(e.pointerId)
      if (!start) return
      const next = position(e)
      if (!moved && Math.hypot(next.x - start.x, next.y - start.y) < 5) return
      moved = true
      const before = pointers.size === 2 ? span() : null
      pointers.set(e.pointerId, next)
      if (before) {
        const after = span()
        if (before.length > 4) update(view.zoom * after.length / before.length, before, after)
      } else if (view.zoom > 1) update(view.zoom, start, next)
    }
    function up(e: PointerEvent) {
      pointers.delete(e.pointerId)
    }
    function click(e: MouseEvent) {
      if (moved && e.detail) return
      update(view.zoom > 1 ? 1 : 2.3, e.detail ? position(e) : centre)
    }
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode ? 16 : 1)
      update(view.zoom * Math.exp(-.003 * Math.max(-200, Math.min(delta, 200))), position(e))
    }
    function key(e: KeyboardEvent) {
      // The artwork drawer underneath also listens for arrow keys.
      e.stopPropagation()
      if (e.key === "=" || e.key === "+") update(view.zoom * 1.4)
      else if (e.key === "-") update(view.zoom / 1.4)
      else if (e.key === "0") update(1)
      else if (e.key.startsWith("Arrow")) {
        const x = Number(e.key === "ArrowLeft") - Number(e.key === "ArrowRight")
        const y = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown")
        update(view.zoom, centre, { x: x * 60, y: y * 60 })
      } else return
      e.preventDefault()
    }

    const events = new AbortController()
    const options = { signal: events.signal }
    target.addEventListener("pointerdown", down, options)
    target.addEventListener("pointermove", move, options)
    target.addEventListener("pointerup", up, options)
    target.addEventListener("pointercancel", up, options)
    target.addEventListener("lostpointercapture", up, options)
    target.addEventListener("click", click, options)
    target.addEventListener("wheel", wheel, { ...options, passive: false })
    viewer.addEventListener("keydown", key, options)
    return () => {
      events.abort()
      resize.disconnect()
    }
  }, [])

  return (
    <Modal className={styles.viewer} label={photo.alt} onClose={onClose}>
      <button type="button" id="close-image" className={styles.close} aria-label="Close image" onClick={onClose}>
        <X size={22} strokeWidth={1.55} aria-hidden="true" />
      </button>
      <button type="button" ref={image} className={styles.photo} aria-label="Zoom in"
        style={{ aspectRatio: photo.ratio, width: `min(var(--room-x), var(--room-y) * ${photo.ratio})` }}>
        <img src={photo.src} alt={photo.alt} referrerPolicy="no-referrer" draggable={false} />
      </button>
    </Modal>
  )
}
