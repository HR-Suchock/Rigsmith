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
- **Opening animation** and a start screen, then procedural **music** (4 tracks) and **sound effects**, no audio files needed.
- **Orders**: builds (with Windows, Wi-Fi and style requests), repairs, VIP and urgent customers. Reputation grows as you deliver.
- **Shop**: 127 real parts in 13 categories (CPU, board, RAM, GPU, PSU, storage, cooler, case, fans, Wi-Fi card, lighting, thermal paste, operating systems), a part info sheet with price trend and comparison to what you have installed, and a **used market** (cheaper, 1 in 5 is dead, pay to test).
- **Bench**: socket, RAM type, form factor, GPU length, cooler height or radiator, fan mounts, M.2/SATA slots and PSU wattage are checked. Power on runs a self-test including OS and dead-part detection. Benchmark shows live temperatures, a score and FPS in five games at 1080p/1440p/4K.
- **Tune and finish**: overclock (can crash or burn parts), thermal paste mini-game, cable management mini-game, RGB colour, sell the PC, move it to the mining room, take it apart.
- **Repair desk**: 12 faults, 7 diagnostic tools, fix mini-games (dust, paste, screws, cables).
- **Workshop**: upgrades, staff earning while you are away, mining room, decor, daily quests, achievements, Hall of Fame, market charts.
- **Settings**: sound and music volumes, track picker, vibration, accent colour, interface size, reduce motion, intro on/off, confirmation prompts, hints, currency (USD/BDT), price feed, save export/import.
- **Workbench**: pinch, drag, wheel or +/- to zoom the build. Tap any part (even fans, Wi-Fi, OS and lighting) to see its facts, temperature and warnings, and to replace, remove, sell, find upgrades, overclock, re-paste or tidy cables.
- **Back button**: closes the open window or mini-game first, then steps back through screens, then goes Home. On Home, press back twice to exit.

## Layout
`www/` game (plain ES modules) · `www/js/parts.js` catalogue · `compat.js` + `sim.js` engine · `state.js` economy/jobs ·
`pricing-core.js` shared with `tools/update-prices.mjs` · `.github/workflows/` APK build, price refresh, tests · `replica/` planning notes.

## Notes
Part names are real product names used only to identify items and search prices. Art, code, text and sounds are original.
Free to change: edit files under `www/`, push, and the APK rebuilds.

## v1.3
Hands-on mini-games (drag cables onto matching sockets, squeeze thermal paste, torque screws, blow out dust), a full monitor boot flow (BIOS POST, failure screens, OS setup, desktop), benchmark graphs, a bank with cards, credit score and loans, a black market with heat and raids, an AI lab (tokens per second, compute leasing, the Smith advisor), certification contracts, BIOS and driver tuning, and 223 parts. Run `node tools/make-icons.mjs` to regenerate the launcher icon and splash from `www/js/logo.js`.
