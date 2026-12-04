import { Grid, MapDef, Obj } from '../data/mapkit';
import type { World } from '../scenes/World';
import { G, flag, setFlag } from '../core/state';
import { sfx } from '../core/audio';

const eve = () => !flag('night');
const night = () => !!flag('night') && !flag('rescued');
const morn = () => !!flag('rescued');

// ============================================================ BELLWICK
function bellwickGrid() {
  const g = new Grid(32, 26, 'water');
  // the drowned old town, visible under the water
  g.rect(0, 19, 6, 3, 'sunkRoof'); g.set(2, 22, 'sunkWindow'); g.set(4, 22, 'sunkWindow');
  g.rect(8, 20, 4, 3, 'sunkRoof'); g.set(9, 23, 'sunkWindow');
  g.rect(20, 21, 6, 3, 'sunkRoof'); g.set(22, 24, 'sunkWindow'); g.set(24, 24, 'sunkWindow');
  g.rect(26, 18, 5, 2, 'sunkRoof');
  g.rect(9, 11, 3, 2, 'sunkRoof'); g.set(23, 16, 'sunkWindow'); g.set(11, 16, 'sunkWindow');
  for (const [x, y] of [[3, 18], [10, 14], [20, 15], [6, 19], [29, 21]]) g.set(x, y, 'waterGlow');
  g.rect(0, 0, 32, 1, 'snowEdge'); g.set(15, 0, 'steps'); g.set(16, 0, 'steps');
  g.rect(0, 1, 32, 2, 'quay');
  g.rect(0, 3, 32, 5, 'dock');
  g.checker(0, 3, 32, 7, 'dock', 'dock2');
  g.house(2, 3, 8, 3, 4); // the Dry Gull inn, door (6,7)
  g.house(19, 3, 6, 3, 2); // Elder Hask, door (21,7)
  g.house(26, 3, 6, 3, 3); // healer, door (29,7)
  g.set(1, 8, 'lampPost'); g.set(12, 8, 'lampPost'); g.set(24, 8, 'lampPost');
  g.rect(0, 10, 32, 1, 'dockEdge');
  // west pier: Fenn's little house
  g.rect(1, 11, 7, 7, 'dock');
  g.house(2, 12, 5, 3, 2); // door (4,16)
  g.rect(1, 17, 7, 1, 'dockEdge');
  // centre pier: the water stairs down to the old town
  g.rect(14, 11, 4, 6, 'dock'); g.rect(13, 11, 1, 6, 'rail'); g.rect(18, 11, 1, 6, 'rail');
  g.set(15, 17, 'stairsWater'); g.set(16, 17, 'stairsWater');
  g.set(15, 18, 'floodStair'); g.set(16, 18, 'floodStair');
  g.rect(14, 17, 1, 2, 'rail'); g.rect(17, 17, 1, 2, 'rail');
  // east seawall + the watch post
  g.rect(20, 11, 12, 3, 'quay');
  g.rect(25, 14, 7, 3, 'stoneWallLow'); g.set(28, 14, 'archDoor');
  return g.g;
}

const door = (id: string, x: number, y: number, map: string, tx: number, ty: number, locked?: () => string | null): Obj => ({
  id, x, y, verb: 'Enter', talk: async (w) => {
    const msg = locked?.();
    if (msg) { await w.narrate(msg); return; }
    await w.warp(map, tx, ty, 'up');
  },
});

async function bellwickEnter(w: World) {
  if (!flag('bw_arrive')) {
    setFlag('bw_arrive');
    await w.caption('Bellwick', 1800);
    await w.say('andrew', "It's a whole town. On stilts.");
    await w.say('shepard', 'Look down. Under the docks. There are roofs under the water. Chimneys. A whole street.');
    await w.say('andrew', 'So the town is upstairs and the old town is... downstairs. In the ocean.');
    w.place('pell', 15, 4, 'down');
    await w.walk('pell', 'dd', 180);
    await w.say('pell', "You're not from here. Your shoes are weird. Are you from Highcairn? The Highcairn kid talked funny too.");
    await w.say('andrew', "We're from... Larkhill.");
    await w.say('pell', "Never heard of it. Go to the Dry Gull, the inn with the bird sign. Marta feeds strays. She fed a seagull for nine years. It's not even her seagull.");
    await w.walk('pell', 'llll', 180);
    w.autosave('Bellwick, evening');
    return;
  }
  if (flag('rescued') && !flag('bw_morning')) {
    // handled by the rescue script
  }
}

async function fennTalk(w: World) {
  if (morn()) {
    await w.say('fenn', 'Bo says I walked into the sea in my sleep and you three fished me out of a bell tower that fell down a hundred years ago.');
    await w.say('fenn', "I'd call that a busy night. Thank you, kids. My feet are still cold.");
    return;
  }
  const n = (G.flags.fennN as number) || 0;
  G.flags.fennN = n + 1;
  const lines = [
    "My granddad used to say the bell tower is still standing down there, under all that water. Folks say it fell. Folks also said I couldn't swim to the Gull Rocks. I did. Twice. Once on purpose.",
    "Before the Long Frost there was ice on these docks every winter. Thick enough to skate. Then one night it all melted at once, and the sea came up over the old town.",
    'Funny thing. The cold since then never feels like weather. It feels like somebody left a door open and took the fire with them.',
  ];
  await w.say('fenn', lines[n % lines.length]);
}

