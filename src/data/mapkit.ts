import type { World } from '../scenes/World';

// Map building helpers + types. Maps are code: easy to read, extend and validate.
export type Facing = 'up' | 'down' | 'left' | 'right';

export interface Obj {
  id: string;
  x: number; y: number;
  /** character sheet (ch_*) or sprite key */
  sprite?: string;
  frame?: number;
  facing?: Facing;
  solid?: boolean; // default: true for npcs/props, false for triggers
  kind?: 'npc' | 'prop' | 'trigger' | 'warp' | 'enemy' | 'save';
  /** visible/active only when this returns true */
  when?: () => boolean;
  /** interact with A while facing it */
  talk?: (w: World) => Promise<void> | void;
  /** label shown on the action button */
  verb?: string;
  /** stepping onto the tile */
  step?: (w: World) => Promise<void> | void;
  /** warp target */
  to?: { map: string; x: number; y: number; facing?: Facing };
  wander?: number; // npc wander radius
  enemy?: { group: string; chase?: number };
  depthOffset?: number;
  ox?: number; oy?: number; // pixel offset for big sprites
  anim?: number; // ms per frame for looping prop animation
  tall?: number; // extra tiles a prop blocks above its base tile
  wide?: number; // extra tiles to the right that are blocked
}

export interface MapDef {
  id: string;
  name: string;
  music: string | ((w: World) => string);
  w: number; h: number;
  grid: string[][]; // tile keys
  objects: Obj[];
  weather?: 'snow' | 'rain' | 'none' | (() => 'snow' | 'rain' | 'none');
  tint?: () => { color: number; alpha: number } | null;
  enter?: (w: World) => Promise<void> | void;
  bg?: number;
  /** party sprite override (prologue / solo moments) */
  party?: string[];
  /** apply flag-driven tile changes every time the map loads */
  prep?: (w: World) => void;
  base?: string[][];
}

export class Grid {
  g: string[][];
  constructor(public w: number, public h: number, fill: string) {
    this.g = Array.from({ length: h }, () => Array(w).fill(fill));
  }
  set(x: number, y: number, t: string) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = t; }
  rect(x: number, y: number, w: number, h: number, t: string) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, t); }
  rows(x: number, y: number, rows: string[], legend: Record<string, string>) {
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (legend[ch]) this.set(x + i, y + j, legend[ch]); }));
  }
  checker(x: number, y: number, w: number, h: number, a: string, b: string) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, (i * 7 + j * 3) % 5 === 0 ? b : a); }
  /** House on stilts: roof (frosted top row), eave, then wall rows with windows and a door. */
  house(x: number, y: number, w: number, roofH: number, doorDx: number, winEvery = 2) {
    for (let j = 0; j < roofH; j++) this.rect(x, y + j, w, 1, j === 0 ? 'roofFrost' : j === roofH - 1 ? 'roofEave' : 'roof');
    for (let i = 0; i < w; i++) this.set(x + i, y + roofH, i % winEvery === 1 ? 'houseWin' : 'houseWall');
    for (let i = 0; i < w; i++) this.set(x + i, y + roofH + 1, i === doorDx ? 'houseDoor' : 'houseWall');
  }
  room(wallA = 'inWall', winA = 'inWin', floor = 'inFloor') {
    this.rect(0, 0, this.w, this.h, floor);
    for (let i = 0; i < this.w; i++) { this.set(i, 0, wallA); this.set(i, 1, i % 4 === 2 ? winA : wallA); }
    for (let j = 0; j < this.h; j++) { this.set(0, j, wallA); this.set(this.w - 1, j, wallA); }
    for (let i = 0; i < this.w; i++) this.set(i, this.h - 1, wallA);
  }
}
