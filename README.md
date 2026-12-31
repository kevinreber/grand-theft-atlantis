# Grand Theft Atlantis
Browser game. Plain scripts, no build step. three.js r160 is in `lib/`.
Open `index.html` in a browser.

- `js/core.js` helpers, ocean shader (fog, caustics), geometry tools
- `js/gfx.js` how a frame is drawn: shadows, light shafts, glow, quality levels (use `GFX.render()`)
- `js/world.js` terrain, city, districts, collisions, plants, the Expressway
- `js/creatures.js` all models. `HEROES` is where another playable character goes
- `js/actors.js` player, residents, traffic, cops, harpoons, items
- `js/audio.js` sound effects and radio stations, all synthesised
- `js/ui.js` HUD, radar, map, saved progress
- `js/main.js` input, camera, day and night, main loop

## Status
The open world is in place: swimming, residents, traffic, wanted stars, hiding, respray shops, collectables and radio. Missions come next, and a playable mermaid may follow.

## Licences
`lib/three.min.js` is [three.js](https://github.com/mrdoob/three.js) r160, MIT licence.
