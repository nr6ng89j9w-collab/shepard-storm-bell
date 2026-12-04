import { Grid, MapDef } from '../data/mapkit';
import type { World } from '../scenes/World';
import { G, flag, setFlag } from '../core/state';
import { sfx } from '../core/audio';
import { events } from '../core/events';

// ============================================================ DROWNED OLD BELLWICK (dungeon)
function drownedGrid() {
  const g = new Grid(24, 36, 'deep');
  // --- Zone A: the old square (rows 0-8)
  g.rect(0, 0, 24, 1, 'oldWall'); g.set(11, 0, 'stairDown'); g.set(12, 0, 'stairDown');
  g.rect(0, 1, 24, 8, 'cobble'); g.checker(1, 1, 22, 8, 'cobble', 'cobbleWet');
  g.rect(0, 1, 7, 1, 'oldRoof'); g.rect(0, 2, 7, 1, 'oldWin');
  g.rect(17, 1, 7, 1, 'oldRoof'); g.rect(17, 2, 7, 1, 'oldWin');
  g.set(8, 1, 'mural'); g.set(9, 1, 'oldWall'); g.set(14, 1, 'oldWall'); g.set(15, 1, 'glowMoss'); g.set(10, 1, 'glowMoss');
  g.rect(0, 1, 1, 34, 'oldWall'); g.rect(23, 1, 1, 34, 'oldWall');
  g.set(5, 4, 'statue');
  g.rect(2, 6, 3, 2, 'shallow'); g.set(3, 7, 'kelp'); g.rect(18, 5, 4, 3, 'shallow'); g.set(20, 6, 'kelp');
  g.rect(1, 9, 8, 2, 'oldWall'); g.rect(15, 9, 8, 2, 'oldWall'); g.set(4, 9, 'glowMoss'); g.set(19, 9, 'glowMoss');
  // --- Zone B: flooded street with a deep channel (rows 9-17)
  g.rect(9, 9, 6, 2, 'cobbleWet');
  g.rect(1, 11, 22, 1, 'cobble');
  g.rect(1, 12, 22, 2, 'deep');
  g.rect(1, 14, 22, 4, 'shallow'); g.checker(1, 14, 22, 4, 'shallow', 'cobbleWet');
  g.rect(1, 14, 4, 2, 'oldWall'); g.set(2, 15, 'oldWin'); g.rect(19, 14, 4, 2, 'oldWall'); g.set(20, 15, 'oldWin');
  g.set(6, 16, 'kelp'); g.set(17, 17, 'kelp');
  // --- Zone C: the drowned market (rows 18-26) with a deep pool to cross
  g.rect(1, 18, 22, 3, 'cobble'); g.checker(1, 18, 22, 3, 'cobble', 'cobbleWet');
  g.rect(1, 21, 22, 1, 'deep');
  g.rect(1, 22, 22, 5, 'cobble'); g.checker(1, 22, 22, 5, 'cobble', 'cobbleWet');
  g.rect(1, 18, 3, 2, 'oldWall'); g.set(1, 23, 'oldWall'); g.rect(1, 24, 3, 2, 'oldWall'); g.set(2, 24, 'glowMoss');
  g.rect(19, 22, 4, 2, 'oldWall'); g.set(20, 22, 'oldWin');
  g.rect(5, 24, 4, 2, 'shallow'); g.set(6, 25, 'kelp');
  g.rect(8, 18, 2, 2, 'oldWall'); g.rect(16, 18, 2, 2, 'oldWall'); g.set(9, 18, 'glowMoss');
  // --- Zone D: the tower moat (rows 27-35)
  g.rect(1, 27, 22, 2, 'cobble');
  g.rect(1, 29, 22, 4, 'deep');
  g.rect(11, 29, 2, 2, 'cobbleWet'); // causeway start
  g.rect(13, 30, 5, 1, 'plankH'); // the narrow beam
  g.set(18, 30, 'cobble'); // broken pillar with the winch
  g.rect(11, 31, 2, 2, 'deep'); // causeway collapsed
  g.rect(0, 33, 24, 3, 'towerWall'); g.set(11, 33, 'towerDoor'); g.set(12, 33, 'towerDoor');
  g.set(6, 34, 'glowMoss'); g.set(17, 34, 'glowMoss');
  return g.g;
}

