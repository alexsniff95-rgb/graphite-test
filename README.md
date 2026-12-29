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

### Vendored UI kit

`@devin/ds-kit` is installed from `vendor/devin-ds-kit.tgz`. Its SHA-512 is committed in `vendor/devin-ds-kit.tgz.sha512`, and `scripts/verify-vendor.mjs` checks the tarball against that file and against the `integrity` in `package-lock.json`. The check runs automatically before `npm install`/`npm ci`, `npm test` and `npm run build`, or manually with `npm run verify:vendor`.

To update the tarball, review its contents, replace it, then refresh the checksum and the lockfile entry (a plain `npm install` keeps the old `integrity`) and commit all three files:

```sh
(cd vendor && sha512sum devin-ds-kit.tgz > devin-ds-kit.tgz.sha512)
npm install --ignore-scripts ./vendor/devin-ds-kit.tgz
npm run verify:vendor
```

### Architecture

![C4 component diagram](docs/architecture.png)

The diagram source is `docs/architecture.puml` (C4-PlantUML). Regenerate it with `java -jar plantuml.jar -tpng docs/architecture.puml`.
