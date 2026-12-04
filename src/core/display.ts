// Measures the real viewport and derives crisp pixel scales for the world and UI.
export interface View {
  cssW: number; cssH: number; dpr: number; devW: number; devH: number;
  P: number; // device pixels per art pixel (integer, keeps pixel art crisp)
  landscape: boolean;
  safe: { top: number; right: number; bottom: number; left: number };
  fs: number; // base UI font size in CSS px (independent of sprite scale)
}

export const view: View = { cssW: 800, cssH: 450, dpr: 1, devW: 800, devH: 450, P: 3, landscape: true, safe: { top: 0, right: 0, bottom: 0, left: 0 }, fs: 18 };

let probe: HTMLDivElement | null = null;
function readSafe() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
      'padding-top:env(safe-area-inset-top);padding-right:env(safe-area-inset-right);padding-bottom:env(safe-area-inset-bottom);padding-left:env(safe-area-inset-left);';
    document.body.appendChild(probe);
  }
  const cs = getComputedStyle(probe);
  return { top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0 };
}

export function measure(): View {
  const el = document.getElementById('game')!;
  const r = el.getBoundingClientRect();
  const cssW = Math.max(240, Math.round(r.width || window.innerWidth));
  const cssH = Math.max(240, Math.round(r.height || window.innerHeight));
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const devW = Math.round(cssW * dpr), devH = Math.round(cssH * dpr);
  const landscape = cssW >= cssH;
  const short = Math.min(devW, devH);
  // aim for roughly 12 tiles across the short side; wide screens simply see more world
  const P = Math.max(2, Math.floor(short / 196));
  const fs = Math.round(Math.min(24, Math.max(15, Math.min(cssW, cssH) / 24)));
  Object.assign(view, { cssW, cssH, dpr, devW, devH, P, landscape, safe: readSafe(), fs });
  return view;
}

/** World pixels visible on screen. */
export function worldView() {
  return { w: view.devW / view.P, h: view.devH / view.P };
}