async function drownedEnter(w: World) {
  if (flag('dr_in')) return;
  setFlag('dr_in');
  await w.narrate('The stairs come out into air. Cold, wet air, and the drip of a hundred years. The old town is down here, under the new one, with the sea for a ceiling.');
  await w.say('andrew', 'Whoa. It glows. Why does it glow?');
  await w.say('bo', 'Glow-moss. It eats the dark. Grandpa calls it sea-candles.');
  await w.say('shepard', "Wet footprints. Bare feet. They go straight across the square like he knew exactly where he was going.");
  await w.narrate('Tip: monsters down here are easier to spot than to avoid. Andrew\'s Hook pulls a guarded monster open. Hook first, then hit it!');
}

async function hookPlank(w: World) {
  if (flag('dr_plank')) return;
  await w.say('bo', 'The channel is too deep. Too cold to swim.');
  await w.say('andrew', 'See that loose plank floating over there? I can reach it. Probably. Hold my... no, I need both hands.');
  sfx('hook');
  w.setTile(18, 12, 'deep');
  await w.wait(250);
  for (let x = 17; x >= 11; x--) { w.setTile(x + 1, 12, 'deep'); w.setTile(x, 12, 'plank'); sfx('step'); await w.wait(90); }
  w.setTile(11, 13, 'plank');
  setFlag('dr_plank');
  w.refresh();
  sfx('item');
  await w.narrate('Andrew hooks the drifting planks and drags them into a bridge.');
  await w.say('andrew', 'Hook: one. Ocean: zero.');
}

async function shoveCrate(w: World) {
  if (flag('dr_crate')) return;
  const a = w.actors.get('crateC')!;
  const f = w.player.facing;
  const dx = f === 'left' ? -1 : f === 'right' ? 1 : 0, dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
  const nx = a.tx + dx, ny = a.ty + dy;
  const intoPool = w.tileKey(nx, ny) === 'deep' && ny === 21;
  if (!intoPool && w.blocked(nx, ny, a)) { sfx('bump'); await w.narrate("It won't go that way."); return; }
  sfx('bighit');
  w.shake(120, 0.004);
  a.startMove(f, 240);
  await w.wait(260);
  if (!intoPool) return;
  sfx('splash');
  w.setTile(nx, ny, 'crateFloat');
  setFlag('dr_crate');
  setFlag('dr_crateX', nx);
  w.refresh();
  await w.narrate('SPLOOSH. The crate bobs in the deep water. It is just big enough to step on.');
  await w.say('bo', 'Shepard. You shoved a box into the sea and made a bridge.');
  await w.say('shepard', "It's not a box. It's a tactical floating platform.");
}

async function secretWall(w: World) {
  if (!flag('dr_bootprints')) {
    setFlag('dr_bootprints');
    await w.say('shepard', "These aren't Grandpa Fenn's prints. These are boots, the same boots from the courtyard. And they walk... straight into this wall?");
    await w.say('shepard', "People don't walk into walls. Unless it isn't a wall.");
  }
  if (!flag('shield')) return;
  sfx('bighit');
  w.shake(200, 0.006);
  w.setTile(1, 23, 'cobbleWet');
  setFlag('dr_secret');
  w.refresh();
  await w.narrate('Shepard shoves. The "wall" is a wooden panel painted to look like stone. It swings inward.');
  await w.say('andrew', 'A SECRET DOOR. I have waited my entire life for a secret door.');
}

async function beamTrigger(w: World) {
  if (flag('dr_winch')) return;
  if (flag('dr_beamTalk')) return;
  setFlag('dr_beamTalk');
  await w.narrate('The causeway to the tower has collapsed. The tower door is held shut by a chain, and the chain runs to a winch on a broken pillar out in the water.');
  await w.say('bo', "The only way to the winch is that beam. It's half rotten. It won't hold two of us.");
  await w.say('shepard', "I'll go.");
  await w.say('andrew', "You can't reach the winch handle from the beam, Shep. The hook can. I'll go.");
  await w.say('shepard', "You're heavier than me!");
  await w.say('andrew', 'Which is why I go and you hold the rope. If I fall in, you pull. If YOU fall in, I cannot pull you out and hold a spear at the same time.');
  await w.say('shepard', "...That's actually smart.");
  await w.say('andrew', 'I have moments.');
  await w.say('bo', 'If you fall in, I am going to be so annoyed with you.');
  await w.say('andrew', 'Noted.');
  // Andrew goes alone; Shepard and Bo hold the rope
  w.partyOverride = ['andrew'];
  const px = w.player.tx, py = w.player.ty;
  w.spawn('shepNpc', G.flags.shield ? 'ch_shepardV' : 'ch_shepard', 11, 29, 'right');
  w.spawn('boNpc', 'ch_bo', 11, 28, 'right');
  w.rebuildParty();
  w.place('player', 12, 30, 'right');
  void px; void py;
  await w.narrate('You are Andrew now. Walk out along the beam to the winch, and use the hook.');
}

