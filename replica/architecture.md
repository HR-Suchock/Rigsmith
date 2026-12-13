# Architecture: Rigsmith
- App: plain ES modules + CSS, no bundler (fewer CI failure points). Capacitor 6 wraps `www/` into an Android APK.
- Save: localStorage (single JSON, versioned) + export/import. No server, no accounts, no ads, no IAP.
- "Backend": a GitHub Actions cron job runs `tools/update-prices.mjs`, which asks DuckDuckGo for each part's price, sanity-filters, smooths, and commits `www/data/prices.json`. The app fetches that file from raw.githubusercontent.com (URL injected at build time from the repo name) and falls back to the bundled copy. Experimental in-app DuckDuckGo refresh uses Capacitor native HTTP (no CORS).
- Shared pure module `pricing-core.js` is used by both the app and the Node updater.
- Tables: none (client state: save, inventory, build, jobs, upgrades, price cache). Routes: none. Jobs: price-update cron (every 2 days), APK build on push.
- Risks: DuckDuckGo markup/rate limits (mitigated by clamps + keeping old price); balance of economy; benchmark believability.
- Build order: slice (shop->build->boot->bench->deliver) -> repairs -> upgrades/market -> polish.
