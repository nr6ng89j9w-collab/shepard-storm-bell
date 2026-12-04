import Phaser from 'phaser';
/** Global event bus: 'layout' (viewport changed), 'defeat' (party wiped, go to checkpoint). */
export const events = new Phaser.Events.EventEmitter();
