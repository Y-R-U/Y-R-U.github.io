// Companions. One follows you at a time; its behaviour runs in js/sim/pets.js, its body in js/render/secretmodels.js.
export const PETS = {
  rat: { name: 'The Scavenger', icon: 'coin', color: 'c8a888', text: 'Runs for coins, hearts and spirit you leave lying about and brings them to you.', fly: false, speed: 9 },
  wren: { name: 'The Mending Wren', icon: 'heart', color: 'ff9ca8', text: 'While you are hurt, sings you back 3% of your life every 4 s.', fly: true, speed: 8 },
  moth: { name: 'The Shield Moth', icon: 'shield', color: 'c8d8ff', text: 'Every 12 s in a fight, folds its wings round you: a shield of 15% of your life.', fly: true, speed: 8 },
  cat: { name: 'The Lantern Cat', icon: 'lamp', color: 'ffd890', text: 'Carries a light. Your aura burns 1.2 m wider and the street shows further.', fly: false, speed: 8, mods: [{ s: 'aura', add: 1.2 }] },
  wisp: { name: 'The Ember Wisp', icon: 'flame', color: 'ffa040', text: 'Spits a burning spark at the nearest anomaly every second.', fly: true, speed: 10 },
  dog: { name: 'The Sniffer', icon: 'eye', color: 'e8c890', text: 'Whines and points when something hidden is near. The closer, the louder.', fly: false, speed: 9 },
  crane: { name: 'The Paper Crane', icon: 'wing', color: 'f4ecd8', text: 'Every 5 s folds itself into a dart that pins an anomaly in place for a moment.', fly: true, speed: 9 },
};
export const PET_IDS = Object.keys(PETS);
