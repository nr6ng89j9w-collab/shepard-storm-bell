import { G } from '../core/state';

export const SPEAKERS: Record<string, { name: string; color: string; sheet?: string }> = {
  shepard: { name: 'Shepard', color: '#ffcf6a' },
  andrew: { name: 'Andrew', color: '#8fd3ff' },
  bo: { name: 'Bo', color: '#8af0a8' },
  coach: { name: 'Coach Dunleavy', color: '#ff9a8a' },
  marta: { name: 'Marta', color: '#ffb8d0' },
  fenn: { name: 'Grandpa Fenn', color: '#d8d8f0' },
  ottile: { name: 'Ottile', color: '#d8b0ff' },
  elder: { name: 'Elder Hask', color: '#b8d8ff' },
  fisher: { name: 'Dock Ned', color: '#f0d890' },
  guard: { name: 'Watchman Orrin', color: '#c8b8e8' },
  pell: { name: 'Pell', color: '#ffb080' },
  trader: { name: 'Juniper', color: '#a8e8a0' },
  edric: { name: 'Boy', color: '#ffa080' },
  wren: { name: 'Woman', color: '#e0e0f0' },
  brannoc: { name: 'Shield-bearer', color: '#d8c8a0' },
  ilse: { name: 'Hook-staff', color: '#a8e0c8' },
  sign: { name: '', color: '#ffffff' },
};

/** Which sprite sheet a party member uses right now (their look changes with gear). */
export function kidSheet(id: string): string {
  if (id === 'shepard') return G.flags.shield ? 'ch_shepardV' : 'ch_shepard';
  if (id === 'andrew') return G.flags.spear ? 'ch_andrewS' : 'ch_andrew';
  return 'ch_' + id;
}