export const bellwick: MapDef = {
  id: 'bellwick', name: 'Bellwick', w: 32, h: 26, grid: bellwickGrid(), bg: 0x13283a,
  music: () => (night() ? 'night' : 'bellwick'),
  tint: () => (night() ? { color: 0x050a24, alpha: 0.42 } : morn() ? { color: 0xffd0a0, alpha: 0.06 } : { color: 0x1a1040, alpha: 0.18 }),
  weather: () => (night() ? 'none' : 'snow'),
  enter: bellwickEnter,
  prep: (w) => {
    if (flag('pumpOn')) {
      w.setTile(15, 17, 'stairDown'); w.setTile(16, 17, 'stairDown');
      w.setTile(15, 18, 'stairDown'); w.setTile(16, 18, 'stairDown');
    }
  },
  objects: [
    door('innDoor', 6, 7, 'inn', 6, 7),
    door('elderDoor', 21, 7, 'elder', 5, 6, () => (night() ? 'Dark windows. Elder Hask is asleep, or pretending to be.' : null)),
    door('healDoor', 29, 7, 'healer', 5, 6, () => (night() ? 'Ottile is out on a sick call. The door is locked.' : null)),
    door('fennDoor', 4, 16, 'fennhouse', 4, 5, () => (night() ? 'The door is wide open. Bare footprints, wet, lead away from it.' : !morn() ? "Grandpa Fenn's house. Nobody's home; he's out on the pier." : null)),
    { id: 'innSign', x: 3, y: 7, verb: 'Read', talk: async (w) => { await w.narrate('THE DRY GULL. Hot food. Dry beds. No singing after dark.'); } },
    { id: 'wpDoor', x: 28, y: 14, verb: 'Enter', talk: async (w) => {
      if (!flag('watchKey')) { await w.narrate('The watch post. Locked tight with a heavy iron lock.'); return; }
      if (!flag('wp_unlocked')) { setFlag('wp_unlocked'); await w.say('bo', "Ottile's key. She'd say I stole it. I'd say I borrowed it with intent to return."); sfx('door'); }
      await w.warp('watchpost', 7, 10, 'up');
    } },
    { id: 'stairs', x: 15, y: 16, wide: 1, verb: 'Look', when: () => !flag('pumpOn'), solid: false, talk: async (w) => {
      if (night()) { await w.say('bo', 'The stairwell to the old streets. Flooded right to the top. The watch post pump drains it, but it froze solid at first frost.'); return; }
      await w.narrate('Stone stairs go down into black water. A hundred years ago, they say, these stairs went down to the old town square.');
    } },
    { id: 'gate', x: 15, y: 18, sprite: 'gate', wide: 1, verb: 'Unlatch', when: () => !!flag('pumpOn') && !flag('gateOpen'), talk: async (w) => {
      if (!flag('spear')) {
        await w.say('bo', 'The water drained! But the gate is latched from the far side, behind the bars. We need something long, with a hook on the end.');
        await w.say('andrew', "Like the hook-spear over Marta's fireplace?");
        await w.say('bo', '...Exactly like that.');
        return;
      }
      await w.say('andrew', 'Stand back. Borrowed spear, coming through.');
      sfx('hook');
      await w.wait(300);
      sfx('door');
      w.shake(150, 0.003);
      await w.narrate('Andrew threads the spear through the bars and hooks the latch on the far side. CLUNK. The gate swings open.');
      setFlag('gateOpen');
      w.refresh();
      await w.say('bo', 'Down there are the old streets. Grandpa went this way. Stay close and do what I say.');
      await w.say('andrew', 'Are you always this bossy?');
      await w.say('bo', 'Yes.');
      w.autosave('Old stairwell');
    } },
    { id: 'down1', x: 15, y: 18, kind: 'warp', solid: false, when: () => !!flag('gateOpen'), to: { map: 'drowned', x: 11, y: 1, facing: 'down' } },
    { id: 'down2', x: 16, y: 18, kind: 'warp', solid: false, when: () => !!flag('gateOpen'), to: { map: 'drowned', x: 12, y: 1, facing: 'down' } },
    { id: 'up1', x: 15, y: 0, kind: 'warp', solid: false, to: { map: 'courtyard', x: 20, y: 22, facing: 'up' } },
    { id: 'up2', x: 16, y: 0, kind: 'warp', solid: false, to: { map: 'courtyard', x: 21, y: 22, facing: 'up' } },
    { id: 'save', x: 17, y: 2, sprite: 'savebell', anim: 220, verb: 'Rest', talk: (w) => w.savePoint() },
    { id: 'crate1', x: 11, y: 5, sprite: 'crate', solid: true },
    { id: 'crate2', x: 13, y: 5, sprite: 'barrel', solid: true },
    { id: 'nets', x: 22, y: 9, sprite: 'nets', solid: true },
    { id: 'barrel2', x: 8, y: 9, sprite: 'barrel', solid: true },
    // ---- people (evening)
    { id: 'pell', x: 10, y: 9, sprite: 'ch_pell', wander: 2, when: () => !night(), talk: async (w) => {
      if (morn()) { await w.say('pell', 'You went into the OLD TOWN? At NIGHT? After the BELL? I am telling EVERYONE. I already told everyone. I am telling them again.'); return; }
      await w.say('pell', 'My cousin in Highcairn says Edric Vane was a hero who saved the mountains. My cousin is WRONG. Everybody here knows Edric drowned us.');
      await w.say('shepard', 'Who is Edric Vane?');
      await w.say('pell', "The boy who rang the bell, a hundred years ago. Don't say his name near Marta. She throws spoons.");
    } },
    { id: 'juniper', x: 12, y: 4, sprite: 'ch_trader', facing: 'down', when: () => !night(), verb: 'Shop', talk: (w) => shop(w) },
    { id: 'ned', x: 23, y: 12, sprite: 'ch_fisher', facing: 'down', when: () => !night(), talk: async (w) => {
      if (morn()) { await w.say('fisher', "Lights under the water again last night, before you three went down. Orange ones. Somebody's going up and down those old stairs with a lantern, and it isn't Fenn."); return; }
      await w.say('fisher', "Fish won't swim over the old town. They know something we don't.");
      await w.say('fisher', 'Saw lights down there last week, too. Little orange ones, moving. Like somebody walking around under the sea with a lantern.');
    } },
    { id: 'orrin', x: 27, y: 12, sprite: 'ch_guard', facing: 'down', when: () => !night(), talk: async (w) => {
      if (morn()) { await w.say('guard', 'The pump is RUNNING. I have been trying to fix that pump since first frost. ...Thank you. Please never touch my things again.'); return; }
      await w.say('guard', "Watch post's locked. The pump froze solid at first frost, so the old stairwell flooded right up. Ottile keeps the spare key, not that anyone needs it.");
      await w.say('guard', "Third time this month I've heard the old bell at night. Hask says it's my imagination. My imagination does not go BONG.");
    } },
    { id: 'fenn', x: 7, y: 13, sprite: 'ch_fenn', facing: 'right', when: () => eve(), talk: fennTalk },
    { id: 'fennM', x: 5, y: 17, sprite: 'ch_fenn', facing: 'down', when: morn, talk: fennTalk },
    { id: 'ottileM', x: 27, y: 9, sprite: 'ch_ottile', facing: 'down', when: morn, talk: async (w) => { await w.say('ottile', 'Bo. You took my key. You took my lantern. You took two strangers into the old town at night.'); await w.say('ottile', '...And you brought your grandfather home. Go on, then. I will pretend to be angry until supper.'); } },
    { id: 'martaM', x: 7, y: 9, sprite: 'ch_marta', facing: 'down', when: morn, talk: martaTalk },
    { id: 'hask', x: 18, y: 9, sprite: 'ch_elder', facing: 'down', when: morn, talk: async (w) => {
      await w.say('elder', 'That mark on the tool roll. A flame over three peaks. That is Highcairn, the beacon fort up the mountain road.');
      await w.say('elder', 'Someone from Highcairn is going down into our drowned town and fixing that bell. On purpose. I would very much like to know why.');
    } },
    { id: 'road', x: 14, y: 1, verb: 'Look', when: morn, talk: async (w) => {
      await w.narrate('The mountain road climbs past the courtyard toward the ruined tower, and on toward Highcairn. Today it is buried in snow.');
      await w.say('bo', "Juniper says the pass opens in a few days. When it does, we go up. All three of us. Don't argue.");
      await w.narrate('Chapter 2, The Mountain Kingdom, begins here in a future update.');
    } },
  ],
};

