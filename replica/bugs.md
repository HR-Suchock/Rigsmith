# Bugs
- B1 (S3, fixed): bench buttons wrapped to 3 columns and truncated labels on 390px. Fixed: 2x2 grid.
- B2 (S4, fixed): stat labels "Power draw" / "CPU / GPU °C" wrapped. Shortened.
- B3 (test bug, fixed): e2e used assert inside browser context; currency check raced the batched render.
Open: none S1/S2. To check: items listed at the bottom of test-plan.md.

## v1.2 findings (all fixed)
- B-101 S2: with no CPU cooler installed, the empty cooler slot box was drawn on top of the CPU, so tapping the CPU opened the cooler picker. Fix: the empty cooler slot is drawn behind the CPU. Test: e2e "tap part for details".
- B-102 S3: logo in the opening animation differed from the app icon. Fix: one `logo.js` drawing used by icon, intro and top bar.
- B-103 S3: rig fans, OS and RGB could not be tapped, so those parts were only reachable from the list. Fix: fans, OS and RGB are tappable on the rig.
- B-104 S3: page-like behaviour (text selection, overscroll, 300 ms tap delay, white native checkbox). Fix: app-shell CSS.
- Crawler: 602 button presses across every screen, no console or page errors (`test/audit.mjs`).

## v1.3 fixes
- B-105 (S2) Gradle build failed with HTTP 429 from Maven Central on the shared runner. Fix: Google mirror init script, retries and 3 build attempts in the workflow.
- B-106 (S2) Buttons sometimes did nothing: the screen was rebuilt while a finger was down, so the tap target vanished. Fix: repaint is deferred until the finger lifts.
- B-107 (S3) Intro had a Play button after loading. Removed: it now starts itself and a tap skips.
- B-108 (S3) Settings showed the repository feed URL. Removed: prices refresh inside the app (feed, bundled, on-device search).
