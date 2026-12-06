# Repository Guidelines

## Project Structure

Kanban Desk is a Nuxt 4 app built with Vue, TypeScript, Pinia, and SCSS. `app/pages/` and `app/layouts/` define routes and navigation. `app/components/` groups UI by feature, `app/stores/` holds Pinia state, and `app/composables/` holds reusable Vue logic. Shared SCSS tokens and mixins live in `app/assets/scss/`. Static assets belong in `public/`, and `DESIGN/` contains HTML and SCSS prototypes.

Nitro handlers live in `server/api/`, with board persistence in `server/utils/boardRepository.ts`. Put types and Zod schemas used by both client and server in `shared/` and import them via `#shared/`.

## Development Commands

Run these commands from the repository root with Node.js 22.21.0 or later.

- `npm ci` installs dependencies from the lockfile and prepares Nuxt.
- `npm run dev` starts the app at `http://localhost:3000` and seeds sample boards on first access.
- `npm run typecheck` checks TypeScript and Vue types.
- `npm run build` creates the production build. Use `npm run preview` to serve it locally.

## Coding Style

Use two-space indentation, single quotes in TypeScript, and `<script setup lang="ts">` for Vue components. Use PascalCase for components such as `BoardCard.vue`, `use` prefixes for composables such as `useCardPanel.ts`, and HTTP method suffixes for Nitro handlers such as `move.put.ts`. Reuse existing SCSS tokens and mixins for styling and breakpoints.

## Verification

GitHub Actions runs type checking and the production build on pull requests and pushes to `main`. For UI changes, check mobile, tablet, and desktop layouts in the production preview. For card changes, exercise the affected actions and reload the board to confirm persistence.

## Commits and Pull Requests

Use short, descriptive commit subjects. Recent history includes `fix:` for a navigation fix and `deploy` for deployment commits. In the PR, summarize the behavior change, list the checks you ran, link any related issue, and attach screenshots for visible changes. Keep local `.env` files and `.data/` out of commits. See `DEPLOY.md` for Vercel and Upstash Redis configuration.
