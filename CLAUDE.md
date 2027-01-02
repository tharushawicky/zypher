# Zypher

A privacy-focused desktop browser for Windows, built on Electron (Chromium), React and TypeScript. Three people work on it, each with Claude Code. These rules keep their work compatible.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the app with hot reload |
| `npm run typecheck` | Type check |
| `npm test` | Unit tests |
| `npm run build` then `npm run test:e2e` | End-to-end tests. They run the built app, so build first |
| `npm run dist:win` | Build the Windows installer into `release/` |

All four checks must pass before a pull request.

## How it fits together

- **Main process** (`src/main`) owns windows, tabs and all privileged work.
- **UI** (`src/renderer`) is a React page that draws everything around the web page. It has no Node access. It reads `BrowserState` and calls methods on `window.zypher`.
- **Web pages** each run in their own sandboxed `WebContentsView`, in the `persist:web` session, with no access to `window.zypher`.
- **Contract** (`src/shared`) holds the command schemas and state types used by both sides.

The main process is the single source of truth. The UI sends a command, the main process changes state, and the new state is pushed back. Do not keep a second copy of tab or privacy state in React.

### Adding a command

1. Add its payload schema to `commandSchemas` in `src/shared/ipc.ts` (and its result to `CommandResults` if it returns something).
2. Add the handler in `src/main/ipc/router.ts`.
3. Add the method in `src/preload/index.ts`. Use type-only imports there: a sandboxed preload cannot load npm packages.

### Adding stored data

Append a migration to `src/database/index.ts` and put the queries in their own file beside it, like `settings.ts`. Never edit a migration that is already on `develop`. Zypher uses Node's built-in `node:sqlite`, so there is no native module to compile.

### Adding a page such as settings or history

Render it in React inside `<main>` in `App.tsx`, the way `HomePage` works. Never load internal pages in a web tab.

## Ownership

| Area | Owner |
| --- | --- |
| `src/main`, `src/preload`, `.github`, packaging, downloads | Tharusha |
| `src/privacy` | Dilum |
| `src/renderer`, bookmarks, history, settings | Trileesha |
| `src/shared`, `src/database/index.ts`, `CLAUDE.md`, `package.json` | Shared: keep changes small and tell the others |

If a task needs a change in someone else's area, make the smallest change that works and ask that person to review it.

## Security rules

- Never weaken `sandbox`, `contextIsolation` or `nodeIntegration: false`, and never disable `webSecurity`.
- Never expose `ipcRenderer` itself, or give web pages a Zypher preload.
- Every command goes through `register` in the router, which checks the sender and validates the payload.
- Tabs load `http` and `https` only. Use `isWebUrl` for anything that comes from a page.
- Permissions are denied unless listed in `src/main/security/web-session.ts`.
- Titles, URLs, favicons and filenames from pages are untrusted. Never use `dangerouslySetInnerHTML`.
- Never log or upload browsing history.

## Traps

- **Nothing in React can appear on top of a web page.** Pages are native views above the UI. A menu or dialog that overlaps one will be hidden, so give it layout space, as `PrivacyPanel` does, or its own `WebContentsView`.
- **Electron keeps one `webRequest` listener per event per session.** The ad blocker uses `onBeforeRequest` and `onHeadersReceived` on the web session. Registering another silently replaces it.
- **The ad blocker can only be enabled in one session.** It registers global IPC handlers, so enabling it in a second session (private browsing) throws. Solve this before adding one.
- **Judge a request by its page, not its own address.** The site allowlist uses the top frame's URL. `webContents.getURL()` can already be the next page while the old one is still sending requests.
- **Child views outlive their window.** `TabManager.dispose` closes them; keep that working.
- **Automated runs look like a bot.** Google may show an "unusual traffic" page under Playwright. Tests must use the local test site, not real websites.

## Git

- `main` holds releases, `develop` holds integrated work. Both change only through pull requests.
- Branch from `develop`: `feature/<short-name>` or `fix/<short-name>`. One feature per branch, merged within a few days.
- Update from `develop` before opening a pull request. One other person reviews it.
- Add tests with each feature: unit tests for logic, one end-to-end test for the main path.
- Say so in the pull request before adding a dependency, and why it is needed.
