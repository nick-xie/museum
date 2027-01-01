// Map the first worksheet's headings to the existing frontend data contract.
const columns = new Map(Object.entries({
  ID: "id", Title: "title", Artist: "artist", Year: "year", Style: "movement",
  Museum: "museum", "Place seen": "locationSeen", "Date seen": "dateSeen",
  Medium: "medium", Themes: "themes", Colours: "colors", Mood: "mood",
  "Personal tags": "personalTags", "Personal note": "personalNote",
  "Historical context": "context", "Museum URL": "museumUrl",
}))
const lists = new Set(["movement", "themes", "mood", "colors", "personalTags"])
const required = ["ID", "Title", "Artist"]
const text = value => String(value ?? "").trim()

function parseValue(key, cell) {
  const value = text(cell)
  if (lists.has(key)) {
    const items = value.split("|").map(text).filter(Boolean)
    if (!items.length) throw new Error("Expected a value separated by |")
    return [...new Set(items)]
  }
  if (key === "year") {
    if (!/^\d{1,4}$/.test(value) || Number(value) === 0) throw new Error("Expected a positive creation year")
    return Number(value)
  }
  if (key === "dateSeen") {
    if (cell instanceof Date) return cell.toISOString().slice(0, 7)
    const date = new Date(value)
    if (!/^\d{4}(-\d\d(-\d\d)?)?$/.test(value) || !Number.isFinite(date.valueOf()) ||
      !date.toISOString().startsWith(value)) throw new Error("Expected a valid YYYY, YYYY-MM or YYYY-MM-DD")
    return value.slice(0, 7)
  }
  if (key === "museumUrl" && (!URL.canParse(value) || !/^https?:\/\//i.test(value))) {
    throw new Error("Expected a museum link beginning with https:// or http://")
  }
  return value
}

export function mergeRows(existing, rows) {
  const start = rows.findIndex(row => row.some(cell => text(cell) === "ID"))
  if (start === -1) throw new Error("Expected a header row with ID, Title and Artist on the first sheet")
  const headings = rows[start].map(text)
  for (const name of required) {
    if (!headings.includes(name)) throw new Error("Missing column " + name)
  }
  headings.forEach((name, index) => {
    if (name && !columns.has(name)) throw new Error("Unknown column " + name)
    if (name && headings.indexOf(name) !== index) throw new Error("Duplicate column " + name)
  })

  const byId = new Map(existing.map(work => [work.id, work]))
  if (byId.size !== existing.length) throw new Error("Duplicate IDs in data/artworks.json")
  const seen = new Set()
  for (let i = start + 1; i < rows.length; i++) {
    const row = rows[i]
    if (!row.some(text)) continue
    const id = text(row[headings.indexOf("ID")])
    const line = "Row " + (i + 1) + " · "
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error(line + "Expected an ID like starry-night")
    if (seen.has(id)) throw new Error(line + "Duplicate ID " + id)
    seen.add(id)
    const record = { ...byId.get(id) }
    for (const name of required) {
      const value = text(row[headings.indexOf(name)])
      if (!value || value === "[clear]") throw new Error(line + name + " is required")
    }
    row.forEach((cell, index) => {
      if (!text(cell)) return
      const name = headings[index]
      const key = columns.get(name)
      if (!key) throw new Error(line + "Missing heading in column " + (index + 1))
      if (text(cell) === "[clear]") {
        delete record[key]
        return
      }
      try {
        record[key] = parseValue(key, cell)
      } catch (error) {
        throw new Error(line + name + " · " + error.message)
      }
    })
    byId.set(id, record)
  }
  if (!seen.size) throw new Error("No work rows found")
  return [...byId.values()]
}
