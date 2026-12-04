# Kanban Desk – Technische Dokumentation

Wie die App aufgebaut ist, wie Daten fließen und wie sie auf Vercel kommt.
Einmalige Einrichtung von Vercel, Upstash und GitHub-Secrets: siehe **[DEPLOY.md](DEPLOY.md)**.

**Live:** https://desk-flow-beta.vercel.app · **Vercel-Projekt:** `desk-flow` (Team `maksim6`, Region `fra1`)

---

## Inhalt

1. [Überblick](#1-überblick)
2. [Lokal starten](#2-lokal-starten)
3. [Architektur](#3-architektur)
4. [Datenmodell](#4-datenmodell)
5. [Server: API, Speicher, gleichzeitige Änderungen](#5-server-api-speicher-gleichzeitige-änderungen)
6. [Client: Seiten, Stores, Drag & Drop](#6-client-seiten-stores-drag--drop)
7. [Styles und Responsive-Layout](#7-styles-und-responsive-layout)
8. [Deployment](#8-deployment)
9. [Fehlerbehebung](#9-fehlerbehebung)
10. [Grenzen und nächste Schritte](#10-grenzen-und-nächste-schritte)

---

## 1. Überblick

Kanban-Board für ein kleines Team: mehrere Boards, Karten mit Tags, Verantwortlichen, Priorität,
Fälligkeit, Checkliste und Kommentaren. Karten werden per Drag & Drop zwischen Spalten verschoben.
„Meine Aufgaben“ zeigt alle Karten des aktuellen Benutzers über alle Boards.

| Bereich | Technik |
|---|---|
| Framework | **Nuxt 4** (Vue 3, SSR), Quellcode in `app/` |
| Sprache | **TypeScript** strict |
| Zustand | **Pinia** (Setup-Stores) |
| Validierung | **Zod v4** – dieselben Schemas für Client und Server |
| Drag & Drop | **vue-draggable-plus** (SortableJS) |
| Styles | **SCSS**, scoped pro Komponente, Tokens & Mixins global |
| Server | **Nitro** (in Nuxt enthalten), REST-Endpunkte unter `server/api` |
| Speicher | **unstorage**: lokal JSON-Dateien, auf Vercel **Upstash Redis** |
| Hosting | **Vercel** (Serverless Functions, Region Frankfurt) |
| CI/CD | **GitHub Actions** |

---

## 2. Lokal starten

Voraussetzung: **Node.js ≥ 22.21** (`node -v`).

```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck    # TypeScript prüfen
npm run build        # Production-Build wie auf Vercel
npm run preview      # Production-Build lokal starten
```

- Daten liegen lokal in **`.data/db/boards/<id>`** (JSON, in `.gitignore`).
- Beim ersten Request werden zwei Beispiel-Boards angelegt (`server/utils/seed.ts`).
- **Zurücksetzen:** Server stoppen, `rm -rf .data/db`, neu starten.
- Wird ein Paket installiert, während `npm run dev` läuft, den Dev-Server **neu starten**
  (sonst Fehler wie „sass-embedded not found“ oder „@pinia/nuxt could not be loaded“).

> **Wichtig:** Styles immer auch mit `npm run build && npm run preview` prüfen –
> die CSS-Reihenfolge im Production-Build unterscheidet sich von Dev (siehe [Kapitel 7](#css-regel-eltern-stylen-kind-komponenten)).

---

## 3. Architektur

```
┌──────────────────────── Browser ────────────────────────┐
│  pages/  ──▶  components/  ──▶  stores/ (Pinia)         │
│                                    │ $fetch             │
└────────────────────────────────────┼────────────────────┘
                                     ▼
┌──────────────────── Nitro (Server) ─────────────────────┐
│  server/api/*.ts      Zod-Validierung (shared/schemas)  │
│        │                                                │
│        ▼                                                │
│  server/utils/boardRepository.ts                        │
│        │  Warteschlange + Versionsprüfung               │
│        ▼                                                │
│  useStorage('db')  ◀── server/plugins/storage.ts        │
└────────┼───────────────────────────────┼────────────────┘
         ▼ lokal                         ▼ Vercel
   .data/db/*.json               Upstash Redis (kanban:boards:<id>)
```

### Ordnerstruktur

```
shared/                      von Client UND Server genutzt (Import: #shared/…)
  types/kanban.ts            Board, Column, Card, Comment, Tag, Member, TaskItem …
  schemas/card.ts            Zod: createCard, updateCard, moveCard, createComment

server/
  api/                       REST-Endpunkte (Dateiname = Route + Methode)
  plugins/storage.ts         wählt den Speicher zur Laufzeit (fs oder Upstash)
  utils/boardRepository.ts   Lesen/Schreiben, Warteschlange, Versionsprüfung
  utils/seed.ts              Startdaten
  utils/tasks.ts             „Meine Aufgaben“ über alle Boards

app/
  app.vue, error.vue         Einstieg, Fehlerseite
  layouts/default.vue        Shell: Navigation je Breakpoint + <main>
  pages/
    index.vue                Weiterleitung auf das erste Board
    board/[id].vue           Board-Seite
    tasks.vue                Meine Aufgaben
  stores/
    board.ts                 aktuelles Board, Board-Liste, alle Karten-Aktionen
    myTasks.ts               Meine Aufgaben
    ui.ts                    aktive Mobile-Spalte, Toasts
  composables/
    useCardPanel.ts          Drawer-Zustand in der URL (?card= / ?new=)
    useNavigation.ts         Navigationseinträge
    useOverlay.ts            Scroll-Sperre / Escape für Modal & Drawer
  components/
    app/                     AppSidebar (Desktop), AppRail (Tablet), AppTabbar (Mobile)
    board/                   BoardHeader, BoardStats, BoardStatusTabs, BoardColumn, BoardCard
    card/                    CardDrawer (anlegen/bearbeiten/löschen), CardComments
    task/                    TaskRow
    ui/                      UiIcon, UiAvatar, UiAvatarStack, UiTag, UiProgress,
                             UiPriority, UiModal, UiDrawer, UiToast
  assets/scss/               abstracts (Tokens, Mixins), base (Reset, Controls), main.scss
  utils/                     kanban.ts (Datum, Fortschritt, uid), navigation.ts

DESIGN/                      statische HTML/SCSS-Entwürfe (Desktop, Tablet, Mobile)
.github/workflows/           ci.yml, deploy.yml
vercel.json                  Vercel-Konfiguration
```

Nuxt importiert Komponenten, Composables, Stores und `utils` **automatisch** – es gibt kaum
`import`-Zeilen. Komponentennamen ergeben sich aus dem Pfad: `components/board/BoardCard.vue` → `<BoardCard>`.

---

## 4. Datenmodell

Ein **Board** ist ein einziges JSON-Dokument mit allem, was dazugehört (`shared/types/kanban.ts`):

```ts
Board {
  id, title, subtitle, color,
  position          // Reihenfolge in der Navigation
  version           // wird bei jedem Speichern +1 (Konflikterkennung)
  columns: Column[] // Reihenfolge der Spalten
  cards:   Card[]   // alle Karten des Boards, ungeordnet
  tags:    Tag[]
  members: Member[]
}

Column { id, title, color, wipLimit, isDone, cardIds: string[] }   // cardIds = Reihenfolge!
Card   { id, title, description, tagIds, assigneeIds, priority, dueDate,
         checklist: ChecklistItem[], comments: Comment[], createdAt, updatedAt }
Comment { id, authorId, text, createdAt }
```

**Wichtig:** Die Position einer Karte steht **nicht** in der Karte, sondern in `column.cardIds`.
Verschieben ändert nur die `cardIds`-Arrays.

`isDone` markiert die Erledigt-Spalte – zählt für Statistik, durchgestrichene Karten und
„Als erledigt markieren“ in Meine Aufgaben.

**Startdaten** (`seed.ts`): Boards `website-relaunch` (Position 0) und `mobile-app` (Position 1),
Mitglieder `ms`, `ak`, `lb`, `jw`.

**Ältere Daten** werden beim Lesen angepasst (`normalize()` im Repository): fehlende `version`
und `comments` werden ergänzt, das entfernte Feld `cover` gelöscht. Neue Felder dort ebenfalls nachrüsten.

---

## 5. Server: API, Speicher, gleichzeitige Änderungen

### Endpunkte

| Methode | Pfad | Body | Antwort |
|---|---|---|---|
| GET | `/api/boards` | – | `BoardSummary[]` (für Navigation) |
| GET | `/api/boards/:boardId` | – | `Board` (komplett) |
| POST | `/api/boards/:boardId/cards` | Kartenfelder + `columnId` | `Card` (201) |
| PATCH | `/api/boards/:boardId/cards/:cardId` | beliebige Kartenfelder | `Card` |
| DELETE | `/api/boards/:boardId/cards/:cardId` | – | – |
| PUT | `/api/boards/:boardId/cards/:cardId/move` | `{ toColumnId, toIndex }` | `Column[]` |
| POST | `/api/boards/:boardId/cards/:cardId/comments` | `{ text }` (1–2000 Zeichen) | `Comment` (201) |
| DELETE | `/api/boards/:boardId/cards/:cardId/comments/:commentId` | – | – (403 wenn fremd) |
| GET | `/api/me/tasks` | – | `{ user, tasks: TaskItem[] }` |

Jeder Endpunkt ist dünn: Parameter lesen → Body mit Zod prüfen (`readValidatedBody`) →
Funktion aus `boardRepository.ts` aufrufen. Ungültige Eingaben ergeben **400**.
Unbekannte Tag- und Mitglieder-IDs werden still entfernt (`sanitizeRefs`).

**Fehlercodes:** 400 ungültig · 403 fremder Kommentar · 404 Board/Karte/Kommentar fehlt ·
409 gleichzeitige Änderung (siehe unten) · 500 Speicher nicht erreichbar.

### Speicherwahl (`server/plugins/storage.ts`)

Beim Start des Servers entscheidet das Plugin, wohin `useStorage('db')` schreibt:

| Bedingung | Speicher |
|---|---|
| `KV_REST_API_URL` + `KV_REST_API_TOKEN` gesetzt (oder `UPSTASH_REDIS_REST_URL/_TOKEN`) | **Upstash Redis**, Schlüssel-Präfix `kanban:` |
| keine Zugangsdaten, aber `VERCEL` gesetzt | **Fehler** „Kein Datenspeicher …“ (Dateisystem auf Vercel ist schreibgeschützt) |
| keine Zugangsdaten, lokal | **Dateien** in `.data/db` |

- Die Variablen werden **zur Laufzeit** gelesen, nicht beim Build – Zugangsdaten landen nie im Bundle.
- Der Upstash-Treiber wird erst beim ersten Zugriff geladen (`lazyDriver`), lokal wird er nie gebraucht.
- Schlüssel in Redis: `kanban:boards:website-relaunch`, `kanban:boards:mobile-app`, …
  Ansehen: Vercel → **Storage** → Datenbank → **Data Browser**.

### Gleichzeitige Änderungen (`mutate` im Repository)

Jede Änderung läuft als **Lesen → Ändern → Speichern des ganzen Boards**. Damit sich zwei
Änderungen nicht gegenseitig überschreiben:

1. **Warteschlange pro Board** – innerhalb einer Server-Instanz laufen Änderungen am selben Board nacheinander.
2. **Versionsprüfung** – Vercel startet mehrere Instanzen parallel. Direkt vor dem Speichern wird
   `version` erneut gelesen. Hat jemand anderes inzwischen gespeichert, wird die Änderung auf dem
   neuen Stand **wiederholt** (max. 3 Versuche), danach **409**.

Für ein Team-Board reicht das. Bei vielen gleichzeitigen Nutzern wäre eine Datenbank mit
Transaktionen und einzelnen Datensätzen pro Karte der nächste Schritt.

---

## 6. Client: Seiten, Stores, Drag & Drop

### Seitenaufbau

1. `layouts/default.vue` lädt per `useAsyncData` die **Board-Liste** und **Meine Aufgaben**
   (für Navigation und Zähler). Das passiert beim SSR auf dem Server; der Browser bekommt
   fertiges HTML und übernimmt den Zustand (Hydration).
2. `pages/index.vue` leitet auf das erste Board weiter (`/board/website-relaunch`).
3. `pages/board/[id].vue` lädt das Board in den `board`-Store; unbekannte ID → 404-Seite.
4. `pages/tasks.vue` zeigt Meine Aufgaben aus dem `myTasks`-Store.

### Stores

**`board`** – Quelle der Wahrheit für das geöffnete Board.

- Getter: `columns`, `cardMap`/`tagMap`/`memberMap` (schneller Zugriff per ID), `stats`,
  `cardsOf(columnId)`, `columnOf(cardId)`.
- Aktionen rufen die API auf und übernehmen danach die **Antwort des Servers** in den Zustand
  (`createCard`, `updateCard`, `deleteCard`, `addComment`, `deleteComment`).
- Nach jeder Kartenänderung wird `myTasks` im Hintergrund neu geladen (Zähler in der Navigation).

**`myTasks`** – `open` / `done`, `complete(task)` verschiebt die Karte in die Erledigt-Spalte ihres Boards.

**`ui`** – aktive Spalte auf Mobile (`mobileColumnId`), Toast-Meldungen (`notify`).

**Aktueller Benutzer:** Es gibt noch keinen Login. Der Benutzer ist fest `ms`
(`runtimeConfig.public.currentUserId`, überschreibbar mit `NUXT_PUBLIC_CURRENT_USER_ID`).

### Karten-Drawer und URL

Der Drawer wird **über die URL** gesteuert (`useCardPanel`):

| URL | Bedeutung |
|---|---|
| `/board/website-relaunch?card=<id>` | Karte bearbeiten – Link kann geteilt werden |
| `/board/website-relaunch?new=<columnId>` | neue Karte in dieser Spalte |

Schließen entfernt die Parameter. Dadurch funktionieren Neuladen und Zurück-Taste.

### Drag & Drop (optimistisch)

```
Karte loslassen
  → vue-draggable-plus setzt column.cardIds lokal (v-model → setColumnCardIds)   UI ist sofort aktuell
  → @add / @update → store.moveCard(cardId, columnId, newIndex)
  → PUT /move  → Server speichert, antwortet mit allen Spalten
  → Store übernimmt die Spalten vom Server
  bei Fehler: Board neu laden + Toast „Verschieben fehlgeschlagen“
```

- Auf Touch-Geräten startet das Ziehen erst nach **180 ms** Halten (sonst würde Scrollen Karten verschieben).
- `forceFallback` sorgt für dasselbe Verhalten in allen Browsern; Klassen `card--ghost` (Platzhalter)
  und `card--dragging` (gezogene Karte) stylen den Vorgang.
- Auf Mobile ist immer nur eine Spalte sichtbar; Status-Wechsel über die Tabs oder im Drawer.

---

## 7. Styles und Responsive-Layout

### Aufbau

- `assets/scss/abstracts/` – **Tokens** (`_tokens.scss`: Farben, Radien, Schatten, Maße, Breakpoints)
  und **Mixins** (`_mixins.scss`). Werden per `vite.css.preprocessorOptions.scss.additionalData`
  automatisch in **jede** SCSS-Datei und jedes `<style lang="scss">` eingebunden – kein `@use` nötig.
- `assets/scss/base/` – Reset, CSS-Variablen (`:root`), gemeinsame Controls (`.btn`, `.icon-btn`,
  `.chip`, `.field`, `.input`, `.sr-only`). Einmal global über `main.scss`.
- Komponenten-Styles sind **`scoped`** und nutzen BEM (`.card`, `.card__title`, `.card--done`).

### Breakpoints

| Ansicht | Breite | Mixin | Navigation | Board |
|---|---|---|---|---|
| Desktop | > 1180 px | `up(tablet)` | Sidebar | alle Spalten nebeneinander |
| Tablet | 641–1180 px | `only-tablet` | Icon-Leiste (Rail) | alle Spalten, horizontal scrollbar |
| Mobile | ≤ 640 px | `down(mobile)` | Tab-Leiste unten | eine Spalte, Status-Tabs, „+“-Button |

Welche Navigation sichtbar ist, entscheidet **nur** `layouts/default.vue`. Alle drei Komponenten
sind immer im HTML, per CSS wird je Breakpoint nur eine angezeigt.

### CSS-Regel: Eltern stylen Kind-Komponenten

> **Ursache des Live-Fehlers vom 04.12.2026** (alle drei Navigationen gleichzeitig sichtbar).

Setzt eine Eltern-Komponente eine Eigenschaft auf das Root-Element einer Kind-Komponente,
die das Kind selbst auch setzt, gewinnt bei gleicher Spezifität die **spätere** Regel im CSS.
Diese Reihenfolge ist im **Production-Build anders als in Dev**.

```scss
// FALSCH – gleich stark wie .rail { display: flex } in AppRail.vue
.shell__rail { display: none; }

// RICHTIG – stärker, unabhängig von der Reihenfolge
.shell > .shell__rail { display: none; }
```

Regel: Wenn ein Eltern-Style `display`, `color`, `margin` o. Ä. einer **Kind-Komponente**
überschreibt, immer mit dem Kind-Kombinator (`.eltern > .klasse`) schreiben.
So umgesetzt in `default.vue`, `pages/board/[id].vue`, `BoardHeader.vue`, `TaskRow.vue`, `UiAvatarStack.vue`.

---

## 8. Deployment

### Umgebungen

| | Lokal | Vercel Production |
|---|---|---|
| URL | http://localhost:3000 | https://desk-flow-beta.vercel.app |
| Server | `nuxt dev` | Vercel Serverless Function (Node 22, Region `fra1`) |
| Daten | `.data/db` | Upstash Redis `upstash-kv-pink-paddle` |
| Variablen | keine nötig | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (von der Upstash-Integration gesetzt) |

### Branches

```
main     Entwicklung. Jeder Push → CI (Typecheck + Build), kein Deployment.
deploy   Was live ist. Jeder Push → Deployment auf Vercel.
         Spiegelt main – hier NIE direkt committen.
```

### Weg 1 (Standard): GitHub Actions

```
git push origin main:deploy
        │
        ▼
.github/workflows/deploy.yml
  Job check:   npm ci → npm run typecheck          ── rot? → kein Deployment
  Job deploy:  vercel pull   (Projekt-Einstellungen + Variablen holen)
               vercel build  (Build auf dem GitHub-Runner)
               vercel deploy --prebuilt --prod     (fertiges Ergebnis hochladen)
        │
        ▼
Vercel schaltet die neue Version auf desk-flow-beta.vercel.app
```

- Läuft auch manuell: GitHub → **Actions → Deploy to Vercel → Run workflow**.
- Es läuft nie mehr als ein Deployment gleichzeitig (`concurrency`).
- Benötigte GitHub-Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (siehe DEPLOY.md, Schritt 5–6).
- Vercel baut **nicht** selbst bei Git-Pushes (`vercel.json` → `git.deploymentEnabled: false`),
  sonst gäbe es zwei Deployments pro Push.

**Release-Ablauf:**

```bash
git checkout main
git add … && git commit -m "…"
git push origin main            # CI prüft
git push origin main:deploy     # geht live
```

### Weg 2 (Notfall): Vercel CLI direkt

```bash
npx vercel deploy --prod
```

Lädt den **lokalen Ordner** direkt zu Vercel hoch und baut dort – ohne Git, ohne GitHub,
ohne Typecheck. Braucht `npx vercel login` und `.vercel/project.json` (aus `npx vercel link`).

Achtung:
- Es wird deployt, **was gerade im Ordner liegt** – auch nicht committete Änderungen und
  auch ein falscher Branch. Vorher `git status` und `git branch` prüfen!
- Der nächste Push auf `deploy` überschreibt diesen Stand. Den Fix also danach auf `main`
  committen und nach `deploy` bringen.

### Rollback

Vercel → Projekt → **Deployments** → funktionierendes Deployment → **⋯ → Promote to Production**
(oder `npx vercel rollback`). Wirkt sofort, ohne Neubau. Danach den Fehler auf `main` beheben.

### Umgebungsvariablen ändern

Vercel → Projekt → **Settings → Environment Variables**. Änderungen gelten erst für **neue**
Deployments – danach neu deployen (Run workflow).

### Dateien rund ums Deployment

| Datei | Zweck | Ins Git? |
|---|---|---|
| `.github/workflows/deploy.yml` | Deployment bei Push auf `deploy` | ja |
| `.github/workflows/ci.yml` | Prüfung bei PR und Push auf `main` | ja |
| `vercel.json` | Nuxt, Region `fra1`, keine Vercel-Git-Deployments | ja |
| `server/plugins/storage.ts` | Speicherwahl Upstash / Dateien | ja |
| `package.json` → `engines.node` | Node ≥ 22.21 | ja |
| `.vercel/` | lokale Verknüpfung mit dem Vercel-Projekt | **nein** (`.gitignore`) |
| `.env*` | lokale Variablen | **nein** |
| `.data/` | lokale Daten | **nein** |

---

## 9. Fehlerbehebung

| Symptom | Ursache | Lösung |
|---|---|---|
| Live sieht anders aus als lokal (Layout kaputt, Elemente doppelt) | CSS-Reihenfolge im Production-Build | Regel aus [Kapitel 7](#css-regel-eltern-stylen-kind-komponenten); lokal mit `npm run build && npm run preview` prüfen |
| Live 500, Log: `ENOENT … /var/task/.data/db/…` | Alter Code ohne `server/plugins/storage.ts` deployt (z. B. vom falschen Branch) | Von `main` neu deployen; im Zweifel Rollback |
| Live 500 „Kein Datenspeicher …“ | Upstash nicht verbunden oder Variablen fehlen | Storage verbinden (DEPLOY.md Schritt 4), dann neu deployen |
| `git push origin main:deploy` wird abgelehnt („non-fast-forward“) | Auf `deploy` wurde direkt committet | Einmalig `git push --force-with-lease origin main:deploy` – `deploy` soll nur `main` spiegeln |
| Workflow „Project not found“ / Token ungültig | Secrets fehlen oder Token abgelaufen | DEPLOY.md Schritt 5–6 |
| Workflow: `You defined "--token", but it's missing a value` | Secret `VERCEL_TOKEN` fehlt (GitHub setzt dann leeren Text ein) | Token erstellen, als **Repository secret** anlegen |
| Workflow: `No Output Directory named "dist" found` | Nuxt hat auf dem Runner „GitHub Actions“ erkannt und einen Node-Server gebaut | Im Build-Schritt `NITRO_PRESET: vercel` setzen (ist in `deploy.yml` drin) |
| Workflow rot bei Typecheck | TypeScript-Fehler | lokal `npm run typecheck` |
| 409 beim Speichern | Zwei Änderungen exakt gleichzeitig | erneut versuchen |
| Lokal „Cannot find package …“ / „could not be loaded“ | Dev-Server lief während `npm install` | Dev-Server neu starten |
| Lokal alte/kaputte Daten | `.data/db` aus älterer Version | `rm -rf .data/db` |

**Logs ansehen:** Vercel → Projekt → **Logs**, oder
`npx vercel logs <deployment-url>` (URL aus **Deployments**).

---

## 10. Grenzen und nächste Schritte

- **Kein Login:** Jeder mit der URL kann Karten ändern und löschen; Benutzer ist fest `ms`.
  Haupt-URL nicht öffentlich teilen. Nächster Schritt: Authentifizierung (z. B. `nuxt-auth-utils`).
- **Boards, Spalten, Tags, Mitglieder** kommen aus den Startdaten und sind in der App nicht editierbar.
- **Ganzes Board pro Schreibzugriff:** einfach und für ein Team ausreichend; bei vielen Nutzern
  auf eine Datenbank mit Datensätzen pro Karte umstellen.
- **Keine Live-Aktualisierung:** Änderungen anderer erscheinen erst nach Neuladen.
