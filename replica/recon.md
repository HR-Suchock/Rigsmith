# Recon map: PC builder / repair simulator (genre study)

Reference app: "PC Builder" (com.intocoder.pcbuildersimulator 1.0.0, Android, Unity-style split APK, ~21 MB).
Method: XAPK manifest + public store listings of the PC-building-sim genre. No decompilation, no asset reuse.
Manifest facts: INTERNET + BILLING + AD_ID permissions => ads and in-app purchases. Our clone drops all three.

## Scope
- Platform: Android (Capacitor webview, offline-first). Slice: core loop = take job -> build/repair PC -> benchmark -> get paid -> upgrade shop.
- Audience: the user's own game ("Suchock"), free, no ads, no IAP.

## Sources
| source | gives |
| --- | --- |
| XAPK manifest.json | package, permissions (ads/billing), size |
| App Store listing: PC Creator 3 (apps.apple.com/us/app/-/id6740996086) | 300+ parts, customers, repairs, OS install, benchmarks, overclock, idle income, upgrades |
| Genre: PC Building Simulator (Wikipedia) | career, parts compatibility, benchmark, cooling |

## Screens
| ID | screen | purpose | states |
| --- | --- | --- | --- |
| S01 | Home / Workshop | money, level, today's jobs, shortcuts | new save, offline-earnings popup |
| S02 | Orders board | customer build + repair jobs | empty, accepted, expired |
| S03 | Bench (builder) | install parts into case, compat warnings | empty case, partial, complete, boot fail |
| S04 | Parts shop | browse by category, live prices | loading prices, stale, offline |
| S05 | Inventory | owned parts, sell | empty |
| S06 | Benchmark | scores + FPS, overclock, thermals | not bootable, stable, crash |
| S07 | Repair desk | diagnose faults, tools, replace | fault hidden, found, fixed |
| S08 | Mini-games | dust, thermal paste, screws | per game |
| S09 | Upgrades / Staff | bench, tools, storage, hire techs | locked, owned |
| S10 | Market | price history, trend | no history |
| S11 | Stats / Achievements | progress | none yet |
| S12 | Settings | currency USD/BDT, sound, save export/import, price refresh | - |

## Flows
- F01 Build order: S02 accept -> S04 buy parts -> S03 assemble -> S06 benchmark -> deliver -> paid (target 6 taps for pre-owned parts).
- F02 Repair: S02 accept -> S07 inspect/test -> replace -> S08 clean/paste -> verify -> paid.
- F03 Free build: S04 -> S03 -> S06 -> sell.
- F04 Upgrade: S09 buy.
- F05 Price refresh: S12/S04 -> fetch prices.json -> update shop.

## Data model (inferred, medium confidence)
Part(id, cat, brand, name, specs{}, basePrice, rarity), Inventory(partId, qty, condition),
Build(case, slots{}), Job(type, client, requirement, budget, deadline, fault), Save(money, xp, upgrades, stats), PriceFeed(updated, fx, prices{id:usd}).

## Cannot be cloned (skip)
Original's art/audio/3D models, its server leaderboards, its IAP economy, ads SDKs.

## Size: L for the original's depth; M for this clone (2D, own art).
Hard parts: compatibility engine, believable benchmark model, price feed that cannot break the game, fault diagnosis loop.
