import { useRef, useState } from "react"
import { ArrowRight, ChevronLeft, ChevronRight, Feather, X } from "lucide-react"
import type { MuseumData } from "../lib/useMuseumData"
import { browse, countLabel, facets, groups, labels } from "../lib/collection"
import type { Navigate } from "../lib/useNavigation"
import { ArtImage, CopyLink, Modal } from "./Shared"
import styles from "./Explore.module.css"

const featuredIds = ["great-wave", "birth-of-venus", "water-lilies"]
const covers = { movement: "night-watch", themes: "the-scream", colors: "sunflowers" }

function priority(id: string) {
  const i = featuredIds.indexOf(id)
  return i === -1 ? featuredIds.length : i
}

type Props = {
  data: MuseumData
  navigate: Navigate
  openWork: (id: string) => void
}

export function Explore({ data, navigate, openWork }: Props) {
  const [index, setIndex] = useState(0)
  const [credits, setCredits] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const notes = data.artworks.filter(a => a.personalNote?.trim())
  const featured = [...notes]
    .sort((a, b) => priority(a.id) - priority(b.id))
    .slice(0, 3)

  function step(direction: number) {
    setIndex(i => Math.max(0, Math.min(i + direction, featured.length - 1)))
  }

  return (
    <main className={styles.explore}>
      {featured.length > 0 && (
        <section>
          <div className={styles.heading}>
            <h2>From my notes</h2>
            <button id="all-notes" onClick={() => navigate({ view: "works", notes: true })}>
              All {countLabel(notes.length, "note")} <ArrowRight />
            </button>
          </div>
          <div className={styles.featured} aria-live="polite"
            onTouchStart={e => {
              const touch = e.touches[0]
              start.current = { x: touch.clientX, y: touch.clientY }
            }}
            onTouchEnd={e => {
              if (!start.current) return
              const dx = e.changedTouches[0].clientX - start.current.x
              const dy = e.changedTouches[0].clientY - start.current.y
              if (Math.abs(dx) > Math.max(45, Math.abs(dy))) step(dx < 0 ? 1 : -1)
              start.current = null
            }}>
            {featured.map((work, i) => (
              <article key={work.id} className={styles.feature} data-current={i === index}>
                <button id={"feature-" + work.id} className={styles.card} onClick={() => openWork(work.id)}
                  aria-label={"Open " + work.title + " by " + work.artist}>
                  <span className={styles.wide}><ArtImage work={work} /></span>
                  <strong>{work.title}</strong>
                  <span className={styles.byline}>{work.artist}{work.year && <><i>·</i>{work.year}</>}</span>
                </button>
                <div className={styles.actions}>
                  <button id={"note-" + work.id} aria-label={"Read note on " + work.title}
                    onClick={() => openWork(work.id)} title="Read my note"><Feather size={17} /></button>
                  <CopyLink work={work} />
                </div>
              </article>
            ))}
            {featured.length > 1 && (
              <div className={styles.arrows}>
                <button aria-label="Previous note" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft /></button>
                <button aria-label="Next note" disabled={index === featured.length - 1} onClick={() => step(1)}><ChevronRight /></button>
              </div>
            )}
          </div>
        </section>
      )}
      <section className={styles.browse}>
        <div className={styles.heading}>
          <h2>Browse the collection</h2>
          <button id="all-works" onClick={() => navigate({ view: "works" })}>
            <span><span className={styles.all}>All </span>{countLabel(data.artworks.length, "work")}</span> <ArrowRight />
          </button>
        </div>
        <div className={styles.tiles}>
          {facets.map((key, i) => {
            const count = groups(data.artworks, key).length
            const cover = key === "artist" || key === "museum" ? null :
              data.byId.get(covers[key]) ?? data.artworks.filter(a => a.image)[i]
            return (
              <button key={key} id={"browse-" + key} onClick={() => navigate(browse(data.artworks, key))}>
                <span className={styles.square}>
                  {key === "artist" ? <img alt="" src="/images/vincent.webp" /> :
                    key === "museum" ? <img alt="" src="/images/museum.webp" /> :
                    cover && <ArtImage work={cover} small />}
                </span>
                <strong>{labels[key]}</strong>
                <span className={styles.byline}>{countLabel(count, labels[key])}</span>
              </button>
            )
          })}
        </div>
      </section>
      <footer>
        <button onClick={() => setCredits(true)}>Image credits</button>
      </footer>
      {credits && (
        <Modal className={styles.credits} label="Image credits" onClose={() => setCredits(false)}>
          <div>
            <div className={styles.heading}>
              <h2>Image credits</h2>
              <button aria-label="Close" onClick={() => setCredits(false)}><X /></button>
            </div>
            <p><a href="https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project_%28454045%29.jpg">Self-Portrait</a> by Vincent van Gogh, 1887. Art Institute of Chicago, 1954.326 · Google Art Project · Public domain</p>
            <p><a href="https://commons.wikimedia.org/wiki/File:South_facade_of_the_Rijksmuseum_Amsterdam_%28DSCF0528%29.jpg">South facade of the Rijksmuseum Amsterdam</a> by Trougnouf (Benoit Brummer), 2019 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Resized, converted to WebP and cropped for display.</p>
            {data.artworks.map(work => work.image && (
              <p key={work.id}><a href={work.image.sourceUrl}>{work.title}</a> by {work.artist}. {work.image.caption && work.image.caption + " · "}{work.image.credit} · {work.image.rights}</p>
            ))}
          </div>
        </Modal>
      )}
    </main>
  )
}
