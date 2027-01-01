# Catalogue entry guide

Use the [project workflow](../AGENTS.md) for regeneration and publication. Keep the order of existing entries. Match their field names, indentation and compact array formatting.

## Decide what belongs together

- Group nearby photos by visit, time and subject. Pair a work with its placard using the title, attribution, composition and accession number. Compare the images even when filenames are consecutive.
- A label alone can identify a work. An explanatory panel about a period or topic gets its own `Wall text` entry. A building, room, photograph, object or installation can be a work too. For a group shot, clarify the intended subjects if framing and context leave doubt.
- Search existing titles, artists, inventory numbers, source links and images before assigning an ID. Check variant spellings and translations. Different versions can share a title and artist. For example, `art-0100` in Brussels is on canvas and `art-0184` in Madrid is on copper. Preserve both. Multiple photos of the same object belong to one entry.
- Use the user’s corrections first, then photo metadata, nearby labels and authoritative collection records. The lending museum may differ from the visit venue. Ask about conflicting evidence or an ambiguous date. Suggestions enter the catalogue only after the user selects them.

## Map the private sheet to the public record

| Sheet field | Site field | Convention |
| --- | --- | --- |
| Work ID | `id` | Allocate the next unused number across both catalogues. Preserve zero padding and use lowercase in JSON, e.g. `ART-0184` → `art-0184`. Never renumber existing links. |
| Title, Artist | `title`, `artist` | Preserve accents and attribution. Reuse the artist’s established spelling. An unsigned panel can have an empty artist. |
| Year | `year`, `yearLabel`, `sortYear` | Use a number for a known creation year. For `1647–1651`, keep the full string as `yearLabel` and use 1647 for `year`. For a century, keep the label and use an approximate `sortYear` only for ordering. Omit unknown dates. |
| Category, Medium | `category`, `medium` | Use a broad type and the verified material or technique. |
| Museum / Gallery, City, Country | `museum`, `locationSeen` | Use the venue visited and join the place as `City, Country`. |
| Date Seen | `dateSeen` | Keep a known exact day private. For a month-only memory, enter `YYYY-MM` as text in the sheet. Never invent a day. Publish at most the year and month. |
| Placard Text | `placard` | Use the descriptive museum text. Leave blank for bare identification labels and unphotographed labels. Preserve paragraphs. |
| Image URL, Source URL | `image.src`, `museumUrl` | Use the direct reproduction and the authoritative object page respectively. |
| Personal Notes | `personalNote` | Keep private unless the user specifically wants their words on the site. |

Use the English label when present. For a translation, append a note such as “Translated from French.” Restore cut-off words only where the wording is clear. Ask about material gaps instead of inventing facts. Never fill a placard from a web essay or write a personal reaction for the collector.

## Keep browsing useful

Group watercolour paintings under `Painting`. Use `Prints & drawings` for prints, drawings and poster designs, including original studies. Keep specific techniques and formats such as watercolour, etching or gouache poster design searchable in `medium`.

Use `npm run catalogue:vocabulary` for current spellings. Prefer one existing `movement` and a few shared `themes`, `mood`, `personalTags` and `colors` values. Themes describe ideas, tags describe visible subjects, and moods describe atmosphere. Sample colours from the correct image. Avoid one-off filters. General wall texts can omit a style. New timeline groups need at least four relevant entries and a period and introduction in `data/styles.json`.

## Verify the reproduction

Check the inventory number, version, orientation and composition. Fetch the HTTPS image and verify it decodes. Prefer a stable museum image or Wikimedia Commons reproduction. Record its credit and only verified rights. Keep any image provenance note on the sheet’s Image URL cell. If a match fails, try another source. With no verified image, keep the source link and omit `image`.

Use a public reproduction for the local preview. From the root, replace the example input and ID below. Keep the uncropped aspect ratio and remove metadata.

```sh
magick /path/to/reproduction.jpg -auto-orient -thumbnail '640x640>' -strip -quality 85 public/images/catalogue/art-####.webp
```

Set `image.thumb` to `/images/catalogue/art-####.webp`. Galaxy makes its own square crop. Check the new item’s strongest connections for plausible neighbours before publishing.
