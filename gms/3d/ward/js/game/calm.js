// Stands where fight.js will stand once it has been fetched. In reality nobody fights, so the game can begin without it.
import { TUNE } from './tuning.js';
const no = () => false, none = () => {};
export function createCalm(skills) {
  const most = () => Math.round(TUNE.hero.health + TUNE.hero.perLevel * (skills.level('striking') + skills.level('warding') - 2)); let health = TUNE.hero.health;
  return {
    calm: 99, active: false, down: 0, lying: 0, engaged: false, target: null, venom: 0, shield: 0, bend: 0, cools: {}, sleepers: [], mobs: null, hopping: false, idle: true, plain: false,
    slots: [...TUNE.spells.slots], get most() { return most(); }, get health() { return health; }, set health(h) { health = Math.min(most(), Math.max(1, h)); }, fill() { health = most(); },
    setSlot(i, id) { const at = this.slots.indexOf(id); if (at >= 0) this.slots[at] = this.slots[i]; this.slots[i] = id; return true; }, blocked: () => 'off', coolOf: () => 1,
    attack: no, cast: no, hop: no, turnTo: no, use: no, pick: () => null, wake: () => null, choose: none, assist: none, orbit: none, shake: none, start: none, stop: none, populate: none, leave: none, update: none, pace: dt => dt, keep: () => [],
  };
}
