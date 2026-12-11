// Permanent, one per dimension. Same source shape as a boon: mods + on + flags.
export const RELICS = {
  spareKey: { name: 'The Spare Key', icon: 'key', text: 'You are always let in. Every dimension starts with the orb half full.', mods: () => [{ s: 'maxHp', add: 10 }], orbStart: 0.5 },
};
