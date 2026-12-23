# graphite-test

Test repository for Graphite integration.

## Todo list

A single-page Todo list (React, TypeScript, Vite). Tasks have a title, an optional description, a status (To do, In progress, Completed) and a created date, and are stored in the browser's `localStorage`.

```sh
npm install
npm run dev     # development server
npm test        # unit and UI tests
npm run lint
npm run build   # production build in dist/
```

Requires Node 20 or later.

### Architecture

![C4 component diagram](docs/architecture.png)

The diagram source is `docs/architecture.puml` (C4-PlantUML). Regenerate it with `java -jar plantuml.jar -tpng docs/architecture.puml`.
