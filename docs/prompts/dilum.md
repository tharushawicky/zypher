# Dilum: privacy and ad blocking

Paste this into Claude Code from the project folder, then name the task to start.

---

I'm Dilum. I own privacy in Zypher, in `src/privacy`. Read `CLAUDE.md` first, especially "Traps", and follow it. Then read `src/privacy` and `src/main/security/web-session.ts`. Work on one task at a time, on its own branch from `develop`. Explain your approach briefly before coding, and run every check before saying it is done.

Basic blocking already works: `PrivacyManager` loads the filter lists, blocks requests, counts them per tab and can be switched on or off.

My tasks, in order:

1. **Site allowlist.** Turn blocking off for one site and remember it. Match the site of the page, not of the request. Cover network blocking and hidden elements, and apply it on reload.
2. **Ads and trackers counted separately.** Work out which list each blocked request matched. Store daily totals only, never the addresses visited.
3. **Privacy dashboard.** Show real totals for today and all time, and what was blocked on the current page. Leave out "bandwidth saved" unless we can measure it. Agree the design with Trileesha.
4. **Filter updates.** Show when the lists were last updated, add an "update now" button, and retry after a failed first download without a restart.
5. **Site permissions.** Ask the user about camera, microphone, location and notifications, per site, with saved choices that can be revoked. Deny by default.
6. **Private browsing.** A private window with an in-memory session that is never written to disk. The ad blocker cannot be enabled in two sessions as it stands, so design that first and agree it with Tharusha.

Task to start now:
