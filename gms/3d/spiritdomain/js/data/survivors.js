// People still alive in the folded streets. Each appears once the domain reaches `stage` in dimension `dim`, somewhere
// in the ring that expansion opened (`ang` degrees round the Anchor), and moves to the Sanctum when you reach them.
// pack = anomalies that guard them and must be cleared first. role = the Sanctum service they run.
// look = survivor rig (js/render/gearmodels.js). station = [x, z, yaw] in the Sanctum, from its centre. Lines: js/data/story.js.
export const SURVIVORS = [
  { id: 'okafor', name: 'Mrs Okafor', role: 'shop', dim: 1, stage: 1, ang: 200, look: { skin: 2, hair: '2a1c24', style: 1, cloth: '3c7c5c', trim: 'f4e6c4', legs: '3c3c58' }, station: [-5.3, -0.9, 0.1] },
  { id: 'pip', name: 'Pip', role: '', dim: 1, stage: 3, ang: 330, pack: 3, look: { skin: 1, hair: '4c2c1c', style: 0, cloth: 'c84c5c', trim: 'ffe27a', legs: '3c4c7c', small: true }, station: [-2.7, 3.7, 0.6] },
  { id: 'dev', name: 'Big Dev', role: 'smith', dim: 2, stage: 2, ang: 20, pack: 3, look: { skin: 0, hair: 'c8642c', style: 3, cloth: '6c4c3c', trim: 'ffb060', legs: '3c3028', hammer: true }, station: [5.9, 0.9, -1.2] },
  { id: 'hollis', name: 'Sgt. Hollis', role: '', dim: 2, stage: 4, ang: 150, look: { skin: 1, hair: '1c1c24', style: 0, cloth: '3c4c6c', trim: 'c8d0e0', legs: '2c3044' }, station: [1.9, 5.0, -0.2] },
  { id: 'wren', name: 'Old Wren', role: 'seer', dim: 3, stage: 2, ang: 250, look: { skin: 3, hair: 'e8e4f0', style: 2, cloth: '4c3c7c', trim: 'c8a0ff', legs: '2c2440' }, station: [1.7, -4.3, -0.5] },
  { id: 'thistle', name: 'Miss Thistle', role: 'archivist', dim: 4, stage: 2, ang: 100, pack: 3, look: { skin: 1, hair: '5c3c2c', style: 2, cloth: '3c5c3c', trim: 'e8dcb0', legs: '2c3428' }, station: [-3.0, -4.6, 0.4] },
  { id: 'pennyworth', name: 'Mr Pennyworth', role: '', dim: 5, stage: 3, ang: 300, look: { skin: 3, hair: '8c8c9c', style: 0, cloth: '2c3c6c', trim: 'e0c050', legs: '1c2434' }, station: [7.4, 3.2, -0.9] },
  { id: 'rosa', name: 'Rosa', role: '', dim: 6, stage: 3, ang: 60, pack: 3, look: { skin: 2, hair: '1c1018', style: 1, cloth: '8c4c2c', trim: 'ffb060', legs: '3c3028' }, station: [7.4, -0.6, -1.4] },
  { id: 'agnes', name: 'Nurse Agnes', role: '', dim: 7, stage: 2, ang: 220, look: { skin: 0, hair: 'c8a070', style: 1, cloth: 'e8ecf4', trim: '6c9cc8', legs: '8ca0c0' }, station: [-7.4, 0.9, 1.0] },
  { id: 'coco', name: 'Coco', role: '', dim: 8, stage: 3, ang: 30, pack: 4, look: { skin: 3, hair: 'ff5c8c', style: 2, cloth: 'f4d040', trim: 'e04c5c', legs: '4c8cd8' }, station: [-4.4, 3.0, 0.5] },
  { id: 'vance', name: 'Mr Vance', role: '', dim: 9, stage: 2, ang: 140, look: { skin: 1, hair: '3c3c44', style: 0, cloth: '2c2c34', trim: 'c8c8d0', legs: '1c1c24' }, station: [3.9, -4.9, -0.3] },
  { id: 'page', name: 'The Page', role: '', dim: 10, stage: 3, ang: 280, pack: 4, look: { skin: 0, hair: 'e0c070', style: 0, cloth: '6c1c3c', trim: 'ffd86c', legs: '2c1c2c', small: true }, station: [6.6, -4.8, -0.6] },
];
export const SURVIVOR = Object.fromEntries(SURVIVORS.map((s) => [s.id, s]));
export const survivorsOf = (dim) => SURVIVORS.filter((s) => s.dim === dim);
// The four who run something. Saves from before rescue existed keep all four.
export const ROLE = { shop: 'okafor', smith: 'dev', seer: 'wren', archivist: 'thistle' };
export const LEGACY = ['okafor', 'dev', 'wren', 'thistle', 'pip', 'hollis'];
export const REACH_TALK = 2.2;
