import type { Artwork } from "../types"
import periods from "../../data/styles.json" with { type: "json" }

export const primaryFacets = ["artist", "museum", "movement", "themes", "colors"] as const
export const facets = [...primaryFacets, "mood", "personalTags", "category"] as const
export type Facet = typeof facets[number]
export const labels: Record<Facet, string> = {
  artist: "Artist", museum: "Museum", movement: "Style", themes: "Theme", colors: "Colour",
  mood: "Mood", personalTags: "Tag", category: "Type",
}

export type Filters = Partial<Record<Facet, string>> & { q?: string; notes?: boolean }
export type Sort = "title" | "oldest" | "newest"
export type Route = Filters & {
  view: "explore" | "works" | "galaxy" | "timeline"
  group?: Facet
  sort?: Sort
  work?: string
  style?: string
}

export function countLabel(n: number, label: string) {
  return `${n} ${label.toLowerCase()}${n === 1 ? "" : "s"}`
}

export function creationDate(work: Artwork) {
  return work.yearLabel ?? work.year
}

export function byline(work: Artwork) {
  return [work.artist || work.category, creationDate(work)].filter(Boolean).join(" · ")
}

// Keep approximate dates and centuries intact in the display.
function sortDate(work: Artwork) {
  return work.sortYear ?? work.year
}

export function values(work: Artwork, key: Facet) {
  const raw = work[key]
  const entries = Array.isArray(raw) ? raw : [raw]
  return [...new Set(entries.map(v => v?.trim()).filter((v): v is string => !!v))]
}

export function groups(works: Artwork[], key: Facet) {
  const counts = new Map<string, number>()
  for (const work of works) {
    for (const value of values(work, key)) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return [...counts.entries()].sort(([a, n], [b, m]) => m - n || a.localeCompare(b))
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[’]/g, "'")
}

export function matches(works: Artwork[], filters: Filters, except?: Facet) {
  const query = normalize(filters.q?.trim() ?? "")
  return works.filter(work =>
    (!filters.notes || work.personalNote?.trim()) &&
    (!query || [work.title, work.locationSeen, work.medium, work.placard,
      ...facets.flatMap(key => values(work, key))].some(v => v && normalize(v).includes(query))) &&
    facets.every(key => key === except || !filters[key] || values(work, key).includes(filters[key]!))
  )
}

type Period = { start: number; end: number; intro: string }
export type StyleStop = {
  name: string
  period?: Period
  works: Artwork[]
  dates: string
}

export function styleTimeline(works: Artwork[], definitions: Record<string, Period> = periods): StyleStop[] {
  const byStyle = new Map<string, Artwork[]>()
  for (const work of works) {
    for (const name of values(work, "movement")) {
      if (!byStyle.has(name)) byStyle.set(name, [])
      byStyle.get(name)!.push(work)
    }
  }

  const start = (stop: StyleStop) => stop.period?.start ?? stop.works[0].year ?? Infinity
  return Array.from(byStyle, ([name, members]) => {
    members.sort((a, b) => (sortDate(a) ?? Infinity) - (sortDate(b) ?? Infinity) || a.title.localeCompare(b.title))
    const period = Object.hasOwn(definitions, name) ? definitions[name] : undefined
    // New styles should be navigable before a historical range has been researched.
    const first = members[0].year
    const last = members.findLast(w => w.year != null)?.year
    let dates = "Undated"
    if (period) dates = "c. " + period.start + "–" + period.end
    else if (first != null) dates = "Collection · " + first + (last === first ? "" : "–" + last)
    return { name, period, dates, works: members }
  }).sort((a, b) => start(a) - start(b) || a.name.localeCompare(b.name))
}

export function tourPosition(stops: StyleStop[], route: Route) {
  const byName = stops.findIndex(stop => stop.name === route.style)
  // Also resolve links from the original tour, which contained just a work ID.
  const index = byName >= 0 ? byName : Math.max(0, stops.findIndex(s => s.works.some(w => w.id === route.work)))
  const stop = stops[index]
  const member = stop ? Math.max(0, stop.works.findIndex(w => w.id === route.work)) : 0
  return { index, stop, member }
}

export function results(works: Artwork[], route: Route) {
  const list = matches(works, route)
  switch (route.sort) {
    case "title": return list.sort((a, b) => a.title.localeCompare(b.title))
    case "newest": return list.sort((a, b) => (sortDate(b) ?? -Infinity) - (sortDate(a) ?? -Infinity))
    case "oldest": return list.sort((a, b) => (sortDate(a) ?? Infinity) - (sortDate(b) ?? Infinity))
    default: return list
  }
}

// Only choose the first group on entry. Search and filters subsequently stay explicit.
export function browse(works: Artwork[], key: Facet, filters: Filters = {}): Route {
  const first = groups(matches(works, filters, key), key)[0]
  return { ...filters, view: "works", group: key, [key]: filters[key] || first?.[0] }
}

export function hashFor(route: Route) {
  const { view, ...params } = route
  const search = new URLSearchParams()
  for (const [name, value] of Object.entries(params)) {
    if (value && (name !== "style" || view === "timeline")) search.set(name, String(value))
  }
  return "#" + view + (search.size ? "?" + search : "")
}

export function readRoute(hash: string): Route {
  const [view, query] = hash.slice(1).split("?")
  const params = new URLSearchParams(query)
  const route: Route = { view: view === "galaxy" || view === "works" || view === "timeline" ? view : "explore" }
  if (params.get("work")) route.work = params.get("work")!
  if (route.view === "timeline" && params.get("style")) route.style = params.get("style")!
  if (route.view === "works") {
    route.q = params.get("q") || undefined
    route.notes = params.get("notes") === "true"
    const sort = params.get("sort")
    if (sort === "title" || sort === "oldest" || sort === "newest") route.sort = sort
    route.group = facets.find(key => key === params.get("group"))
    for (const key of facets) if (params.get(key)) route[key] = params.get(key)!
    // Keep saved filters working after consolidating work types.
    if (route.category === "Watercolour") route.category = "Painting"
    if (route.category === "Print" || route.category === "Drawing" || route.category === "Poster design") {
      route.category = "Prints & drawings"
    }
  }
  return route
}