async function beamCreak(w: World) {
  if (flag('dr_creak') || w.partyIds()[0] !== 'andrew') return;
  setFlag('dr_creak');
  sfx('bump');
  w.shake(400, 0.006);
  await w.caption('[ CRRREAK ]  The beam sags under Andrew.', 1800);
  await w.say('andrew', 'Fine. Totally fine. Beams love me.');
  await w.say('shepard', "I've got the rope! Keep going!");
}

async function winch(w: World) {
  if (flag('dr_winch')) { await w.narrate('The winch is wound tight. The tower door stands open.'); return; }
  if (w.partyIds()[0] !== 'andrew') { await w.narrate('The winch is out on the broken pillar.'); return; }
  sfx('hook');
  await w.narrate('Andrew hooks the winch handle and HAULS. The chain clanks, and clanks, and...');
  sfx('door'); sfx('bighit');
  w.shake(600, 0.01);
  w.setTile(11, 33, 'towerDoorOpen'); w.setTile(12, 33, 'towerDoorOpen');
  for (const [x, y] of [[11, 31], [12, 31], [11, 32], [12, 32]]) w.setTile(x, y, 'cobbleWet');
  setFlag('dr_winch');
  w.refresh();
  await w.wait(400);
  await w.say('andrew', "Door's open! I did it! The spear is still straight, too, which I want everyone to notice.");
  // walk back and regroup
  await w.walk('player', 'lllll', 220);
  w.despawn('shepNpc'); w.despawn('boNpc');
  w.partyOverride = null;
  w.place('player', 11, 29, 'down');
  w.rebuildParty();
  await w.say('shepard', 'You were amazing.');
  await w.say('andrew', 'I know. Please tell my mom.');
  await w.narrate('With the chain gone slack, the tower door drops open. The fallen causeway stones are just above the water now.');
  await w.say('bo', 'Grandpa is in there. Come on.');
  // a way across: the pillar rubble now makes a path to the door
  w.autosave('The drowned tower');
}

