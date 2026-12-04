// Unified input: on-screen touch controls (multitouch), keyboard for desktop.
export type Dir = 'up' | 'down' | 'left' | 'right';

const held: Record<Dir, boolean> = { up: false, down: false, left: false, right: false };
const order: Dir[] = []; // most recent last
let padDir: Dir | null = null;
let aHeld = false;
const edges = { a: 0, b: 0, menu: 0, dir: [] as Dir[] };
type Mode = 'explore' | 'none';
let mode: Mode = 'none';
const listeners: (() => void)[] = [];

function press(d: Dir) {
  if (!held[d]) edges.dir.push(d);
  held[d] = true;
  const i = order.indexOf(d);
  if (i >= 0) order.splice(i, 1);
  order.push(d);
}
function release(d: Dir) {
  held[d] = false;
  const i = order.indexOf(d);
  if (i >= 0) order.splice(i, 1);
}

export const input = {
  /** Current movement direction (touch pad or most recent key). */
  dir(): Dir | null {
    if (padDir) return padDir;
    for (let i = order.length - 1; i >= 0; i--) if (held[order[i]]) return order[i];
    return null;
  },
  aHeld: () => aHeld,
  /** Consume one press of the action button. */
  a(): boolean { if (edges.a > 0) { edges.a--; return true; } return false; },
  b(): boolean { if (edges.b > 0) { edges.b--; return true; } return false; },
  menu(): boolean { if (edges.menu > 0) { edges.menu--; return true; } return false; },
  dirPress(): Dir | null { return edges.dir.shift() || null; },
  flush() { edges.a = 0; edges.b = 0; edges.menu = 0; edges.dir.length = 0; },
  clearHeld() {
    (Object.keys(held) as Dir[]).forEach((k) => (held[k] = false));
    order.length = 0; padDir = null; aHeld = false;
    setPadVisual(null);
    document.getElementById('btnA')?.classList.remove('down');
    input.flush();
  },
  setMode(m: Mode) {
    if (m === mode) return;
    mode = m;
    document.body.classList.toggle('explore', m === 'explore');
    if (m !== 'explore') { padDir = null; setPadVisual(null); }
  },
  getMode: () => mode,
  setActionLabel(t: string) {
    const el = document.getElementById('aLabel');
    if (el && el.textContent !== t) el.textContent = t;
  },
  /** Fire `fn` on any first user gesture (used to unlock audio). */
  onGesture(fn: () => void) { listeners.push(fn); },
  // test hooks
  _pushA() { edges.a++; },
};

function gesture() { for (const f of listeners) try { f(); } catch { /* ignore */ } }

function setPadVisual(d: Dir | null) {
  const pad = document.getElementById('pad');
  if (!pad) return;
  pad.dataset.dir = d || '';
}

export function initInput() {
  const keymap: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
  window.addEventListener('keydown', (e) => {
    gesture();
    const d = keymap[e.code];
    if (d) { press(d); e.preventDefault(); return; }
    if (e.repeat) return;
    if (e.code === 'KeyZ' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') { edges.a++; aHeld = true; e.preventDefault(); }
    if (e.code === 'KeyX' || e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyK') { edges.b++; e.preventDefault(); }
    if (e.code === 'KeyM' || e.code === 'Tab') { edges.menu++; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    const d = keymap[e.code];
    if (d) release(d);
    if (e.code === 'KeyZ' || e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') aHeld = false;
  });
  // lose focus => drop everything held
  window.addEventListener('blur', () => input.clearHeld());
  document.addEventListener('visibilitychange', () => { if (document.hidden) input.clearHeld(); });
  window.addEventListener('pagehide', () => input.clearHeld());

  // ---- touch D-pad ----
  const pad = document.getElementById('pad')!;
  let padPointer: number | null = null;
  const padFrom = (e: PointerEvent) => {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const dead = r.width * 0.12;
    if (Math.hypot(dx, dy) < dead) return null;
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  };
  const padSet = (d: Dir | null) => {
    if (d && d !== padDir) edges.dir.push(d);
    padDir = d;
    setPadVisual(d);
  };
  pad.addEventListener('pointerdown', (e) => {
    gesture(); e.preventDefault();
    padPointer = e.pointerId;
    try { pad.setPointerCapture(e.pointerId); } catch { /* ok */ }
    padSet(padFrom(e) as Dir | null);
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padPointer) { e.preventDefault(); padSet(padFrom(e) as Dir | null); } });
  const padEnd = (e: PointerEvent) => { if (e.pointerId === padPointer) { padPointer = null; padSet(null); } };
  pad.addEventListener('pointerup', padEnd);
  pad.addEventListener('pointercancel', padEnd);
  pad.addEventListener('lostpointercapture', padEnd);

  // ---- action + menu buttons ----
  const bindBtn = (id: string, onDown: () => void, onUp?: () => void) => {
    const el = document.getElementById(id)!;
    let pid: number | null = null;
    el.addEventListener('pointerdown', (e) => {
      gesture(); e.preventDefault(); e.stopPropagation();
      pid = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* ok */ }
      el.classList.add('down'); onDown();
    });
    const up = (e: PointerEvent) => { if (e.pointerId !== pid) return; pid = null; el.classList.remove('down'); onUp?.(); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  };
  bindBtn('btnA', () => { edges.a++; aHeld = true; }, () => { aHeld = false; });
  bindBtn('btnMenu', () => { edges.menu++; });

  // The canvas counts as a gesture surface too (for audio unlock).
  document.getElementById('game')!.addEventListener('pointerdown', () => gesture());
  // block page gestures: scrolling, pinch zoom, double-tap zoom, long-press menus
  const stop = (e: Event) => e.preventDefault();
  document.addEventListener('touchmove', stop, { passive: false });
  document.addEventListener('gesturestart', stop as EventListener);
  document.addEventListener('contextmenu', stop);
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => { const t = Date.now(); if (t - lastTouch < 350) e.preventDefault(); lastTouch = t; }, { passive: false });
}
