# Grand Theft Atlantis

**[Play it in your browser](https://grand-theft-atlantis.vercel.app)**

You are a shark in a holiday shirt, loose in an underwater city full of mermaids, sub-cars and cops with harpoons.

## Code
Plain scripts, no build step. three.js r160 is in `lib/`.
Open `index.html` in a browser.

- `js/core.js` helpers, ocean shader (fog, caustics), geometry tools
- `js/gfx.js` how a frame is drawn: shadows, light shafts, glow, quality levels (use `GFX.render()`)
- `js/buildings.js` towers, shops, houses and civic buildings, all sized against a 5 unit mermaid. Add a tower style in `KINDS`
- `js/world.js` terrain, city, districts, collisions, plants, the Expressway
- `js/creatures.js` all models. `HEROES` is where another playable character goes
- `js/actors.js` player, residents, traffic, cops, harpoons, items
- `js/deep.js` Rock Bottom, the 600 m shaft at the end of Midnight Trench: digging it, its scenery and its glowing animals
- `js/squid.js` Big Squidney, the giant squid that hunts in Rock Bottom
- `js/weapons.js` weapons, pickups, the Ammu-Nautilus shops and the weapon wheel. Add a weapon in `WEAPONS`
- `js/audio.js` sound effects and radio stations, all synthesised
- `js/ui.js` HUD, radar, map, saved progress
- `js/navy.js` models for ships, submarines, sailors and Cousin Hammer
- `js/war.js` the storyline: missions, navy behaviour, leaping onto decks. The plot is in `STORY.md`
- `js/sidejobs.js` and `js/locker.js` run the club investigation and the Locker Bell
- `js/kraken.js` the Kraken: its body, arms, skin, eyes and collision shapes. Move an arm in `KARMS`
- `js/graveyard.js` the Ship Graveyard: extra wrecks, Mort, Bess, the ghosts and the Lost Souls job
- `js/gangsters.js` who the gangs are, their turf and their models
- `js/gangs.js` gang behaviour: turf wars, grudges, brawls, your crew. The rules are in `GANGS.md`
- `js/main.js` input, camera, day and night, main loop

Every change goes through a pull request. Merging to `main` updates the live game.

## Status
The open world is in place: swimming, residents, traffic, wanted stars, hiding, respray shops, collectables and radio. Acts 1 and 2 include seven story missions and two outcomes for the golden anchor. Fourteen gangs hold turf you can fight for. Swim down past Midnight Trench to reach Rock Bottom, where everything glows and the cops can barely see you, and mind the giant squid. The Ship Graveyard fills the north-east corner. Follow **F** for the School of Bass, **J** for Davy Jones and **M** for Mort the Undertaker. Swim close and press E or tap Ride to accept. Open the map to see progress or drop a side job. Act 3 is planned.

## Licences
`lib/three.min.js` is [three.js](https://github.com/mrdoob/three.js) r160, MIT licence.

The swimmers in `lib/merfolk.js` use [MakeHuman CC0 assets](docs/merfolk/SOURCES.md).

## Story checks

With Python, Playwright and Chromium installed, run `python -m http.server 8000` at the project root. In another terminal run `python tests/story.py`. The checks use fresh browser profiles, move the player to objectives and simulate combat outcomes. They cover checkpoints, a way into every graveyard wreck, mission failure, retries and both sets of choices. They do not test live driving or combat balance.
