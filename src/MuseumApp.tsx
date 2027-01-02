import { useEffect, useMemo, useState } from "react"
import { FloatingGallery } from "./components/FloatingGallery"
import { ArtworkDetail } from "./components/ArtworkDetail"
import { Header } from "./components/Header"
import { Explore } from "./components/Explore"
import { Works } from "./components/Works"
import { Modal } from "./components/Shared"
import { Timeline } from "./components/Timeline"
import { styleTimeline, results } from "./lib/collection"
import { useMuseumData, type MuseumData } from "./lib/useMuseumData"
import { useNavigation } from "./lib/useNavigation"
import styles from "./MuseumApp.module.css"

const narrow = window.matchMedia("(max-width: 850px)")

function Museum({ data }: { data: MuseumData }) {
  const { route, navigate, openWork, closeWork, leaveTour, from } = useNavigation()
  const [mobile, setMobile] = useState(narrow.matches)
  const seed = useMemo(() => {
    const d = new Date()
    return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`
  }, [])
  const galaxy = route.view === "galaxy"
  const tour = route.view === "timeline"
  const stops = useMemo(() => styleTimeline(data.artworks), [data.artworks])
  const selected = !tour && route.work ? data.byId.get(route.work) : undefined
  const list = results(data.artworks, route)
  const modal = galaxy || mobile

  useEffect(() => {
    const events = new AbortController()
    const { signal } = events
    function resize() {
      // Rotating a phone can cross the drawer breakpoint. Wait to remount
      // the artwork details until the full-screen viewer has been dismissed.
      const viewer = document.getElementById("close-image")?.closest("dialog[open]")
      if (viewer) viewer.addEventListener("close", resize, { once: true, signal })
      else setMobile(narrow.matches)
    }
    narrow.addEventListener("change", resize, { signal })
    return () => events.abort()
  }, [])

  useEffect(() => {
    if (!selected || modal) return
    document.getElementById("row-" + selected.id)?.scrollIntoView({ block: "nearest" })
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector("dialog[open]")) closeWork()
    }
    document.addEventListener("keydown", escape)
    return () => document.removeEventListener("keydown", escape)
  }, [selected, modal, closeWork])

  const groupName = route.group && route[route.group]
  const backLabel = galaxy ? "Galaxy" : from === "timeline" ? "Through time" : from === "explore" ? "Explore" : groupName || (route.notes ? "My notes" : "All works")
  const detail = selected && (
    <ArtworkDetail
      artwork={selected}
      data={data}
      list={list}
      label={backLabel}
      galaxy={galaxy}
      onClose={closeWork}
      onSelect={openWork}
      onBrowse={(group, value) => navigate({ view: "works", group, [group]: value })}
    />
  )

  return (
    <div className={galaxy ? styles.sky : route.view === "works" ? styles.library : undefined}>
      <Header works={data.artworks} list={list} route={route} navigate={navigate} openWork={openWork} />

      <div hidden={route.view !== "explore"}>
        <Explore stops={stops} data={data} navigate={navigate} openWork={openWork} />
      </div>

      {tour && (
        <Timeline stops={stops} route={route} onExit={leaveTour} navigate={navigate} />
      )}

      {route.view === "works" && (
        <main className={styles.collection} data-split={!!selected && !modal}>
          <Works works={data.artworks} list={list} route={route} navigate={navigate} openWork={openWork} />
          {!modal && detail}
        </main>
      )}

      <main className={styles.galaxy} hidden={!galaxy} aria-label="Galaxy">
        <FloatingGallery
          visible={galaxy}
          active={galaxy && !selected}
          artworks={data.artworks}
          connections={data.connections}
          seed={seed}
          onSelect={openWork}
        />
      </main>

      {detail && modal && (
        <Modal className={styles.modal} label={selected.title} onClose={closeWork}>{detail}</Modal>
      )}
    </div>
  )
}

export default function MuseumApp() {
  const { data, error } = useMuseumData()
  if (!data || error) return (
    <main className={styles.center}>
      {error ? <div role="alert"><h2>Museum failed to load</h2><p>{error}</p>
        <button onClick={() => location.reload()}>Try again</button></div> : <p role="status">Loading collection…</p>}
    </main>
  )
  return <Museum data={data} />
}
