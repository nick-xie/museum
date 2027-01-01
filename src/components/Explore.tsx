import { useMemo, useRef, useState } from "react"
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Feather, X } from "lucide-react"
import type { MuseumData } from "../lib/useMuseumData"
import { browse, byline, countLabel, primaryFacets, groups, labels, type StyleStop } from "../lib/collection"
import type { Navigate } from "../lib/useNavigation"
import { StyleRail, StyleChart } from "./StylePicker"
import { ArtImage, CopyLink, Modal } from "./Shared"
import styles from "./Explore.module.css"

const featuredIds = ["art-0182", "art-0046", "art-0121"]
const covers = { movement: "art-0016", themes: "art-0138", colors: "art-0026" }

const questions = new Map([
  ["art-0016/art-0101", "Where do you first notice the people building each tower? How tall does that make it feel?"],
  ["art-0003/art-0111", "Two painters stood before the falls at Tivoli. Where would you be standing in each view?"],
  ["art-0006/art-0057", "Which of these floating shapes starts to look like a living thing?"],
  ["art-0100/art-0107", "If you could step into these galleries, which picture would you walk up to first?"],
  ["art-0065/art-0173", "Where has each painter seated you in the audience?"],
  ["art-0123/art-0124", "Compare the edges of the two compositions. Which figures have more room to move?"],
  ["art-0157/art-0158", "Where does the route map sit in each poster, and where do you imagine the journey ending?"],
  ["art-0049/art-0182", "Follow the line of the pavement. Where does it take you in each street?"],
])

function Pairs({ data, openWork }: Pick<Props, "data" | "openWork">) {
  const [index, setIndex] = useState(0)
  const pairs = useMemo(() => {
    const featured = [...questions.keys()]
    return data.connections.flatMap(({ source, target, reasons, score }) => {
      const a = data.byId.get(source)
      const b = data.byId.get(target)
      if (!a?.image || !b?.image || a.artist === b.artist || !reasons.length) return []
      const key = [source, target].sort().join("/")
      const rank = questions.has(key) ? featured.indexOf(key) : featured.length
      const gap = a.year && b.year && !a.yearLabel && !b.yearLabel ? Math.abs(a.year - b.year) : undefined
      const works = a.year && b.year && b.year < a.year ? [b, a] : [a, b]
      return [{ works, gap, reasons, score, rank, question: questions.get(key) }]
    }).sort((a, b) => a.rank - b.rank || b.score - a.score)
  }, [data])
  const pair = pairs[index]
  if (!pair) return null
  return (
    <section className={styles.browse} aria-label="Side by side">
      <div className={styles.heading}>
        <h2>Side by side</h2>
        {pairs.length > 1 && (
          <button id="next-pair" onClick={() => setIndex((index + 1) % pairs.length)}>
            Another pair <ArrowRight />
          </button>
        )}
      </div>
      <div className={styles.pair} aria-live="polite">
        {pair.works.map(work => (
          <button key={work.id} id={"compare-" + work.id} onClick={() => openWork(work.id)}>
            <span className={styles.comparison}><ArtImage work={work} /></span>
            <strong>{work.title}</strong>
            <span className={styles.byline}>{byline(work)}</span>
          </button>
        ))}
        <div className={styles.question}>
          {pair.gap != null && <span>{pair.gap ? countLabel(pair.gap, "year") + " apart" : "The same year"}</span>}
          <p>{pair.question ?? "What caught your eye first in each work?"}</p>
          <span className={styles.byline}>Shared · {pair.reasons.join(", ")}</span>
        </div>
      </div>
    </section>
  )
}

function priority(id: string) {
  const i = featuredIds.indexOf(id)
  return i === -1 ? featuredIds.length : i
}

type Props = {
  stops: StyleStop[]
  data: MuseumData
  navigate: Navigate
  openWork: (id: string) => void
}

export function Explore({ data, stops, navigate, openWork }: Props) {
  const [index, setIndex] = useState(0)
  const [credits, setCredits] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const notes = data.artworks.filter(a => a.personalNote?.trim())
  const wallTexts = data.artworks.filter(a => a.category === "Wall text")
  const hasNotes = notes.length > 0
  const featured = (hasNotes ? notes : data.artworks.filter(a => a.image && a.placard))
    .sort((a, b) => priority(a.id) - priority(b.id))
    .slice(0, 3)

  function tour(style: string) {
    navigate({ view: "timeline", style })
  }

  function step(direction: number) {
    setIndex(i => Math.max(0, Math.min(i + direction, featured.length - 1)))
  }

  return (
    <main className={styles.explore}>
      {featured.length > 0 && (
        <section>
          <div className={styles.heading}>
            <h2>{hasNotes ? "From my notes" : "From the galleries"}</h2>
            {hasNotes ? (
              <button id="all-notes" onClick={() => navigate({ view: "works", notes: true })}>
                All {countLabel(notes.length, "note")} <ArrowRight />
              </button>
            ) : wallTexts.length > 0 && (
              <button id="wall-texts" onClick={() => navigate({ view: "works", category: "Wall text" })}>
                {countLabel(wallTexts.length, "wall text")} <ArrowRight />
              </button>
            )}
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
                  <span className={styles.byline}>{byline(work)}</span>
                  <span className={styles.quote}>
                    {hasNotes ? <>“{work.personalNote}”</> : work.placard?.split(/(?<=\.)\s/)[0]}
                  </span>
                </button>
                <div className={styles.actions}>
                  <button id={"note-" + work.id} aria-label={(hasNotes ? "Read note on " : "Read label for ") + work.title}
                    onClick={() => openWork(work.id)} title={hasNotes ? "Read my note" : "Read museum label"}>
                    {hasNotes ? <Feather size={17} /> : <BookOpen size={17} />}
                  </button>
                  <CopyLink work={work} />
                </div>
              </article>
            ))}
            {featured.length > 1 && (
              <div className={styles.arrows}>
                <button aria-label="Previous featured work" disabled={index === 0} onClick={() => step(-1)}><ChevronLeft /></button>
                <button aria-label="Next featured work" disabled={index === featured.length - 1} onClick={() => step(1)}><ChevronRight /></button>
              </div>
            )}
          </div>
        </section>
      )}
      {stops.length > 0 && (
        <section className={styles.browse} aria-label="Through time">
          <div className={styles.heading}>
            <h2>Through time</h2>
            <div className={styles.tourActions}>
              <StyleChart stops={stops} onStep={tour} />
              <button id="start-tour" onClick={() => tour(stops[0].name)}>
                Start the tour <ArrowRight />
              </button>
            </div>
          </div>
          <StyleRail stops={stops} onStep={tour} />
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
          {primaryFacets.map((key, i) => {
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
      <Pairs data={data} openWork={openWork} />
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
              <p key={work.id}><a href={work.image.sourceUrl || work.image.src}>{work.title}</a> by {work.artist}. {work.image.caption && work.image.caption + " · "}{[work.image.credit, work.image.rights].filter(Boolean).join(" · ")}</p>
            ))}
          </div>
        </Modal>
      )}
    </main>
  )
}
