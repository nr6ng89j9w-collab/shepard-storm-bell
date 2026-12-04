import { G } from '../core/state';
const f = (k: string) => !!G.flags[k];
const balls = () => ['ball1', 'ball2', 'ball3'].filter(f).length;

/** One short line telling a young player what to do next. */
export function currentGoal(): string {
  if (!f('prologueDone')) return 'Climb the tower stairs to the bell.';
  if (!f('gym_bell')) return balls() < 3 ? `Pick up the dodgeballs (${balls()} of 3), then put them in the ball bin.` : 'Put the dodgeballs in the ball bin.';
  if (!f('bw_arrive')) return G.map === 'gym' ? 'Walk through the equipment room door (top right).' : 'Follow the footprints out of the courtyard, up at the top.';
  if (!f('night')) return f('inn_fed') ? 'Talk to Marta at the inn counter, then go to bed.' : 'Find the Dry Gull inn: the house with the bird sign.';
  if (!f('shield')) return 'Unlock the watch post (east side of town) with Bo\'s key and search it.';
  if (!f('pumpOn')) return 'Carry heat from the boiler to the frozen pump. Walk fast: heat fades!';
  if (!f('spear')) return 'The gate is latched. Ask Marta at the inn about her hook-spear.';
  if (!f('gateOpen')) return 'Use the spear to unlatch the gate at the bottom of the drained stairs.';
  if (!f('dr_winch')) return 'Explore the drowned town. Look for a way across to the tower.';
  if (!f('bossDown')) return 'Climb into the old bell tower.';
  if (!f('rescued')) return 'Go up to the belfry and find Grandpa Fenn.';
  return 'Chapter 1 complete! Explore Bellwick, or rest until Chapter 2.';
}
