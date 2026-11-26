# Untitled Gallery (placeholder name)

A premium gallery-marketplace for original art and handmade work from Pakistan.

- **Master plan:** [docs/BLUEPRINT.md](docs/BLUEPRINT.md)
- **Working rules for Claude:** [CLAUDE.md](CLAUDE.md)

## Run it on your computer

```powershell
npm run dev
```

Then open http://localhost:3000. The design system lives at http://localhost:3000/styleguide.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site locally; updates instantly as files change |
| `npm run build` | Builds the production version (catches errors before going live) |
| `npm run lint` | Checks code for common mistakes |

## Where things live

| Folder | Contents |
|---|---|
| `app/` | Pages (each folder is a URL) |
| `components/` | Reusable building blocks: `ui/`, `artwork/`, `motion/` |
| `lib/` | Helpers, data shapes (`types.ts`), data access (`data/`) |
| `styles/` | Textures and category studio themes |
| `public/samples/` | Placeholder artwork (to be replaced with real artwork) |
| `docs/` | Plans and decisions |
