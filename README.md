# Kanban Desk

Kanban-Board mit Nuxt 4, TypeScript, Pinia und SCSS. Responsive für Desktop, Tablet und Mobile.

## Start

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # TypeScript prüfen
```

Deployment auf Vercel: siehe **[DEPLOY.md](DEPLOY.md)**.

Daten liegen lokal als JSON unter `.data/db/`, auf Vercel in Upstash Redis (`server/plugins/storage.ts`). Beim ersten Start wird ein Beispiel-Board angelegt;
zum Zurücksetzen den Ordner löschen.

## Struktur

```
shared/                  Typen & Zod-Schemas – von Client und Server genutzt (#shared/…)
server/
  api/boards/…           REST-Endpunkte (GET Board, POST/PATCH/DELETE Karte, PUT move)
  utils/boardRepository  Persistenz + Schreibsperre pro Board
  utils/seed             Startdaten
app/
  assets/scss/           abstracts (Tokens, Mixins – automatisch in jedem <style lang="scss">), base
  stores/                board (Daten + API), ui (Mobile-Spalte, Toasts)
  composables/           useCardPanel (Drawer-Zustand in der URL: ?card=… / ?new=…)
  components/
    app/                 AppSidebar (Desktop) · AppRail (Tablet) · AppTabbar (Mobile)
    board/               BoardHeader, BoardStats, BoardStatusTabs, BoardColumn, BoardCard
    card/                CardDrawer (anlegen / bearbeiten / löschen, seitlich), CardComments
    ui/                  UiIcon, UiAvatar, UiTag, UiModal, UiDrawer, UiProgress, …
  layouts/default.vue    Navigation je Breakpoint
  pages/board/[id].vue   Board-Seite
DESIGN/                  Statische HTML/SCSS-Entwürfe
```

## Breakpoints

| Ansicht | Breite      | Navigation         | Board                           |
|---------|-------------|--------------------|---------------------------------|
| Desktop | > 1180 px   | Sidebar            | alle Spalten nebeneinander      |
| Tablet  | 641–1180 px | Icon-Leiste        | alle Spalten, horizontal scroll |
| Mobile  | ≤ 640 px    | Tab-Leiste unten   | eine Spalte, Wechsel per Status-Tabs, „+“-Button |

## API

| Methode | Pfad                                         | Body                      |
|---------|----------------------------------------------|---------------------------|
| GET     | `/api/boards`                                | –                         |
| GET     | `/api/boards/:boardId`                       | –                         |
| POST    | `/api/boards/:boardId/cards`                 | Kartenfelder + `columnId` |
| PATCH   | `/api/boards/:boardId/cards/:cardId`         | Teilfelder                |
| DELETE  | `/api/boards/:boardId/cards/:cardId`         | –                         |
| PUT     | `/api/boards/:boardId/cards/:cardId/move`    | `{ toColumnId, toIndex }` |