async function shop(w: World) {
  if (morn()) await w.say('trader', 'Heroes get the same prices as everyone else. Sorry. Economics.');
  else if (!flag('jun_madden')) {
    setFlag('jun_madden');
    await w.say('trader', "Juniper's goods, up from Highcairn twice a season. Last trip I brought a kid along. Beacon-keeper's apprentice, name of Madden.");
    await w.say('trader', 'Madden hummed at my cups until every one of them rang. Then got thrown out of the Gull for saying Edric Vane saved the mountains. Loud kid. I liked him.');
  }
  const stock: [string, string, number][] = [['bun', 'Kelp Bun', 8], ['cocoa', 'Hot Cocoa', 15], ['salts', 'Sea Salts', 20]];
  for (;;) {
    const i = await w.choose(`You have ${G.shells} shells. What do you need?`, [...stock.map(([, n, p]) => `${n} · ${p}`), 'Nothing']);
    if (i >= stock.length) { await w.say('trader', 'Stay warm.'); return; }
    const [k, n, p] = stock[i];
    if (G.shells < p) { sfx('cancel'); await w.say('trader', 'Not enough shells, friend. Monsters drop them, if you are brave and a little bit rude to monsters.'); continue; }
    G.shells -= p;
    w.give(k);
    sfx('item');
    await w.narrate(`Bought a ${n}.`);
  }
}

