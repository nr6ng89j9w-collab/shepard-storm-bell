// Original compositions for Shepard and the Last Storm Bell.
// Tracks are space-separated tokens "NOTE:steps" (16th-note steps), "-" rest, "|" bar line (ignored).
export interface Song { bpm: number; loop: boolean; tracks: { inst: string; notes: string; vol?: number }[] }

const CH: Record<string, string[]> = {
  Dm: ['D4', 'F4', 'A4', 'F4'], Bb: ['Bb3', 'D4', 'F4', 'D4'], F: ['F4', 'A4', 'C5', 'A4'], A: ['A3', 'C#4', 'E4', 'C#4'], C: ['C4', 'E4', 'G4', 'E4'],
  Am: ['A3', 'C4', 'E4', 'C4'], G: ['G3', 'B3', 'D4', 'B3'], E: ['E4', 'G#4', 'B4', 'G#4'], Em: ['E4', 'G4', 'B4', 'G4'], D: ['D4', 'F#4', 'A4', 'F#4'],
  Bm: ['B3', 'D4', 'F#4', 'D4'], 'F#': ['F#3', 'A#3', 'C#4', 'A#3'], GM: ['G4', 'B4', 'D5', 'B4'], Gs: ['G3', 'B3', 'D4', 'G4'],
};
function arp(chords: string[], per = 16, rate = 2): string {
  const out: string[] = [];
  for (const c of chords) { const n = CH[c]; for (let i = 0; i < per / rate; i++) out.push(`${n[i % n.length]}:${rate}`); }
  return out.join(' ');
}
function oct(roots: string[], per = 16, rate = 2): string {
  const out: string[] = [];
  for (const r of roots) { const hi = r.replace(/\d/, (d) => String(+d + 1)); for (let i = 0; i < per / rate; i++) out.push(`${i % 2 ? hi : r}:${rate}`); }
  return out.join(' ');
}
const rep = (s: string, n: number) => Array(n).fill(s).join(' ');

