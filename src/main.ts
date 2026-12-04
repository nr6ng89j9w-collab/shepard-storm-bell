import Phaser from 'phaser';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import { measure, view } from './core/display';
import { initInput, input } from './core/input';
import { unlockAudio, suspendAudio, resumeAudio } from './core/audio';
import { events } from './core/events';
import { writeSave } from './core/save';
import { Boot } from './scenes/Boot';
import { Title } from './scenes/Title';
import { World } from './scenes/World';
import { Battle } from './scenes/Battle';

import { initGuards, watchCanvas, initStuckButton } from './core/guard';
initGuards();
initStuckButton();
measure();
initInput();
input.onGesture(() => unlockAudio());

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b0910',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, width: view.devW, height: view.devH, zoom: 1 / view.dpr },
  input: { activePointers: 4 },
  audio: { noAudio: true },
  scene: [Boot, Title, World, Battle],
  banner: false,
});

game.events.once('ready', () => watchCanvas(game.canvas));

// ---- follow the real viewport: rotation, Safari bars appearing, iPad split view
let t: number | undefined;
function relayout() {
  const before = `${view.devW}x${view.devH}x${view.dpr}`;
  measure();
  if (`${view.devW}x${view.devH}x${view.dpr}` === before) { events.emit('layout'); return; }
  game.scale.setZoom(1 / view.dpr);
  game.scale.resize(view.devW, view.devH);
  input.clearHeld();
  events.emit('layout');
}
const schedule = () => { clearTimeout(t); t = window.setTimeout(relayout, 120); };
window.addEventListener('resize', schedule);
window.addEventListener('orientationchange', () => { schedule(); setTimeout(relayout, 400); });
window.visualViewport?.addEventListener('resize', schedule);

// ---- backgrounding: pause sound, keep a safe save if the player was just exploring
function safeSnapshot() {
  const w = game.scene.getScene('world') as World | null;
  if (w && w.scene.isActive() && w.busy === 0 && !w.battleActive && w.player && !w.player.moving) writeSave();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { safeSnapshot(); suspendAudio(); }
  else { resumeAudio(); schedule(); }
});
window.addEventListener('pagehide', () => safeSnapshot());

// ---- offline + Home Screen support (not available inside sandboxed previews)
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !location.pathname.includes('preview')) {
  try { navigator.serviceWorker.register('./sw.js').catch(() => {}); } catch { /* ignore */ }
}

(window as any).__game = game;
import { G as _G } from "./core/state";
Object.defineProperty(window, "__G", { get: () => _G });
// test hook: write a save of the current state (used by the automated playthrough)
(window as any).__saveNow = () => writeSave();