// ============================================================ INTERIORS
function interior(w: number, h: number) {
  const g = new Grid(w, h, 'inFloor');
  g.room();
  g.set(Math.floor(w / 2), h - 1, 'inFloor');
  return g;
}

function innGrid() {
  const g = interior(12, 9);
  g.set(5, 1, 'hearth');
  g.rect(8, 4, 3, 1, 'counter');
  g.set(3, 5, 'table'); g.set(4, 5, 'table');
  g.set(10, 6, 'bed'); g.set(10, 7, 'bed');
  g.set(1, 7, 'barrelIn'); g.set(2, 2, 'shelf');
  g.rect(4, 6, 3, 2, 'rug');
  return g.g;
}

async function innEnter(w: World) {
  if (flag('inn_fed') || flag('night')) return;
  setFlag('inn_fed');
  await w.say('marta', "Look at you. Two wet socks with faces. Sit. Eat. Don't argue, I've already ladled it.");
  w.place('shepard', 3, 6, 'up');
  w.regroup();
  w.place('andrew', 4, 6, 'up');
  await w.wait(300);
  await w.narrate('Two bowls of fish stew. It is hot and salty and tastes like the best thing that has ever happened.');
  await w.say('andrew', 'This is the best soup I have ever had.');
  await w.say('shepard', 'You say that about every soup.');
  await w.say('andrew', 'And every time I mean it.');
  await w.say('marta', 'One rule in Bellwick, and you will keep it under my roof. If the old bell rings at night, you stay inside. You do not look. You do not follow.');
  await w.say('marta', "Whatever it's calling, it isn't calling you.");
  await w.say('andrew', 'What old bell?');
  await w.say('marta', 'The one under the water. It went down with the old town a hundred years ago. Some nights it still rings. Nobody rings it.');
  await w.say('andrew', '...Is that a SPEAR over the fireplace?');
  await w.say('marta', 'Boat-hook spear. My grandmother pulled boats in with it. Do not touch it.');
  await w.say('marta', 'The room in back is free tonight. Have a look around town if you like, but be back before full dark. Talk to me when you want to turn in.');
  w.regroup();
}

async function martaTalk(w: World) {
  if (morn()) {
    await w.say('marta', 'Well. Let me see it.');
    await w.say('andrew', 'Still straight! See? Totally straight. Barely even wet.');
    await w.say('marta', 'Hm. Give it time.');
    await w.say('andrew', "Can I... keep borrowing it? We might need it. For the mountains.");
    await w.say('marta', 'Borrowing. Bring it back the way you found it.');
    return;
  }
  if (night()) {
    if (!flag('pumpOn')) { await w.narrate('Marta is asleep in her chair by the fire, snoring like a foghorn.'); return; }
    if (flag('spear')) { await w.say('marta', "Bring Fenn home. And bring my spear back straight."); return; }
    await w.say('marta', 'I heard the pump start. Then I heard three sets of feet on my floor. You are going down there.');
    await w.say('bo', 'Grandpa walked into the sea, Marta. Somebody has to.');
    await w.wait(600);
    await w.narrate('Marta looks at the bell-shaped burn mark on her hearthstone for a long time.');
    await w.say('marta', '...The latch on the old gate. You need a hook for it.');
    sfx('item');
    await w.narrate('Marta lifts the boat-hook spear down from over the fire and holds it out to Andrew.');
    await w.say('marta', 'Bring it back straight.');
    await w.say('andrew', "I'm only borrowing it.");
    await w.say('marta', 'That is what everybody says about everything.');
    setFlag('spear');
    w.rebuildParty();
    w.refresh();
    await w.narrate('Andrew can now Hook in battle (pull a foe out of its guard) and hook things across gaps.');
    return;
  }
  const i = await w.choose("Ready to turn in? (You can still explore town first.)", ['Go to bed', 'Not yet']);
  if (i !== 0) { await w.say('marta', 'Back before full dark.'); return; }
  await sleepNight(w);
}

