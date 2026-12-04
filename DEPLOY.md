# Deployment auf Vercel – Schritt für Schritt

Die App wird über **GitHub Actions** auf Vercel deployt: Jeder Push auf den Branch `deploy`
prüft den Code und veröffentlicht ihn. Die Daten liegen auf Vercel in **Upstash Redis**
(lokal weiterhin in `.data/db`).

```
main ──(Release)──▶ deploy ──▶ GitHub Actions ──▶ Typecheck ──▶ Build ──▶ Vercel (Production)
                                                                              │
                                                                       Upstash Redis
```

Die Einrichtung (Schritte 1–7) ist **einmalig** und dauert ca. 20 Minuten.

---

## Voraussetzungen

- [ ] Vercel-Konto (Hobby reicht): https://vercel.com/signup
- [ ] GitHub-Repository `desk-flow` mit dem Code auf `main`
- [ ] Lokal **Node.js 22** (`node -v` → `v22.x`). Falls nicht: `nvm install 22 && nvm use 22`

---

## 1. Lokal prüfen

Bevor etwas online geht, muss es lokal fehlerfrei bauen:

```bash
npm ci
npm run typecheck
npm run build
```

Alle drei Befehle müssen ohne Fehler durchlaufen.

---

## 2. Code auf GitHub bringen

```bash
git add .
git commit -m "Deployment vorbereiten"
git push origin main
```

Auf GitHub unter **Actions** startet jetzt der Workflow **CI** (Typecheck + Build). Er muss grün werden.

---

## 3. Vercel-Projekt anlegen und verknüpfen

Im Projektordner:

```bash
npx vercel login
npx vercel link
```

Die Fragen von `vercel link` so beantworten:

| Frage | Antwort |
|---|---|
| Set up “…/kanban_desk”? | **Y** |
| Which scope? | dein Konto (z. B. `maksim_88's projects`) |
| Link to existing project? | **N** |
| Project name? | `desk-flow` |
| In which directory is your code located? | `./` |
| Want to modify these settings? | **N** (Nuxt wird automatisch erkannt) |

Danach gibt es die Datei `.vercel/project.json` (steht in `.gitignore`, wird nicht committet):

```bash
cat .vercel/project.json
# {"projectId":"prj_…","orgId":"team_…"}
```

**Beide Werte notieren** – sie werden in Schritt 6 gebraucht.

**Node-Version im Projekt setzen:** Vercel-Dashboard → Projekt `desk-flow` → **Settings → Build and Deployment
→ Node.js Version → 22.x** → Save.

> Vercel soll **nicht** selbst bei jedem Git-Push bauen – das übernimmt GitHub Actions.
> Dafür sorgt bereits `vercel.json` (`"git": { "deploymentEnabled": false }`).

---

## 4. Datenbank anlegen (Upstash Redis)

1. Vercel-Dashboard → **Storage** → bei **Upstash** auf **›** klicken
2. **Upstash for Redis** → **Create**
3. Einstellungen:
   - **Primary Region:** Frankfurt, Germany (`eu-central-1`) – gleiche Region wie die
     Server-Funktionen (`"regions": ["fra1"]` in `vercel.json`), sonst geht jede Anfrage über den Atlantik
   - **Read Regions:** leer lassen
   - **Eviction:** **aus** – sonst löscht Upstash bei vollem Speicher Daten (= Boards)
   - **Prod Pack:** aus
   - **Plan:** Free
   - **Name:** `desk-flow`
4. **Create** → danach **Connect Project** → Projekt `desk-flow` wählen
   → Umgebungen **Production** und **Preview** anhaken → **Connect**

**Kontrolle:** Projekt → **Settings → Environment Variables**. Dort müssen stehen:

- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

> Heißen sie stattdessen `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, ist das auch in Ordnung –
> die App erkennt beide Varianten (`server/plugins/storage.ts`).

Beim ersten Aufruf legt die App die Beispiel-Boards automatisch in Redis an.

---

## 5. Vercel-Token erstellen

1. https://vercel.com/account/tokens → **Create Token**
2. **Name:** `github-actions-desk-flow`
3. **Scope:** dein Konto
4. **Expiration:** z. B. 1 Jahr (Erinnerung im Kalender setzen!)
5. **Create** → Token **sofort kopieren** (wird nur einmal angezeigt)

---

## 6. Secrets in GitHub hinterlegen

GitHub → Repository `desk-flow` → **Settings → Secrets and variables → Actions → New repository secret**

| Name | Wert |
|---|---|
| `VERCEL_TOKEN` | Token aus Schritt 5 |
| `VERCEL_ORG_ID` | `orgId` aus `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | `projectId` aus `.vercel/project.json` |

