# Kanban Desk – Design

| Datei          | Ansicht                          |
|----------------|----------------------------------|
| `index.html`   | Desktop (mit responsiven Fallbacks) |
| `tablet.html`  | Tablet hoch & quer (768–1180 px) |
| `mobile.html`  | Smartphone (< 640 px)            |
| `preview.html` | Alle Geräte nebeneinander        |

## SCSS

```
scss/
├── abstracts/   _tokens.scss (Farben, Maße, Breakpoints) · _mixins.scss
├── base/        _root.scss (SASS-Maps → CSS-Variablen) · _reset.scss
├── components/  buttons, avatar, controls, card, column
├── layout/      topbar, sidebar (Desktop), rail (Tablet)
└── pages/       desktop.scss · tablet.scss · mobile.scss  → css/*.css
```

Kompilieren:

```bash
npx sass --no-source-map scss/pages:css          # einmalig
npx sass --no-source-map --watch scss/pages:css  # beim Bearbeiten
```

In Nuxt: `npm i -D sass`, dann `abstracts/` und `components/` nach `app/assets/scss/` übernehmen.
