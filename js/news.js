// ---------------------------------------------------------------------------
// news.js: the "What's new" page, opened from the title screen and the pause menu
// ---------------------------------------------------------------------------
// To add news: put a line at the top of today's list, or start a new day above it. Newest always comes first.
// Each line is ['Short headline', 'One or two sentences.']. Write it for players: what they can now see or do.
// Leave out fixes and code changes that nobody would notice in the game.
const NEWS = [
  { day: '2027-01-02', items: [
    ['Something is singing down there', 'Every sea monster now has its own sound, and you only hear it when you are close. A few have picked up some words. Keep quiet near Cthulhu, and think twice if Cousin Hammer calls to you from Rock Bottom.'],
    ['Real voices', 'Everyone you take a job from now has a voice of their own, from Cousin Hammer to the Lamplighter, and their mouths move with the words. Turn it off under Spoken dialogue in the pause menu.'],
    ['Sounds of the sea', 'Gunfire, explosions, bites, splashes, sirens and engines all sound new. You can hear which side they come from and how far off they are, and no more crashes out of nowhere.'],
    ['Caught in the current', 'Hair trails behind turning swimmers. Watch Vinnie spread his fins to brake and the back of his shirt lift in the water.'],
    ['Power strokes', 'Vinnie loads his tail as you boost, leans into a turn and glides when you ease off.'],
    ['A closer look', 'Swim past a resident and watch their gaze follow you. Watch Cal speak at the School of Bass or catch an officer spotting you.'],
    ['Light under the waves', 'Watch sunlight bend across the sand with the ripples overhead. The patterns soften as the sun sets.'],
  ] },
  { day: '2027-01-01', items: [
    ['Smoother on phones', 'The game has far less to draw on phones and tablets, so it should run faster and keep its looks. If yours still struggles, set Graphics to Low in the pause menu, which is now properly quick.'],
    ['Let Sleeping Gods Lie', 'Find Dr. Isla Fault at the orange Q in Pearl Heights. Five jobs take you from a sleeping giant on the Cinder Shelf to a showdown in Midnight Trench.'],
    ['Evacuation orders', 'When Barnaclysm reaches Atlantis, patrols lose sight of you more easily. Try the tills at shuttered Ammu-Nautilus stores before the all-clear.'],
    ['Solid as a rock', 'You can no longer swim through buildings, rocks, coral, cars or other creatures. Shipwrecks, the temple, kelp and your other hiding places are still open.'],
    ['Look in the windows', 'Flats, offices, bars and shops now have furnished rooms behind the glass, and some have residents at home. Swim past at night to see who left the lights on.'],
    ['A richer sea bed', 'Sand, rock, stone, steel and wood have far more detail up close, and natural corals replace the candy-coloured ones.'],
    ["Barnaclysm's blue beam", 'The walking volcano has a new attack. When the blue glow climbs from tail to neck, boost sideways or take cover.'],
    ['Six arms on deck', "The Sun Pirates' octopus deckhand has a whole new look, with a hand free for a peace sign."],
    ['Bright lights, big cities', 'Tides Square has painted billboards and a news ticker, Lady Libertide is now a mermaid, and the streets of New Orca and San Fransquidsco have trees, food stands and roof gardens.'],
    ['Vinnie looks the part', 'You are now a lifelike mako shark, still in the holiday shirt and sunglasses. The wildlife, the drivers and the ghosts have had the same treatment.'],
  ] },
  { day: '2026-12-31', items: [
    ['New Orca and San Fransquidsco are open', 'The ocean is almost six times bigger. Visit two new cities and the towns of Dry Gulp, Crudewater and Brrmuda, and hunt for 14 more golden conches.'],
    ['Ride the Conveyor', 'A fast current now links every city and town. Look for the E on your map, and swim across the flow to get off.'],
    ['Drop a pin', 'Click or tap the map to mark a spot. A shaft of light shows the way, and the map names the Conveyor stops to use.'],
    ['The Dim Market', 'Midnight Trench now drops a full kilometre into the dark. On the floor is a black market, and its boss, the Lamplighter, has a job for you.'],
    ['Weapons worth a second look', 'Every weapon has been rebuilt as a real sea creature fitted with worn steel, wood and leather.'],
    ['Meet your enemies up close', 'The navy, the police and the gangs all look far more real, and so does Cousin Hammer.'],
    ['Every job starts with a chat', 'Whoever hires you now talks you through the job before it starts, with voices and subtitles. Skip it if you have heard it before.'],
    ['The Sun Pirates', 'Captain Sol Vane and his crew have taken Sunwake Cut. Beat them in a turf war and the Cut is yours.'],
    ['Sea monsters', 'The Leviathan, Barnaclysm, Cthulhu, the Red Tide and giant crabs and lobsters are out there, and all of them pay if you win.'],
    ['Make friends with Gladys', 'She is a giant turtle with a reef on her back. Ride her to heal up and hide from the cops.'],
    ['The Kraken got much bigger', 'It is now over 900 metres from end to end. It fills Midnight Trench, and its eyes follow you.'],
    ['A new skyline', 'The towers, shops and houses of Atlantis have been rebuilt with proper doors, windows and roofs.'],
    ['The Copper Sailback', 'Look south of Atlantis for a peaceful, long-necked reptile paddling by.'],
    ['New neighbours', 'The merfolk of Atlantis have new faces, hair and tails, and three new kinds of reef swimmer have moved in.'],
    ['Big Squidney', 'A giant squid hunts in Rock Bottom. When its arms flare, get out of the way.'],
    ['The Ship Graveyard', 'Explore hollow wrecks in the north-east, meet Mort the Undertaker and catch six lost souls for him. The ghosts come out at night.'],
    ['Rock Bottom', 'Dive down a deep shaft where the animals make the only light. It is a good place to lose the cops.'],
    ['The War Above, Act 2', 'Three new missions: run the tolls, guard the relay, then decide who gets the golden anchor.'],
    ['Two side jobs', 'Tail a wagon for DJ Cal Amari in Off the Record, or follow a white whale to the Kraken in The Locker Bell.'],
    ['Gangs of Atlantis', 'Rival gangs hold turf all over the city. Start a turf war, collect the rent and call your own crew to help.'],
    ['Pick your weapon', 'Seven weapons join your teeth. Find them around the city or buy them at an Ammu-Nautilus.'],
    ['Better light', 'Sunbeams, shadows, glowing neon and a proper sky above the waves.'],
    ['The War Above', 'The navy has come for Atlantis. Take on four story missions, and leap out of the water to bring the fight to their boats.'],
    ['Atlantis is open', 'The first version of the game: swim the city, steal a sub-car, tune the radio and hide from cops with harpoons.'],
  ] },
];

const News = {
  open() {
    const list = $('newslist'); if (!list.firstChild) for (const { day, items } of NEWS) {
      const h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = new Date(day + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      for (const [head, text] of items) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = head; li.append(b, text); ul.append(li); } list.append(h, ul);
    }
    $('news').showModal(); list.scrollTop = 0; list.focus();
  },
};
// Keys pressed on the page or its buttons stay out of the game, where Enter starts it and P unpauses it.
for (const id of ['news', 'titlenews', 'pausenews']) $(id).addEventListener('keydown', e => e.stopPropagation());
$('titlenews').onclick = $('pausenews').onclick = () => News.open(); $('closenews').onclick = () => $('news').close();
