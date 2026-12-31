# Grand Theft Atlantis

**[Play it in your browser](https://grand-theft-atlantis.vercel.app)**

You are a shark in a holiday shirt, loose in an underwater city full of mermaids, sub-cars and cops with harpoons.

## Code
Plain scripts, no build step. three.js r160 is in `lib/`.
Open `index.html` in a browser.

- `js/core.js` helpers, ocean shader (fog, caustics), geometry tools
- `js/gfx.js` how a frame is drawn: shadows, light shafts, glow, quality levels (use `GFX.render()`)
- `js/world.js` terrain, city, districts, collisions, plants, the Expressway
- `js/creatures.js` all models. `HEROES` is where another playable character goes
- `js/actors.js` player, residents, traffic, cops, harpoons, items
- `js/weapons.js` weapons, pickups, the Ammu-Nautilus shops and the weapon wheel. Add a weapon in `WEAPONS`
- `js/audio.js` sound effects and radio stations, all synthesised
- `js/ui.js` HUD, radar, map, saved progress
- `js/navy.js` models for ships, submarines, sailors and Cousin Hammer
- `js/war.js` the storyline: missions, navy behaviour, leaping onto decks. The plot is in `STORY.md`
- `js/gangsters.js` who the gangs are, their turf and their models
- `js/gangs.js` gang behaviour: turf wars, grudges, brawls, your crew. The rules are in `GANGS.md`
- `js/main.js` input, camera, day and night, main loop

Every change goes through a pull request. Merging to `main` updates the live game.

## Status
The open world is in place: swimming, residents, traffic, wanted stars, hiding, respray shops, collectables and radio. Act 1 of the story, four missions against the Surface Navy, is playable. Thirteen gangs hold turf you can fight for. Acts 2 and 3 come next, and a playable mermaid may follow.

## Licences
`lib/three.min.js` is [three.js](https://github.com/mrdoob/three.js) r160, MIT licence.
