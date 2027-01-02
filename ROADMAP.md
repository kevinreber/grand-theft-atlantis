# Grand Theft Atlantis feature roadmap

Start with performance, visual polish and reasons to spend mission earnings. Each checkbox describes a change players can see or a result we can verify. Check it off when the implementation lands and link the PR.

## 1. Performance and graphics

- [x] **Ocean texture startup.** Cache repeating cell seeds and compute distances only for the nearest pair. Verified identical texture bytes.
- [x] **Touch benchmark tooling.** Check downtown, a boosted drive and evacuation with `tools/mobile.py`.

- [x] **Mobile baseline.** Measure time to first playable frame, frame times and memory where available at the city center, on a high-speed drive and during a rampage. Record device, browser, resolution and graphics tier. Report emulation separately from physical devices. [Emulated results](#touch-performance-comparison) · [PR #46](https://github.com/kevinreber/grand-theft-atlantis/pull/46)
- [ ] **Frame pacing.** Use the measurements to reduce stalls and unnecessary rendering work. Compare the same routes before and after, keeping distant threats and mission markers visible. [PR #46](https://github.com/kevinreber/grand-theft-atlantis/pull/46) separates recurring scans from shadow frames. Verify sustained performance on hardware.
- [x] **Underwater light.** Caustics follow surface ripples, spread with depth and soften at dusk. Checked Hammer’s briefing and the Rust Harbor sign at 18:00. [Before](docs/graphics/caustics-12-before.png) · [After](docs/graphics/caustics-12-after.png)
- [x] **Faces.** Add blinking, eye tracking and expressions during conversations, chases and combat. [PR #47](https://github.com/kevinreber/grand-theft-atlantis/pull/47)
- [x] **Hair and clothing.** Let hair, fins and loose fabric trail turns and react to currents without clipping through bodies. [PR #49](https://github.com/kevinreber/grand-theft-atlantis/pull/49)
- [x] **Swimming.** Blend idle, turning, boost and braking animations. Make the tail lead acceleration and the torso bank into turns. [PR #48](https://github.com/kevinreber/grand-theft-atlantis/pull/48)
- [ ] **Vehicle wear.** Show dents, cracked windows and bubble leaks as damage increases. Clear them on repair. [Before](docs/graphics/wear-before.png) · [After](docs/graphics/wear-after.png)

## 2. Economy and ownership

- [ ] **First apartment.** Buy a safehouse with mission earnings, mark it on the map and return there after reloading. Show the price and prevent duplicate charges.
- [ ] **Garage.** Store and retrieve an owned vehicle with its paint, damage and upgrades intact.
- [ ] **Vehicle customization.** Preview paint, trim and handling upgrades before paying. Save each loadout with its vehicle.
- [ ] **Businesses.** Buy a storefront, earn passive income over game days and collect it once. Show the next payout and prevent duplicate claims after reload.
- [ ] **Wardrobe.** Buy, preview and equip shirts, jewelry and shark accessories. Check the fit in motion.
- [ ] **Rare gear and rides.** Unlock unique weapons and collectible vehicles through optional jobs and exploration. Track discoveries in the journal.

## 3. Monster encounters

- [ ] **Return to sleep.** Slow Barnaclysm as he approaches the shelf, tuck his paws, lower his head and wrap his tail without snapping to the resting pose.
- [ ] **Wake signal.** Light his plates in sequence as he uncurls. Keep the signal distinct from the blue beam warning and a brief stir after a blast.
- [ ] **Destructible blocks.** Let selected buildings collapse during a rampage. Persist rubble and matching collision until repairs, keeping mission routes passable.
- [ ] **Kraken grapple.** Animate a tentacle wrapping around Barnaclysm during the existing counterattack. Synchronize the grab, interrupted beam, struggle and release.

## 4. Act 3 — Dry Dock

Build on the [existing story branches](STORY.md#act-3-dry-dock-idea). Fisher brings a carrier to his hearing while corrupt officials, the Navy and the Sun Pirates compete over an illegal plan to drain parts of Atlantis.

- [ ] **Follow the evidence.** Use the anchor if Ray has it. Otherwise locate the missing tow truck driver before Fisher does.
- [ ] **Infiltrate the harbor.** Steal pump schedules and decide whether to share them with the Sun Pirates. Let that decision change the approach to the carrier.
- [ ] **Stop the drain.** Disable the pumps, evacuate a threatened district and confront Fisher. Save the outcome, reward and district changes across reloads.

## 5. City life

- [ ] **Street incidents.** Spawn optional robberies, police pursuits and gang encounters. Let players intervene or swim past without interrupting active missions.
- [ ] **Enterable venues.** Start with one restaurant, casino, club and shop. Give each a distinct activity, working entrances and clear exits.
- [ ] **Resident routines.** Move residents between homes, work and nightlife on the game clock. Give evacuation orders priority.
- [ ] **Reactive news.** Report the player's crimes, escapes and mission outcomes on the radio and city screens. Retire stale reports.
- [ ] **Seasonal discoveries.** Add limited-time events and rare creature sightings alongside volcanic tides. Offer clues and repeat opportunities for missed encounters.

## Touch performance comparison

Compare the baseline at bd27000 with the combined runtime changes in PRs #46–49. Run `python3 tools/mobile.py --short --software` from the updated checkout against each revision served locally. The test uses seeded touch emulation in Chromium 156.0.8078.79 on Linux, SwiftShader, Medium, 844 × 390, device scale 1. Each route gets three warm-up frames and twelve measured frames with GPU readback. Browsers ran sequentially. The GT drove 17 metres in each run and the beam stayed visible for all 12 evacuation samples.

| Route | Median frame ms | Slowest frame ms | Median CPU ms | Approx. JS heap MB |
| --- | ---: | ---: | ---: | ---: |
| Downtown | 2863 → 3067 | 5459 → 4872 | 88 → 77 | 415 → 404 |
| Boosted GT | 1953 → 2091 | 2363 → 2241 | 60 → 62 | 335 → 322 |
| Evacuation | 778 → 725 | 1229 → 878 | 31 → 25 | 335 → 320 |

Navigation to first completed gameplay render took 32.56 → 33.53 seconds. Recurring scene scans now run five frames earlier, apart from shadow refreshes, with no change to the shadow refresh rate. The worst observed frame improved on each route, while median times rose downtown and on the drive. These short samples include background geometry work and all four changes. They cannot isolate the effect of scheduling or establish a sustained speedup. Repeat with full-length runs on physical phones to check thermal behaviour, frame pacing and memory pressure.

## Review each change

Use a focused PR. Include matching before-and-after screenshots for visual work, describe how to reach the feature, and test the affected missions and saves. For performance changes, include the measurement method and any device coverage gaps.
