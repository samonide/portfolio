# SAMONIDE — Portfolio

Personal portfolio of Sajid Montachir (samonide): Neovim plugins, CLI tools,
Zenith colorscheme, and systems work. Live at <https://samonide.com>.

Single-page React app with a generative sumi canvas hero, project case
studies, an interactive lab (C++ complexity analyzer, Zenith theme studio,
typing test), a ⌘K command palette, and light/dark themes.

## Run

```sh
npm install
npm run dev      # http://localhost:3000
```

## Build & check

```sh
npm run build    # production build -> dist/
npm run preview  # preview the build
npm run lint     # tsc --noEmit
npx tsx --test src/utils/*.test.ts   # unit tests (node:test)
```

No environment variables or backend needed. Deploy by serving `dist/` as
static files.

## Layout

- `src/data/samonideData.ts` — all content (profile, projects, links)
- `src/components/` — page sections and interactive pieces
- `src/utils/` — tested logic: filtering, typing metrics, C++ complexity
  analysis/highlighting, scroll chapters, sumi artwork engine

## Note

The contact form is front-end only: it validates input and shows the note
locally, but does not send it anywhere. Use the email/links in the
Connect section to reach out.
