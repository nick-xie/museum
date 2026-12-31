import { useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChartNoAxesGantt, ChevronLeft, ChevronRight, X } from "lucide-react"
import { countLabel, type StyleStop } from "../lib/collection"
import { Modal } from "./Shared"
import styles from "./StylePicker.module.css"

type Picker = {
  stops: StyleStop[]
  current?: string
  onStep: (style: string) => void
}

export function StyleRail({ stops, current, onStep }: Picker) {
  const rail = useRef<HTMLDivElement>(null)
  const [earlier, setEarlier] = useState(false)
  const [later, setLater] = useState(false)

  function checkEdges() {
    const node = rail.current!
    setEarlier(node.scrollLeft > 1)
    setLater(node.scrollWidth - node.clientWidth - node.scrollLeft > 1)
  }

  useLayoutEffect(() => {
    const node = rail.current!
    const observer = new ResizeObserver(() => {
      if (!node.clientWidth) return
      const stop = node.querySelector<HTMLButtonElement>('[aria-current="step"]')
      if (stop) node.scrollLeft = stop.offsetLeft - (node.clientWidth - stop.clientWidth) / 2
      checkEdges()
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [current])

  function scroll(direction: number) {
    const node = rail.current!
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    node.scrollBy({ left: direction * node.clientWidth, behavior: reduce ? "instant" : "smooth" })
  }

  return (
    <nav className={styles.slider} aria-label="Styles in historical order">
      <button aria-label="Earlier styles" disabled={!earlier} onClick={() => scroll(-1)}><ChevronLeft /></button>
      <div ref={rail} className={styles.rail} onScroll={checkEdges}>
        {stops.map(({ name, dates, works }, i) => (
          <button key={name} id={(current ? "tour-style-" : "style-") + i}
            aria-current={name === current ? "step" : undefined}
            aria-label={[name, dates, countLabel(works.length, "work")].join(", ")}
            onClick={() => onStep(name)}>
            <span className={styles.tick} />
            <span className={styles.name}>{name}</span>
            <span className={styles.dates}>{dates}</span>
          </button>
        ))}
      </div>
      <button aria-label="Later styles" disabled={!later} onClick={() => scroll(1)}><ChevronRight /></button>
    </nav>
  )
}

export function StyleChart({ stops, current, onStep }: Picker) {
  const [open, setOpen] = useState(false)
  const periods = stops.flatMap(s => s.period ? [s.period] : [])
  const first = Math.floor(Math.min(...periods.map(p => p.start)) / 100) * 100
  const last = Math.ceil(Math.max(...periods.map(p => p.end)) / 100) * 100
  const percent = (amount: number) => (100 * amount / (last - first)) + "%"
  const ticks = periods.length ? Array.from({ length: (last - first) / 100 + 1 }, (_, i) => first + i * 100) : []

  return (
    <>
      <button className={styles.launch} id={current ? "tour-chart" : "style-chart"}
        aria-haspopup="dialog" aria-label={current ? "Compare style dates" : `All ${countLabel(stops.length, "style")} · Compare dates`}
        title="Compare style dates" onClick={() => setOpen(true)}>
        <ChartNoAxesGantt size={19} />
        {!current && <span>All {countLabel(stops.length, "style")}</span>}
      </button>
      {open && createPortal(
        <Modal className={styles.dialog} label="Styles through time" onClose={() => setOpen(false)}>
          <div className={styles.chart}>
            <header>
              <h2>Styles through time</h2>
              <button aria-label="Close timeline" onClick={() => setOpen(false)}><X size={21} /></button>
            </header>
            <p>The bars show roughly when each style was most active. Select a style to explore its works.</p>
            <div className={styles.table}>
              <div className={styles.axis} aria-hidden="true">
                {ticks.map(year => <span key={year}>{year}</span>)}
              </div>
              {stops.map(({ name, dates, period, works }) => (
                <button key={name} aria-current={name === current ? "step" : undefined}
                  className={styles.row} onClick={() => { setOpen(false); onStep(name) }}>
                  <span>{name}<small>{dates}</small></span>
                  <span className={styles.track} aria-hidden="true">
                    {period && <span style={{ left: percent(period.start - first), width: percent(period.end - period.start) }} />}
                  </span>
                  <span>{countLabel(works.length, "work")}</span>
                </button>
              ))}
            </div>
          </div>
        </Modal>, document.body
      )}
    </>
  )
}
