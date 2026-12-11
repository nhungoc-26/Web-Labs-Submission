# AGENTS.md

Instructions for AI coding agents (Copilot, Codex, Gemini CLI, Cursor, Windsurf) working on
**Lab 6** (`lab6/exercise/`). Humans: see the README of each sprint folder.

## Project map

Every folder below is an independent npm project: run `npm install` inside it.

| Path (relative to `lab6/exercise/`) | What | Stack |
| --- | --- | --- |
| `ex 0.1 vs 0.2 - sprint1/` | Social Evidence Feed shell | React 19, Vite, TS strict, Zod 4, Firebase modular, pusher-js |
| `ex 1.1 vs 1.2 - sprint2/client/` | Feed + signed direct image upload | same as Sprint 1 + XHR upload progress |
| `ex 1.1 vs 1.2 - sprint2/server/` | Signing + posts API | Express 5, Mongoose 9, multer 2.x, Zod 4, firebase-admin |
| `ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit/` | Web-dev audit MCP server | `@modelcontextprotocol/server` v2, `zod/v4` |
| `ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/qa-agent/` | Bounded QA agent | AI SDK `ToolLoopAgent`, Playwright MCP, DevTools MCP |

If a folder adds its own `AGENTS.md`, the file closest to the code you edit wins.

## Setup

```bash
cd "ex 0.1 vs 0.2 - sprint1" && npm install && npm run dev          # http://127.0.0.1:5173
cd "ex 1.1 vs 1.2 - sprint2/server" && cp .env.example .env && npm install && npm run dev
cd "ex 1.1 vs 1.2 - sprint2/client" && cp .env.example .env && npm install && npm run dev
```

`.env` files hold secrets and are git-ignored. Only `VITE_*` variables may reach the browser.

## Commands you must run before proposing a change

Run them inside every folder you touched:

```bash
npm run typecheck   # tsc --noEmit, zero errors
npm run lint        # ESLint (+ jsx-a11y strict for React code), zero problems
npm run test        # Vitest
npm run e2e         # Playwright, when you touched a React app
```

Then run the repo-wide audit gate from `ex 2.1 vs 2.2 vs 3.1 vs 3.2 - sprint3/mcp-audit`:

```bash
npm run audit       # check_env_leaks + audit_wcag_buttons over all sprints, zero findings
```

## Code style

- TypeScript `strict` + `noUncheckedIndexedAccess`. No `any`; derive types from Zod schemas (`z.infer`).
- React: `createRoot` only. Interactive elements are `<button>`/`<a>`, never clickable `<div>`.
  Toggle buttons carry `aria-pressed`; icon-only buttons carry `aria-label`. Inputs have
  `<label htmlFor={useId()}>`. Forms submit via `onSubmit`. Lists use stable `key={item._id}`.
- Effects subscribe once and return a cleanup (`unbind_all`, `disconnect`, `unsubscribe`).
- Real-time updates are merged as deltas (`mergePostDelta`), never by refetching the whole feed.
- Express 5: plain `async` handlers, no manual try/catch; validation throws `ZodError` → 400.
- No `console.log` in shipped code. MCP stdio servers write logs to **stderr only**.

## Boundaries

- ✅ Always: add or update a failing test that reproduces a bug before fixing it.
- ⚠️ Ask first: adding dependencies, changing the CI workflow, DB schema/index changes.
- 🚫 Never: commit `.env` files or secrets; prefix a server secret with `VITE_`; route uploaded
  binaries through Express (use presigned URLs); widen presigned TTL beyond 300 s or upload size
  beyond 5 MB; edit `mcp-audit/test/fixtures/planted/**` (deliberate defects for tests).

## Pull requests

- Title: `<area>: <imperative summary>` (e.g. `lab6-sprint1: label evidence caption textarea`).
- Body: what/why, how verified (paste the test/audit output), screenshots for UI.
- AI-authored PRs must include the tests that prove the change; CI must be green.