async function sleepNight(w: World) {
  await w.say('marta', 'Back room. Blankets in the chest. Sleep.');
  await w.fadeOut(800);
  setFlag('night');
  w.music(null);
  w.loadMap('inn', 9, 6, 'right');
  w.place('andrew', 9, 7, 'right');
  await w.caption('That night.', 1600);
  w.cameras.main.fadeIn(600);
  await w.wait(800);
  await w.toll('[ BONG ]  Far below the water, the old bell rings.', true);
  await w.wait(500);
  await w.say('shepard', 'Andrew. Andrew! The bell.');
  await w.say('andrew', 'Mmmf. Marta said stay inside. Marta has a spear.');
  await w.toll('[ BONG ]  Again. The windows buzz in their frames.', true);
  await w.say('shepard', "Someone's outside. Look.");
  // cut to the boardwalk: Fenn walks barefoot into the water stairs
  await w.fadeOut(400);
  w.loadMap('bellwick', 6, 8, 'down');
  w.hide('player'); for (const f of w.followers) f.sprite.setVisible(false);
  const fenn = w.spawn('fennWalk', 'ch_fenn', 4, 17, 'up');
  w.camTarget = fenn;
  w.cameras.main.fadeIn(500);
  await w.wait(600);
  await w.walk('fennWalk', 'rrruuuuuu', 330);
  await w.walk('fennWalk', 'urrrrrrrr', 330);
  await w.walk('fennWalk', 'dddddddd', 380);
  await w.narrate('An old man in a nightshirt walks down the water stairs, barefoot. He does not stop when the water reaches his knees. Or his chest.');
  await w.walk('fennWalk', 'd', 600);
  sfx('splash');
  w.hide('fennWalk');
  await w.wait(900);
  await w.fadeOut(400);
  w.loadMap('inn', 9, 6, 'down');
  w.place('andrew', 8, 6, 'down');
  w.cameras.main.fadeIn(400);
  await w.say('andrew', 'He went INTO the water, Shep.');
  await w.wait(400);
  sfx('door'); sfx('door');
  w.shake(200, 0.004);
  await w.narrate('BANG BANG BANG on the inn door.');
  const bo = w.spawn('boIn', 'ch_bo', 6, 7, 'up');
  await w.walk('boIn', 'u', 200);
  w.face('player', 'down');
  await w.say('bo', "You're the door kids. Pell told everybody. Pell tells everybody everything. I'm Bo.");
  await w.say('bo', "That was my grandpa. Fenn. He walked into the stairwell. Barefoot! It's FREEZING.");
  await w.say('bo', "Nobody will go after him because of the rule. Marta won't. Hask won't. You two don't know the rule well enough to be scared of it. So you're coming.");
  await w.say('andrew', 'I know the rule. I have known it for like three hours.');
  await w.say('bo', 'Good. Then you know it is a dumb rule.');
  await w.say('shepard', 'Where would he go?');
  await w.say('bo', "The bell tower. He always says it's still standing. Everybody laughs. I don't laugh. ...Much.");
  await w.say('bo', "The stairwell is flooded, but the old watch post has a pump that drains it. The pump's frozen. I have Ottile's key. And I'm a healer's apprentice, so if you get hurt I can fix you, and if you're annoying I can not.");
  await w.say('shepard', "...Okay. Let's go get your grandpa.");
  w.despawn('boIn');
  w.join('bo', 2);
  setFlag('watchKey');
  sfx('levelup');
  await w.narrate('Bo joins the party! Bo can Mend in battle, and catch and carry heat.');
  await w.narrate('Head to the watch post at the east end of the seawall.');
  w.autosave('Night: Bo joins');
}

export const inn: MapDef = {
  id: 'inn', name: 'The Dry Gull', w: 12, h: 9, grid: innGrid(), bg: 0x1a1210,
  music: () => (night() ? 'night' : 'bellwick'),
  tint: () => (night() ? { color: 0x050a24, alpha: 0.35 } : null),
  enter: innEnter,
  objects: [
    { id: 'marta', x: 9, y: 3, sprite: 'ch_marta', facing: 'down', when: () => !night() || !!flag('pumpOn'), talk: martaTalk },
    { id: 'martaSleep', x: 6, y: 3, sprite: 'ch_marta', facing: 'down', when: () => night() && !flag('pumpOn'), talk: martaTalk },
    { id: 'counterTalk', x: 9, y: 4, verb: 'Talk', when: () => !night() || !!flag('pumpOn'), talk: martaTalk },
    { id: 'spear', x: 6, y: 1, sprite: 'spearRack', frame: 0, verb: 'Look', when: () => !flag('spear'), talk: async (w) => { await w.narrate('A boat-hook spear hangs over the fire: a long ash pole with an iron hook and point.'); await w.say('andrew', 'So cool. So, so cool.'); } },
    { id: 'spearGone', x: 6, y: 1, sprite: 'spearRack', frame: 1, verb: 'Look', when: () => !!flag('spear'), talk: async (w) => { await w.narrate('The empty hooks where the spear used to hang.'); } },
    { id: 'stew', x: 3, y: 5, sprite: 'stew', anim: 400, solid: true, when: () => !!flag('inn_fed') && !flag('night'), talk: async (w) => { await w.say('andrew', 'I would eat a second bowl. I would eat a third bowl. I am a growing boy.'); } },
    { id: 'hearthTalk', x: 5, y: 1, verb: 'Look', talk: async (w) => { await w.narrate('A warm fire. A burn mark on the hearthstone is shaped almost exactly like a bell.'); } },
    { id: 'bed', x: 10, y: 7, tall: 1, verb: 'Look', talk: async (w) => { await w.narrate(night() ? 'The blankets are still warm.' : 'A bed with a lumpy, perfect-looking quilt.'); } },
    { id: 'exit', x: 6, y: 8, kind: 'warp', solid: false, to: { map: 'bellwick', x: 6, y: 8, facing: 'down' } },
  ],
};

