import { currentGoal } from '../story/goal';
import { UI, Page, COL, safeRect } from './ui';
import { view } from '../core/display';
import { G, KIDS, ITEMS, xpForLevel, KidId } from '../core/state';
import { settings, saveSettings, sfx } from '../core/audio';
import { textSpeed } from './dialog';
import type { World } from '../scenes/World';
import { events } from '../core/events';

function frame(ui: UI, title: string, onClose: () => void): { p: Page; x: number; y: number; w: number; h: number } {
  const p = ui.push();
  const r = safeRect(12);
  const w = Math.min(r.w, view.fs * 34), h = Math.min(r.h, view.fs * 24);
  const x = Math.round(view.cssW / 2 - w / 2), y = Math.round(r.y + (r.h - h) / 2);
  p.rect(0, 0, view.cssW, view.cssH, 0x000000, 0.45);
  p.panel(x, y, w, h, 0.97);
  p.text(x + 20, y + 14, title, { size: Math.round(view.fs * 1.15), color: COL.gold });
  const bw = view.fs * 5.5, bh = Math.max(44, view.fs * 2.2);
  p.button(x + w - bw - 14, y + 10, bw, bh, 'Close', onClose);
  p.onBack = onClose;
  return { p, x, y: y + bh + 18, w, h: h - bh - 18 };
}

export function soundPage(ui: UI, onClose: () => void) {
  const build = () => {
    const f = frame(ui, 'Sound & Text', () => { f.p.close(); onClose(); });
    const { p, x, y, w } = f;
    const bh = Math.max(44, view.fs * 2.3);
    const rowGap = bh + 12;
    const lab = (i: number, s: string) => p.text(x + 20, y + i * rowGap + bh / 2 - view.fs * 0.6, s);
    const vol = (v: number) => '■'.repeat(Math.round(v * 5)) + '□'.repeat(5 - Math.round(v * 5));
    const bw = Math.max(44, bh);
    const rowCtl = (i: number, name: string, get: () => number, set: (v: number) => void) => {
      lab(i, name);
      const cx = x + w - 20 - bw * 2 - view.fs * 6.5;
      p.button(cx, y + i * rowGap, bw, bh, '−', () => { set(Math.max(0, Math.round((get() - 0.2) * 5) / 5)); saveSettings(); sfx('blip'); rebuild(); });
      p.text(cx + bw + view.fs * 3.25, y + i * rowGap + bh / 2 - view.fs * 0.6, vol(get()), { align: 'center', color: COL.gold });
      p.button(cx + bw + view.fs * 6.5, y + i * rowGap, bw, bh, '+', () => { set(Math.min(1, Math.round((get() + 0.2) * 5) / 5)); saveSettings(); sfx('blip'); rebuild(); });
    };
    rowCtl(0, 'Music', () => settings.music, (v) => (settings.music = v));
    rowCtl(1, 'Effects', () => settings.sfx, (v) => (settings.sfx = v));
    lab(2, 'Mute all');
    p.button(x + w - 20 - view.fs * 7, y + 2 * rowGap, view.fs * 7, bh, settings.muted ? 'Muted' : 'Sound on', () => { settings.muted = !settings.muted; saveSettings(); rebuild(); });
    lab(3, 'Text speed');
    p.button(x + w - 20 - view.fs * 7, y + 3 * rowGap, view.fs * 7, bh, textSpeed.fast ? 'Fast' : 'Normal', () => {
      textSpeed.fast = !textSpeed.fast;
      try { localStorage.setItem('stormbell.fasttext', textSpeed.fast ? '1' : '0'); } catch { /* ignore */ }
      rebuild();
    });
    p.text(x + 20, y + 4 * rowGap, 'Tip: hold the action button to speed up any text.', { size: Math.round(view.fs * 0.75), color: COL.dim, wrap: w - 40 });
    let rebuilt = false;
    function rebuild() { if (rebuilt) return; rebuilt = true; f.p.close(); build(); }
    return f.p;
  };
  return build();
}

