# Working on Nick’s Museum

The site is a public, static React app deployed from `main`. A private Google Sheet holds the visit log. They do not sync automatically. Work in the destinations the user requests. Keep private sheet links, exports, camera files, GPS coordinates, original filenames and exact visit days out of Git, including commit messages.

## Adding to the catalogue

1. Read [data/AGENTS.md](data/AGENTS.md) for matching, transcription, fields and images. Check the current branch and working tree before editing. Preserve unrelated changes.
2. Check the live sheet when it is part of the task. Read its headers, IDs, nearby examples and candidate matches. Compare against `data/artworks.json`. Join by stable ID. Row numbers and array positions can change. If an earlier attempt reached only one destination, reuse that ID and complete the missing side.
3. Prepare one batch of verified records. Run `npm run catalogue:vocabulary` once to see the current filters and counts. Resolve ambiguities together. Keep working on confirmed items.
4. For a sheet update, recheck the intended cells, preserve formatting and existing notes, write in one bounded batch and read back the changed rows. Verify both hyperlink targets. For the site, append or edit only the affected records in `data/artworks.json`. The Excel example uses a separate demo schema. Importing it would add sample entries.
5. Regenerate once per batch from the repository root. Use Node 24 and install dependencies with `npm ci` on a fresh checkout.

| Change | Command | Generated files to review |
| --- | --- | --- |
| Metadata or text only | `npm run gen:connections` | `public/data/artworks.json`, `public/data/connections.json` |
| Previews added, removed, reordered or changed | `npm run catalogue:refresh` with ImageMagick 7 | Both public JSON files plus `src/assets/galaxy.json` and `src/assets/galaxy.webp` |

## Before publishing

- Run `npm test && npm run lint && npm run build`. Check the diff for unintended changes, private data and missing WebPs. Generated files come from the scripts above.
- Compare changed IDs and shared fields across the requested destinations, accounting for visit precision. Inspect a new detail page at `/#works?work=art-####` and the relevant filter. For an image batch, check the local fallback and the matching Galaxy tiles.
- A push to `main` publishes to [museum.nickxie.ca](https://museum.nickxie.ca/). Respect the requested publication scope. For a deployment, check the remote head before pushing, wait for GitHub Pages, then verify the changed IDs in the live JSON, their images and the public links.
- Report the IDs, any unresolved fields and the destinations actually updated. If one update failed, say which side needs reconciliation.
