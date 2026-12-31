import { ChevronDown, Feather, X } from "lucide-react"
import type { Artwork } from "../types"
import { browse, countLabel, facets, groups, labels, matches, type Facet, type Route, type Sort } from "../lib/collection"
import type { Navigate } from "../lib/useNavigation"
import { ArtImage, CopyLink } from "./Shared"
import styles from "./Works.module.css"

type Props = {
  works: Artwork[]
  list: Artwork[]
  route: Route
  navigate: Navigate
  openWork: (id: string) => void
}

export function Works({ works, list, route, navigate, openWork }: Props) {
  const { group, notes, q } = route
  const options = group ? matches(works, route, group) : list
  const active = facets.filter(key => route[key] && key !== group)
  const title = (group && route[group]) || (q?.trim() ? "Search results" : notes ? "My notes" : "All works")

  function update(params: Partial<Route>) {
    navigate({ ...route, work: undefined, ...params }, { replace: !!route.work })
  }

  function groupBy(key: Facet) {
    if (key === group) {
      update({ group: undefined, [key]: undefined })
    } else {
      const next = { ...route, work: undefined }
      if (group) delete next[group]
      navigate(browse(works, key, next), { replace: !!route.work })
    }
  }

  return (
    <section className={styles.works} aria-label="Collection">
      <div className={styles.tabs}>
        <div>
          {facets.map(key => (
            <button key={key} id={"group-" + key} aria-pressed={group === key}
              onClick={() => groupBy(key)}>{labels[key]}</button>
          ))}
        </div>
        <span>{countLabel(options.length, "work")}</span>
      </div>
      {(active.length > 0 || q || notes) && (
        <div className={styles.filters}>
          {q && <button onClick={() => update({ q: undefined })}>“{q}” <X /></button>}
          {notes && <button onClick={() => update({ notes: false })}>With my notes <X /></button>}
          {active.map(key => <button key={key} onClick={() => update({ [key]: undefined })}>{route[key]} <X /></button>)}
          <button onClick={() => navigate({ view: "works" })}>Clear all</button>
        </div>
      )}
      {group && (
        <div className={styles.groups} role="group" aria-label={labels[group]}>
          <button aria-pressed={!route[group]} onClick={() => update({ [group]: undefined })}>All <sup>{options.length}</sup></button>
          {groups(options, group).map(([name, n]) => (
            <button key={name} aria-pressed={route[group] === name}
              onClick={() => update({ [group]: route[group] === name ? undefined : name })}>
              {name} <sup>{n}</sup>
            </button>
          ))}
        </div>
      )}
      <div className={styles.titleBar}>
        <h2>{title}</h2>
        <span role="status">{countLabel(list.length, "work")}</span>
        <label>
          <select aria-label="Sort works" value={route.sort || ""}
            onChange={event => update({ sort: event.target.value as Sort || undefined })}>
            <option value="">Collection order</option>
            <option value="title">Title A–Z</option>
            <option value="oldest">Oldest first</option>
            <option value="newest">Newest first</option>
          </select>
          <ChevronDown size={16} />
        </label>
      </div>
      {list.length === 0 && (
        <div className={styles.empty}>
          <p>No works match your search or filters.</p>
          <button onClick={() => navigate({ view: "works" })}>Show all works</button>
        </div>
      )}
      {list.map((work, i) => (
        <div className={styles.row} key={work.id} data-active={work.id === route.work}>
          <button className={styles.select} id={"row-" + work.id} onClick={() => openWork(work.id)}
            aria-current={work.id === route.work ? "true" : undefined}>
            <span className={styles.number}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.thumb}><ArtImage small work={work} /></span>
            <span className={styles.caption}>
              <strong>{work.title}</strong>
              <span>{[work.artist, work.year].filter(Boolean).join("   ·   ")}</span>
            </span>
            <span className={styles.museum}>{work.museum}</span>
            {work.personalNote?.trim() && <Feather aria-label="Has a note" size={16} />}
          </button>
          <CopyLink work={work} />
        </div>
      ))}
    </section>
  )
}
