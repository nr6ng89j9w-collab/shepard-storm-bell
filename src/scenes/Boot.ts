import Phaser from 'phaser';
import { buildArt } from '../art/atlas';

export class Boot extends Phaser.Scene {
  constructor() { super('boot'); }
  async create() {
    // wait (briefly) for the pixel font so text measures correctly
    try {
      await Promise.race([
        Promise.all([document.fonts.load('16px "Pixelify Sans"'), document.fonts.load('bold 16px "Pixelify Sans"')]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    } catch { /* fall back to system font */ }
    buildArt(this);
    document.getElementById('loading')?.remove();
    this.scene.start('title');
  }
}
