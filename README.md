# Nick’s Museum

Browse works and wall texts from museum visits, follow the collection through time or compare two connected works. All works searches the catalogue, including museum labels. Galaxy shows connections between entries.

The site reads a public snapshot of the catalogue. Edit `data/artworks.json` and keep the visit dates at month precision. The Excel file below demonstrates the optional importer with sample records.

- [Update the collection from Excel](docs/updating-collection.md)
- [Example workbook](examples/Museum-Collection.xlsx)
- [Work model and future extensions](docs/work-model.md)

## Local development

Use Node 24 for the built-in test runner with TypeScript support.

```sh
npm ci
npm run dev
```

After editing the source JSON directly, run `npm run gen:connections`. Spreadsheet imports already perform this step. Run `npm test`, `npm run lint` and `npm run build` before publishing. A push to main deploys GitHub Pages.
