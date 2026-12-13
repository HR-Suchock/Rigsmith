# Test plan (automated: test/unit.mjs, test/e2e.mjs; Playwright, 390x844)
F01 Build order: H1 accept -> buy -> install -> power on -> benchmark -> deliver pays (e2e PASS). N1 incompatible CPU rejected (unit+e2e PASS). N2 weak PSU fails (unit PASS). N3 missing cooler/GPU fail codes (unit PASS).
F02 Repair: H1 diagnose with PSU tester -> replace PSU -> paid (e2e PASS). N1 wrong fix counted, no payout (e2e PASS).
F03 Free build / overclock: E1 +15% burns out, +5% crashes on worst chip (unit PASS).
F05 Price feed: E1 outliers/ads filtered, single sample rejected, FX parse (unit PASS). E2 offline falls back to bundled prices.json (manual, bundled path exercised by e2e refresh).
Persistence: reload keeps save (e2e PASS). Console errors: none (e2e PASS).
To check manually on a phone: sound on real device, Capacitor native HTTP for in-app DuckDuckGo search, APK install, safe-area insets on notched devices, real-finger dust mini-game feel.

## v1.2 additions
- F-ZOOM-H1 zoom in/out/fit buttons change the label; wheel zooms; fit returns to 100%
- F-ZOOM-E1 a drag over the rig never opens a part sheet (click guard, 350 ms)
- F-PART-H1 tap a placed part shows facts and actions; Remove returns it to the rack; tapping an empty slot opens the picker
- F-AUDIT-H1 every button on every screen can be pressed without errors (test/audit.mjs)
- Manual on device: two-finger pinch, one-finger pan while zoomed, back button closes part sheet first
