const normalize = (str) => String(str ?? "").toLowerCase().trim();

const colorGroups = {
  blue: ["blue", "navy", "indigo", "azure"],
  red: ["red", "crimson", "scarlet", "maroon"],
  yellow: ["yellow", "gold", "amber", "ochre"],
  green: ["green", "emerald", "olive", "teal"],
  black: ["black"],
  white: ["white"],
  gray: ["gray", "grey"],
};

function normalizeColor(color) {
  const c = normalize(color);
  for (const group of Object.keys(colorGroups)) {
    if (colorGroups[group].includes(c)) return group;
  }
  return c;
}

// Compare normalized, distinct values so repeated tags or shades only count once.
function prepare(work) {
  const values = (items, norm = normalize) => new Set((items ?? []).map(norm).filter(Boolean))
  return {
    id: work.id,
    themes: values(work.themes),
    mood: values(work.mood),
    colors: values(work.colors, normalizeColor),
    artist: normalize(work.artist),
    movement: values(work.movement),
    personalTags: values(work.personalTags),
  }
}

function scoreConnection(a, b) {
  let score = 0
  const reasons = new Set()
  function shared(key, weight) {
    for (const value of a[key]) {
      if (!b[key].has(value)) continue
      score += weight
      reasons.add(value)
    }
  }

  shared("themes", 3)
  shared("mood", 2)
  shared("colors", 1)
  if (a.artist && a.artist === b.artist && a.artist !== "unknown") {
    score += 5
    reasons.add("same artist")
  }
  shared("movement", 3)
  shared("personalTags", 2)
  return { score, reasons: [...reasons] }
}

export function buildConnections(artworks) {
  // Keep tied neighbour choices stable when the catalogue is reordered.
  const works = artworks.map(prepare).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  const connections = []
  for (let i = 0; i < works.length; i++) {
    for (let j = i + 1; j < works.length; j++) {
      const { score, reasons } = scoreConnection(works[i], works[j])
      if (score >= 3) {
        connections.push({ source: works[i].id, target: works[j].id, score, reasons })
      }
    }
  }
  // A shared style alone can connect hundreds of works to one another.
  // Keep each work's strongest neighbours, including one-sided choices so
  // less common subjects still have a way into the graph.
  const limit = 4
  if (connections.length <= limit * works.length) return connections
  const choices = new Map(works.map(w => [w.id, []]))
  for (const edge of connections) {
    choices.get(edge.source).push(edge)
    choices.get(edge.target).push(edge)
  }
  const selected = new Set()
  for (const neighbours of choices.values()) {
    neighbours.sort((a, b) => b.score - a.score)
    for (const edge of neighbours.slice(0, limit)) selected.add(edge)
  }
  return connections.filter(edge => selected.has(edge))
}
