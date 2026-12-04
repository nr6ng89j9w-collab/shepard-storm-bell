import { Grid, MapDef } from '../data/mapkit';
import type { World } from '../scenes/World';
import { G, flag, setFlag } from '../core/state';
import { sfx } from '../core/audio';
import { events } from '../core/events';

// ============================================================ PROLOGUE: the tower, a hundred years ago
function prologueGrid() {
  const g = new Grid(16, 17, 'pSky');
  g.rect(2, 1, 12, 15, 'pParapet');
  g.rect(3, 2, 10, 13, 'pFloor');
  g.rect(7, 15, 2, 2, 'pFloor');
  g.rect(3, 8, 10, 1, 'pParapet');
  g.set(7, 8, 'pFloor'); g.set(8, 8, 'pFloor');
  g.set(2, 5, 'pTorch'); g.set(13, 5, 'pTorch'); g.set(2, 11, 'pTorch'); g.set(13, 11, 'pTorch');
  return g.g;
}

async function prologueEnter(w: World) {
  if (flag('pro_start')) return;
  setFlag('pro_start');
  w.place('wren', 5, 4, 'right');
  await w.caption('A hundred years ago.', 2200);
  await w.narrate('Rain. Wind like a wall. Four people climbing a tower on a ridge, in the worst storm anyone would ever remember.');
  await w.say('brannoc', "Top's close. Keep the boy behind my shield.");
  await w.say('edric', "I'm not a boy. I'm fourteen.");
  await w.say('ilse', 'Then be fourteen quietly. Wren went up ahead. Move.');
  await w.narrate('Tip: move with the pad on the left (or arrow keys).');
}

async function drakeAttack(w: World) {
  if (flag('pro_drake')) return;
  setFlag('pro_drake');
  sfx('roar');
  w.shake(500, 0.01);
  w.flash(200, 0xbfd0ff);
  await w.wait(400);
  await w.say('brannoc', 'Drake! Down from the clouds. Shields up!');
  await w.battle('drake', { noRun: true, prologue: true });
  await w.narrate('The drake tears away into the rain. It is not fleeing. It circles the top of the tower, around and around the bell.');
  await w.say('ilse', "It's herding us. Why would it herd us?");
  await w.say('edric', "Doesn't matter. Wren's up there.");
}

async function bellTop(w: World) {
  if (flag('pro_top')) return;
  setFlag('pro_top');
  await w.wait(200);
  await w.walk('ilse', 'w');
  await w.say('edric', 'Wren!');
  await w.narrate('The woman sits against the parapet beside an enormous bronze bell. She is hurt. She is smiling anyway.');
  await w.say('wren', 'Edric. The bell. Ring it.');
  await w.say('edric', 'You said it would call the dragons.');
  await w.say('wren', 'It will.');
  sfx('roar');
  w.shake(300, 0.004);
  await w.wait(500);
  await w.say('edric', 'Then why are they trying to stop us?');
  await w.wait(900);
  await w.narrate('Wren does not answer. She only looks at the bell.');
  await w.wait(400);
  await w.say('wren', '...Ring it.');
  // Edric goes to the bell
  w.place('edric', 7, 6, 'up');
  w.hide('edric', false);
  await w.wait(300);
  await w.walk('edric', 'u', 260);
  await w.wait(600);
  sfx('toll');
  w.flash(900, 0xffffff);
  w.shake(1200, 0.014);
  await w.wait(300);
  sfx('roar');
  await w.wait(400);
  w.setFlag('pro_still');
  sfx('roar');
  await w.wait(1400);
  await w.narrate('The rain stops. Not slowly. All at once, in midair.');
  await w.narrate('Far away, something very large begins to sing. Then another. Then the singing goes inside the bell, and the bell keeps it.');
  w.music(null);
  await w.fadeOut(1600);
  events.emit('titleCard');
}

