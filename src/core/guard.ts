// Safety nets for real devices: never leave the player on a frozen screen.
// - Any uncaught error shows a friendly card with "Reload from last save" and the error text.
// - A lost graphics context (iOS can drop WebGL under memory pressure) offers the same reload.
// - World scripts that stall without anything to tap show a "Stuck? Tap to keep playing" button.

let shown = false;
export function showOops(detail: string) {
  if (shown) return;
  shown = true;
  const el = document.getElementById('oops');
  if (!el) return;
  const d = el.querySelector('.detail');
  if (d) d.textContent = detail.slice(0, 300);
  el.style.display = 'grid';
}

export function initGuards() {
  window.addEventListener('error', (e) => {
    const msg = e.message || String(e.error || 'error');
    if (/ResizeObserver loop|Script error\.?$/.test(msg)) return;
    showOops(msg);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r: any = e.reason;
    const msg = (r && (r.message || String(r))) || 'unhandled promise';
    if (/play\(\)|AbortError|NotAllowedError/.test(msg)) return; // audio autoplay refusals are harmless
    showOops(msg);
  });
  document.getElementById('oopsBtn')?.addEventListener('click', () => location.reload());
  document.getElementById('oopsBtn')?.addEventListener('touchend', (e) => { e.preventDefault(); location.reload(); }, { passive: false });
}

export function watchCanvas(canvas: HTMLCanvasElement | undefined) {
  if (!canvas) return;
  canvas.addEventListener('webglcontextlost', () => showOops('The graphics were reset by the device.'));
}

let stuckCb: (() => void) | null = null;
export function setStuck(on: boolean, cb?: () => void) {
  const el = document.getElementById('stuck');
  if (!el) return;
  if (cb) stuckCb = cb;
  const want = on ? 'block' : 'none';
  if (el.style.display !== want) el.style.display = want;
}
export function initStuckButton() {
  const el = document.getElementById('stuck');
  if (!el) return;
  const go = (e: Event) => { e.preventDefault(); e.stopPropagation(); el.style.display = 'none'; stuckCb?.(); };
  el.addEventListener('touchend', go, { passive: false });
  el.addEventListener('click', go);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
}
