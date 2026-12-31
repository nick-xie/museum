import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Check, Copy, ImageOff } from "lucide-react"
import type { Artwork } from "../types"
import { hashFor } from "../lib/collection"
import styles from "./Shared.module.css"

export function ArtImage({ work, small = false }: { work: Artwork; small?: boolean }) {
  const [failed, setFailed] = useState<string>()
  const source = small && work.image?.thumb ? work.image.thumb : work.image?.src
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
      onError={() => setFailed(source)}
    />
  )
}

export function CopyLink({ work }: { work: Artwork }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    const url = new URL(hashFor({ view: "works", work: work.id }), location.href).href
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt("Copy link to " + work.title, url)
    }
  }
  return (
    <button className={styles.copy} onClick={copy} aria-label={"Copy link to " + work.title} title="Copy link">
      {copied ? <Check /> : <Copy />}
      {copied && <span role="status">Copied</span>}
    </button>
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
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      {children}
    </dialog>
  )
}