Namen exakt so schreiben (Großbuchstaben, Unterstriche).

---

## 7. Zugriff schützen (empfohlen)

Die App hat **noch keinen Login** – wer die URL kennt, kann Karten ändern und löschen.

Vercel → Projekt → **Settings → Deployment Protection → Vercel Authentication** einschalten.

> Auf dem Hobby-Tarif schützt das die Preview- und Deployment-URLs, **nicht** die
> Haupt-Domain (`desk-flow.vercel.app`). Die Haupt-Domain also nicht öffentlich teilen,
> bis ein Login eingebaut ist.

---

## 8. Erstes Deployment

```bash
git branch deploy
git push -u origin deploy
```

Auf GitHub → **Actions** → Workflow **Deploy to Vercel** beobachten:

1. **check** – Abhängigkeiten installieren, Typecheck
2. **deploy** – Vercel-Einstellungen holen, bauen, hochladen

Wenn beide grün sind, steht die URL in der Zusammenfassung des Laufs
(und im Vercel-Dashboard unter **Deployments**).

---

## 9. Testen

1. URL öffnen → Board „Website Relaunch“ erscheint
2. Eine Aufgabe anlegen, Seite neu laden → Aufgabe ist noch da
3. Karte per Drag & Drop verschieben, neu laden → Position bleibt
4. Optional: Vercel → **Storage → desk-flow → Data Browser** → Schlüssel `kanban:boards:…` sind sichtbar

---

## Jedes weitere Release

Auf `main` arbeiten wie gewohnt. Wenn ein Stand live gehen soll:

```bash
git push origin main:deploy
```

Das setzt `deploy` auf den Stand von `main` und startet das Deployment.
Auf `deploy` selbst **nie direkt committen**.

Manuell (ohne Push): GitHub → **Actions → Deploy to Vercel → Run workflow**.

---

## Fehlerbehebung

| Problem | Ursache | Lösung |
|---|---|---|
| Seite zeigt **500** mit „Kein Datenspeicher …“ | Upstash nicht verbunden, oder erst **nach** dem Deployment verbunden | Schritt 4 prüfen, dann neu deployen: **Actions → Deploy to Vercel → Run workflow**. Umgebungsvariablen gelten erst für neue Deployments. |
| Workflow: „Project not found“ / „No existing credentials“ | Secrets falsch oder fehlen | Schritt 6 prüfen – Namen und Werte exakt aus `.vercel/project.json` |
| Workflow: „The specified token is not valid“ | Token abgelaufen oder falsch kopiert | Neuen Token erstellen (Schritt 5), Secret `VERCEL_TOKEN` ersetzen |
| Workflow-Schritt **Typecheck** rot | TypeScript-Fehler im Code | Lokal `npm run typecheck`, Fehler beheben, erneut pushen |
| Warnung zur Node-Version | Projekt steht nicht auf 22.x | Schritt 3, Node.js Version auf 22.x |
| **409** beim Speichern | Zwei Änderungen exakt gleichzeitig | Erneut versuchen – die App lädt das Board automatisch neu |
| Zwei Deployments pro Push | Vercel-Git-Integration baut zusätzlich | Prüfen, dass `vercel.json` committet ist (`deploymentEnabled: false`) |

---

## Überblick der beteiligten Dateien

| Datei | Zweck |
|---|---|
| `.github/workflows/deploy.yml` | Deployment bei Push auf `deploy` |
| `.github/workflows/ci.yml` | Prüfung bei Pull Requests und Push auf `main` |
| `vercel.json` | Framework Nuxt, Vercel-eigene Git-Deployments aus |
| `server/plugins/storage.ts` | Speicherwahl: Upstash (Vercel) oder `.data/db` (lokal) |
| `package.json` → `engines.node` | Node ≥ 22.21 |
