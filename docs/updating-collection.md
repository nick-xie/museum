# Updating Nick’s Museum

The public collection lives in [data/artworks.json](../data/artworks.json). Keep IDs such as `art-0001` stable. The private catalogue is separate. To refresh the public data after a direct edit, run `npm run gen:connections`. Keep exact visit days, private photographs and unpublished notes out of the repository.

Use `category` for the type of entry and `placard` for descriptive label text, including any translation note. A standalone panel has category `Wall text` and can have a blank artist. Preserve approximate dates and ranges in `yearLabel`, with `year` or `sortYear` for ordering. Use `image.thumb` for the local preview, `image.src` for the full reproduction and `museumUrl` for the source record. Leave out the image when no match is verified.

The optional Excel importer uses the headings below. The [example workbook](../examples/Museum-Collection.xlsx) contains 12 sample works. Use a separate workbook for real edits. Importing the example into the live collection would add those samples. Edit fields outside the import format directly in the JSON.

## Add work to the collection

1. Give each work a permanent ID. Add the title, artist and any information you know. A different edition gets a different ID.
2. Review the descriptive fields. You can use the prompt below for suggestions. Keep the personal tags and notes in your own words.
3. Save the first sheet as part of an Excel workbook (`.xlsx`). Run these commands in the repository with Node 24. Install dependencies with `npm ci` the first time. Substitute the path to your working copy.

```sh
npm run import:works -- ~/Downloads/Museum-Collection.xlsx --dry-run
npm run import:works -- ~/Downloads/Museum-Collection.xlsx
git diff -- data/artworks.json public/data
npm test
npm run dev
```

The dry run lists added and updated IDs, counts the connections and leaves files unchanged. Check those IDs, particularly when editing titles. The second command validates all rows, merges them into `data/artworks.json` by ID, copies the collection to `public/data/artworks.json` and rebuilds `public/data/connections.json` from **all** works. The import runs locally. Publishing is a separate step. Only include notes and visit information you intend to share.

## Columns

| Heading | What to enter |
| --- | --- |
| ID, Title, Artist | Required on every row. Use lowercase letters, digits and single hyphens for IDs, such as `great-wave`. Use `Unknown` for an unidentified artist. |
| Year | A positive whole creation year. Within a style, the tour orders works by this year, breaking ties by title and showing undated works last. |
| Museum, Place seen, Date seen | Use the venue, city and country, and a visit month such as `2024-05`. The importer accepts a year alone and trims a full date or Excel date to its year and month. |
| Medium, Museum URL | A description such as “woodblock print” and the museum’s object page, where available. |
| Style, Themes, Colours, Mood | Separate multiple values with a vertical bar, as in `sea \| wind`. Reuse existing spellings for consistent filters. Style maps to the existing `movement` key for compatibility with the data and saved links. |
| Personal tags, Personal note | Your own list of tags, separated by vertical bars, and your reflection in plain text. |
| Historical context | A short passage for Through time. Check dates and claims against the relevant museum record, especially for works in a series. The example passages are drafts. |

A blank optional cell leaves the saved value in place. Enter `[clear]` to remove that field. Omitted rows stay in the collection, so a sheet with only new works also works. To retire an entry, remove it from your workbook and `data/artworks.json` and run `npm run gen:connections`. An ID change creates another work.

Existing image files, credits and rights stay attached to IDs. To add an image, place a permitted reproduction and thumbnail under `public/images/` and add the `image` object in `data/artworks.json` using an existing record as a guide. Run `npm run gen:connections` after direct JSON edits. A museum URL lets a visitor reach a work even if you cannot reproduce it.

## Optional prompt for a batch of new works

Use the public columns from the existing sheet as vocabulary, plus new rows and reference images or museum records. Leave private visit details and personal writing out of the input. Review the suggestions before pasting them into your workbook.

> Use the existing collection as a reference for vocabulary. For each new ID, return a table with ID, Style, Themes, Colours, Mood and Historical context. Preserve any approved values. Suggest up to two styles, four specific themes, three dominant colours and three moods. Use the same spelling and capitalisation for shared ideas. Separate list items with a vertical bar. Flag new vocabulary below the table. Leave unsupported fields blank. Base colours on the supplied image of the correct edition. Mark interpretations as suggestions.
>
> Write 35–55 words of historical context for a visitor. Connect the work to its time and point out one detail the viewer can find. Give the museum record or other reliable source for each ID in a separate review list. Flag uncertainties, including approximate dates. Leave the artist, title, date, personal note, tags and visits untouched. Never invent a visit or a personal reaction. Let the import script calculate the connections.

## How connections work

Galaxy uses one grid of small previews to reduce downloads and memory use. After adding, removing, reordering or replacing thumbnails, run `npm run catalogue:refresh` with ImageMagick 7 installed. It refreshes the public data and connections, then calls `node scripts/galaxyTiles.js`. Commit both `src/assets/galaxy.json` and `src/assets/galaxy.webp` together. The browser loads this grid when a visitor opens Galaxy. Artwork details still use individual images.

The script compares each pair of works once. A shared artist earns 5 points, each shared theme or style 3, each shared mood or personal tag 2 and each shared colour family 1. Matching ignores case and surrounding spaces. Related shades such as navy and blue count once. A score of at least 3 qualifies a pair for a two-way link. Personal notes, historical text, creation years and visit dates do not affect the score.

When the number of qualifying pairs exceeds four times the number of entries, the generator keeps each entry’s four highest scoring links. It keeps a pair if either entry selects the other. This lets a work with an unusual subject stay connected even when its neighbours have many stronger matches.

- **Nearby works** shows up to ten connected works, strongest first, with shared terms.
- **Galaxy** uses the same connections for its network.
- **Side by side** shows connected works by different artists when both have images. Featured pairs have custom questions in `Explore.tsx`. Other pairs use a general viewing question and follow in score order.
- **Through time** groups works by style independently of connection strength. It shows a single stop for each style that appears in the collection.

## Maintaining the timeline

The Style column controls membership. Prefer one of the existing broad styles. A general wall text can stay in All works without joining the timeline. Reuse themes, moods and tags across entries. The tour opens on the oldest dated example of each style. The arrows beside the artwork move within that style. Select the work count to see the full group in All works.

[The style reference](../data/styles.json) stores each style’s approximate period of peak activity and a short introduction. Use the same spelling as the workbook. Dates can overlap. They determine display order, and do not restrict membership.

New styles appear immediately after import. Until you add a reference entry, their dates are labelled “Collection” and reflect only the works in the museum. Their historical bar stays empty. Before publishing, include at least four entries per style and add the following fields once per style, then rebuild the site.

```json
{
  "Post-Impressionism & Symbolism": {
    "start": 1880,
    "end": 1910,
    "intro": "Artists took Impressionism in different directions. For Van Gogh, the colour and rhythm of each brushstroke could carry a feeling."
  }
}
```
