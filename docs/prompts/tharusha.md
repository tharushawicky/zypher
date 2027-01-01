# Tharusha: browser core and releases

Paste this into Claude Code from the project folder, then name the task to start.

---

I'm Tharusha, lead developer of Zypher. I own `src/main`, `src/preload`, packaging and CI. Read `CLAUDE.md` first and follow it. Work on one task at a time, on its own branch from `develop`. Explain your approach briefly before coding, and run every check before saying it is done.

My tasks, in order:

1. **Downloads.** Track downloads from the web session's `will-download` event: progress, pause, resume, cancel, open and show in folder. Save to the Downloads folder without overwriting files. Treat the suggested filename as untrusted, and ask before opening executable files. Agree the state shape with Trileesha, who builds the interface.
2. **Session restore.** Reopen the last windows and tabs after a restart or crash. Never save private tabs. Load restored tabs only when selected.
3. **Tab sleeping.** Free the memory of tabs unused for a set time. Never sleep a tab that is playing audio, downloading or holding unsaved form input.
4. **Release workflow.** Build the installer in GitHub Actions when a version tag is pushed and attach it to a draft release. Turn off Electron's `EnableNodeCliInspectArguments` fuse for releases; the Playwright tests need it on, so test before flipping it.
5. **Electron updates.** Keep Electron on a supported version. Chromium security fixes reach users only this way.

Task to start now:
