# Nick’s Museum

Browse works and wall texts from museum visits, follow the collection through time or compare two connected works. All works searches the catalogue, including museum labels. Galaxy shows connections between entries.

The site reads a public snapshot of the catalogue. Edit `data/artworks.json` and keep the visit dates at month precision. The Excel file below demonstrates the optional importer with sample records.

- [Catalogue workflow](AGENTS.md) and [entry guidelines](data/AGENTS.md)
- [Optional Excel import and connection scoring](docs/updating-collection.md)
- [Example workbook](examples/Museum-Collection.xlsx)
- [Work model and future extensions](docs/work-model.md)

## Local development

Use Node 24 for the built-in test runner with TypeScript support.

```sh
npm ci
npm run dev
```

Use `npm run catalogue:vocabulary` to see current group names and counts. After adding images, run `npm run catalogue:refresh` with ImageMagick 7. For metadata-only changes, `npm run gen:connections` is sufficient. Run `npm test`, `npm run lint` and `npm run build` before publishing. A push to main deploys GitHub Pages.