export function partyPage(ui: UI, onClose: () => void) {
  const f = frame(ui, 'Party', () => { f.p.close(); onClose(); });
  const { p, x, y, w, h } = f;
  const n = G.party.length;
  const colW = (w - 40) / n;
  G.party.forEach((id, i) => {
    const m = G.members[id];
    const k = KIDS[id as KidId];
    const cx = x + 20 + i * colW;
    p.text(cx, y, k.name, { color: k.color, size: Math.round(view.fs * 1.05) });
    p.text(cx, y + view.fs * 1.4, `Level ${m.lv}\nHP ${m.hp}/${m.mhp}\nPower ${m.atk}\nGuard ${m.def}\nNext lv: ${Math.max(0, xpForLevel(m.lv) - m.xp)} xp`, { size: Math.round(view.fs * 0.82), color: COL.ink });
    const abil = id === 'shepard'
      ? (G.flags.shield ? 'Brace: step in front of a hit and catch its force as Impact.\nBash: release Impact. Breaks shells, 2+ Impact stops a wind-up.\nIn the world: shove heavy things.' : 'No gear yet. Throws a dodgeball.\nNotices tracks: look at footprints.')
      : id === 'andrew'
        ? (G.flags.spear ? 'Hook: pull a foe out of its guard. The next hit lands harder.\nAct BEFORE your friends attack.\nIn the world: hook things across gaps.' : 'Swings a floor-hockey stick.\n(Marta might lend him something better.)')
        : 'Mend: always heals one friend.\nCatch Heat: store warmth (more near fire).\nHot Mend: spend Heat to heal everyone.\nIn the world: carry heat to frozen things.';
    p.text(cx, y + view.fs * 7.4, abil, { size: Math.round(view.fs * 0.72), color: COL.dim, wrap: colW - 12 });
  });
  void h;
  return p;
}

export function itemsPage(ui: UI, w0: World | null, onClose: () => void) {
  const build = () => {
    const f = frame(ui, `Items   ·   ${G.shells} shells`, () => { f.p.close(); onClose(); });
    const { p, x, y, w } = f;
    const bh = Math.max(44, view.fs * 2.3);
    const keys = Object.keys(G.items).filter((k) => G.items[k] > 0);
    if (!keys.length) p.text(x + 20, y, 'Your pockets are empty.', { color: COL.dim });
    keys.forEach((k, i) => {
      const it = ITEMS[k];
      p.button(x + 20, y + i * (bh + 10), view.fs * 10, bh, `${it.name} ×${G.items[k]}`, () => useItem(k));
      p.text(x + 32 + view.fs * 10, y + i * (bh + 10) + bh / 2 - view.fs * 0.55, it.desc, { size: Math.round(view.fs * 0.78), color: COL.dim, wrap: w - view.fs * 10 - 60 });
    });
    const keyItems: string[] = [];
    if (G.flags.spear) keyItems.push("Marta's hook-spear (borrowed!)");
    if (G.flags.watchKey && !G.flags.pumpOn) keyItems.push('Watch post key');
    if (G.flags.toolroll) keyItems.push('Tool roll with a flame-and-peaks mark');
    if (keyItems.length) p.text(x + 20, y + Math.max(1, keys.length) * (bh + 10) + 10, 'Important: ' + keyItems.join(' · '), { size: Math.round(view.fs * 0.78), color: COL.gold, wrap: w - 40 });
    let done = false;
    function useItem(k: string) {
      if (done) return;
      const it = ITEMS[k];
      if (k === 'salts') { sfx('cancel'); return; }
      done = true;
      if (it.target === 'all') for (const id of G.party) { const m = G.members[id]; m.hp = Math.min(m.mhp, m.hp + 15); }
      else {
        // heal whoever is hurt the most
        const m = G.party.map((id) => G.members[id]).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0];
        m.hp = Math.min(m.mhp, m.hp + 25);
      }
      G.items[k]--;
      sfx('heal');
      f.p.close();
      build();
    }
    return f.p;
  };
  void w0;
  return build();
}

