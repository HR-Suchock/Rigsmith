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

## v1.5
- Fixed screen jumping after an AI lease (per-second full repaint replaced by a HUD-only refresh), horizontal chip bars keep their scroll, open sheets no longer replay their animation, search clears on tap, screens open at the top.
- Orders have a parts-cost limit (shown on the card and checked in the requirements); inbox orders are accepted like normal orders; collector offers of 30,000 to 50,000 at level 9+. Inbox badge counts only real messages.
- Mining room is its own screen in More; Settings is a tile in More and the gear in the top bar; settings redesigned with fixed default theme and music.
- Top bar redesigned (level ring, cash, day and clock, mail, gear); home has an animated board hero with the date.
- Bench: tap RAM, M.2, CPU-side or GPU areas of the board; debug LEDs (CPU, RAM, VGA, BOOT); screws and cables drawn on the board; assembly steps (screws, cables, thermal paste) required before power on.
- Guided tutorial with the mascot Ren (replay from Settings). BIOS setup screen (tabs) and richer Windows and Linux desktops with a system window.

## v1.6
- Cables redrawn: each one ends in a real plug that sits in a socket (8-pin CPU, 24-pin board, PCIe, daisy-chained SATA). Before the cable step the plugs hover beside pulsing sockets.
- Thermal paste is per processor: every new CPU needs Apply paste, the step appears right after the CPU is added, and the Assembly list and the processor sheet use one flow. Re-apply paste only shows after the first application.
- Repair desk: tapping a part opens that repair PC's own options (replace, reseat, paste, cables, OS) and never touches the build bench. Replaced parts show on the rig. Fix, then Power on to check, then Return the PC.
- Limit removed. The customer's amount is the budget; a bar shows spent and left. Big deals pay part upfront; Ask for money upfront on any build (reputation decides). Dropping refunds the advance.
- Tutorial blocks every tap, drag, key and back press except Next and Skip.

## v1.7
- One workflow (`build-apk.yml`) builds a signed release APK and AAB; test workflow merged in. Same package name + signing secrets + rising versionCode means installs update in place and keep saves.
- Bank amount field now works in the display currency (BDT or USD) and converts correctly; card perks show in the chosen currency.
- Long-press selection, callout menu and web-style vibration suppressed (CSS, JS, native `MainActivity`).
- Per-action tap lock: a second tap on the same buy/sell/accept/deliver button within 900 ms is ignored, and the button shows a busy state.
- Calendar dates ("1 Jan 2025") replace "Day N" in the HUD, home, news, inbox, settings and bank statement.
- Assembly card shows only steps still to do; screws block other parts, paste blocks the cooler, cables block power-on; steps return when board, CPU or PSU change. Build order details have a hide/show arrow.
- Black market: Fence rows re-laid out; Heat, Cash-in-hand job and Clean explained in-game; hot parts now have consequences when sold to shops or built into delivered or sold PCs.
- Mini-games: dust cleaning with air can, brush and vacuum plus new sounds; cable game restyled to match bench plugs and sockets; new RAM/card seating, CMOS battery, BIOS flash and CPU socket lever games wired into the repair desk.
- Company contracts: multi-PC deals with deposits, deadlines, penalties and client relationship tiers.
- Real-looking SVG part art in shop, rack and part sheets; startup sounds (power-up, fan spin, drive seek, chime).

## v1.7.1
- Workflow job renamed to "Build APK and AAB".
- Build desk auto-opens mini-games: screws on motherboard/case (placed or replaced), thermal paste on CPU, cable game when the PSU is replaced after cables were done.
- Assembly card redesigned (one row per pending step, no "N to do" chip); paste/cable items removed from Tune & finish.
- PC storage: store finished PCs, sell, deliver, take apart, move to bench. Delivery, sell, AI lease and mining all ask which PC (bench or storage) with specs, value and requirement checks.
- Removing an AI node or mining rig offers dismantle to rack, store in PC storage, or scrap.
- Order and inbox text follow the chosen currency; income per minute shows cents when small (AI lease demand explained in-game).
- Search boxes: Enter/Search key hides the keyboard and shows results (shop and quick-buy).
- Settings/back goes to where you were. CMOS mini-game is two taps. Dust tools use held loop sounds that follow the finger.
- Used market screen replaced by Market desk (movers, sell parts, price watch).

## v1.7.2
- New look from the reference: deep navy surfaces, cyan accent, glowing cards and buttons, animated circuit-board hero with an RS chip. New logo (circuit R in a chip with gradient edge) used by the icon, splash and intro. Intro has no loading bar.
- Market desk rows have the (i) details button. Chips never wrap ("Ready").
- AI Lab button reads "Lease PC". Smith advisor asks which PC to check (bench or storage).
- CMOS battery is a drag game: tap the clip, drag the old cell out, drag the new cell in.
- Tap latency: touch-action manipulation, instant press feedback, tap sound deferred, long lists skip off-screen rendering.
- Settings: interface size, reduce motion and play intro removed (fixed values).
- How to play and tutorial rewritten for all features.
- Save export is a compressed RS1: code with Copy, Share and Paste buttons.
- News keeps the last 60 game days (two months).
- New: Story (8 chapters), Multimeter and Beep code listener repair tools.

## v1.8.0
- Home hero: smaller date, richer motion (cores, rings, data packets, VRM, fans). No plain splash before the intro (workflow patches the Android splash).
- Fixed: storage to bench error, Save to Hall, haptics (native plugin), share sheet (native), cable game only for present parts.
- Benchmark: CPU cyan vs GPU orange dashed lines; ten real games (GTA V, GTA VI estimate, Cyberpunk 2077, RDR2 and more).
- Smith advisor: PC selector in the corner and seven checks. Story grows to 20 chapters, tutorial opens with the story.
- Settings is a full page. Screws turn yellow while pending, green when done. GPU, Wi-Fi and M.2 mini-games open on install.
- Operating system is chosen at first boot or in BIOS (no longer a case slot). Wi-Fi slot on the board. Debug LEDs go red at the failing part.
- Thermal paste must be owned (quick-buy in the game), freehand drawing. Overclock resets when the board, CPU or GPU changes.
- Bank statement and payment warning SMS in the inbox. Black market chips coloured by kind. More cases and parts (1,170+ parts).

## v1.8.1
- Removed the ring pulses around the home chip. Pages keep their scroll position after buying or pressing buttons.
- Screws: ring is yellow while turning, green in the snug zone, red when over-tight.
- Paste game fits the screen; buying paste is a compact dropdown; smooth smear sound while drawing.
- Sell this PC now sells the bench PC with three offers (quick, standard, enthusiast).
- Shop opens faster (fewer rows first, cached fit checks, lazy rows).
- Mini-games change performance a little: screws (cooler contact, temps), GPU seating, M.2 and Wi-Fi fitting, plus paste, cables and dust as before.
- Parts show brand colour, short logo tag and price-tier pips. New super tower cases, workstation CPUs/GPUs and bargain parts (1,193 total).