export const prologue: MapDef = {
  id: 'prologue', name: 'The Storm Tower', music: 'prologue', party: ['ch_brannoc', 'ch_edric', 'ch_ilse'], w: 16, h: 17, grid: prologueGrid(), bg: 0x10121e,
  weather: () => (G.flags.pro_still ? 'none' : 'rain'),
  tint: () => ({ color: 0x0a1030, alpha: 0.18 }),
  enter: prologueEnter,
  objects: [
    { id: 'bell', x: 7, y: 4, sprite: 'bell', solid: true, wide: 1, tall: 1, ox: 8, verb: 'Look', talk: async (w) => { await w.narrate('A bronze bell as big as a cart. Rain runs down it in sheets. It hums very faintly, like it is waiting.'); } },
    { id: 'wren', x: 5, y: 4, sprite: 'ch_wren', facing: 'right', talk: async (w) => { await w.say('wren', flag('pro_drake') ? 'Get Edric to the bell.' : 'Go.'); } },
    ...Array.from({ length: 10 }, (_, i) => ({ id: 'tr_drake' + i, x: 3 + i, y: 11, kind: 'trigger' as const, solid: false, when: () => !flag('pro_drake'), step: drakeAttack })),
    ...Array.from({ length: 10 }, (_, i) => ({ id: 'tr_top' + i, x: 3 + i, y: 6, kind: 'trigger' as const, solid: false, when: () => !flag('pro_top'), step: bellTop })),
  ],
};

// ============================================================ SCHOOL GYM: Larkhill Academy
function gymGrid() {
  const g = new Grid(20, 12, 'gym');
  g.checker(0, 2, 20, 9, 'gym', 'gym2');
  g.rect(0, 0, 20, 1, 'gymWallTop');
  g.rect(0, 1, 20, 1, 'gymWall');
  g.set(2, 1, 'gymLight'); g.set(7, 1, 'gymHoop'); g.set(12, 1, 'gymLight'); g.set(15, 1, 'gymScore'); g.set(17, 1, 'equipDoor');
  g.rect(0, 2, 3, 8, 'bleacher');
  for (let y = 2; y < 11; y++) g.set(10, y, 'gymLineV');
  g.set(10, 6, 'gymCircle');
  for (let x = 4; x < 9; x++) g.set(x, 9, 'gymRed');
  for (let x = 12; x < 17; x++) g.set(x, 3, 'gymRed');
  g.rect(3, 9, 0, 0, 'mat');
  g.set(19, 8, 'trophy'); g.set(19, 9, 'trophy');
  g.rect(0, 11, 20, 1, 'gymWall');
  g.set(8, 11, 'gymDoor'); g.set(9, 11, 'gymDoor');
  return g.g;
}

const balls = () => (['ball1', 'ball2', 'ball3'] as const).filter((b) => flag(b)).length;

async function gymEnter(w: World) {
  if (flag('gym_start')) return;
  setFlag('gym_start');
  await w.caption('Now. Larkhill Academy. Friday, indoor recess.', 2400);
  await w.say('coach', 'Shepard! Andrew! Last two out again. Balls in the bin, then lunch. I am locking the hall doors in five minutes, gentlemen.');
  await w.walk('coach', 'd', 220);
  w.despawn('coach');
  setFlag('coach_gone');
  sfx('door');
  await w.wait(300);
  w.face('andrew', 'left');
  await w.say('andrew', 'Race you. Loser has to sit next to the class ferret.');
  await w.say('shepard', "It's a hamster.");
  await w.say('andrew', "That's what it WANTS you to think.");
  await w.narrate('Three balls are still out on the floor. Walk up to one and tap the action button on the right (or press Z) to pick it up.');
}

async function pickBall(w: World, id: 'ball1' | 'ball2' | 'ball3') {
  setFlag(id);
  w.refresh();
  sfx('ball');
  const n = balls();
  await w.narrate(`Got a dodgeball. (${n} of 3)`);
  if (n === 1) await w.say('andrew', 'I would help, but I am supervising.');
  if (n === 3) await w.say('andrew', 'Bin. Then pizza. Today is pizza day. I have been waiting for this my whole life.');
}