export const drowned: MapDef = {
  id: 'drowned', name: 'Drowned Old Bellwick', w: 24, h: 36, grid: drownedGrid(), bg: 0x0f2534, music: 'dungeon',
  tint: () => ({ color: 0x08203a, alpha: 0.22 }),
  enter: drownedEnter,
  prep: (w) => {
    if (flag('dr_plank')) { for (let x = 11; x <= 17; x++) w.setTile(x, 12, x === 11 ? 'plank' : 'deep'); w.setTile(11, 13, 'plank'); }
    else w.setTile(18, 12, 'plank');
    if (flag('dr_crate')) w.setTile((G.flags.dr_crateX as number) ?? 12, 21, 'crateFloat');
    if (flag('dr_secret')) w.setTile(1, 23, 'cobbleWet');
    if (flag('dr_winch')) { w.setTile(11, 33, 'towerDoorOpen'); w.setTile(12, 33, 'towerDoorOpen'); w.setTile(11, 31, 'cobbleWet'); w.setTile(12, 31, 'cobbleWet'); w.setTile(11, 32, 'cobbleWet'); w.setTile(12, 32, 'cobbleWet'); }
  },
  objects: [
    { id: 'up1', x: 11, y: 0, kind: 'warp', solid: false, to: { map: 'bellwick', x: 15, y: 16, facing: 'up' } },
    { id: 'up2', x: 12, y: 0, kind: 'warp', solid: false, to: { map: 'bellwick', x: 16, y: 16, facing: 'up' } },
    { id: 'mural', x: 8, y: 1, verb: 'Look', talk: async (w) => {
      await w.narrate('A tiled mural, half eaten by barnacles. Two towers, one by the sea and one on a mountain. Between them, dragons fly in a circle: red ones going one way, blue ones coming back.');
      await w.say('shepard', "The red ones go up to the mountain and the blue ones come back down. It's like... a loop. Around and around.");
      await w.say('bo', 'It is just a picture, Shepard.');
      await w.say('shepard', 'Somebody worked really hard on just a picture.');
      setFlag('clue_mural');
    } },
    { id: 'statue', x: 5, y: 4, verb: 'Look', talk: async (w) => {
      await w.narrate('A statue of a boy holding a sword. Somebody has scratched deep X marks across it, and chiselled off the name on the base. Only the end is left: "...WHO RANG."');
      await w.say('andrew', 'Somebody REALLY did not like this kid.');
      await w.say('shepard', '...Edric.');
    } },
    { id: 'fp1', x: 11, y: 3, sprite: 'wetprints', solid: false, verb: 'Look', talk: async (w) => { await w.say('shepard', "Grandpa Fenn's prints. Bare feet, still wet. He didn't stop at all."); } },
    { id: 'fp2', x: 11, y: 10, sprite: 'wetprints', solid: false, verb: 'Look', talk: async (w) => { await w.say('shepard', "His prints go right up to the water and keep going. He waded the channel in his sleep. We'll need another way."); } },
    { id: 'fp3', x: 13, y: 19, sprite: 'wetprints', solid: false, verb: 'Look', talk: async (w) => { await w.say('shepard', "Look. Bare feet AND boots. The boots came this way first. The bare feet followed, later. Like he was following them."); } },
    { id: 'fpBoot', x: 2, y: 23, sprite: 'footprints', solid: false, verb: 'Look', when: () => !flag('dr_secret'), talk: secretWall },
    { id: 'secretWall', x: 1, y: 23, verb: 'Look', when: () => !flag('dr_secret'), talk: secretWall },
    { id: 'toSecret', x: 1, y: 23, kind: 'warp', solid: false, when: () => !!flag('dr_secret'), to: { map: 'secret', x: 10, y: 6, facing: 'left' } },
    { id: 'plankSpot', x: 11, y: 12, verb: 'Hook plank', solid: false, when: () => !flag('dr_plank'), talk: hookPlank },
    { id: 'crateC', x: 12, y: 20, sprite: 'crate', verb: 'Shove', when: () => !flag('dr_crate'), talk: shoveCrate },
    { id: 'pool', x: 6, y: 21, verb: 'Look', solid: false, when: () => !flag('dr_crate'), talk: async (w) => { await w.say('bo', "Deep water. Too far to jump. If only something would float there."); } },
    { id: 'save', x: 21, y: 27, sprite: 'savebell', anim: 220, verb: 'Rest', talk: (w) => w.savePoint() },
    { id: 'beamT1', x: 11, y: 29, kind: 'trigger', solid: false, when: () => !flag('dr_beamTalk'), step: beamTrigger },
    { id: 'beamT2', x: 12, y: 29, kind: 'trigger', solid: false, when: () => !flag('dr_beamTalk'), step: beamTrigger },
    { id: 'creak', x: 15, y: 30, kind: 'trigger', solid: false, when: () => !flag('dr_creak'), step: beamCreak },
    { id: 'winch', x: 18, y: 30, sprite: 'lever', frame: 0, verb: 'Hook winch', solid: true, talk: winch, when: () => !flag('dr_winch') },
    { id: 'winchDone', x: 18, y: 30, sprite: 'lever', frame: 1, solid: true, verb: 'Look', talk: winch, when: () => !!flag('dr_winch') },
    { id: 'door1', x: 11, y: 33, kind: 'warp', solid: false, when: () => !!flag('dr_winch'), to: { map: 'tower', x: 6, y: 13, facing: 'up' } },
    { id: 'door2', x: 12, y: 33, kind: 'warp', solid: false, when: () => !!flag('dr_winch'), to: { map: 'tower', x: 7, y: 13, facing: 'up' } },
    { id: 'doorShut', x: 11, y: 33, wide: 1, verb: 'Open', when: () => !flag('dr_winch'), talk: async (w) => { await w.narrate('A huge tower door, chained shut from the outside. The chain runs off across the water to a winch on a broken pillar.'); } },
    // visible monsters
    { id: 'crabA', x: 6, y: 6, sprite: 'm_crab', kind: 'enemy', wander: 2, enemy: { group: 'crab1', chase: 3 }, when: () => !flag('def_crabA') },
    { id: 'wispA', x: 16, y: 16, sprite: 'm_wisp', kind: 'enemy', wander: 3, enemy: { group: 'wisp2', chase: 3 }, when: () => !flag('def_wispA') },
    { id: 'crabB', x: 5, y: 15, sprite: 'm_crab', kind: 'enemy', wander: 2, enemy: { group: 'crab2', chase: 2 }, when: () => !flag('def_crabB') },
    { id: 'eelA', x: 6, y: 24, sprite: 'm_eel', kind: 'enemy', wander: 2, enemy: { group: 'eel1', chase: 3 }, when: () => !flag('def_eelA') },
    { id: 'mixA', x: 17, y: 25, sprite: 'm_wisp', kind: 'enemy', wander: 2, enemy: { group: 'mix1', chase: 3 }, when: () => !flag('def_mixA') },
    { id: 'eelB', x: 6, y: 27, sprite: 'm_eel', kind: 'enemy', wander: 3, enemy: { group: 'eelcrab', chase: 3 }, when: () => !flag('def_eelB') },
  ],
};

