import { MapDef } from './mapkit';
import { prologue, gym, courtyard } from '../story/opening';
import { bellwick, inn, elder, healer, fennhouse, watchpost } from '../story/bellwick';
import { drowned, secret, tower, belfry } from '../story/drowned';

export const MAPS: Record<string, MapDef> = Object.fromEntries(
  [prologue, gym, courtyard, bellwick, inn, elder, healer, fennhouse, watchpost, drowned, secret, tower, belfry].map((m) => [m.id, m]),
);