async function bin(w: World) {
  const n = balls();
  if (flag('gym_bell')) { await w.narrate('The ball bin. One ball short now.'); return; }
  if (n < 3) { await w.narrate(`The ball bin. ${3 - n} ball${3 - n > 1 ? 's are' : ' is'} still out on the floor.`); return; }
  setFlag('gym_bell');
  sfx('ball');
  await w.narrate('Shepard drops the last ball in. Done.');
  await w.wait(700);
  w.music(null);
  await w.toll('[ BONG ]  A bell rings. Not from the hallway. From somewhere under the floor.', true);
  w.face('andrew', 'down');
  await w.say('andrew', 'Did the floor just... ring?');
  await w.say('shepard', "Gyms don't have bells. Gyms have buzzers.");
  await w.toll('[ BONG ]  Again. You can feel it through your sneakers.', true);
  await w.say('shepard', "It's not under us. Look at the dust on the floor. It's all shivering toward the equipment room.");
  await w.toll('[ BONG ]  A third time.', true);
  // a ball hops out of the bin and rolls UPHILL into the equipment room
  const b = w.spawn('rolling', 'ball', 12, 9);
  const tw = (x: number, y: number, ms: number) => new Promise<void>((r) => w.tweens.add({ targets: b.sprite, x: x * 16 + 8, y: y * 16 + 16, duration: ms, onComplete: () => r() }));
  b.sprite.setDepth(5000);
  sfx('ball');
  await tw(14, 7, 500);
  await tw(17, 3, 900);
  sfx('ball');
  await tw(17, 2, 700);
  await tw(17, 1.6, 900);
  b.sprite.setVisible(false);
  w.despawn('rolling');
  await w.caption('The ball rolls across the floor... then UP the wall... and under the equipment room door.', 2800);
  await w.say('andrew', "Okay. Balls don't do that.");
  await w.say('shepard', '...Maybe the floor is slanty.');
  await w.say('andrew', 'It went UP, Shep.');
  await w.wait(300);
  await w.say('andrew', "I'm opening it.");
  await w.say('shepard', 'Wait, what if it...');
  await w.say('andrew', "If it's a raccoon I'm going to scream, and I want you to know that's a normal reaction.");
  // Andrew goes to the door
  const a = w.actor('andrew')!;
  w.followers = w.followers.filter((f) => f !== a);
  const path: string[] = [];
  let x = a.tx, y = a.ty;
  while (x < 17) { path.push('r'); x++; }
  while (x > 17) { path.push('l'); x--; }
  while (y > 2) { path.push('u'); y--; }
  await w.walk('andrew', path.join(''), 180);
  w.face('andrew', 'up');
  await w.wait(400);
  sfx('door');
  w.setTile(17, 1, 'equipDoorOpen');
  w.flash(600, 0xe8f4ff);
  setFlag('gym_open');
  await w.wait(700);
  await w.say('andrew', 'Shep.');
  await w.say('andrew', "There's snow in the equipment room.");
  await w.say('shepard', "...There's a whole OUTSIDE in the equipment room.");
  await w.say('andrew', "There's a tower. Way off on a hill. And our ball is just sitting in the snow like it's normal.");
  await w.say('andrew', "I'm grabbing a hockey stick. You know. For raccoons.");
  setFlag('stick');
  w.followers.push(a);
  await w.narrate('Walk through the equipment room door.');
}

async function throughDoor(w: World) {
  w.music(null);
  sfx('door');
  await w.fadeOut(700, 0xffffff);
  await w.wait(400);
  w.loadMap('courtyard', 12, 6, 'down');
  w.cameras.main.fadeIn(900, 255, 255, 255);
  await w.wait(900);
}