// ============================================================ SECRET: the tinkerer's cache (optional)
function secretGrid() {
  const g = new Grid(12, 9, 'cobble');
  g.checker(0, 0, 12, 9, 'cobble', 'cobbleWet');
  g.rect(0, 0, 12, 2, 'oldWall'); g.set(5, 1, 'glowMoss');
  g.rect(0, 0, 1, 9, 'oldWall'); g.rect(11, 0, 1, 9, 'oldWall'); g.rect(0, 8, 12, 1, 'oldWall');
  g.set(11, 6, 'cobbleWet');
  g.set(10, 2, 'furnace');
  return g.g;
}
const SECRET_STEPS = 9;
export const secret: MapDef = {
  id: 'secret', name: "Someone's Hideout", w: 12, h: 9, grid: secretGrid(), bg: 0x0f2534, music: 'dungeon',
  tint: () => ({ color: 0x08203a, alpha: 0.2 }),
  enter: async (w) => {
    if (flag('sc_in')) return;
    setFlag('sc_in');
    await w.narrate("A hidden room. Someone has been camping here: a bedroll, a little iron stove still glowing, and a chest so covered in ice it looks like a snowball.");
    await w.say('bo', "That chest is frozen shut. And the stove's way over there. Heat won't last that far... unless we go in a straight line.");
  },
  objects: [
    { id: 'stove', x: 10, y: 2, verb: 'Take heat', talk: async (w) => {
      if (flag('sc_open')) { await w.narrate('The little stove ticks as it cools.'); return; }
      sfx('heat'); w.heatSteps = SECRET_STEPS; w.drawHud();
      await w.narrate(`Bo catches the stove's heat. It's a small stove: the heat will only last ${SECRET_STEPS} steps.`);
    } },
    { id: 'icechest', x: 2, y: 2, sprite: 'chest', frame: 0, verb: 'Give heat', when: () => !flag('sc_open'), talk: async (w) => {
      if (w.heatSteps <= 0) { await w.say('bo', 'Frozen solid. It needs heat, delivered fast.'); return; }
      w.heatSteps = 0; w.drawHud();
      sfx('thaw'); await w.wait(300); sfx('chest');
      setFlag('sc_open'); setFlag('emberCharm'); w.give('cocoa', 2);
      w.refresh();
      await w.narrate('The ice slumps off in one wet piece. Inside: two flasks of Hot Cocoa, a little iron charm shaped like a flame, and an old, old notebook.');
      sfx('levelup');
      await w.narrate("Got the Ember Charm! Bo starts every battle already holding 1 Heat.");
      await w.narrate('The notebook is a Watch Captain\'s log from a hundred years ago. One page is marked with a fresh ribbon: "Night of the Ringing. They came down the coast in the storm, a dozen dragons, singing. They flew INTO the bell tower and did not come out. By morning the bell was warm to the touch. It stayed warm all winter."');
      await w.say('shepard', 'Dragons went INTO the bell?');
      await w.say('bo', "That's... that's not in any of the stories.");
      await w.say('andrew', 'And somebody put a ribbon on that page. Recently. Somebody WANTED to remember it.');
      setFlag('clue_log');
    } },
    { id: 'chestO', x: 2, y: 2, sprite: 'chest', frame: 1, verb: 'Look', when: () => !!flag('sc_open'), talk: async (w) => { await w.narrate('The empty chest drips quietly.'); } },
    { id: 'bedroll', x: 8, y: 7, verb: 'Look', talk: async (w) => { await w.narrate('A bedroll and a tin cup. Stitched on the bedroll: a small flame over three mountain peaks.'); } },
    ...[[5, 2], [5, 4], [6, 5], [6, 6], [6, 7]].map(([x, y]) => ({ id: `scr${x}${y}`, x, y, sprite: 'crate', solid: true })),
    { id: 'scPush', x: 6, y: 3, sprite: 'crate', verb: 'Shove', talk: async (w: World) => {
      const a = w.actors.get('scPush')!;
      const f = w.player.facing;
      const dx = f === 'left' ? -1 : f === 'right' ? 1 : 0, dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
      if (w.blocked(a.tx + dx, a.ty + dy, a)) { sfx('bump'); await w.narrate("It won't budge that way. Try shoving from a different side."); return; }
      sfx('bighit'); a.startMove(f, 220); await w.wait(240);
    } },
    { id: 'exit', x: 11, y: 6, kind: 'warp', solid: false, to: { map: 'drowned', x: 2, y: 23, facing: 'right' } },
  ],
};