function elderGrid() {
  const g = interior(10, 8);
  g.set(2, 2, 'shelf'); g.set(3, 2, 'shelf'); g.set(7, 2, 'shelf');
  g.set(5, 1, 'hearth'); g.set(5, 4, 'table'); g.rect(4, 5, 3, 1, 'rug');
  return g.g;
}
export const elder: MapDef = {
  id: 'elder', name: "Elder Hask's House", w: 10, h: 8, grid: elderGrid(), bg: 0x1a1210, music: 'bellwick',
  objects: [
    { id: 'hask', x: 7, y: 4, sprite: 'ch_elder', facing: 'left', talk: async (w) => {
      if (!flag('hask1')) {
        setFlag('hask1');
        await w.say('elder', 'You came through the Watch courtyard? Through a DOOR? Sit down before you fall down.');
        await w.say('elder', 'There are old stories about doors. Most of them end with someone getting home. Most.');
        await w.say('andrew', "I'd like to hear about the ones that don't.");
        await w.say('elder', 'No, you would not.');
      }
      await w.say('elder', 'A hundred years ago, in the Long Frost, the bell in the old town rang during the worst storm anyone remembers. By morning the ice along the whole coast had melted. The sea came over the walls, and the old town drowned.');
      await w.say('elder', 'A boy rang it. Edric Vane. We do not say his name kindly here.');
      await w.say('shepard', 'Edric...');
      await w.say('elder', 'And before you ask, the tower fell when the town drowned. Any diver will tell you so. Except Fenn. Fenn will tell you anything.');
    } },
    { id: 'book1', x: 2, y: 2, verb: 'Read', talk: async (w) => { await w.narrate('"The Drowning of Bellwick." ...The bell rang once. By dawn the coast ran warm as bathwater and the sea rose over the walls. Strangest of all, travellers said that up in the mountains, that same night, the snow simply stopped.'); } },
    { id: 'book2', x: 3, y: 2, verb: 'Read', talk: async (w) => { await w.narrate('"Coast Tales for Children." ...Long ago the dragons flew from bell tower to bell tower in a great circle, carrying summer in their mouths, and no town was ever too cold or too warm.'); await w.say('andrew', 'Dragons. Okay. Sure. Why not.'); } },
    { id: 'book3', x: 7, y: 2, verb: 'Read', talk: async (w) => { await w.narrate('A map of the coast. The old town of Bellwick, a ruined tower on the ridge above the courtyard, and far up a mountain road, a fort marked with a little flame: HIGHCAIRN.'); } },
    { id: 'exit', x: 5, y: 7, kind: 'warp', solid: false, to: { map: 'bellwick', x: 21, y: 8, facing: 'down' } },
  ],
};

function healerGrid() {
  const g = interior(10, 8);
  g.set(2, 2, 'shelf'); g.set(3, 2, 'shelf'); g.set(8, 5, 'bed'); g.set(8, 6, 'bed');
  g.set(5, 1, 'hearth'); g.rect(3, 4, 2, 1, 'counter');
  return g.g;
}
export const healer: MapDef = {
  id: 'healer', name: "Ottile's Healing House", w: 10, h: 8, grid: healerGrid(), bg: 0x1a1210, music: 'bellwick',
  objects: [
    { id: 'ottile', x: 6, y: 3, sprite: 'ch_ottile', facing: 'down', when: () => !flag('rescued'), talk: async (w) => {
      await w.say('ottile', 'Two lost children with snow in their shoes. Sit by the fire. Feet first.');
      await w.say('ottile', 'If you get hurt out there, come see me. Or see Bo. Bo will tell you exactly what you did wrong while fixing it.');
    } },
    { id: 'bo', x: 3, y: 3, sprite: 'ch_bo', facing: 'down', when: () => !flag('night'), talk: async (w) => {
      if (!flag('bo1')) {
        setFlag('bo1');
        await w.say('bo', "You're the door kids. I'm grinding seaweed for Ottile, so if you want to talk you'll have to talk to the side of my head.");
        await w.say('bo', "Marta's stew is too salty, by the way. She'll say it's the sea. It's the salt.");
        return;
      }
      await w.say('bo', 'Grandpa Fenn is my grandpa. He thinks the old bell tower is still standing down there. Everybody laughs at him.');
      await w.say('bo', "Ottile says healers have to be patient. I'm very patient. I just also have opinions.");
    } },
    { id: 'shelfH', x: 2, y: 2, verb: 'Look', talk: async (w) => { await w.narrate('Jars of dried kelp, salt, and something labelled DO NOT LICK.'); } },
    { id: 'bedH', x: 8, y: 6, tall: 1, verb: 'Rest', talk: async (w) => { for (const id of G.party) G.members[id].hp = G.members[id].mhp; sfx('heal'); await w.narrate('You rest for a bit on the cot. Everyone feels better.'); } },
    { id: 'exit', x: 5, y: 7, kind: 'warp', solid: false, to: { map: 'bellwick', x: 29, y: 8, facing: 'down' } },
  ],
};

