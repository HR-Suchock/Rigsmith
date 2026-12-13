# Rigsmith

An original PC building and repair game for Android. Build PCs for customers, diagnose and fix broken ones,
benchmark and overclock, run a workshop. **No ads. No purchases. Works offline.**

Prices of every part follow the real market: a GitHub workflow searches **DuckDuckGo** every two days and
publishes `www/data/prices.json`; the app downloads it (and falls back to bundled prices offline).

## Get the APK (no Android Studio needed)
1. Create a new GitHub repository and push this folder to it (`main` branch).
2. Open the **Actions** tab, enable workflows, and run **Build Android APK** (it also runs on every push).
3. When it finishes (about 6 minutes), download **Rigsmith.apk** from the repo's **Releases** page (tag `latest`) or from the run's artifacts.
4. Run **Update live prices (DuckDuckGo)** once from the Actions tab to fetch real prices right away. It then repeats every 2 days.

The build injects your repository's own price-feed URL into the app, so nothing needs configuring.

### Stable signing key (recommended, so updates install over old versions)
```bash
keytool -genkeypair -keystore rigsmith.jks -alias rigsmith -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 rigsmith.jks      # paste as secret KEYSTORE_BASE64
```
Add repository secrets `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS` (= `rigsmith`). Without them the workflow signs with a throwaway key, which installs fine but cannot update an older install.

## Run in a browser
```bash
npm run serve        # http://localhost:8080
npm test             # engine + price-parser unit tests
npm run test:e2e     # Playwright click-through (needs: npm i -D playwright, and `npm run serve` on :8099 or URL=...)
npm run prices       # run the DuckDuckGo updater locally (use --limit 5 --dry to try it)
```

## How the game works
- **Orders**: customers ask for a build (budget and minimum specs scale with the live prices) or bring a broken PC.
- **Shop**: 73 real parts in 8 categories; the shop warns when a part will not fit your current build.
- **Bench**: socket, RAM type, form factor, GPU length, cooler height or radiator, M.2 and SATA slots, and PSU wattage are all checked. Power on runs a self-test, benchmark gives a score plus FPS in five games at 1080p/1440p/4K, thermals depend on cooler, case, dust and paste.
- **Overclock**: every chip is different. Too far crashes, much too far burns the part out.
- **Repair desk**: diagnostic tools give clues; fix the real fault for 3 stars. Dust and thermal-paste mini-games.
- **Workshop**: bench, toolkit and rack upgrades; hire technicians for income while you are away; daily bonus; achievements; USD or BDT.

## Layout
`www/` game (plain ES modules) · `www/js/parts.js` catalogue · `compat.js` + `sim.js` engine · `state.js` economy/jobs ·
`pricing-core.js` shared with `tools/update-prices.mjs` · `.github/workflows/` APK build, price refresh, tests · `replica/` planning notes.

## Notes
Part names are real product names used only to identify items and search prices. Art, code, text and sounds are original.
Free to change: edit files under `www/`, push, and the APK rebuilds.