// ============================================================ THE BELL TOWER (boss)
function towerGrid() {
  const g = new Grid(14, 16, 'towerFloor');
  g.rect(0, 0, 14, 2, 'towerWall'); g.rect(0, 0, 1, 16, 'towerWall'); g.rect(13, 0, 1, 16, 'towerWall'); g.rect(0, 15, 14, 1, 'towerWall');
  g.set(6, 15, 'towerDoorOpen'); g.set(7, 15, 'towerDoorOpen');
  g.set(6, 1, 'stairDown'); g.set(7, 1, 'stairDown');
  g.set(2, 2, 'furnace'); g.set(11, 2, 'furnace');
  return g.g;
}

async function bossFight(w: World) {
  if (flag('bossDown')) return;
  if (!flag('boss_intro')) {
    setFlag('boss_intro');
    w.music(null);
    await w.narrate('Something huge is wedged across the stairs. It drums its claws on its shell, and the shell rings.');
    sfx('clang'); w.shake(300, 0.006);
    await w.caption('[ CLANG ]', 1000);
    await w.say('bo', 'Is that a CRAB? Wearing a BELL?');
    await w.say('shepard', "Part of a bell. Old, cracked, green. If that's the OLD bell... then what's ringing up there?");
    await w.say('andrew', "Can we ask it nicely to move?");
    sfx('roar');
    await w.narrate('Old Clangmaw lumbers off the stairs!');
  }
  const r = await w.battle('boss', { noRun: true, music: 'boss' });
  if (r !== 'win') return;
  setFlag('bossDown');
  w.refresh();
  await w.narrate('Old Clangmaw scuttles backward, squeezes into a crack in the wall, and is gone. The broken bell-shell rolls to a stop on the stairs.');
  await w.say('andrew', 'We beat a BELL CRAB.');
  await w.say('shepard', 'Look at the floor. Ash. Coal. Somebody lit these furnaces. And the bare footprints go up the stairs.');
  w.autosave('Bell tower stairs');
}

