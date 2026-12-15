# Fixes and angle (v1.2)

Evidence base, stated honestly: about 25 quotable public reviews across App Store and Steam pages for PC Creator and PC Building Simulator 1 and 2. The target app's own reviews, Google Play, Reddit and Hacker News were not reachable from the build sandbox. Treat every theme below as **thin to moderate**, not as a measured trend. Notes: `research_notes/PC building game UX research/player_reviews.md`.

## What they hate
1. Ads and monetisation interrupting play. Removed here (no ads, no purchases).
2. Bugs, soft-locks and lost saves. Rigsmith keeps one local save, export/import, and a debounced autosave.
3. Confusing economy and tutorials that cannot be skipped. Rigsmith has an optional hints card and a "How to play" sheet.
4. Controls: one player wanted to drag parts into place, another asked for sensitivity. Rigsmith v1.2 adds pinch/drag/zoom on the workbench and tap-a-part inspection.
5. Music cannot be turned off without muting sound. Settings has separate music and effects switches and volumes.

## What is missing
1. More parts and brands (Ryzen, Celeron, Athlon asked for by name). Rigsmith has 127 parts.
2. More varied jobs and mini-games. Rigsmith has repair, dust, paste, screws and cable mini-games.
3. Part pictures that match their specs. Each part detail sheet shows facts, health and compatibility warnings.

## What is unsolved
Phone-first play without grinding or interruptions. This is the angle.

## Angle
For people who like building PCs on a phone and hate ads and timers, Rigsmith is a calm, offline build-and-repair game with real parts and live prices.
Evidence: ads/monetisation theme, several reviews, two sources (thin).

## Fix plan
| Fix | Size | Skill | Status |
|---|---|---|---|
| Zoom/pan workbench | M | build | done v1.2 |
| Tap part for details and actions | M | build | done v1.2 |
| One logo for icon, intro, top bar | S | design | done v1.2 |
| App-shell feel (no text selection, no bounce, press states) | S | design | done v1.2 |
| Button crawler test | S | test | done v1.2 |

## v1.4
- Builds are manual only (workflow_dispatch), artifact not release; price-update workflow and real search removed.
- More menu is a tile grid with a back bar; Settings is the gear, Inbox the mail icon (both with unread badge).
- Parts list: slot cards wrap long part lists; per-slot "Buy new" list with one-tap Buy and fit; shop lists 40 at a time.
- In-game market (market.js): demand waves, 18 event kinds with causes, part events, launch announcements, news feed; 28 products launch over time; 1,151 parts.
- Inbox (inbox.js): haggling for parts, advice with upsell commission, custom build orders. Black market: unreleased leaks and premium stock with risks.
- Bank: monthly interest (30 game days), card fees/interest, loan installments, deposit and withdraw by amount.
- Power button is a circular icon button; PC start sound added.
