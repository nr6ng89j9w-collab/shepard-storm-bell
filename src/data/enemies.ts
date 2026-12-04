// Enemies telegraph exactly one plan per round. The player sees it before choosing actions.
export type IntentKind = 'attack' | 'all' | 'guard' | 'windup' | 'heatThief' | 'flee' | 'idle';
export interface Intent {
  kind: IntentKind;
  name: string;
  power: number;
  target?: number; // kid index for single-target moves
  big?: boolean; // a heavy, wound-up blow (Brace catches 2 Impact)
  next?: Intent; // for wind-ups: the move that will follow
  heat?: boolean;
}
export interface EnemyDef {
  key: string;
  name: string;
  sprite: string;
  guardSprite?: string;
  hp: number; atk: number; def: number; xp: number; shells: number;
  small: boolean; // Andrew's Hook can cancel its wind-ups
  startGuard?: boolean;
  reguard?: boolean; // closes its shell again after acting
  plan: (round: number, self: { hp: number; mhp: number; step: number }) => Intent;
}

const ANY = -1; // battle picks a random living kid

export const ENEMIES: Record<string, EnemyDef> = {
  frostnip: {
    key: 'frostnip', name: 'Frostnip', sprite: 'b_frostnip', hp: 12, atk: 5, def: 1, xp: 5, shells: 3, small: true,
    plan: (r) => (r % 3 === 2 ? { kind: 'all', name: 'Snowball Spray', power: 0.55 } : { kind: 'attack', name: 'Nibble', power: 1, target: ANY }),
  },
  crab: {
    key: 'crab', name: 'Clatterclaw', sprite: 'b_crab', guardSprite: 'b_crabG', hp: 22, atk: 7, def: 2, xp: 9, shells: 6, small: true, startGuard: true, reguard: true,
    plan: () => ({ kind: 'attack', name: 'Pinch', power: 1, target: ANY }),
  },
  wisp: {
    key: 'wisp', name: 'Gloomwisp', sprite: 'b_wisp', hp: 15, atk: 6, def: 1, xp: 7, shells: 5, small: true,
    plan: (r) => (r % 2 === 0 ? { kind: 'heatThief', name: 'Heat Thief', power: 1.1, target: ANY, heat: true } : { kind: 'all', name: 'Chill Hum', power: 0.5 }),
  },
  eel: {
    key: 'eel', name: 'Siltlash', sprite: 'b_eel', hp: 30, atk: 8, def: 2, xp: 13, shells: 9, small: true,
    plan: (_r, s) => {
      const c = s.step % 3;
      if (c === 0) return { kind: 'attack', name: 'Lash', power: 1, target: ANY };
      if (c === 1) return { kind: 'windup', name: 'Coiling up', power: 0, next: { kind: 'all', name: 'THRASH', power: 1.25, big: true } };
      return { kind: 'all', name: 'THRASH', power: 1.25, big: true };
    },
  },
  boss: {
    key: 'boss', name: 'Old Clangmaw', sprite: 'b_boss', guardSprite: 'b_bossG', hp: 170, atk: 9, def: 3, xp: 70, shells: 60, small: false, startGuard: true,
    plan: (_r, s) => {
      const c = s.step % 6;
      switch (c) {
        case 0: return { kind: 'attack', name: 'Pinch', power: 1, target: ANY };
        case 1: return { kind: 'guard', name: 'Shell Up', power: 0 };
        case 2: return { kind: 'windup', name: 'Raising a claw', power: 0, next: { kind: 'attack', name: 'CRUSH', power: 2.1, big: true, target: ANY } };
        case 3: return { kind: 'attack', name: 'CRUSH', power: 2.1, big: true, target: ANY };
        case 4: return { kind: 'windup', name: 'Drumming its shell', power: 0, next: { kind: 'all', name: 'TOLL', power: 1.1, big: true } };
        default: return { kind: 'all', name: 'TOLL', power: 1.1, big: true };
      }
    },
  },
  drake: {
    key: 'drake', name: 'Storm Drake', sprite: 'b_drake', hp: 60, atk: 10, def: 2, xp: 0, shells: 0, small: false,
    plan: (_r, s) => {
      const c = s.step % 3;
      if (c === 0) return { kind: 'windup', name: 'Rearing back', power: 0, next: { kind: 'attack', name: 'TAIL LASH', power: 1.8, big: true, target: 1 } };
      if (c === 1) return { kind: 'attack', name: 'TAIL LASH', power: 1.8, big: true, target: 1 };
      return { kind: 'all', name: 'Wing Gust', power: 0.5 };
    },
  },
};

export const GROUPS: Record<string, string[]> = {
  drake: ['drake'],
  nip1: ['frostnip'],
  nip2: ['frostnip', 'frostnip'],
  crab1: ['crab'],
  crab2: ['crab', 'frostnip'],
  wisp2: ['wisp', 'wisp'],
  eel1: ['eel'],
  mix1: ['crab', 'wisp'],
  eelcrab: ['eel', 'crab'],
  boss: ['boss'],
};

// Battle-only party members for the prologue (a hundred years ago)
export const ANCIENTS: Record<string, { name: string; sheet: string; hp: number; atk: number; def: number; color: string; kit: string[] }> = {
  brannoc: { name: 'Brannoc', sheet: 'ch_brannoc', hp: 60, atk: 9, def: 5, color: '#d8c8a0', kit: ['attack', 'brace', 'bash'] },
  edric: { name: 'Edric', sheet: 'ch_edric', hp: 40, atk: 8, def: 3, color: '#ffa080', kit: ['attack'] },
};
