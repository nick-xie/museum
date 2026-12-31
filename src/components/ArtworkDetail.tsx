import { useLayoutEffect, useRef } from "react"
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Feather, X } from "lucide-react"
import type { Artwork } from "../types"
import type { MuseumData } from "../lib/useMuseumData"
import { labels, type Facet } from "../lib/collection"
import { ArtImage, CopyLink } from "./Shared"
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
  const { image, artist, year, museum, locationSeen, dateSeen, medium, personalNote } = artwork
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
    <aside ref={panel} className={styles.panel} aria-label={artwork.title}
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
      <figure>
        <div className={styles.full}><ArtImage key={artwork.id} work={artwork} /></div>
        <figcaption>
          {image && (
            <a href={image.sourceUrl} target="_blank" rel="noreferrer">
              <span>{image.caption && <>{image.caption}<br /></>}{image.credit} · {image.rights}</span>
              <ArrowUpRight size={14} />
            </a>
          )}
          {artwork.museumUrl && (
            <a href={artwork.museumUrl} target="_blank" rel="noreferrer">
              View at {museum || "the museum"} <ArrowUpRight size={14} />
            </a>
          )}
        </figcaption>
      </figure>
      <div className={styles.info}>
        <div className={styles.heading}>
          <h2>{artwork.title}</h2>
          <CopyLink key={artwork.id} work={artwork} />
        </div>
        <div className={styles.byline}>{artist && link("artist", artist)}{year}</div>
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
          {medium && <div><dt>Medium</dt><dd>{medium}</dd></div>}
          {artwork.movement?.length ? <div><dt>{labels.movement}</dt><dd>{artwork.movement.map(name => link("movement", name))}</dd></div> : null}
        </dl>
        <dl>
          {artwork.themes?.length ? <div><dt>Themes</dt><dd>{artwork.themes.map(name => link("themes", name))}</dd></div> : null}
          {artwork.colors?.length ? <div><dt>Colours</dt><dd>{artwork.colors.map(name => link("colors", name))}</dd></div> : null}
          {artwork.mood?.length ? <div><dt>Mood</dt><dd>{artwork.mood.join(", ")}</dd></div> : null}
          {artwork.personalTags?.length ? <div><dt>Tags</dt><dd>{artwork.personalTags.join(", ")}</dd></div> : null}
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
