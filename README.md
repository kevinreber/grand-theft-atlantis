# Grand Theft Atlantis

**[Play it in your browser](https://grand-theft-atlantis.vercel.app)**

You are a shark in a holiday shirt, loose in an underwater city full of mermaids, sub-cars and cops with harpoons.

[Feature roadmap](ROADMAP.md) · [Story and missions](STORY.md)

## Code
Plain scripts, no build step. three.js r160 is in `lib/`.
Open `index.html` in a browser.

- `js/core.js` helpers, ocean shader (fog, caustics), geometry tools
- `js/gfx.js` how a frame is drawn: shadows, light shafts, glow, quality levels (use `GFX.render()`)
- `js/pbr.js` the surface materials: sand, rock, plaster, stone, asphalt, steel, wood, reef, basalt and hide. Cover a surface with `surf()`. It also streams the textures in pages and unpacks them on the graphics card (`Pages`)
- `js/lean.js` smaller geometry, level of detail, and skipping what is hidden, lost in the haze or smaller than a pixel
- `js/phone.js` what runs differently on a touch screen: simpler shapes for distant models, the screen's own frame rate, and the `?fps` speed display
- `js/reef.js` the coral shapes, one near and one far for each kind
- `js/rooms.js` the furnished rooms and residents behind every window. They are worked out in the wall shader, not modelled. Add a room in `BACKS` and `STUFF`, and use `roomPane()` for a single pane of glass
- `js/buildings.js` towers, shops, houses and civic buildings, all sized against a 5 unit mermaid. Add a tower style in `KINDS`
- `js/world.js` terrain, city, districts, collisions, plants, the Expressway
- `js/solids.js` what stops you. Every piece drawn with `put()` becomes solid in the shape it is drawn, so a new building needs nothing extra. Pass `{ pass: 1 }` for something to swim through. Creatures, people and vehicles are in `Bodies`
- `js/outer.js` the sea beyond Atlantis: its ground, regions, haze and the Conveyor. Ground tiles are made as the camera comes near, and each place is built a few milliseconds a frame after the game starts, so the bigger map adds nothing to loading
- `js/towns.js` San Fransquidsco, the Golden Bait Bridge, Alcatrawl, Dry Gulp, Crudewater and Brrmuda. Add a place with `Outer.place()`
- `js/neworca.js` New Orca, Brookfin, the Brookfin Bridge, Lady Libertide and the ruins of R'lyeh
- `js/streetlife.js` trees, traffic lights, kiosks, scaffolding, roof gardens and other small things in the outer cities. Add one to `KINDS2`
- `js/posters.js` the posters and the news ticker in Tides Square. Add a poster to `ADS`
- `js/pin.js` the pin you drop on the map: its marker, its light and which Conveyor stops to use
- `js/creatures.js` all models. `HEROES` is where another playable character goes
- `js/realism.js` tools for lifelike models: bodies, fins, eyes, cloth, and the skin and rusty steel they are drawn with (`Real`)
- `js/actors.js` player, residents, traffic, cops, harpoons, items
- `js/deep.js` Rock Bottom, the 600 m shaft at the end of Midnight Trench: digging it, its scenery and its glowing animals
- `js/rift.js` the bottom of Midnight Trench, a kilometre down under the Kraken: digging it, what lies there, the darkness and the light overhead
- `js/wreck.js` lifelike models for the trench floor: the old ship, the stalls and goods, lanterns, anchors and boulders, lit by every market lamp
- `js/market.js` the Dim Market on the trench floor: the stalls and lamps, the Lamplighter and the Dead Drop job
- `js/squid.js` Big Squidney, the giant squid that hunts in Rock Bottom
- `js/beasts.js` tools for colossal monsters: smooth sculpted bodies, scaled skin, health bar. Add a monster to `Beasts.L`
- `js/leviathan.js` the Leviathan, a 340 m sea serpent in the open water between Atlantis and San Fransquidsco
- `js/cinder.js` and `js/cinderjobs.js` handle volcanic tides, evacuations and Dr. Isla Fault’s five missions. Look for the orange **Q** in Pearl Heights. Every third game day a tide can wake Barnaclysm. Every fourth tide sends him toward Atlantis. Nearby explosions stir him and sustained damage can provoke him outside his three-day cooldown.
- `js/kaiju.js` Barnaclysm, the living volcano on the Cinder Shelf, far north-west
- `js/cthulhu.js` Cthulhu, asleep in the ruins of R'lyeh, far north-east
- `js/crustaceans.js` giant crabs and lobsters buried out past Atlantis: near Dry Gulp, Crudewater and New Orca
- `js/redtide.js` the Red Tide, a crimson ray 120 m across, in the sea south of Brookfin
- `js/gladys.js` Gladys, the giant reef turtle you can ride
- `js/weapons.js` weapons, pickups, the Ammu-Nautilus shops and the weapon wheel. Add a weapon in `WEAPONS`, and its model in `ARM_GEO` in `js/arsenal.js`
- `js/arsenal.js` weapon models: real sea animals fitted with steel, wood and leather, and the surface they are drawn with (`gunMat()`)
- `js/sfx.js` how each sound effect is made
- `js/audio.js` the mixer: distance, left and right, echo, and the radio stations. Play an effect with `Sound.play(name, position)`. Always give a position for anything that is not the player, or it is heard across the whole map
- `assets/voices/` a recording of every conversation line and everything the monsters say, made by `tools/voices.py`
- `js/ui.js` HUD, radar, map, saved progress
- `js/news.js` the "What's new" page for players. Add a line to `NEWS` with every change that players would notice
- `js/vinnie.js` Vinnie, the shark you play: body, skin, jaw, shirt, sunglasses and chain
- `js/wildlife.js` lifelike animals of the city and the deep, the drivers, Mort and the ghosts
- `js/navy.js` models for ships, submarines, sailors and Cousin Hammer
- `js/war.js` the storyline: missions, navy behaviour, leaping onto decks. The plot is in `STORY.md`
- `js/dread.js` what you hear near a monster: its endless sound, its calls and the words it has learned. After changing a line, run `tools/voices.py`
- `js/talk.js` the conversation before every job: cameras, subtitles and speech. Start one with `Talk.start()`. Give a new speaker a voice in `CAST` in `tools/voices.py`, and run it after changing any line. Story lines are the `brief` of each mission in `js/war.js`
- `js/sidejobs.js` and `js/locker.js` run the club investigation and the Locker Bell
- `js/kraken.js` the Kraken: its body, arms, skin, eyes and collision shapes. Move an arm in `KARMS`
- `js/graveyard.js` the Ship Graveyard: extra wrecks, Mort, Bess, the ghosts and the Lost Souls job
- `js/gangsters.js` who the gangs are, their turf and their models
- `js/gangs.js` gang behaviour: turf wars, grudges, brawls, your crew. The rules are in `GANGS.md`
- `js/main.js` input, camera, day and night, main loop

Every change goes through a pull request. Merging to `main` updates the live game.

## Status
The open world is in place: swimming, residents, traffic, wanted stars, hiding, respray shops, collectables and radio. Acts 1 and 2 include seven story missions and two outcomes for the golden anchor. Fourteen gangs hold turf you can fight for. Midnight Trench drops a kilometre under the Kraken, to where it is almost pitch dark. Dive past its body at the north-east end, and look up for the light to find your way out. On the floor is the Dim Market (**D** once you have found it), where the Lantern Society trades. At the other end of the trench is Rock Bottom, a shaft where everything glows and the cops can barely see you, and mind the giant squid. The Leviathan (**L** on the map) patrols the open water in the west, and Barnaclysm (**V**), a walking volcano, wades about on the Cinder Shelf, in the far north-west. Orange means falling rocks. When the blue glow climbs from tail to neck, boost sideways to dodge the beam. The Ship Graveyard fills the north-east corner. Follow **F** for the School of Bass, **J** for Davy Jones and **M** for Mort the Undertaker. Swim close and press E or tap Ride to accept. The Conveyor (**E**) is a fast current in two lanes that links Atlantis with San Fransquidsco, a city on three hills, New Orca, a city of skyscrapers on a long island, and the towns of Dry Gulp, Crudewater and Brrmuda. Swim across it to get off. Drag the map to move it and use the wheel or the buttons to zoom. Click or tap it to drop a pin: a violet marker and a shaft of light show the way, and the map names the Conveyor stops to use. Click the pin again to take it up. Open the map to see progress or drop a side job. Every job opens with a conversation that explains it. Press E for the next line or X to skip, and turn the speech off in the pause menu. Act 3 is planned. Cthulhu (**C**) sleeps in the ruins of R'lyeh, in the far north-east, and turns your controls round if you meet his stare. Giant crabs and lobsters lie buried near Dry Gulp, Crudewater and New Orca, so check the rocks. The Red Tide (**R**), a crimson ray, circles and dives in the far south-east. Gladys (**G**) is the friendly one: press E near her to ride, heal and hide from the cops.

## Materials and quality
Every material is a seamless 4096 x 4096 set of colour, height, slope, roughness and hollows. `tools/make_materials.py` makes them, so nothing here needs a licence. `tools/bake_ntc.py` trains a small neural network for each one and writes the files in `assets/pbr/`. To use a scan instead, feed its maps to `pack()` in `make_materials.py` and bake again.

Quality is in the pause menu. Auto starts at Ultra (Medium on a touch screen) and steps down if the game runs slowly.

| | Resolution | Textures | Depth in surfaces | Contact shading | Shadows |
|---|---|---|---|---|---|
| Ultra | 100% | 4K, streamed | yes | yes | yes |
| High | 77%, built up to full size over time | 4K, streamed | yes | yes | yes |
| Medium | 67%, built up to full size over time | 4K, streamed | no | no | yes |
| Low | 100% with 4 samples | 512 px | no | no | no |

On a touch screen, Medium and Low (and so Auto) also draw simpler shapes for distant models, with shadows at half the detail that reach 100 units instead of 150. There, Low is Medium at 52% size with no shadows, because 4 samples a pixel made it slower than Medium. Add `?fps` to the address to see the speed on the screen of any device.

`tools/bench.js` measures speed and `tools/scenes.js` holds its eight viewpoints. Paste both into the browser console of any version and call `runBench()`.

### Mobile performance checks

Serve the repository locally with `python -m http.server 8000`. With Python Playwright and Chromium installed, run these commands in a second terminal.

```sh
python tools/mobile.py --smoke --software
python tools/mobile.py --short --software
python tools/mobile.py --tier medium > mobile-medium.json
```

The runner starts a disposable Chromium profile with touch input. It measures downtown, a boosted Barracuda GT drive and an evacuation with Barnaclysm firing. The scripts run only in the test browser. The smoke check uses two measured frames per route at 480 × 270 and omits timing estimates. Use `--software` for compatibility testing on hosts without a GPU.

The short profile uses three warm-up and twelve measured frames per route at the full viewport. Use it for comparisons on slow software renderers. Its p99 is the slowest sample, so use a full run for tail latency.

A full run uses 844 × 390 at device scale 1, with 30 warm-up and 120 measured frames per route. `firstFrameMs` runs from navigation through the first completed gameplay render, including test setup. Frame times include GPU readback. `p50` and `p99` are milliseconds, `heap` is approximate JS heap in MB (0 when unavailable), and `mtris` is millions of triangles per frame. Check the GPU field before comparing results. Use the same browser, renderer and tier across revisions. Touch emulation cannot measure a phone’s thermal throttling, physical GPU or memory limits.

## Licences
`lib/three.min.js` is [three.js](https://github.com/mrdoob/three.js) r160, MIT licence.

The swimmers in `lib/merfolk.js` use [MakeHuman CC0 assets](docs/merfolk/SOURCES.md).

The voices in `assets/voices/` were made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache 2.0 licence. They are computer voices, not recordings of actors.

## Story checks

With Python, Playwright and Chromium installed, run `python -m http.server 8000` at the project root. In another terminal run `python tests/story.py`. Add names after the address to run only those, such as `python tests/story.py http://localhost:8000/ sounds`. The checks cover the conversations with stand-in recordings, and that every line has a real one. They use fresh browser profiles, move the player to objectives and simulate combat outcomes. They cover checkpoints, a way into every graveyard wreck, that walls, rocks, creatures and cars stop you while hiding places, rides and prizes stay open, mission failure, retries and both sets of choices. They do not test live driving or combat balance.
