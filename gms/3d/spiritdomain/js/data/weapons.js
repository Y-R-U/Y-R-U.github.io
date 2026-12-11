// A weapon class is a list of swings played as a combo. All times are seconds at attack speed 1.
//   shape 'arc'    hits everything within range and +-arc/2 of the facing
//   shape 'thrust' a lane `width` wide and `range` long
//   shape 'slam'   a disc of radius `range` centred `fwd` metres ahead
//   shape 'shot'   fires `count` bolts, `spread` radians apart, travelling `range` metres
// wind -> active -> recover. `lunge` is metres carried forward. `dmg` multiplies the weapon's power.
const s = (shape, o) => ({ shape, wind: 0.08, active: 0.08, recover: 0.18, dmg: 1, knock: 4, lunge: 0.5, arc: 2.5, width: 1.2, fwd: 1.6, stop: 2, ...o });

export const WEAPONS = {
  sword: { name: 'Sword', power: 1, range: 2.55, part: 'sword.basic', color: '8fe8ff', swings: [
    s('arc', {}), s('arc', { wind: 0.07 }),
    s('arc', { wind: 0.14, active: 0.1, recover: 0.26, dmg: 1.75, arc: 3.6, reach: 1.18, knock: 9, lunge: 1.1, stop: 4, heavy: true })] },
  greatsword: { name: 'Greatsword', power: 1.9, range: 3.2, color: 'ffd890', swings: [
    s('arc', { wind: 0.26, active: 0.12, recover: 0.3, arc: 3.1, knock: 9, lunge: 0.8, stop: 4, heavy: true }),
    s('arc', { wind: 0.24, active: 0.12, recover: 0.3, arc: 3.1, knock: 9, lunge: 0.8, stop: 4, heavy: true }),
    s('slam', { wind: 0.36, active: 0.1, recover: 0.42, dmg: 1.9, reach: 0.95, fwd: 2, knock: 13, lunge: 1, stop: 6, heavy: true })] },
  daggers: { name: 'Daggers', power: 0.52, range: 1.95, color: 'c8ff9a', swings: [
    s('arc', { wind: 0.03, active: 0.06, recover: 0.08, arc: 1.7, knock: 1.5, lunge: 0.5, stop: 1 }),
    s('arc', { wind: 0.03, active: 0.06, recover: 0.08, arc: 1.7, knock: 1.5, lunge: 0.5, stop: 1 }),
    s('thrust', { wind: 0.04, active: 0.06, recover: 0.08, knock: 1.5, lunge: 0.6, stop: 1 }),
    s('arc', { wind: 0.08, active: 0.09, recover: 0.18, arc: 6.3, dmg: 2, knock: 5, lunge: 0.2, stop: 3, heavy: true })] },
  spear: { name: 'Spear', power: 1.05, range: 3.9, color: 'a8c8ff', swings: [
    s('thrust', { wind: 0.12, recover: 0.2, width: 0.95, knock: 5, lunge: 0.7 }),
    s('thrust', { wind: 0.1, recover: 0.2, width: 0.95, knock: 5, lunge: 0.7 }),
    s('arc', { wind: 0.16, active: 0.12, recover: 0.28, arc: 4.4, reach: 0.8, dmg: 1.5, knock: 9, lunge: 0.2, stop: 4, heavy: true })] },
  hammer: { name: 'Hammer', power: 2.2, range: 2.3, color: 'ffb070', swings: [
    s('slam', { wind: 0.34, active: 0.08, recover: 0.34, fwd: 1.7, knock: 11, lunge: 0.7, stop: 5, heavy: true }),
    s('slam', { wind: 0.46, active: 0.1, recover: 0.46, fwd: 1.9, dmg: 1.6, reach: 1.45, knock: 16, lunge: 0.9, stop: 7, heavy: true })] },
  scythe: { name: 'Scythe', power: 1.15, range: 3.1, color: 'e0a0ff', swings: [
    s('arc', { wind: 0.18, active: 0.14, recover: 0.2, arc: 4.2, knock: -4, lunge: 0.3, stop: 3 }),
    s('arc', { wind: 0.16, active: 0.16, recover: 0.3, arc: 6.3, dmg: 1.3, knock: -6, lunge: 0.2, stop: 4, heavy: true })] },
  staff: { name: 'Staff', power: 0.8, range: 10, color: 'ffe28a', swings: [
    s('shot', { wind: 0.12, recover: 0.2, count: 1, lunge: -0.15, speed: 16 }), s('shot', { wind: 0.1, recover: 0.2, count: 1, lunge: -0.15, speed: 16 }),
    s('shot', { wind: 0.2, recover: 0.32, count: 3, spread: 0.26, lunge: -0.5, speed: 16, heavy: true })] },
};
