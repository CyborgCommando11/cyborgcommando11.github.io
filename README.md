# Cyborg Project Intelligence

A browser-local edition of the project intelligence console, served at https://cyborgcommando11.github.io/. Use the sidebar to open Projects, Ideas, Research, Repositories, Architecture, Reports or Settings. Direct links and refreshes work at each section’s own URL.

The first visit starts an example workspace. Edits persist in this browser profile. Repository inspection queries GitHub’s public API when requested. Planning uses the offline template. Reports can be downloaded from the Reports page.

## Build and publish

Use Node.js 24.12 or later. Run `npm ci` and `npm run build`. Vite builds the frontend into `docs/` and writes a static entry page for each module in `src/modules.ts`. Commit the source and rebuilt `docs/` to main. GitHub Pages publishes from the main branch’s docs directory.
