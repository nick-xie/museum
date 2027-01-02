import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Check, Copy, ImageOff, TextQuote } from "lucide-react"
import type { Artwork } from "../types"
import { hashFor } from "../lib/collection"
import styles from "./Shared.module.css"

export function ArtImage({ work, small = false, full = false, onLoad }: {
  work: Artwork
  small?: boolean
  full?: boolean
  onLoad?: (image: HTMLImageElement) => void
}) {
  const [failed, setFailed] = useState<string>()
  const [loaded, setLoaded] = useState<string>()
  const preview = work.image?.thumb
  const original = work.image?.src

  // Keep the local image visible while the external reproduction loads.
  useEffect(() => {
    if (!full || !preview || !original) return
    const image = new Image()
    image.referrerPolicy = "no-referrer"
    image.onload = () => setLoaded(original)
    image.src = original
    return () => { image.onload = null }
  }, [full, preview, original])

  if (work.category === "Wall text") {
    return <span className={styles.paper} aria-label="Wall text" role="img"><TextQuote size={24} /></span>
  }
  const source = full && loaded === original && failed !== original ? original : preview || original
  if (!source || failed === source) {
    return (
      <span className={styles.fallback} role="img" aria-label={work.title + " — Image unavailable"}>
        <ImageOff size={18} /> <span>Image unavailable</span>
      </span>
    )
  }
  return (
    <img
      src={source}
      alt={small ? "" : [work.title, work.artist].filter(Boolean).join(" by ")}
      draggable={false}
      loading={small ? "lazy" : "eager"}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={onLoad && (event => onLoad(event.currentTarget))}
      onError={() => setFailed(source)}
    />
  )
}

export function CopyLink({ work }: { work: Artwork }) {
  const [copied, setCopied] = useState(false)
  const reset = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(reset.current), [])

  async function copy() {
    const url = new URL(hashFor({ view: "works", work: work.id }), location.href).href
    try {
      await navigator.clipboard.writeText(url)
      window.clearTimeout(reset.current)
      setCopied(true)
      reset.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
      window.prompt("Copy link to " + work.title, url)
    }
  }
  return (
    <>
      <button type="button" className={styles.copy} onClick={copy} aria-label={"Copy link to " + work.title} title="Copy link">
        {copied ? <Check /> : <Copy />}
      </button>
      {copied && <span className={styles.copyMessage} role="status">Link copied</span>}
    </>
  )
}

export function Modal({ children, onClose, label, className }: {
  children: ReactNode
  onClose: () => void
  label: string
  className: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector("button")?.focus({ preventScroll: true })
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} className={className} aria-label={label}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      {children}
    </dialog>
  )
}
