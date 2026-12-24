// The loud world teaches: one line at a time, once each, only over there. told: kept in the save.
export const TIPS = {
  hit: 'Tap the sword. Repeat until polite',
  mark: 'Red patch on the floor? Be elsewhere',
  open: 'It missed. Rude not to reply',
  hop: 'Flick down on the right to hop back',
  heal: 'The heart button fixes most of you',
  next: 'Flick sideways to pick another one',
  book: 'The book knows what you have learnt',
  venom: 'Green is not your colour. It wears off',
  king: 'Something in that grill is snoring',
  poke: 'Asleep. Hold the button if you must',
};
export function createTips(note, told = {}) { return { told, say(id) { if (told[id] || !TIPS[id]) return false; told[id] = 1; note(TIPS[id]); return true; } }; }
