import { useCallback, useEffect, useLayoutEffect, useRef } from "react"
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react"
import { byline, countLabel, tourPosition, type Route, type StyleStop } from "../lib/collection"
import type { Navigate } from "../lib/useNavigation"
import { ArtImage } from "./Shared"
import { StyleChart, StyleRail } from "./StylePicker"
import styles from "./Timeline.module.css"

type Props = {
  stops: StyleStop[]
  route: Route
  onExit: () => void
  navigate: Navigate
}

export function Timeline({ stops, route, onExit, navigate }: Props) {
  const { index, stop, member } = tourPosition(stops, route)
  const work = stop?.works[member]
  const prev = stops[index - 1]
  const next = stops[index + 1]
  const onStep = useCallback((style: string) => {
    navigate({ view: "timeline", style }, { replace: true })
  }, [navigate])
  function showMember(offset: number) {
    navigate({ view: "timeline", style: stop.name, work: stop.works[member + offset].id }, { replace: true })
  }
  function openCatalogue(id?: string) {
    navigate({ view: "works", group: "movement", movement: stop.name, sort: "oldest", work: id })
  }
  const start = useRef<{ x: number; y: number } | null>(null)
  const back = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => { back.current?.focus({ preventScroll: true }) }, [])

  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
        document.querySelector("dialog[open]") || e.target instanceof HTMLInputElement) return
      if (e.key === "Escape") onExit()
      else if (e.key === "ArrowLeft" && prev) onStep(prev.name)
      else if (e.key === "ArrowRight" && next) onStep(next.name)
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
        <div className={styles.title}>
          <h1>Through time</h1>
          {stop && <StyleChart stops={stops} current={stop.name} onStep={onStep} />}
        </div>
        <div className={styles.paging}>
          <button aria-label="Previous style" disabled={!prev} onClick={() => onStep(prev.name)}><ChevronLeft /></button>
          <span>{work ? index + 1 : 0} / {stops.length}</span>
          <button aria-label="Next style" disabled={!next} onClick={() => onStep(next.name)}><ChevronRight /></button>
        </div>
      </div>
      {work ? <>
        <StyleRail stops={stops} current={stop.name} onStep={onStep} />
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
            if (target && Math.abs(dx) > Math.max(50, Math.abs(dy))) onStep(target.name)
            start.current = null
          }}>
          {work.image ? (
            <figure>
              <button className={styles.image} id="tour-image" onClick={() => openCatalogue(work.id)} aria-label={"View " + work.title}>
                <ArtImage work={work} key={work.id} full />
              </button>
              <figcaption>
                <a href={work.image.sourceUrl || work.image.src} target="_blank" rel="noreferrer">
                  {work.image.caption && work.image.caption + " · "}{[work.image.credit, work.image.rights].filter(Boolean).join(" · ")} <ArrowUpRight size={14} />
                </a>
              </figcaption>
            </figure>
          ) : (
            <div className={styles.placard}>
              {work.placard ? (
                <>
                  <span>{work.museum}</span>
                  <p className={styles.excerpt}>{work.placard.split(/(?<=\.)\s/)[0]}</p>
                </>
              ) : work.personalNote && <><span>From my notes</span><p>“{work.personalNote}”</p></>}
              {!work.placard && (work.museumUrl ? (
                <a href={work.museumUrl} target="_blank" rel="noreferrer">
                  View source <ArrowUpRight size={16} />
                </a>
              ) : (
                <span>{work.museum || "Image unavailable"}</span>
              ))}
            </div>
          )}
          <div className={styles.text}>
            <div className={styles.date}>
              <span>{stop.dates}</span>
              <button id="style-works" onClick={() => openCatalogue()}>
                {countLabel(stop.works.length, "work")} <ArrowUpRight size={15} />
              </button>
            </div>
            <h2>{stop.name}</h2>
            {stop.period && <p className={styles.intro}>{stop.period.intro}</p>}
            <div className={styles.workHeading}>
              <div>
                <h3>{work.title}</h3>
                <p className={styles.artist}>{byline(work)}</p>
              </div>
              {stop.works.length > 1 && (
                <div className={styles.paging}>
                  <button aria-label="Previous artwork in this style" disabled={!member} onClick={() => showMember(-1)}><ChevronLeft /></button>
                  <span>{member + 1} / {stop.works.length}</span>
                  <button aria-label="Next artwork in this style" disabled={member === stop.works.length - 1} onClick={() => showMember(1)}><ChevronRight /></button>
                </div>
              )}
            </div>
            {work.context && <p className={styles.context}>{work.context}</p>}
            <button className={styles.open} id="tour-work" onClick={() => openCatalogue(work.id)}>
              {work.category === "Wall text" ? "Read wall text" : "Artwork details"} <ArrowUpRight size={17} />
            </button>
            <button className={styles.next} onClick={() => next ? onStep(next.name) : onExit()}>
              <span>{next ? <><small>Next style · {next.dates}</small>{next.name}</> : "Back to Explore"}</span>
              <ArrowRight size={22} />
            </button>
          </div>
        </article>
      </> : <p>No styles in the collection yet.</p>}
    </main>
  )
}