export const SONGS: Record<string, Song> = {
  title: {
    bpm: 80, loop: true, tracks: [
      { inst: 'p25', vol: 0.13, notes: 'D5:4 A4:4 C5:4 D5:4 | F5:6 E5:2 D5:4 C5:4 | A4:8 G4:4 F4:4 | E4:12 -:4 | D5:4 A4:4 C5:4 D5:4 | F5:6 G5:2 A5:4 F5:4 | E5:6 D5:2 C5:4 E5:4 | D5:12 -:4' },
      { inst: 'p12', vol: 0.06, notes: arp(['Dm', 'Bb', 'F', 'A', 'Dm', 'Bb', 'C', 'Dm']) },
      { inst: 'tri', vol: 0.22, notes: 'D3:8 A2:8 | Bb2:8 F2:8 | F2:8 C3:8 | A2:16 | D3:8 A2:8 | Bb2:8 F2:8 | C3:8 A2:8 | D3:16' },
      { inst: 'bell', vol: 0.18, notes: 'D3:64 A2:64' },
    ],
  },
  prologue: {
    bpm: 138, loop: true, tracks: [
      { inst: 'p50', vol: 0.11, notes: 'E5:2 E5:2 G5:2 E5:2 B5:4 A5:4 | G5:2 F#5:2 E5:2 D5:2 E5:8 | E5:2 E5:2 G5:2 E5:2 C6:4 B5:4 | A5:2 G5:2 F#5:2 G5:2 B4:8 | C5:4 B4:4 A4:4 G4:4 | F#4:4 G4:4 A4:8 | C5:4 B4:4 A4:4 B4:4 | E5:16' },
      { inst: 'p12', vol: 0.05, notes: arp(['Em', 'Em', 'C', 'D', 'Am', 'Em', 'C', 'Em'], 16, 1) },
      { inst: 'tri', vol: 0.24, notes: oct(['E2', 'E2', 'C2', 'D2', 'A2', 'E2', 'C2', 'B1']) },
      { inst: 'drum', vol: 0.16, notes: rep('k:2 h:2 s:2 h:2 k:2 k:2 s:2 h:2', 8) },
    ],
  },
  school: {
    bpm: 126, loop: true, tracks: [
      { inst: 'p25', vol: 0.11, notes: 'C5:2 E5:2 G5:2 E5:2 F5:2 A5:2 G5:4 | E5:2 D5:2 C5:2 D5:2 E5:4 G4:4 | A4:2 C5:2 E5:2 C5:2 D5:2 F5:2 E5:4 | D5:2 C5:2 B4:2 D5:2 C5:8 | E5:4 E5:2 F5:2 G5:4 C5:4 | A5:4 G5:2 F5:2 E5:8 | F5:2 E5:2 D5:2 E5:2 F5:4 A4:4 | B4:2 C5:2 D5:2 B4:2 C5:8' },
      { inst: 'p12', vol: 0.05, notes: arp(['C', 'C', 'Am', 'G', 'C', 'F', 'Dm', 'G'], 16, 2) },
      { inst: 'tri', vol: 0.22, notes: 'C3:4 G2:4 C3:4 G2:4 | C3:4 G2:4 C3:4 E3:4 | A2:4 E3:4 D3:4 F3:4 | G2:4 B2:4 C3:8 | C3:4 G2:4 C3:4 G2:4 | F2:4 C3:4 F2:4 A2:4 | D3:4 A2:4 D3:4 F3:4 | G2:4 B2:4 C3:8' },
      { inst: 'drum', vol: 0.12, notes: rep('k:4 h:4 s:4 h:4', 8) },
    ],
  },
  courtyard: {
    bpm: 72, loop: true, tracks: [
      { inst: 'p12pad', vol: 0.1, notes: 'E5:8 D5:4 C5:4 | B4:12 -:4 | C5:8 B4:4 A4:4 | G4:12 -:4 | A4:8 B4:4 C5:4 | D5:8 E5:8 | C5:8 B4:4 G4:4 | A4:16' },
      { inst: 'p12', vol: 0.045, notes: arp(['Am', 'G', 'F', 'E', 'F', 'G', 'Em', 'Am'], 16, 4) },
      { inst: 'tri', vol: 0.2, notes: 'A2:16 | G2:16 | F2:16 | E2:16 | F2:16 | G2:16 | E2:16 | A2:16' },
    ],
  },
  bellwick: {
    bpm: 108, loop: true, tracks: [
      { inst: 'p25', vol: 0.11, notes: 'B4:4 D5:2 G5:4 F#5:2 | E5:4 D5:2 B4:6 | C5:4 E5:2 A5:4 G5:2 | F#5:6 D5:6 | B4:4 D5:2 G5:4 A5:2 | B5:4 A5:2 G5:4 E5:2 | D5:4 C5:2 B4:4 A4:2 | G4:12' },
      { inst: 'p12', vol: 0.05, notes: arp(['G', 'C', 'Am', 'D', 'G', 'Em', 'D', 'Gs'], 12, 2) },
      { inst: 'tri', vol: 0.22, notes: 'G2:6 D3:6 | C3:6 G2:6 | A2:6 E3:6 | D3:6 D2:6 | G2:6 B2:6 | E3:6 C3:6 | D3:6 D2:6 | G2:12' },
      { inst: 'drum', vol: 0.07, notes: rep('k:6 h:6', 8) },
    ],
  },
  night: {
    bpm: 60, loop: true, tracks: [
      { inst: 'p12pad', vol: 0.07, notes: 'D5:16 | C5:16 | Bb4:16 | A4:16' },
      { inst: 'p25', vol: 0.08, notes: '-:8 F5:2 E5:2 D5:4 | -:16 | -:8 A4:2 Bb4:2 A4:4 | -:12 C#5:4' },
      { inst: 'tri', vol: 0.2, notes: 'D2:16 | D2:16 | Bb1:16 | A1:16' },
    ],
  },
  dungeon: {
    bpm: 96, loop: true, tracks: [
      { inst: 'p25', vol: 0.09, notes: 'F#5:6 E5:2 D5:8 | B4:6 C#5:2 D5:8 | E5:6 F#5:2 A5:4 G5:4 | F#5:16 | D5:6 E5:2 F#5:8 | G5:6 F#5:2 E5:8 | C#5:6 D5:2 E5:4 C#5:4 | B4:16' },
      { inst: 'p12', vol: 0.045, notes: arp(['Bm', 'G', 'A', 'F#', 'Bm', 'G', 'A', 'Bm'], 16, 1) },
      { inst: 'tri', vol: 0.22, notes: 'B2:8 F#2:8 | G2:8 D3:8 | A2:8 E2:8 | F#2:16 | B2:8 F#2:8 | G2:8 D3:8 | A2:8 E2:8 | B2:16' },
      { inst: 'drum', vol: 0.08, notes: rep('k:8 -:4 h:4', 8) },
    ],
  },
  battle: {
    bpm: 152, loop: true, tracks: [
      { inst: 'p50', vol: 0.1, notes: 'A4:2 C5:2 E5:2 A5:2 G5:2 E5:2 C5:2 E5:2 | F5:2 E5:2 D5:2 C5:2 B4:4 E5:4 | A4:2 C5:2 E5:2 A5:2 B5:2 A5:2 G5:2 E5:2 | F5:4 G5:4 E5:8 | F5:4 E5:2 D5:2 C5:4 D5:4 | E5:4 D5:2 C5:2 B4:8 | C5:4 B4:2 A4:2 G#4:4 B4:4 | A4:16' },
      { inst: 'p12', vol: 0.045, notes: arp(['Am', 'F', 'Am', 'Dm', 'Dm', 'Am', 'E', 'Am'], 16, 1) },
      { inst: 'tri', vol: 0.24, notes: oct(['A2', 'F2', 'A2', 'D2', 'D2', 'A2', 'E2', 'A2']) },
      { inst: 'drum', vol: 0.15, notes: rep('k:2 h:2 s:2 h:2 k:2 h:2 s:2 h:2', 8) },
    ],
  },
  boss: {
    bpm: 160, loop: true, tracks: [
      { inst: 'p50', vol: 0.1, notes: 'D5:2 D5:2 F5:2 D5:2 G#5:2 A5:2 D5:4 | C5:2 C5:2 D5:2 F5:2 E5:2 C5:2 A4:4 | D5:2 D5:2 F5:2 A5:2 Bb5:4 A5:4 | G5:2 F5:2 E5:2 C#5:2 D5:8 | F5:4 E5:4 D5:4 C5:4 | Bb4:4 C5:4 D5:8 | E5:4 F5:4 G5:4 A5:4 | C#5:8 A4:8' },
      { inst: 'p12', vol: 0.045, notes: arp(['Dm', 'C', 'Bb', 'A', 'Dm', 'Bb', 'C', 'A'], 16, 1) },
      { inst: 'tri', vol: 0.26, notes: oct(['D2', 'C2', 'Bb1', 'A1', 'D2', 'Bb1', 'C2', 'A1']) },
      { inst: 'drum', vol: 0.16, notes: rep('k:2 k:2 s:2 h:2 k:2 h:2 s:2 s:2', 8) },
      { inst: 'bell', vol: 0.12, notes: 'D3:32 A2:32 D3:32 A2:32' },
    ],
  },
  victory: {
    bpm: 140, loop: false, tracks: [
      { inst: 'p50', vol: 0.12, notes: 'G4:2 C5:2 E5:2 G5:4 E5:2 G5:2 C6:8 | B5:2 A5:2 G5:2 A5:2 B5:4 C6:12' },
      { inst: 'p25', vol: 0.07, notes: 'E4:2 G4:2 C5:2 E5:4 C5:2 E5:2 G5:8 | G5:2 F5:2 E5:2 F5:2 G5:4 E5:12' },
      { inst: 'tri', vol: 0.22, notes: 'C3:4 G2:4 C3:8 | G2:8 C3:16' },
    ],
  },
  ending: {
    bpm: 88, loop: true, tracks: [
      { inst: 'p25', vol: 0.12, notes: 'D5:4 A4:4 C#5:4 D5:4 | F#5:6 E5:2 D5:4 B4:4 | A4:8 G4:4 F#4:4 | E4:12 -:4 | D5:4 A4:4 C#5:4 D5:4 | F#5:6 G5:2 A5:4 F#5:4 | E5:6 D5:2 C#5:4 E5:4 | D5:16' },
      { inst: 'p12', vol: 0.05, notes: arp(['D', 'G', 'D', 'A', 'D', 'G', 'A', 'D']) },
      { inst: 'tri', vol: 0.22, notes: 'D3:8 A2:8 | G2:8 D3:8 | F#2:8 D3:8 | A2:16 | D3:8 A2:8 | G2:8 B2:8 | A2:8 C#3:8 | D3:16' },
      { inst: 'bell', vol: 0.14, notes: 'D3:128' },
    ],
  },
};
