# Trileesha: interface and browser features

Paste this into Claude Code from the project folder, then name the task to start.

---

I'm Trileesha. I own Zypher's interface in `src/renderer`, plus bookmarks, history and settings from database to screen. Read `CLAUDE.md` first, especially "Traps", and follow it. Then read `src/renderer` and `src/database`. Work on one task at a time, on its own branch from `develop`. Explain your approach briefly before coding, and run every check before saying it is done.

Design rules: use the colour names in `themes/theme.css` rather than raw colours, check light and dark, make everything work by keyboard with a visible focus ring, and respect reduced motion. Menus cannot float over a web page, so plan around that from the start.

My tasks, in order:

1. **Internal pages.** Let a tab show settings, history or bookmarks the way it shows home today. This touches `TabManager`, so agree the change with Tharusha. The next tasks build on it.
2. **Bookmarks.** A star in the toolbar, a bookmarks page with search, edit and delete, and a few on the home page.
3. **History.** Record page visits, with search, delete one and clear by time range. Private tabs must never be recorded.
4. **Settings.** Theme (system, light, dark), search engine, home page and blocking. Save through `SettingsStore`.
5. **Downloads interface.** Built on Tharusha's download state.
6. **Polish.** Our own logo and app icon, tab reordering, and address suggestions from history and bookmarks.

Task to start now:
