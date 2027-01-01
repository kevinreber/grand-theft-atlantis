// The places the speed test and the before-and-after pictures use. Plain data, so the same
// file works on any version of the game: [name, x, height above ground, z, yaw, pitch, hour]
window.SCENES = [
  ['Seabed by the reef', -520, 5, 330, .6, -.25, 12],
  ['Downtown Atlantis', -20, 7, -128, .35, .05, 12],
  ['Street corner', 30, 4, 20, 2.2, -.12, 14],
  ['New Orca', 21 * 84 + 42, 9, -4 * 84 - 60, .4, .08, 12],
  ['Ship Graveyard', 560, 10, -640, 1.2, -.1, 12],
  ['Mount Barnacle', -500, 8, -520, -2.2, .05, 10],
  ['San Fransquidsco', -26 * 84 + 30, 8, -8 * 84 + 60, 2.6, .03, 15],
  ['Rock Bottom', 398, 14, 742, .8, -.15, 12],
];
window.goScene = (s, settle = 40) => {
  const [, x, h, z, yaw, pitch, hour] = s; P.pos.set(x, groundAt(x, z) + h, z);
  P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = 0; G.cam.yaw = yaw; G.cam.pitch = pitch; G.cam.idle = -1e9; G.clock = hour; W.stars = 0;
  for (let i = 0; i < settle; i++) { const keep = P.pos.clone(); step(1 / 60); P.pos.copy(keep); P.hp = 100; G.cam.yaw = yaw; G.cam.pitch = pitch; }
};
