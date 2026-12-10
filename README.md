# SAMONIDE — Portfolio

Personal portfolio of Sajid Montachir (samonide): Neovim plugins, CLI tools,
Zenith colorscheme, and systems work. Live at <https://samonide.com>.

Single-page React app with a generative sumi canvas hero, project case
studies, an interactive lab (C++ complexity analyzer, Zenith theme studio,
typing test), a ⌘K command palette, and light/dark themes.

## Run

Prerequisite: Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # http://localhost:3000
```

## Build & check

```sh
npm run build    # production build -> dist/
npm run preview  # preview the build
npm run lint     # tsc --noEmit
npm test         # unit tests (node:test via tsx)
```

No environment variables or backend needed. Deploy by serving `dist/` as
static files.

## Layout

- `src/data/samonideData.ts` — all content (profile, projects, links)
- `src/components/` — page sections and interactive pieces
- `src/utils/` — tested logic: filtering, typing metrics, C++ complexity
  analysis/highlighting, scroll chapters, sumi artwork engine

## Note

The contact form validates input, then posts to
[FormSubmit](https://formsubmit.co), which emails the note to the address
in `PROFILE.email`. First submission requires a one-time activation click
in that inbox.
