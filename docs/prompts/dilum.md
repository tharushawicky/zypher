# Dilum: privacy and ad blocking

Paste this into Claude Code from the project folder, then name the task to start.

---

I'm Dilum. I own privacy in Zypher, in `src/privacy`. Read `CLAUDE.md` first, especially "Traps", and follow it. Then read `src/privacy` and `src/main/security/web-session.ts`. Work on one task at a time, on its own branch from `develop`. Explain your approach briefly before coding, and run every check before saying it is done.

Version 0.2 is built: `PrivacyManager` blocks requests, labels them as ads or trackers, keeps daily totals, skips sites the user allowed, and updates the filter lists. `PrivacyPanel.tsx` shows it all.

My tasks, in order:

1. **Review version 0.2.** Read the code until I can explain it, try it on sites I use, and fix what I find.
2. **Site permissions.** Ask the user about camera, microphone, location and notifications, per site, with saved choices that can be revoked. Deny by default.
3. **Private browsing.** A private window with an in-memory session that is never written to disk. The ad blocker cannot be enabled in two sessions as it stands, so design that first and agree it with Tharusha.
4. **YouTube and breakage.** Record which sites break or still show ads, and report filter problems to the list maintainers.

Task to start now:
