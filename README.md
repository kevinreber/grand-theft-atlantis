# Grand Theft Atlantis

**[Play it in your browser](https://grand-theft-atlantis.vercel.app)**

You are a shark in a holiday shirt, loose in an underwater city full of mermaids, sub-cars and cops with harpoons.

## Code
Plain scripts, no build step. three.js r160 is in `lib/`.
Open `index.html` in a browser.

- `js/core.js` helpers, ocean shader (fog, caustics), geometry tools
- `js/world.js` terrain, city, districts, collisions, plants, the Expressway
- `js/creatures.js` all models. `HEROES` is where another playable character goes
- `js/actors.js` player, residents, traffic, cops, harpoons, items
- `js/audio.js` sound effects and radio stations, all synthesised
- `js/ui.js` HUD, radar, map, saved progress
- `js/main.js` input, camera, day and night, main loop

Every change goes through a pull request. Merging to `main` updates the live game.

## Status
The open world is in place: swimming, residents, traffic, wanted stars, hiding, respray shops, collectables and radio. Missions come next, and a playable mermaid may follow.

## Licences
`lib/three.min.js` is [three.js](https://github.com/mrdoob/three.js) r160, MIT licence.