function fennGrid() {
  const g = interior(8, 7);
  g.set(2, 2, 'bed'); g.set(5, 1, 'hearth'); g.set(6, 3, 'table');
  return g.g;
}
export const fennhouse: MapDef = {
  id: 'fennhouse', name: "Fenn's House", w: 8, h: 7, grid: fennGrid(), bg: 0x1a1210, music: 'bellwick',
  objects: [
    { id: 'photo', x: 6, y: 3, verb: 'Look', talk: async (w) => { await w.narrate('A drawing pinned over the table: a row of kids in grey cloaks with round shields. Underneath: "JUNIOR WATCH. Fenn, age 9, second from left."'); if (G.party.includes('bo')) await w.say('bo', 'That is Grandpa. He was a Junior Watchman. He still has the cloak somewhere. It smells like a wet dog.'); } },
    { id: 'exit', x: 4, y: 6, kind: 'warp', solid: false, to: { map: 'bellwick', x: 4, y: 17, facing: 'down' } },
  ],
};

// ============================================================ WATCH POST (the heat puzzle)
function watchGrid() {
  const g = new Grid(16, 12, 'stoneFloor');
  g.rect(0, 0, 16, 2, 'stoneWallIn');
  g.rect(0, 0, 1, 12, 'stoneWallIn'); g.rect(15, 0, 1, 12, 'stoneWallIn');
  g.rect(0, 11, 16, 1, 'stoneWallIn'); g.set(7, 11, 'stoneFloor');
  g.rect(2, 2, 12, 1, 'pipeH');
  g.rect(6, 2, 8, 1, 'pipeHFrost');
  g.rect(10, 3, 5, 6, 'frostFloor');
  return g.g;
}

const HEAT_STEPS = 16;

async function boilerTalk(w: World) {
  if (!flag('wp_boiler')) {
    setFlag('wp_boiler');
    await w.say('shepard', "Somebody's been feeding this boiler. The coal bucket's half full and the ash is fresh. Orrin said this place was locked up.");
    await w.say('bo', 'Orrin also says his imagination goes BONG. Focus.');
  }
  if (flag('pumpOn')) { await w.narrate('The boiler purrs. Warm air rolls off it.'); return; }
  sfx('heat');
  w.heatSteps = HEAT_STEPS;
  w.drawHud();
  if (!flag('wp_heat1')) {
    setFlag('wp_heat1');
    await w.say('bo', "Watch. Healers learn this first: catch the warmth, hold it in your hands, put it where it's needed.");
    await w.narrate(`Bo cups the heat from the boiler. It only holds for ${HEAT_STEPS} steps, so carry it straight to the frozen pump in the corner!`);
  } else await w.narrate('Bo catches a fresh handful of heat.');
}

async function pumpTalk(w: World) {
  if (flag('pumpOn')) { await w.narrate('The pump thumps steadily. Water gurgles away somewhere outside.'); return; }
  if (w.heatSteps <= 0) {
    await w.say('bo', "It's frozen solid. Ice in the gears, ice in the pipe. We need heat. Lots of it. The boiler by the door has plenty.");
    if (!flag('shield')) await w.say('shepard', "And those crates are in the way. Maybe there's something in here that could shove them.");
    return;
  }
  w.heatSteps = 0;
  w.drawHud();
  sfx('thaw');
  const stage = ((G.flags.thaw as number) || 0) + 1;
  G.flags.thaw = stage;
  if (stage === 1) {
    for (let x = 6; x < 14; x++) w.setTile(x, 2, 'pipeH');
    for (let y = 3; y < 6; y++) for (let x = 10; x < 15; x++) w.setTile(x, y, 'stoneFloor');
    w.flash(200, 0xffc060);
    await w.narrate('Bo presses the heat into the pipe. It hisses, and the frost slides off in sheets, melting into steam.');
    await w.say('bo', 'The pipe is clear! The pump itself is still frozen. One more trip.');
  } else {
    w.flash(300, 0xffc060);
    for (let y = 3; y < 9; y++) for (let x = 10; x < 15; x++) w.setTile(x, y, 'stoneFloor');
    setFlag('pumpOn');
    w.refresh();
    sfx('pump');
    w.shake(600, 0.004);
    await w.narrate('The last of the ice cracks off the gears. The wheel shudders... turns... and the pump starts to THUMP.');
    await w.narrate('Somewhere outside, a great deal of water gurgles down a drain.');
    await w.say('andrew', 'We did a plumbing! We did a magic plumbing!');
    await w.say('bo', 'The stairwell should be draining. Come on!');
    w.autosave('Watch post: pump running');
  }
}

