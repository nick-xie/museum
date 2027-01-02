import { useLayoutEffect, useRef } from "react"
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Feather, X } from "lucide-react"
import type { Artwork } from "../types"
import type { MuseumData } from "../lib/useMuseumData"
import { creationDate, labels, type Facet } from "../lib/collection"
import { ArtImage, CopyLink } from "./Shared"
import { ArtworkImage } from "./ArtworkImage"
import styles from "./ArtworkDetail.module.css"

type Props = {
  artwork: Artwork
  data: MuseumData
  list: Artwork[]
  label: string
  galaxy: boolean
  onClose: () => void
  onSelect: (id: string) => void
  onBrowse: (key: Facet, value: string) => void
}

function formatDate(value: string) {
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-CA", {
    timeZone: "UTC", year: "numeric", month: "long", day: value.length > 7 ? "numeric" : undefined,
  })
}

export function ArtworkDetail({ artwork, data, list, label, galaxy, onClose, onSelect, onBrowse }: Props) {
  const panel = useRef<HTMLElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  const index = list.findIndex(a => a.id === artwork.id)
  const { image, artist, category, museum, locationSeen, dateSeen, medium, personalNote, placard } = artwork
  const related = data.connections
    .filter(c => c.source === artwork.id || c.target === artwork.id)
    .sort((a, b) => b.score - a.score)
    .map(c => ({
      work: data.byId.get(c.source === artwork.id ? c.target : c.source),
      reasons: c.reasons,
    }))
    .slice(0, 10)

  useLayoutEffect(() => {
    panel.current?.scrollTo(0, 0)
    close.current?.focus({ preventScroll: true })
  }, [artwork.id])

  function link(key: Facet, name: string) {
    return (
      <button key={name} onClick={() => onBrowse(key, name)}>
        {name} <ArrowUpRight size={14} />
      </button>
    )
  }

  return (
    <aside ref={panel} className={styles.panel} data-text-only={!image} aria-label={artwork.title}
      onKeyDown={e => {
        if (e.key === "ArrowLeft" && index > 0) onSelect(list[index - 1].id)
        if (e.key === "ArrowRight" && index >= 0 && index < list.length - 1) onSelect(list[index + 1].id)
      }}>
      <div className={styles.controls}>
        <button id="close-work" ref={close} className={styles.close} onClick={onClose}
          aria-label={galaxy ? "Back to Galaxy" : "Close artwork and go back to " + label}>
          <X size={22} /><span><ArrowLeft size={21} />{label}</span>
        </button>
        {index >= 0 ? (
          <div className={styles.step}>
            <button aria-label="Previous work" disabled={!index} onClick={() => onSelect(list[index - 1].id)}>
              <ChevronLeft size={19} />
            </button>
            <span>{index + 1} / {list.length}</span>
            <button aria-label="Next work" disabled={index === list.length - 1} onClick={() => onSelect(list[index + 1].id)}>
              <ChevronRight size={19} />
            </button>
          </div>
        ) : <span>Nearby work</span>}
      </div>
      {image && <figure>
        <div className={styles.full}><ArtworkImage key={artwork.id} work={artwork} /></div>
        <figcaption>
          <a href={image.sourceUrl || image.src} target="_blank" rel="noreferrer">
            <span>{[image.caption || "Full image", image.credit, image.rights].filter(Boolean).join(" · ")}</span>
            <ArrowUpRight size={14} />
          </a>
        </figcaption>
      </figure>}
      <div className={styles.info}>
        <div className={styles.heading}>
          <h2>{artwork.title}</h2>
          <CopyLink key={artwork.id} work={artwork} />
        </div>
        <div className={styles.byline}>{artist && link("artist", artist)}{creationDate(artwork)}</div>
        {placard && (
          <section className={styles.placard}>
            <h3>{category === "Wall text" ? "From the museum wall text" : "Description from the museum label"}</h3>
            <p>{placard}</p>
          </section>
        )}
        {personalNote?.trim() && (
          <section className={styles.note}>
            <h3><Feather size={17} /> My note</h3>
            <p>{personalNote}</p>
          </section>
        )}
        <dl>
          {museum && <div><dt>Museum</dt><dd>{link("museum", museum)}</dd></div>}
          {locationSeen && <div><dt>Seen in</dt><dd>{locationSeen}</dd></div>}
          {dateSeen && <div><dt>Date seen</dt><dd>{formatDate(dateSeen)}</dd></div>}
          {category && <div><dt>Type</dt><dd>{link("category", category)}</dd></div>}
          {medium && <div><dt>Medium</dt><dd>{medium}</dd></div>}
          {artwork.museumUrl && <div><dt>Source</dt><dd>
            <a href={artwork.museumUrl} target="_blank" rel="noreferrer">
              {new URL(artwork.museumUrl).hostname.replace(/^www\./, "")} <ArrowUpRight size={14} />
            </a>
          </dd></div>}
          {artwork.movement?.length ? <div><dt>{labels.movement}</dt><dd>{artwork.movement.map(name => link("movement", name))}</dd></div> : null}
        </dl>
        <dl>
          {artwork.themes?.length ? <div><dt>Themes</dt><dd>{artwork.themes.map(name => link("themes", name))}</dd></div> : null}
          {artwork.colors?.length ? <div><dt>Colours</dt><dd>{artwork.colors.map(name => link("colors", name))}</dd></div> : null}
          {artwork.mood?.length ? <div><dt>Mood</dt><dd>{artwork.mood.map(name => link("mood", name))}</dd></div> : null}
          {artwork.personalTags?.length ? <div><dt>Tags</dt><dd>{artwork.personalTags.map(name => link("personalTags", name))}</dd></div> : null}
        </dl>
        {related.length > 0 && (
          <section className={styles.related}>
            <h3>Nearby works</h3>
            {related.map(({ work, reasons }) => work && (
              <button key={work.id} onClick={() => onSelect(work.id)}>
                <span><ArtImage small work={work} /></span>
                <span><strong>{work.title}</strong>{work.artist}
                  {reasons.length > 0 && <small>Shared · {reasons.join(", ")}</small>}
                </span>
                <ChevronRight size={17} />
              </button>
            ))}
          </section>
        )}
      </div>
    </aside>
  )
}