export const tower: MapDef = {
  id: 'tower', name: 'The Drowned Bell Tower', w: 14, h: 16, grid: towerGrid(), bg: 0x14100c,
  music: () => (flag('bossDown') ? 'night' : 'dungeon'),
  tint: () => ({ color: 0x301808, alpha: 0.12 }),
  enter: async (w) => {
    if (flag('tw_in')) return;
    setFlag('tw_in');
    await w.narrate("Inside the tower it is warm. Not the boiler kind of warm. Warm like a kitchen. Both furnaces are lit.");
    await w.say('shepard', 'The tower that fell down a hundred years ago. Standing. With the heating on.');
  },
  objects: [
    { id: 'boss', x: 6, y: 4, sprite: 'b_boss', frame: 0, wide: 1, ox: 8, oy: 4, solid: true, verb: 'Fight', when: () => !flag('bossDown'), talk: bossFight },
    ...Array.from({ length: 12 }, (_, i) => ({ id: 'bt' + i, x: 1 + i, y: 7, kind: 'trigger' as const, solid: false, when: () => !flag('bossDown'), step: bossFight })),
    { id: 'shell', x: 9, y: 3, sprite: 'b_bossG', frame: 0, solid: true, when: () => !!flag('bossDown'), verb: 'Look', talk: async (w) => { await w.narrate('The cracked bell-shell. It is old bronze, green with age, broken clean across. A piece of the bell that rang a hundred years ago.'); await w.say('bo', "So the old bell broke. And somebody hung a NEW one?"); } },
    { id: 'furn1', x: 2, y: 2, verb: 'Look', talk: async (w) => { await w.narrate('A furnace stoked with fresh coal. Pipes run from it up into the ceiling, toward the belfry.'); } },
    { id: 'furn2', x: 11, y: 2, verb: 'Look', talk: async (w) => { await w.narrate('Another furnace. Stamped on the iron door: a flame over three mountain peaks.'); } },
    { id: 'save', x: 11, y: 12, sprite: 'savebell', anim: 220, verb: 'Rest', talk: (w) => w.savePoint() },
    { id: 'upA', x: 6, y: 1, kind: 'warp', solid: false, when: () => !!flag('bossDown'), to: { map: 'belfry', x: 6, y: 8, facing: 'up' } },
    { id: 'upB', x: 7, y: 1, kind: 'warp', solid: false, when: () => !!flag('bossDown'), to: { map: 'belfry', x: 6, y: 8, facing: 'up' } },
    { id: 'out1', x: 6, y: 15, kind: 'warp', solid: false, to: { map: 'drowned', x: 11, y: 32, facing: 'down' } },
    { id: 'out2', x: 7, y: 15, kind: 'warp', solid: false, to: { map: 'drowned', x: 12, y: 32, facing: 'down' } },
  ],
};

// ============================================================ THE BELFRY (rescue + evidence)
function belfryGrid() {
  const g = new Grid(12, 10, 'towerFloor');
  g.rect(0, 0, 12, 2, 'towerWall'); g.rect(0, 0, 1, 10, 'towerWall'); g.rect(11, 0, 1, 10, 'towerWall'); g.rect(0, 9, 12, 1, 'towerWall');
  g.set(6, 9, 'stairDown');
  return g.g;
}

const evidence = () => ['bf_bell', 'bf_tools', 'bf_note'].filter((k) => flag(k)).length;

async function wakeFenn(w: World) {
  if (evidence() < 2) {
    await w.say('bo', "Grandpa! Grandpa, wake up!");
    await w.narrate('Fenn snores peacefully, curled against the warm stone like a cat.');
    await w.say('shepard', "He's okay. He's breathing. Let's look around first, before we move him. Somebody else was up here.");
    return;
  }
  setFlag('rescued_wake');
  await w.say('bo', 'Grandpa. GRANDPA.');
  await w.say('fenn', "Mm? Bo? What are you doing in my... this isn't my bed.");
  await w.say('fenn', "It's warm up here, isn't it. Somebody left the oven on.");
  await w.say('bo', "Grandpa, it's a BELL TOWER. Under the SEA. You walked here in your SLEEP.");
  await w.say('fenn', '...Told you it was still standing.');
  await w.say('andrew', 'He did tell everyone.');
  await w.say('shepard', "Let's get you home, Mr. Fenn.");
  await rescueEnding(w);
}