export function helpPage(ui: UI, onClose: () => void) {
  const f = frame(ui, 'How to play', () => { f.p.close(); onClose(); });
  const { p, x, y, w } = f;
  p.text(x + 20, y,
    'Move with the pad (or arrow keys). Tap the action button (or Z / Space) to talk, look, open and use things. The button shows what it will do.\n\n' +
    'Battles: tap a kid, then pick what they do. The ORDER you pick is the order they act, before the enemies move. Each enemy shows what it plans to do next.\n\n' +
    'Catch a force, hold it briefly, put it somewhere else: Shepard catches hits as Impact, Bo catches Heat. Stored charges fade after a round or two, so use them!\n\n' +
    'Save at glowing bell-lanterns. The game also autosaves at big moments.',
    { size: Math.round(view.fs * 0.82), wrap: w - 40 });
  return p;
}

export function openMenu(w: World, onClose: () => void) {
  const ui = w.ui;
  const main = () => {
    const p = ui.push();
    const r = safeRect(12);
    const bw = Math.min(view.fs * 11, r.w - 20), bh = Math.max(46, view.fs * 2.4);
    const items: [string, () => void][] = [
      ['Party', () => { p.close(); partyPage(ui, main); }],
      ['Items', () => { p.close(); itemsPage(ui, w, main); }],
      ['Sound & Text', () => { p.close(); soundPage(ui, main); }],
      ['How to play', () => { p.close(); helpPage(ui, main); }],
      ['Back to title', () => { p.close(); confirmTitle(); }],
      ['Close', () => { p.close(); onClose(); }],
    ];
    const cols = view.landscape ? 2 : 1;
    const rows = Math.ceil(items.length / cols);
    const goal = currentGoal();
    const W = cols * bw + (cols - 1) * 12 + 40, H = rows * (bh + 10) + view.fs * 5.6 + 20;
    const x = Math.round(view.cssW / 2 - W / 2), y = Math.round(r.y + (r.h - H) / 2);
    p.rect(0, 0, view.cssW, view.cssH, 0x000000, 0.45);
    p.panel(x, y, W, H, 0.97);
    p.text(x + 20, y + 14, `${w.map.name}`, { color: COL.gold });
    p.text(x + 20, y + 14 + view.fs * 1.3, `Last save: ${G.savedAt ? G.label : 'none yet'}`, { size: Math.round(view.fs * 0.72), color: COL.dim });
    p.text(x + 20, y + 14 + view.fs * 2.4, `Goal: ${goal}`, { size: Math.round(view.fs * 0.78), color: COL.ink, wrap: W - 40 });
    items.forEach(([label, fn], i) => p.button(x + 20 + (i % cols) * (bw + 12), y + view.fs * 5.6 + Math.floor(i / cols) * (bh + 10), bw, bh, label, fn));
    p.onBack = () => { p.close(); onClose(); };
  };
  const confirmTitle = () => {
    const p = ui.push();
    const r = safeRect(12);
    const W = Math.min(r.w, view.fs * 24), H = view.fs * 8;
    const x = view.cssW / 2 - W / 2, y = r.y + r.h / 2 - H / 2;
    p.rect(0, 0, view.cssW, view.cssH, 0x000000, 0.5);
    p.panel(x, y, W, H, 0.97);
    p.text(x + 20, y + 16, 'Return to the title screen? Progress since your last save will be lost.', { wrap: W - 40, size: Math.round(view.fs * 0.85) });
    const bh = Math.max(44, view.fs * 2.2), bw = (W - 52) / 2;
    p.button(x + 20, y + H - bh - 14, bw, bh, 'Stay', () => { p.close(); main(); });
    p.button(x + 32 + bw, y + H - bh - 14, bw, bh, 'Title', () => { p.close(); onClose(); events.emit('toTitle'); });
    p.onBack = () => { p.close(); main(); };
  };
  main();
}
