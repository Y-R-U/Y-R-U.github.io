// The loud world teaches: one line at a time, once each, only over there. told: kept in the save.
export const TIPS = {
  hit: 'Tap the sword. Repeat until polite',
  mark: 'Red patch on the floor? Be elsewhere',
  open: 'It missed. Rude not to reply',
  hop: 'Flick down on the right to hop back',
  heal: 'The heart button fixes most of you',
  next: 'Flick sideways to pick another one',
  book: 'The book knows what you have learnt',
  slot: 'Hold a spell button to change it',
  venom: 'Green is not your colour. It wears off',
  king: 'Something in that grill is snoring',
  poke: 'Asleep. Hold the button if you must',
};
// full: other words are waiting; a hint keeps quiet then and comes the next time it is wanted
export function createTips(note, told = {}, full = () => false) { return { told, say(id) { if (told[id] || !TIPS[id] || full()) return false; told[id] = 1; note(TIPS[id]); return true; } }; }
