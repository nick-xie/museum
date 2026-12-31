import { useEffect, useLayoutEffect, useRef } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react"
import type { Artwork } from "../types"
import { ArtImage } from "./Shared"
import styles from "./Timeline.module.css"

type Steps = {
  works: Artwork[]
  current?: string
  onStep: (id: string) => void
}

export function YearRail({ works, current, onStep }: Steps) {
  const active = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const stop = active.current
    const rail = stop?.parentElement
    if (stop && rail) rail.scrollLeft = stop.offsetLeft - (rail.clientWidth - stop.clientWidth) / 2
  }, [current])

  return (
    <nav className={styles.rail} aria-label="Choose a year and artwork">
      {works.map(work => (
        <button key={work.id} id={(current ? "stop-" : "year-") + work.id}
          aria-label={work.year + " · " + work.title}
          title={work.title + " · " + work.artist}
          aria-current={work.id === current ? "step" : undefined}
          ref={work.id === current ? active : undefined}
          onClick={() => onStep(work.id)}>
          <span className={styles.tick} />
          {work.year}
        </button>
      ))}
    </nav>
  )
}

type Props = Steps & {
  onExit: () => void
  onOpen: (id: string) => void
}

export function Timeline({ works, current, onStep, onExit, onOpen }: Props) {
  const index = Math.max(0, works.findIndex(w => w.id === current))
  const work = works[index]
  const prev = works[index - 1]
  const next = works[index + 1]
  const start = useRef<{ x: number; y: number } | null>(null)
  const back = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => { back.current?.focus({ preventScroll: true }) }, [])

  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
        document.querySelector("dialog[open]") || e.target instanceof HTMLInputElement) return
      if (e.key === "Escape") onExit()
      else if (e.key === "ArrowLeft" && prev) onStep(prev.id)
      else if (e.key === "ArrowRight" && next) onStep(next.id)
      else return
      e.preventDefault()
    }
    document.addEventListener("keydown", keydown)
    return () => document.removeEventListener("keydown", keydown)
  }, [next, prev, onExit, onStep])

  return (
    <main className={styles.guide}>
      <div className={styles.bar}>
        <button className={styles.exit} ref={back} onClick={onExit}><ArrowLeft size={19} /> Explore</button>
        <h1>Through time</h1>
        <div className={styles.paging}>
          <button aria-label="Previous stop" disabled={!prev} onClick={() => onStep(prev.id)}><ChevronLeft /></button>
          <span>{work ? index + 1 : 0} / {works.length}</span>
          <button aria-label="Next stop" disabled={!next} onClick={() => onStep(next.id)}><ChevronRight /></button>
        </div>
      </div>
      {work ? <>
        <YearRail works={works} current={work.id} onStep={onStep} />
        <article className={styles.story} aria-live="polite"
          onTouchStart={e => {
            const touch = e.touches[0]
            start.current = { x: touch.clientX, y: touch.clientY }
          }}
          onTouchEnd={e => {
            if (!start.current) return
            const dx = e.changedTouches[0].clientX - start.current.x
            const dy = e.changedTouches[0].clientY - start.current.y
            const target = dx < 0 ? next : prev
            if (target && Math.abs(dx) > Math.max(50, Math.abs(dy))) onStep(target.id)
            start.current = null
          }}>
          {work.image ? (
            <figure>
              <button className={styles.image} id="tour-image" onClick={() => onOpen(work.id)} aria-label={"View " + work.title}>
                <ArtImage work={work} key={work.id} />
              </button>
              <figcaption>
                <a href={work.image.sourceUrl} target="_blank" rel="noreferrer">
                  {work.image.caption && work.image.caption + " · "}{work.image.credit} · {work.image.rights} <ArrowUpRight size={14} />
                </a>
              </figcaption>
            </figure>
          ) : (
            <div className={styles.placard}>
              {work.personalNote && <><span>From my notes</span><p>“{work.personalNote}”</p></>}
              {work.museumUrl ? (
                <a href={work.museumUrl} target="_blank" rel="noreferrer">
                  View artwork at {work.museum || "the museum"} <ArrowUpRight size={16} />
                </a>
              ) : (
                <span>{work.museum || "Image unavailable"}</span>
              )}
            </div>
          )}
          <div className={styles.text}>
            <div className={styles.date}>{work.year}<span>{work.movement?.join(" · ")}</span></div>
            <h2>{work.title}</h2>
            <p className={styles.artist}>{work.artist}</p>
            {work.context && <p className={styles.context}>{work.context}</p>}
            <button className={styles.open} id="tour-work" onClick={() => onOpen(work.id)}>
              Artwork details <ArrowUpRight size={17} />
            </button>
            <button className={styles.next} onClick={() => next ? onStep(next.id) : onExit()}>
              <span>{next ? <><small>Next · {next.year}</small>{next.title}</> : "Back to Explore"}</span>
              <ArrowRight size={22} />
            </button>
          </div>
        </article>
      </> : <p>No dated works in the collection yet.</p>}
    </main>
  )
}
