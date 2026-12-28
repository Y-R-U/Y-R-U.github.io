// Who is in the ward. CAST is the game; NPCS is the old line-up that compares people modelled in code with people made in Blender (?npc=contest).
const MAKERS = {
  code:  { label: 'Made in code',    load: () => import('./code/index.js') },
  blend: { label: 'Made in Blender', load: () => import('./blend/index.js') },
};
const S = Math.PI / 2;
export const NPCS = [
  { by: 'code',  x: -0.55, z: -2.95, yaw: 0,  who: { sex: 'man',   outfit: 'patient', seed: 11 } },
  { by: 'blend', x: 0.55,  z: -2.95, yaw: 0,  who: { sex: 'man',   outfit: 'patient', seed: 11 } },
  { by: 'code',  x: -1.6,  z: -1.05, yaw: S,  who: { sex: 'woman', outfit: 'nurse',   seed: 23 } },
  { by: 'blend', x: -1.6,  z: -0.1,  yaw: S,  who: { sex: 'woman', outfit: 'nurse',   seed: 23 } },
  { by: 'code',  x: 1.6,   z: -1.05, yaw: -S, who: { sex: 'woman', outfit: 'visitor', seed: 37 } },
  { by: 'blend', x: 1.6,   z: -0.1,  yaw: -S, who: { sex: 'woman', outfit: 'visitor', seed: 37 } },
];
// Everyone the ward knows. x, z, yaw: where they are when no scene moves them. seat, bed: the pose that goes with it.
export const CAST = [
  { id: 'nurse',   label: 'Nina',     by: 'blend', x: 1.9,   z: 3.15,  yaw: 2.6,   who: { sex: 'woman', outfit: 'nurse', seed: 21, skin: 'light' }, dress: { name: 'NINA', role: 'NURSE' } },
  { id: 'doctor',  label: 'Dr Bello', by: 'blend', x: 1.95,  z: -0.85, yaw: 1.72,  who: { sex: 'man', outfit: 'nurse', seed: 9, skin: 'tan', hair: 'short01', hairColor: 'grey' }, dress: { name: 'DR BELLO', role: 'DOCTOR', cloth: '#8b93b8', stethoscope: true } },
  { id: 'frank',   label: 'Frank',    by: 'blend', x: -3.23, z: -2.45, yaw: S,     pose: 'lie', toes: true, opts: { back: 0.215, hinge: -0.04, pillow: 0.1104 }, who: { sex: 'man', outfit: 'patient', seed: 8, skin: 'light', hair: 'short02', hairColor: 'white', age: 'old' } },
  { id: 'visitor', label: 'Joan',     by: 'blend', x: -2.94, z: -1.255, yaw: S + 0.3, pose: 'sit', opts: { seat: 0.47, depth: 0.43, recline: 0.2, arms: [0.29, 0.645, -0.26] }, who: { sex: 'woman', outfit: 'visitor', seed: 12, skin: 'light', hair: 'ponytail01', hairColor: 'white', age: 'old', top: '#b86a5a' } },
  { id: 'priya',   label: 'Priya',    by: 'blend', x: 2.94,  z: -1.255, yaw: -S - 0.3, pose: 'sit', opts: { seat: 0.47, depth: 0.43, recline: 0.24, arms: [0.29, 0.645, -0.26] }, who: { sex: 'woman', outfit: 'patient', seed: 4, skin: 'medium', hair: 'braid01' } },
];
export async function makePerson(by, opts, _ = null, dress) {
  const m = await MAKERS[by].load(), person = await m.createPerson(by === 'blend' ? { ...opts, mend: async () => (await import('./move/mend.js')).mend(opts) } : opts);
  if (by === 'blend') { const { fit } = await import('../story/outfit.js'); await fit(person, opts, dress); if (dress?.stethoscope) (await import('./cling.js')).layHose(person); if (dress) (await import('./lite.js')).wornAsMade(person); }
  return { person, label: MAKERS[by].label };
}

// The player: a man or a woman of about twenty, picked before waking. ?me=woman and ?by=code are for comparing.
export const LOOKS = { man: { sex: 'man', outfit: 'patient', seed: 9, skin: 'fair' }, woman: { sex: 'woman', outfit: 'patient', seed: 9, skin: 'fair' } };
const q = new URLSearchParams(location.search); let hero = q.get('me') === 'woman' ? 'woman' : 'man';
// what the hero has on: 'patient' (the ward's pyjamas) or 'casual' (jeans, trainers, a red hoodie or knit). Takes effect with the next body, see `redress` in js/main.js
let wear = ['patient', 'casual', 'coat'].includes(q.get('wear')) ? q.get('wear') : 'patient'; export const heroWears = outfit => { if (outfit && !q.has('wear')) wear = outfit; return wear; };
export const heroNow = () => hero + ' ' + wear;
export const heroIs = sex => { if (LOOKS[sex] && !q.has('me')) hero = sex; return hero; };
export async function createHero(turn = null, quality = 'high') {
  const by = q.get('by') === 'code' ? 'code' : 'blend';
  const { person } = await makePerson(by, by === 'code' ? { sex: hero, outfit: 'patient', seed: 5, age: 0.08, hair: 'brown', quality: 'high' } : { ...LOOKS[hero], outfit: wear, quality: 'high', lite: (await import('./lite.js')).levelFor(quality), turn });
  return by === 'code' ? person : (await import('./move/hands.js')).looseHands(person);
}