export const gym: MapDef = {
  id: 'gym', name: 'Larkhill Gym', music: 'school', w: 20, h: 12, grid: gymGrid(), bg: 0x2a2018,
  tint: () => ({ color: 0xfff4d0, alpha: 0.05 }),
  weather: () => (flag('gym_open') ? 'snow' : 'none'),
  enter: gymEnter,
  objects: [
    { id: 'coach', x: 9, y: 10, sprite: 'ch_coach', facing: 'up', when: () => !flag('coach_gone'), talk: async (w) => { await w.say('coach', 'Balls. Bin. Lunch.'); } },
    { id: 'ball1', x: 5, y: 4, sprite: 'ball', verb: 'Pick up', when: () => !flag('ball1'), talk: (w) => pickBall(w, 'ball1') },
    { id: 'ball2', x: 15, y: 8, sprite: 'ball', verb: 'Pick up', when: () => !flag('ball2'), talk: (w) => pickBall(w, 'ball2') },
    { id: 'ball3', x: 14, y: 4, sprite: 'ball', verb: 'Pick up', when: () => !flag('ball3'), talk: (w) => pickBall(w, 'ball3') },
    { id: 'bin', x: 12, y: 9, sprite: 'bin', frame: 0, verb: 'Put away', talk: bin },
    { id: 'trophies', x: 19, y: 9, tall: 1, verb: 'Look', talk: async (w) => { await w.narrate('The Larkhill Academy trophy case. Spelling Bee, 2019. Regional Chess, 2022. A dusty brass plaque: "Founded 1926. The school\'s first bell was lost when the gymnasium was built over the old bell house."'); await w.say('andrew', 'They lost a whole bell? How do you lose a BELL?'); } },
    { id: 'score', x: 15, y: 1, verb: 'Look', talk: async (w) => { await w.narrate('HOME 0, GUESTS 0. Nobody ever wins indoor recess.'); } },
    { id: 'hoop', x: 7, y: 1, verb: 'Look', talk: async (w) => { await w.say('andrew', 'One day I will dunk on that. One day.'); } },
    { id: 'doors', x: 8, y: 11, wide: 1, verb: 'Open', talk: async (w) => { await w.narrate('The hall doors are locked. Coach was serious.'); } },
    { id: 'bleach', x: 2, y: 5, tall: 3, verb: 'Look', talk: async (w) => { await w.narrate("Andrew's backpack and your lunchbox, on the bleachers. Somebody carved 'MR. P IS A ROBOT' into the wood."); } },
    { id: 'equip', x: 17, y: 1, verb: 'Look', when: () => !flag('gym_open'), talk: async (w) => {
      await w.narrate('The equipment room door. Locked. Coach keeps the good dodgeballs in there.');
      const n = balls();
      if (n < 3) await w.say('andrew', `Balls first, Shep. ${3 - n} still on the floor. Then the bin. Then PIZZA.`);
      else await w.say('andrew', "Bin's over there by the middle. Drop the balls in and we're free.");
    } },
    { id: 'equipGo', x: 17, y: 2, kind: 'trigger', solid: false, when: () => !!flag('gym_open'), step: throughDoor },
    { id: 'equipIn', x: 17, y: 1, verb: 'Go in', when: () => !!flag('gym_open'), talk: throughDoor },
  ],
};
// bin frame follows how many balls are in it
const binObj = gym.objects.find((o) => o.id === 'bin')!;
Object.defineProperty(binObj, 'frame', { get: () => (flag('gym_bell') ? 3 : 0) });

// ============================================================ SNOWY COURTYARD in Vey
function courtyardGrid() {
  const g = new Grid(26, 24, 'snow');
  g.checker(0, 6, 26, 18, 'snow', 'snow2');
  g.rect(0, 0, 26, 3, 'skyDay');
  g.rect(0, 3, 26, 2, 'skyLow');
  g.rect(0, 5, 26, 1, 'stoneWall');
  g.set(12, 5, 'archDoor');
  g.rect(0, 5, 1, 17, 'stoneWallLow'); g.rect(25, 5, 1, 17, 'stoneWallLow');
  for (let y = 6; y < 16; y++) g.set(12, y, 'snowPath');
  for (let x = 12; x < 22; x++) g.set(x, 16, 'snowPath');
  for (let y = 16; y < 22; y++) g.set(21, y, 'snowPath');
  g.rect(7, 9, 3, 3, 'stoneWallLow'); g.set(8, 10, 'ice');
  g.rect(16, 11, 2, 1, 'stoneWallLow');
  g.rect(0, 22, 26, 2, 'snowEdge');
  g.set(21, 22, 'steps'); g.set(21, 23, 'steps'); g.set(20, 22, 'steps'); g.set(20, 23, 'steps');
  g.rect(3, 18, 3, 1, 'stoneWallLow');
  return g.g;
}

async function courtyardEnter(w: World) {
  if (flag('cy_start')) return;
  setFlag('cy_start');
  sfx('door');
  w.shake(200, 0.004);
  await w.caption('The door slams shut behind them.', 1800);
  await w.say('andrew', 'Okay. Okay okay okay.');
  await w.say('shepard', 'It was raining outside. At school. Now it is snowing.');
  await w.say('andrew', 'And there is a castle.');
  await w.say('shepard', 'Ruined tower. On the hill. Look, the top is all broken.');
  await w.say('andrew', "I have a dentist appointment at four. I just want that on the record.");
  w.music('courtyard');
  await w.wait(300);
  await w.narrate('Shepard picks up the runaway dodgeball. Andrew grips his hockey stick. Together they are not much of an army.');
  await w.narrate('Tip: little monsters wander in the open. Walk into one to fight it, or steer around it. A glowing bell-lantern lets you rest and save.');
  w.autosave('Snowy courtyard');
}

