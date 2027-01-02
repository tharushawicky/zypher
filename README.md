# Zypher

A privacy-focused desktop browser for students and developers, built on Chromium with Electron, React and TypeScript.

**Status: v0.2.0, early development.** Do not use it for banking or other sensitive accounts yet.

## What works

- Tabs, multiple windows, and popups that open as tabs
- Address bar with Google search, back, forward, reload, stop and home
- Ad and tracker blocking with EasyList, EasyPrivacy and uBlock Origin's lists, updated daily
- Privacy panel: what was blocked on this page, daily and all-time totals, and a switch for each site
- Light and dark appearance, following Windows
- Windows installer (not code signed, so Windows shows a warning)

## Run it

You need [Node.js 24](https://nodejs.org).

```
npm install
npm run dev
```

## Shortcuts

| Keys | Action |
| --- | --- |
| Ctrl+T, Ctrl+W, Ctrl+N | New tab, close tab, new window |
| Ctrl+Tab, Ctrl+Shift+Tab | Next tab, previous tab |
| Ctrl+L | Address bar |
| Ctrl+R or F5 | Reload |
| Alt+Left, Alt+Right, Alt+Home | Back, forward, home |
| Ctrl+=, Ctrl+-, Ctrl+0 | Zoom in, out, reset |
| F12 | Developer tools |

## Roadmap

| Version | Milestone |
| --- | --- |
| 0.1 | Working browser foundation |
| 0.2 | Full ad and tracker blocking |
| 0.3 | Bookmarks, history and settings |
| 0.4 | Downloads and private browsing |
| 0.5 | Performance |
| 0.6 | Advanced features |
| 0.7 | Security review and testing |
| 0.8 | Windows installer, signed |
| 0.9 | Team beta |
| 1.0 | First public release |

## Contributing

Read [CLAUDE.md](CLAUDE.md) for the architecture, ownership and security rules. Each teammate's starting prompt is in [docs/prompts](docs/prompts).
