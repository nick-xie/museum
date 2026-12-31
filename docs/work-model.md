# A work in Nick’s Museum

I’d keep one record for each identifiable object or edition in the collection. Its ID stays the same when a title, attribution, or location changes. If you see the same object twice, add a visit. If you see two versions of *Sunflowers*, give each version its own ID and connect them through a series.

Use the [spreadsheet import](updating-collection.md) for day-to-day edits. It merges rows by ID and regenerates the public JSON. The preview keeps the existing fields, including `movement` for Style. It adds optional `image` credits, a `museumUrl` and historical `context` for the tour, separate from your own note.

Keep a style’s date range and introduction in [one style reference](../data/styles.json). The timeline includes the styles linked to at least one work. Its historical dates stay independent of individual creation dates.

For multiple visits, collaborations and approximate dates, I’d move to the structure below. At that point you could add a Visits sheet keyed by work ID, while keeping the Works sheet short. Keep all connection scores and shared terms in a separate generated file.

## Example

The year range and object number here come from [The Met’s record for JP1847](https://www.metmuseum.org/art/collection/search/45434). The visit and note come from the existing sample data.

```json
{
  "id": "great-wave",
  "title": "The Great Wave off Kanagawa",
  "artists": [{ "id": "hokusai", "name": "Hokusai" }],
  "created": { "label": "ca. 1830–32", "startYear": 1830, "endYear": 1832 },
  "medium": "woodblock print",
  "series": "Thirty-six Views of Mount Fuji",
  "collection": {
    "museum": "Metropolitan Museum of Art",
    "accessionNumber": "JP1847",
    "url": "https://www.metmuseum.org/art/collection/search/45434"
  },
  "image": {
    "src": "/images/great-wave.webp",
    "thumb": "/images/thumbs/great-wave.webp",
    "alt": "A breaking wave curls over three boats, with Mount Fuji in the distance.",
    "sourceUrl": "https://www.metmuseum.org/art/collection/search/45434",
    "credit": "The Met, JP1847 · H. O. Havemeyer Collection, Bequest of Mrs. H. O. Havemeyer, 1929",
    "rights": "CC0"
  },
  "styles": ["Ukiyo-e"],
  "context": "Hokusai made Mount Fuji a recurring landmark across the series. Look for the smaller wave that echoes the mountain’s peak.",
  "themes": ["nature", "sea", "power", "fragility"],
  "colors": ["blue", "white", "black"],
  "moods": ["awe", "restless", "cold"],
  "personalTags": ["iconic", "motion"],
  "visits": [
    {
      "venue": "Metropolitan Museum of Art",
      "place": "New York",
      "date": "2024-05",
      "note": "The curve of the wave feels impossibly alive."
    }
  ]
}
```

## Editing rules

- Require a unique ID and a display title. Omit unknown dates, venues, and images. Empty arrays are fine. An artist can be unknown or a collaboration.
- Use the museum’s date label for display and optional numeric bounds for sorting. Allow a year, month, or exact date for visits. Keep the precision you actually know.
- Separate the holding collection from the venue you visited. A work can be on loan. Use the museum and accession number to check a version before matching an image.
- Keep the image optional. Pair every reproduction with its source, rights, and credit. Add a caption for a panel, detail, or representative image. Generate thumbnails from the same source. When reuse is unclear, link to the museum record.
- Keep the note on the visit that prompted it. Show the most recent nonempty note first, and keep earlier entries in date order. Count works with notes once. If a note has no known visit, keep it as a work-level note until a visit is identified.
- Use consistent names for styles, themes, colours, moods, and personal tags. Multiple values can match, and each work contributes once per value. Calculate totals from unique work IDs.
- Treat all committed data as public. Publish only notes and visit details intended for the site.

## Migration

1. Keep the existing IDs, preserve every note verbatim, and wrap each current artist in an array. Convert the current year to a display label and numeric year unless a verified range is available.
2. Move the current museum, place, date, and note into the first visit. Populate the holding collection only where confirmed. Review the specific Orangerie panel for *Water Lilies* before describing it as an exact match.
3. Validate IDs, links, image credits, and date ranges when generating the public JSON. Update the connection generator and the frontend together. Generate Nearby works and Galaxy edges from shared fields, keeping the score and reasons in a separate file.
4. Keep the featured IDs, cover choices and pair questions in the Explore configuration. Changing the homepage should leave the collection records untouched.
