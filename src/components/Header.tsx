import { useRef, useState } from "react"
import { Dices, Search, SlidersHorizontal, X } from "lucide-react"
import type { Artwork } from "../types"
import { countLabel, facets, groups, labels, matches, type Filters, type Route } from "../lib/collection"
import type { Navigate } from "../lib/useNavigation"
import { Modal } from "./Shared"
import styles from "./Header.module.css"

type Props = {
  works: Artwork[]
  list: Artwork[]
  route: Route
  navigate: Navigate
  openWork: (id: string) => void
}

function FilterMenu({ works, route, onApply, onClose }: {
  works: Artwork[]
  route: Route
  onApply: (route: Route) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Filters>(route)
  const count = matches(works, draft).length
  return (
    <Modal className={styles.menu} label="Filter works" onClose={onClose}>
      <form onSubmit={e => {
        e.preventDefault()
        onApply({ ...draft, view: "works", work: undefined })
      }}>
        <div className={styles.bar}>
          <h2>Filter works</h2>
          <button type="button" aria-label="Close filters" onClick={onClose}><X size={22} /></button>
        </div>
        {facets.map(key => {
          const options = groups(matches(works, draft, key), key)
          return (
            <label key={key}>
              {labels[key]}
              <select value={draft[key] ?? ""} onChange={e => setDraft({ ...draft, [key]: e.target.value })}>
                <option value="">All {labels[key].toLowerCase()}s</option>
                {options.map(([name, n]) => <option key={name} value={name}>{name} ({n})</option>)}
                {draft[key] && !options.some(([name]) => name === draft[key]) &&
                  <option value={draft[key]}>{draft[key]} (0)</option>}
              </select>
            </label>
          )
        })}
        {(draft.notes || works.some(work => work.personalNote?.trim())) && <label className={styles.check}>
          <input type="checkbox" checked={!!draft.notes}
            onChange={e => setDraft({ ...draft, notes: e.target.checked })} />
          With my notes
        </label>}
        <div className={styles.bar}>
          <button type="button" onClick={() => setDraft({ q: draft.q })}>Clear filters</button>
          <button type="submit">Show {countLabel(count, "work")}</button>
        </div>
      </form>
    </Modal>
  )
}

const navigation = { explore: "Explore", works: "All works", galaxy: "Galaxy" } as const

export function Header({ works, list, route, navigate, openWork }: Props) {
  const [filtering, setFiltering] = useState(false)
  const [searching, setSearching] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const filtered = route.notes || facets.some(key => route[key])
  const inWorks = route.view === "works"
  const current = route.view === "timeline" ? "explore" : route.view
  function changeSearch(q: string) {
    navigate({ ...route, view: "works", q, work: undefined }, { replace: inWorks && !route.work })
  }
  function random() {
    const others = list.length > 1 ? list.filter(a => a.id !== route.work) : list
    if (others.length) openWork(others[Math.floor(Math.random() * others.length)].id)
  }
  function switchTo(view: Route["view"]) {
    setSearching(false)
    navigate({ view })
  }

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <button className={styles.brand} id="home" onClick={() => switchTo("explore")}>
          <img src="/favicon.svg" alt="" width="42" height="42" />
          <span>Nick’s Museum<em>Some artworks I’ve seen and wanted to remember.</em></span>
        </button>
        <nav aria-label="Main">
          {(Object.keys(navigation) as (keyof typeof navigation)[]).map(view => (
            <button key={view} id={"nav-" + view} onClick={() => switchTo(view)}
              aria-current={current === view ? "page" : undefined}>{navigation[view]}</button>
          ))}
        </nav>
        <div className={styles.actions}>
          <button id="random" className={styles.random} aria-label="Random artwork" title="Random artwork"
            onClick={random} disabled={!list.length}><Dices /><span>Random artwork</span></button>
          <button id="open-search" className={styles.searchButton} aria-label="Search" onClick={() => {
            setSearching(true)
            requestAnimationFrame(() => search.current?.focus())
          }}><Search /></button>
          <form role="search" className={styles.search} data-open={searching}
            onSubmit={e => {
              e.preventDefault()
              if (!inWorks) changeSearch(route.q || "")
              setSearching(false)
              search.current?.blur()
            }}>
            <Search size={19} />
            <input id="search" type="search" placeholder="Search" autoComplete="off" ref={search}
              aria-label="Search works, artists, museums, placards and tags" value={route.q ?? ""}
              onChange={e => changeSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Escape") {
                  e.preventDefault()
                  if (route.q) changeSearch("")
                  else { setSearching(false); search.current?.blur() }
                }
              }} />
            <button type="button" aria-label="Close search" onClick={() => {
              setSearching(false)
              document.getElementById("open-search")?.focus()
            }}><X size={20} /></button>
          </form>
          <button className={styles.filters} id="filters" aria-label="Filter works" title="Filter works"
            data-active={!!filtered} onClick={() => setFiltering(true)}><SlidersHorizontal /></button>
        </div>
      </div>
      {filtering && <FilterMenu works={works} route={route} onClose={() => setFiltering(false)}
        onApply={next => {
          setFiltering(false)
          document.getElementById("filters")?.focus()
          navigate(next)
        }} />}
    </header>
  )
}