async function prints(w: World, n: number) {
  const lines = [
    "Footprints. Big boots, bigger than Dad's. The edges are still sharp, so they're new. Today, maybe.",
    'Same boots. Whoever it was walked fast and did not stop to look at anything. Like they come here a lot.',
    "The boots go down toward the lights. And look, there's ash in the snow, like they carried something hot.",
    'The trail turns down the steps. Steps mean a road. Roads mean people.',
  ];
  await w.say('shepard', lines[n]);
  if (n === 0) await w.say('andrew', "How do you even KNOW that?");
  if (n === 0) await w.say('shepard', "I look at stuff. You should try it.");
  setFlag('cy_prints');
}

export const courtyard: MapDef = {
  id: 'courtyard', name: 'Watch Courtyard', music: 'courtyard', w: 26, h: 24, grid: courtyardGrid(), bg: 0x8fa3c0,
  weather: 'snow',
  enter: courtyardEnter,
  objects: [
    { id: 'tower', x: 20, y: 4, sprite: 'ruinTower', solid: false, depthOffset: -40, talk: undefined },
    { id: 'arch', x: 12, y: 5, verb: 'Open', talk: async (w) => { await w.narrate('The old wooden door will not budge. From this side it is just a door in a stone wall. No gym. No Coach. No pizza.'); await w.say('andrew', "Pizza day. Of ALL days."); } },
    { id: 'save1', x: 15, y: 7, sprite: 'savebell', anim: 220, verb: 'Rest', talk: (w) => w.savePoint() },
    { id: 'tree1', x: 4, y: 9, sprite: 'bareTree', solid: true, wide: 0 },
    { id: 'tree2', x: 19, y: 9, sprite: 'bareTree', solid: true },
    { id: 'pine1', x: 2, y: 15, sprite: 'pine', solid: true },
    { id: 'pine2', x: 23, y: 13, sprite: 'pine', solid: true },
    { id: 'pine3', x: 6, y: 20, sprite: 'pine', solid: true },
    { id: 'pine4', x: 16, y: 20, sprite: 'pine', solid: true },
    { id: 'fountain', x: 8, y: 11, wide: 0, verb: 'Look', talk: async (w) => { await w.narrate('A frozen fountain. Words cut in the rim: "WATCH OF VEY. WE KEEP THE LIGHT."'); await w.say('andrew', 'Vey. Is that where we are? Vey?'); await w.say('shepard', 'I guess so. Hi, Vey.'); } },
    { id: 'fp1', x: 12, y: 8, sprite: 'footprints', solid: false, verb: 'Look', talk: (w) => prints(w, 0) },
    { id: 'fp2', x: 12, y: 13, sprite: 'footprints', solid: false, verb: 'Look', talk: (w) => prints(w, 1) },
    { id: 'fp3', x: 16, y: 16, sprite: 'footprints', solid: false, verb: 'Look', talk: (w) => prints(w, 2) },
    { id: 'fp4', x: 21, y: 19, sprite: 'footprints', solid: false, verb: 'Look', talk: (w) => prints(w, 3) },
    { id: 'sign', x: 22, y: 21, sprite: 'sign', verb: 'Read', talk: async (w) => { await w.narrate('BELLWICK, down the steps. Underneath, scratched in smaller letters: "If the bell rings, go home."'); await w.say('andrew', 'Great. Love that. Very welcoming.'); } },
    { id: 'nip1', x: 6, y: 14, sprite: 'm_frostnip', kind: 'enemy', wander: 3, enemy: { group: 'nip1', chase: 3 }, when: () => !flag('def_nip1') },
    { id: 'nip2', x: 17, y: 14, sprite: 'm_frostnip', kind: 'enemy', wander: 3, enemy: { group: 'nip2', chase: 3 }, when: () => !flag('def_nip2') },
    { id: 'nip3', x: 13, y: 19, sprite: 'm_frostnip', kind: 'enemy', wander: 3, enemy: { group: 'nip2', chase: 3 }, when: () => !flag('def_nip3') },
    { id: 'toTown1', x: 20, y: 23, kind: 'warp', solid: false, to: { map: 'bellwick', x: 15, y: 1, facing: 'down' } },
    { id: 'toTown2', x: 21, y: 23, kind: 'warp', solid: false, to: { map: 'bellwick', x: 16, y: 1, facing: 'down' } },
  ],
};