async function rescueEnding(w: World) {
  w.music(null);
  await w.fadeOut(900);
  setFlag('rescued');
  G.party.forEach((id) => (G.members[id].hp = G.members[id].mhp));
  w.loadMap('bellwick', 16, 9, 'down');
  w.place('player', 16, 9, 'up');
  w.regroup();
  await w.caption('Morning.', 1800);
  w.music('ending');
  await w.narrate('They bring Grandpa Fenn home as the sun comes up. Half of Bellwick is waiting on the boardwalk in their nightclothes.');
  await w.say('elder', 'You went DOWN there? After the bell? Into the old town?');
  await w.say('bo', "Somebody had to. The tower is still standing, Elder Hask. Grandpa was right. And somebody's been in it. Fixing the bell. From the INSIDE.");
  await w.say('shepard', 'They left this.');
  sfx('item');
  await w.narrate('Shepard holds up the tool roll. The flame over three peaks catches the morning light.');
  await w.say('elder', '...Highcairn. The beacon fort, up the mountain road.');
  await w.say('elder', 'Someone from Highcairn is repairing the bell that drowned us. And testing it, at night, while my people walk into the sea.');
  await w.say('marta', 'Hmph. Let me see that spear.');
  await w.say('andrew', 'Still straight! Totally straight.');
  await w.say('marta', 'Hm. Give it time.');
  await w.say('andrew', 'Can I... keep borrowing it? For the mountains?');
  await w.say('marta', 'Borrowing. Bring it back the way you found it.');
  await w.wait(300);
  await w.say('andrew', "So we're not going home. Today.");
  await w.say('shepard', "Not yet. Whoever fixed that bell knows things. About bells. About doors, maybe. That's our way home.");
  await w.say('bo', "Then I'm coming with you. Don't argue. You'd both get lost in a puddle.");
  await w.say('andrew', 'We would definitely get lost in a puddle.');
  for (const id of G.party) { const m = G.members[id]; m.hp = m.mhp; }
  setFlag('chapter1');
  w.autosave('Chapter 1 complete');
  await w.fadeOut(1200);
  events.emit('chapterEnd');
}

export const belfry: MapDef = {
  id: 'belfry', name: 'The Belfry', w: 12, h: 10, grid: belfryGrid(), bg: 0x14100c, music: 'night',
  tint: () => ({ color: 0x402010, alpha: 0.1 }),
  enter: async (w) => {
    if (flag('bf_in')) return;
    setFlag('bf_in');
    await w.narrate('The top of the tower. A great bronze bell hangs from new chains, still faintly humming. And curled up asleep against the warm wall...');
    await w.say('bo', 'GRANDPA!');
  },
  objects: [
    { id: 'bell', x: 5, y: 4, sprite: 'bell', solid: true, wide: 1, tall: 1, ox: 8, verb: 'Look', talk: async (w) => {
      setFlag('bf_bell');
      await w.narrate("The bell is warm to the touch. Not sun-warm. Alive-warm. And it's whole. Not cracked. Not old.");
      await w.narrate('On the inside of the lip there is a bright new patch of bronze, riveted in place. The rivet heads are hammered OUTWARD.');
      await w.say('shepard', "The dents go out, not in. Whoever fixed this was standing INSIDE the bell, hammering. Recently. The metal's still shiny.");
      await w.say('bo', 'Somebody climbed inside a bell. Under the sea. To fix it. Why would anyone DO that?');
    } },
    { id: 'tools', x: 9, y: 6, sprite: 'toolroll', solid: true, verb: 'Look', talk: async (w) => {
      setFlag('bf_tools'); setFlag('toolroll');
      sfx('item');
      await w.narrate('A leather tool roll: little hammers, rivets, a file worn smooth. Stamped on the flap: a flame over three mountain peaks.');
      await w.say('bo', "That's the Highcairn mark! The beacon fort, up in the mountains. Juniper's carts have it.");
      await w.narrate('Took the tool roll. It is evidence.');
    } },
    { id: 'note', x: 2, y: 3, sprite: 'oldnote', solid: true, verb: 'Read', talk: async (w) => {
      setFlag('bf_note');
      await w.narrate('A scrap of paper, nailed to a beam. In neat, careful handwriting: "Test ring at first frost. If Bellwick hears it, the line still carries. Keep the furnaces fed. Winter is coming back. —H."');
      await w.say('andrew', '"Winter is coming back." That is a creepy thing to nail to a wall.');
      await w.say('shepard', '"The line still carries." Carries what?');
    } },
    { id: 'fenn', x: 3, y: 6, sprite: 'ch_fenn', facing: 'down', verb: 'Wake', talk: wakeFenn },
    { id: 'down', x: 6, y: 9, kind: 'warp', solid: false, to: { map: 'tower', x: 6, y: 2, facing: 'down' } },
  ],
};