async function chestTalk(w: World) {
  if (flag('shield')) { await w.narrate('The Junior Watch locker is empty now.'); return; }
  sfx('chest');
  await w.narrate('A locker stencilled JUNIOR WATCH. Inside: a round wooden shield, a short axe, and a grey wool cloak. All of it kid-sized.');
  await w.say('andrew', 'Why does a watch post have kid-sized armor?');
  await w.say('bo', 'Junior Watch. Kids trained here before the Long Frost. My grandpa was one. He says they mostly polished things.');
  await w.say('shepard', "It fits. It actually fits. ...How do I look?");
  await w.say('andrew', 'Like a Viking who goes to Larkhill.');
  setFlag('shield');
  w.rebuildParty();
  sfx('levelup');
  await w.narrate('Shepard equips the shield, axe and cloak! In battle he can now Brace (catch a hit as Impact) and Bash (release it). In the world he can Shove heavy things.');
}

async function shove(w: World, id: string) {
  if (!flag('shield')) { await w.say('shepard', "Too heavy. I'd need something solid to put my weight behind. Like a shield."); return; }
  const a = w.actors.get(id)!;
  const f = w.player.facing;
  const dx = f === 'left' ? -1 : f === 'right' ? 1 : 0, dy = f === 'up' ? -1 : f === 'down' ? 1 : 0;
  const nx = a.tx + dx, ny = a.ty + dy;
  if (w.blocked(nx, ny, a)) { sfx('bump'); await w.narrate("It won't go any further that way."); return; }
  sfx('bighit');
  w.shake(120, 0.004);
  a.startMove(f, 220);
  await w.wait(240);
  if (!flag('shove1')) { setFlag('shove1'); await w.narrate('Shepard sets his shoulder behind the shield and SHOVES.'); }
}

export const watchpost: MapDef = {
  id: 'watchpost', name: 'Old Watch Post', w: 16, h: 12, grid: watchGrid(), bg: 0x14121a, music: 'night',
  prep: (w) => {
    const t = (G.flags.thaw as number) || 0;
    if (t >= 1) { for (let x = 6; x < 14; x++) w.setTile(x, 2, 'pipeH'); for (let y = 3; y < 6; y++) for (let x = 10; x < 15; x++) w.setTile(x, y, 'stoneFloor'); }
    if (t >= 2) for (let y = 3; y < 9; y++) for (let x = 10; x < 15; x++) w.setTile(x, y, 'stoneFloor');
  },
  enter: async (w) => {
    if (flag('wp_in')) return;
    setFlag('wp_in');
    await w.say('bo', "There's the pump, in the far corner, frozen solid. And the boiler's lit. Weird.");
  },
  objects: [
    { id: 'boiler', x: 1, y: 3, sprite: 'boiler', anim: 160, tall: 1, verb: 'Take heat', talk: boilerTalk },
    { id: 'pump', x: 14, y: 3, sprite: 'pump', frame: 0, tall: 1, verb: 'Give heat', when: () => !flag('pumpOn'), talk: pumpTalk },
    { id: 'pumpOn', x: 14, y: 3, sprite: 'pump', anim: 180, tall: 1, verb: 'Look', when: () => !!flag('pumpOn'), talk: pumpTalk },
    { id: 'chest', x: 2, y: 9, sprite: 'chest', frame: 0, verb: 'Open', when: () => !flag('shield'), talk: chestTalk },
    { id: 'chestO', x: 2, y: 9, sprite: 'chest', frame: 1, verb: 'Look', when: () => !!flag('shield'), talk: chestTalk },
    { id: 'log', x: 5, y: 2, verb: 'Read', talk: async (w) => { await w.narrate("Orrin's watch log. \"Night 31. Heard the old bell again. Small rings, like testing. Hask says it's my imagination. My imagination does not go BONG.\""); } },
    ...[3, 4, 6, 7, 8, 9].map((y) => ({ id: 'cr' + y, x: 8, y, sprite: 'crate', solid: true })),
    { id: 'push', x: 8, y: 5, sprite: 'crate', verb: 'Shove', talk: (w: World) => shove(w, 'push') },
    { id: 'crab', x: 5, y: 8, sprite: 'm_crab', kind: 'enemy', wander: 2, enemy: { group: 'crab1', chase: 3 }, when: () => !flag('def_crab') },
    { id: 'save', x: 12, y: 9, sprite: 'savebell', anim: 220, verb: 'Rest', talk: (w) => w.savePoint() },
    { id: 'exit', x: 7, y: 11, kind: 'warp', solid: false, to: { map: 'bellwick', x: 28, y: 13, facing: 'down' } },
  ],
};
