// One generative palette per dimension (keyed by zone id) plus the Sanctum.
//   root: MIDI note of the tonic · scale: semitones · bpm · bar: beats per bar · prog: scale degrees of the chord roots
//   lead/pad: instruments from synth.js INSTR · padWave/cut: pad timbre · drone: [wave, detune cents, base cutoff]
//   pulse: eighth-note pattern for the bass layer · drum: 16-step pattern, k kick, t tom, h hat, c clank, '.' rest
//   density: chance of a lead note per eighth while calm
export const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], locrian: [0, 1, 3, 5, 6, 8, 10],
  phrygDom: [0, 1, 4, 5, 7, 8, 10], harmMinor: [0, 2, 3, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11], whole: [0, 2, 4, 6, 8, 10],
  hira: [0, 2, 3, 7, 8], minPent: [0, 3, 5, 6, 7, 10],
};

export const PALETTES = {
  1:  { name: 'Ashfall Row', root: 50, scale: 'aeolian', bpm: 64, bar: 4, prog: [0, 5, 3, 4], lead: 'bell', pad: 'pad', padWave: 'sawtooth', cut: 650, drone: ['sawtooth', 7, 220], pulse: 'x.x.x.x.', drum: 'k...h...k.k.h...', density: 0.16 },
  2:  { name: 'The Drowned Quarter', root: 48, scale: 'dorian', bpm: 56, bar: 4, prog: [0, 3, 0, 6], lead: 'glass', pad: 'pad', padWave: 'triangle', cut: 900, drone: ['triangle', 14, 180], pulse: 'x...x.x.', drum: 't...h.....t.h...', density: 0.12 },
  3:  { name: 'Neon Mortuary', root: 54, scale: 'minPent', bpm: 92, bar: 4, prog: [0, 0, 3, 4], lead: 'square', pad: 'pad', padWave: 'square', cut: 800, drone: ['square', 5, 260], pulse: 'xxx.xx.x', drum: 'k.h.k.h.k.h.k.hh', density: 0.22 },
  4:  { name: 'The Overgrowth', root: 52, scale: 'hira', bpm: 70, bar: 4, prog: [0, 3, 1, 4], lead: 'wood', pad: 'pad', padWave: 'triangle', cut: 1100, drone: ['triangle', 9, 240], pulse: 'x..x..x.', drum: 't..t..h.t...h...', density: 0.2 },
  5:  { name: 'Last Platform', root: 47, scale: 'harmMinor', bpm: 60, bar: 4, prog: [0, 5, 6, 4], lead: 'glass', pad: 'choir', padWave: 'sine', cut: 1400, drone: ['sine', 4, 400], pulse: 'x.......', drum: 'k.......h.......', density: 0.14 },
  6:  { name: 'Slagworks', root: 45, scale: 'phrygDom', bpm: 84, bar: 4, prog: [0, 1, 0, 6], lead: 'metal', pad: 'pad', padWave: 'sawtooth', cut: 500, drone: ['sawtooth', 18, 160], pulse: 'x.xxx.xx', drum: 'k.c.k.c.kkc.k.c.', density: 0.15 },
  7:  { name: "Saint Vesper's", root: 43, scale: 'aeolian', bpm: 50, bar: 4, prog: [0, 5, 2, 6], lead: 'organ', pad: 'choir', padWave: 'triangle', cut: 900, drone: ['triangle', 3, 300], pulse: 'x.......', drum: 't.......t...h...', density: 0.1 },
  8:  { name: 'The Carnival That Stayed', root: 51, scale: 'harmMinor', bpm: 108, bar: 3, prog: [0, 3, 4, 0], lead: 'box', pad: 'pad', padWave: 'triangle', cut: 1000, drone: ['sawtooth', 22, 200], pulse: 'x.x.x.', drum: 'k...h.h...h.', density: 0.26 },
  9:  { name: 'Inverted Heights', root: 49, scale: 'whole', bpm: 72, bar: 4, prog: [0, 2, 4, 1], lead: 'rev', pad: 'pad', padWave: 'sine', cut: 1200, drone: ['sine', 11, 320], pulse: 'x...x...', drum: '..h.k...h...k.h.', density: 0.12 },
  10: { name: 'The Folded Throne', root: 36 + 12, scale: 'locrian', bpm: 58, bar: 4, prog: [0, 4, 1, 4], lead: 'mix', pad: 'choir', padWave: 'sawtooth', cut: 600, drone: ['sawtooth', 26, 150], pulse: 'x..xx..x', drum: 'k..tk...k.t.c...', density: 0.15 },
  sanctum: { name: 'Sanctum', root: 53, scale: 'lydian', bpm: 52, bar: 4, prog: [0, 1, 4, 0], lead: 'bell', pad: 'pad', padWave: 'sine', cut: 1600, drone: ['sine', 5, 500], pulse: '', drum: '', density: 0.12, calm: true },
};

export const MIX = ['bell', 'glass', 'wood', 'metal', 'organ', 'box', 'rev'];

// Endless and any zone past 10 loop the ten palettes.
export const paletteFor = (key) => PALETTES[key] || PALETTES[((Math.max(1, key | 0) - 1) % 10) + 1];
