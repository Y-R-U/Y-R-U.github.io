// The people of the unit: two who work there, three who live there for a while. Who they are, what they wear, where they like to be and what they say;
// js/places/unit/folk.js lets them live. Nobody here explains why the hero has come, what counts, or when he may go. Nobody is a joke; most of them make some.
import * as THREE from 'three';
import { clothOf } from './cling.js';
import { PKit } from '../places/kit.js';
import { merge } from '../props/geo.js';
import { guitar } from '../places/unit/props_in.js';
const S = Math.PI / 2, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), a = new THREE.Quaternion(), v = new THREE.Vector3();

// what somebody has on, measured on the clothes they wear: a badge on a ribbon, an apron, a cap, glasses on a cord, a guitar
function wear(person, { badge, apron, cap, glasses, plays, mug: cup }) {
  const body = person.meshes[0], pos = body.geometry.attributes.position, sk = body.skeleton, B = person.rig.B, made = [], at = b => v.clone().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).invert());
  const mesh = (g, color, rough = 0.8, more) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, ...more })); m.castShadow = m.receiveShadow = false; made.push(m); return m; }, chest = at(B.spine_03), neck = at(B.neck_01), hip = at(B.pelvis), head = at(B.head);
  const arm = sk.bones.map(b => /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)/.test(b.name)), first = body.geometry.attributes.skinIndex, front = (x, y, r = 0.028) => { let z = -9; for (let i = 0; i < pos.count; i++) if (!arm[first.getX(i)] && Math.abs(pos.getX(i) - x) < r && Math.abs(pos.getY(i) - y) < r) z = Math.max(z, pos.getZ(i)); return z < -8 ? 0.12 : z; };
  const on = clothOf(person, { arms: false }), strip = (rows, color, lift, more) => { const P = [], I = [], n = rows[0].length; rows.forEach((r, j) => r.forEach((p, i) => { on.put(v.set(...p), lift); P.push(v.x, v.y, v.z); if (i && j) { const k = j * n + i; I.push(k - n - 1, k, k - n, k - n - 1, k - 1, k); } })); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = mesh(g, color, 0.92, { side: THREE.DoubleSide, ...more }); made[made.length - 1] = on.cling(m); return m; };
  if (badge) { const y0 = neck.y - 0.02, y1 = neck.y - 0.25; for (const s of [-1, 1]) strip(Array.from({ length: 7 }, (_, j) => { const t = j / 6, x = s * 0.062 * (1 - t), y = y0 + (y1 - y0) * t, z = front(x, y) + 0.007; return [[x - 0.006, y, z], [x + 0.006, y, z]]; }), badge, 0.005); const z = front(0, y1 - 0.04), c = mesh(new THREE.BoxGeometry(0.056, 0.078, 0.004), '#f6f3ea', 0.4), p = mesh(new THREE.BoxGeometry(0.022, 0.028, 0.0045), '#b98a68', 0.6), l = mesh(new THREE.BoxGeometry(0.04, 0.006, 0.0045), '#4f7f88', 0.6); c.position.set(-chest.x, y1 - 0.04 - chest.y, z + 0.012 - chest.z); p.position.set(0, 0.012, 0.0006); l.position.set(0, -0.022, 0.0006); c.add(p, l); B.spine_03.add(c); }
  if (apron) { let sash = null; const y0 = neck.y - 0.13, y1 = hip.y + 0.02, W = t => 0.085 + 0.075 * Math.min(1, t * 1.6), rows = Array.from({ length: 11 }, (_, j) => { const t = j / 10, y = y0 + (y1 - y0) * t; return Array.from({ length: 9 }, (_, i) => { const x = (i / 8 - 0.5) * 2 * W(t); return [x, y, front(x, y, 0.034) + 0.012]; }); }); strip(rows, apron, 0.009); for (const [x, t, c, r] of [[-0.05, 0.3, '#c8694a', 0.018], [0.04, 0.55, '#4f7f88', 0.022], [0.09, 0.35, '#f3ecdb', 0.012], [-0.09, 0.7, '#dba445', 0.016], [0.0, 0.8, '#7f9a84', 0.013]]) { const y = y0 + (y1 - y0) * t, g = new THREE.CircleGeometry(r, 9).translate(x, y, front(x, y, 0.034) + 0.0155), c0 = v.set(x, y, front(x, y, 0.034) + 0.0155).clone(); on.put(v, 0.016).sub(c0); g.translate(v.x, v.y, v.z); made[made.length - 1] = on.cling(mesh(g, c, 0.6)); } for (const s of [-1, 1]) {      // the straps, up the cloth, over the shoulder and a little way down behind
      const x = s * 0.106, near = []; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.02 && pos.getY(i) > y0 - 0.03) near.push([pos.getY(i), pos.getZ(i)]);
      const cloth = near.filter(p => p[0] < neck.y + 0.03), top = cloth.reduce((m, p) => p[0] > m[0] ? p : m, [-9, 0]), side = (y, d) => { const l = cloth.filter(p => Math.abs(p[0] - y) < 0.022); return l.length ? d * Math.max(...l.map(p => p[1] * d)) + d * 0.007 : top[1]; }, line = [[y0 - 0.01, front(s * 0.078, y0, 0.034) + 0.012]];
      for (let y = y0 + 0.03; y < top[0] - 0.014; y += 0.026) line.push([y, side(y, 1)]); line.push([top[0] + 0.007, top[1]]); for (const d of [0.02, 0.05, 0.09]) line.push([top[0] - d, side(top[0] - d, -1)]);
      made[made.length] = on.cling(new THREE.Mesh(on.band(line.map(([y, z], j) => new THREE.Vector3(j ? x : s * 0.078, y, z)), 0.018, 0.005), sash ||= new THREE.MeshStandardMaterial({ color: apron, roughness: 0.92, side: THREE.DoubleSide })));  } }
  if (cap) { let top = -9, w = 0, zf = -9, zb = 9; const hp = []; for (const m of person.meshes) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > head.y + 0.09) { top = Math.max(top, y); w = Math.max(w, Math.abs(p.getX(i))); zf = Math.max(zf, p.getZ(i)); zb = Math.min(zb, p.getZ(i)); hp.push(1); } } } const c = new THREE.Group(), cz = (zf + zb) / 2, rx = w + 0.013, rz = (zf - zb) / 2 + 0.013, crown = mesh(new THREE.LatheGeometry([[1.0, 0], [1.05, 0.020], [1.03, 0.044], [0.86, 0.064], [0.5, 0.074], [0, 0.077]].map(p => new THREE.Vector2(...p)), 26), cap, 0.95, { side: THREE.DoubleSide }), peak = mesh(new THREE.CylinderGeometry(1, 1, 0.008, 22, 1, false, -1.15, 2.3), cap, 0.9); crown.scale.set(rx, 1, rz); peak.scale.set(rx * 0.98, 1, rz * 1.24); peak.position.set(0, 0.006, rz * 0.02); peak.rotation.x = 0.10; c.add(crown, peak); c.position.set(-head.x, top - 0.066 - head.y, cz - 0.006 - head.z); c.rotation.x = -0.05; B.head.add(c); }
  if (glasses) { for (const s of [-1, 1]) strip(Array.from({ length: 9 }, (_, j) => { const t = j / 8, x = s * 0.07 * Math.sqrt(1 - t), y = neck.y - 0.01 - 0.17 * t, z = front(x, y) + 0.008; return [[x - 0.0018, y, z], [x + 0.0018, y, z]]; }), glasses, 0.004); for (const s of [-1, 1]) { const m = mesh(new THREE.TorusGeometry(0.018, 0.0022, 6, 18), glasses, 0.4), y = neck.y - 0.195; m.position.set(s * 0.022 - chest.x, y - chest.y, front(s * 0.022, y) + 0.012 - chest.z); m.rotation.x = -0.15; B.spine_03.add(m); } }
  let mug = null, g = null; if (cup) { mug = new THREE.Group(); const m = mesh(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.038, 0.01], [0.039, 0.09], [0.035, 0.09], [0.034, 0.075], [0, 0.074]].map(p => new THREE.Vector2(...p)), 18), cup, 0.3), h = mesh(new THREE.TorusGeometry(0.024, 0.0055, 6, 14).translate(0.047, 0.047, 0), cup, 0.3); mug.add(m, h); mug.visible = false; person.object.add(mug); }
  if (plays) { const k = new PKit(); guitar(k); g = new THREE.Group(); const m = new THREE.Mesh(merge(Object.values(k.root).flat().map(o => { const c = o.clone(); for (const n of Object.keys(c.attributes)) if (!['position', 'normal', 'color'].includes(n)) c.deleteAttribute(n); return c; })), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); m.castShadow = m.receiveShadow = false; made.push(m); g.add(m); g.visible = false; person.object.add(g); }
  return {
    mug,
    // sitting with it across the lap: the left hand at the neck, the right over the strings
    update(n, dt) { if (!g) return; n.playing = (n.playing ?? 0) + ((n.play ? 1 : 0) - (n.playing ?? 0)) * (1 - Math.exp(-dt * 4)); g.visible = n.playing > 0.4; const k = n.playing; if (k < 0.02) return; n.beat = (n.beat || 0) + dt * (n.play ? 7.2 : 0); const w = Math.sin(n.beat);
      B.spine_02.updateWorldMatrix(true, false); v.setFromMatrixPosition(B.spine_02.matrixWorld); n.o.worldToLocal(v); g.position.set(v.x - 0.03, v.y - 0.02, v.z + 0.205); g.rotation.set(-0.12, -0.12, -1.16);
      B.upperarm_l.quaternion.slerp(a.setFromAxisAngle(X, -0.72).multiply(q.setFromAxisAngle(Z, 0.36)), k); B.lowerarm_l.quaternion.slerp(a.setFromAxisAngle(X, -1.18).multiply(q.setFromAxisAngle(Y, 0.30)), k); B.upperarm_r.quaternion.slerp(a.setFromAxisAngle(X, -0.20 + 0.02 * w).multiply(q.setFromAxisAngle(Z, -0.42)), k); B.lowerarm_r.quaternion.slerp(a.setFromAxisAngle(X, -1.32 + 0.12 * w).multiply(q.setFromAxisAngle(Y, 0.62)), k); B.hand_r.quaternion.slerp(a.setFromAxisAngle(X, 0.15 * w), k); for (const f of ['index', 'middle', 'ring', 'pinky']) B[f + '_01_l'].quaternion.slerp(a.setFromAxisAngle(Z, -0.9), k); },
    dispose() { for (const m of made) { m.geometry.dispose(); m.material.dispose(); } },
  };
}

export const PEOPLE = [
  { id: 'desmond', label: 'Desmond', x: 1.3, z: -9.4, yaw: 0, young: 0.55, wear: p => wear(p, { badge: '#c8694a', mug: '#f1ead9' }), who: { sex: 'man', outfit: 'visitor', seed: 41, skin: 'dark', hair: 'afro01', hairColor: 'grey', age: 'old', top: '#3f6f78', legs: '#2c3338', build: 0.4 } },
  { id: 'wren', label: 'Wren', x: 5.0, z: -3.5, yaw: S, young: 0.8, wear: p => wear(p, { apron: '#5a6f86' }), who: { sex: 'woman', outfit: 'visitor', seed: 23, skin: 'fair', hair: 'bob02', hairColor: 'auburn', top: '#d9a441', legs: '#4a4440', build: 0.1 } },
  { id: 'walter', label: 'Walter', x: -5.0, z: 4.95, yaw: Math.PI, young: 0.05, wear: p => wear(p, { cap: '#4a5560', mug: '#8fa9b0' }), who: { sex: 'man', outfit: 'visitor', seed: 52, skin: 'light', hair: 'short01', hairColor: 'grey', age: 'old', top: '#6d7f56', legs: '#5d5142', build: 0.35 } },
  { id: 'kit', label: 'Kit', x: -1.0, z: -3.0, yaw: 0, young: 1, wear: p => wear(p, { plays: true }), who: { sex: 'man', outfit: 'visitor', seed: 14, skin: 'tan', hair: 'short04', hairColor: 'black', top: '#b8513a', legs: '#33404f', build: -0.6 } },
  { id: 'ines', label: 'Ines', x: 0.1, z: -10.1, yaw: S, young: 0.05, wear: p => wear(p, { glasses: '#8a6a3a' }), who: { sex: 'woman', outfit: 'visitor', seed: 61, skin: 'medium', hair: 'braid01', hairColor: 'grey', age: 'old', top: '#7a3f56', legs: '#3a3640', build: -0.15 } },
];
// where they like to be: x, z, which way they look; for a seat the place of the feet, in front of it. sit: the thing under them, how high it is, how far back the hips go, how far they lean. bend: hands in the earth. play: strings
export const SPOTS = {
  song1: { at: [-2.55, -4.75, -0.91] }, song2: { at: [-1.45, -3.55, -S] }, song3: { at: [-2.45, -2.15, -2.2] },
  desk: { at: [1.3, -9.4, 0] }, kettle: { at: [1.3, -5.25, Math.PI], cup: true }, board: { at: [-2.6, -7.0, 0] }, doorway: { at: [7.7, -7.72, 0.9] }, terrace: { at: [-0.4, 0.7, 0], cup: true }, lounge: { at: [-0.6, -3.4, -S], cup: true },
  easel: { at: [5.28, -2.62, 2.5 + Math.PI] }, table: { at: [4.95, -3.6, S] }, shelf: { at: [7.6, -5.3, Math.PI] }, light: { at: [6.4, -1.75, 0] }, peek: { at: [4.6, -2.75, -S] }, outside: { at: [4.75, 1.1, S] },
  beans: { at: [-5.0, 4.95, Math.PI], bend: true }, carrots: { at: [-7.75, 7.0, Math.PI], bend: true }, cabbages: { at: [-5.0, 7.0, Math.PI], bend: true }, tomatoes: { at: [7.3, 9.4, S], bend: true }, timetable: { at: [-6.37, 8.9, Math.PI] }, compost: { at: [-7.4, 9.95, 0] }, rest: { at: [2.2, -0.22, 0], sit: ['bench1', 0.475, 0.36, 0.08], cup: true },
  sofa: { at: [-4.24, -3.45, S], sit: ['oaksofa2', 0.485, 0.42, 0.02], play: true }, log: { at: [-2.0, 8.68, 2.4], sit: ['oaklog1', 0.425, 0.33, 0], play: true }, gap: { at: [2.85, 3.1, 0.7] }, piano: { at: [-3.7, -5.35, -S] },
  chess: { at: [-0.512, -10.467, 0.7], sit: ['oakchair3', 0.485, 0.42, 0.10] }, garden: { at: [-3.75, 0.68, S], sit: ['gardenchair4', 0.45, 0.36, 0.06] }, window: { at: [-8.44, -7.2, S], sit: ['windowseat1', 0.485, 0.38, 0.02] },
};
export const ROUND = { desmond: ['desk', 'board', 'desk', 'kettle', 'lounge', 'terrace', 'desk', 'doorway'], wren: ['easel', 'table', 'easel', 'shelf', 'peek', 'light', 'outside'], walter: ['beans', 'cabbages', 'timetable', 'carrots', 'rest', 'tomatoes', 'compost'], kit: ['sofa', 'sofa', 'gap', 'log', 'piano'], ines: ['chess', 'chess', 'window', 'garden'] };

// Voices: assets/voice/unit_<id>, `<group>_<n>`, counted from 1. aside: now and then instead of a passing word, and only from Ines
export const LINES = {
  desmond: {
    wake: ["Morning. You're in the good room. They're all the good room.", "There you are. Breakfast's a rumour, but a strong one.", "Morning. I've signed for you. You came with a very nice blanket."],
    morning: ["Morning. The toast has been informed.", "Up already? Don't tell the others it can be done.", "Morning. Walter says you're four minutes early. I'd take that."],
    passing: ["That kettle has been boiling since nineteen ninety-eight. I respect it.", "I've written 'calm' on the board. We'll see if anyone reads it.", "If you find a jigsaw piece, I was never here.", "Forms, forms, biscuit, forms."],
    talk: ["Twenty-six years. I still can't work the laptop. It can't work me either.", "I don't do advice. I do tea. You'd be amazed at the overlap.", "You can sit there and say nothing. It's my favourite conversation.", "My wife thinks I'm calm. My wife has never seen me fold a fitted sheet.", "Take a satsuma. It's the nearest thing I have to a prescription."],
    broke: ["Right. That was a chair. Is everybody still a person? Good.", "Noted. In pencil.", "I'll get the dustpan. You get some air."],
    helped: ["Well, look at that. I may retire.", "Thank you. Nobody's ever put it back the right way up before."],
    door: ["That door and I have an understanding. Come and have some toast.", "Draughty bit, this. Kettle's the other way."],
    open: ["Coat? No coat. Fine. It's stopped raining, anyway. I'll get the door for you.", "I've got the door. It only sticks for people in a hurry."],
    bye: ["Off you go, then. Mind the step, it's new.", "Come by and tell us how the toast is out there."],
  },
  wren: {
    passing: ["It's a horse. It was always a horse.", "I've run out of green. I blame trees.", "That one's called Mistake Number Nine. It's my best so far."],
    talk: ["I've taught this for eleven years. I still can't do hands. I give everybody pockets.", "Bad is fine. Bad is where all the interesting ones start.", "That's meant to be a vase. It decided otherwise, and I backed it.", "Do you want the big brush or the very big brush?", "I painted Desmond once. He said it was a lovely lighthouse."],
    broke: ["Oh! Well. It was a very stiff composition.", "All right. That's a texture."],
    helped: ["You've an eye. That was crooked before.", "Lovely. Now it looks like we meant it."],
    paint: ["Oh, that's got weather in it. Leave it. Leave it exactly there.", "Look at that. I'd have ruined it by now.", "That goes on the line. Right in the middle, where people have to see it."],
    pot: ["It leans. So do I. Keep it.", "That'll hold water. Some of the water."],
  },
  walter: {
    passing: ["Lettuce is running two minutes late.", "Mind the carrots. They've a connection to make.", "Fourteen, all stops to the compost."],
    talk: ["Thirty-eight years on the fourteen. Never once left anybody running.", "Beans at quarter past eight. If you give a bean a time, it turns up.", "My wife kept the garden. I'm only covering her shift.", "You can tell a good day by the state of your knees.", "People say plants don't mind. Tell that to a cabbage you've kept waiting."],
    broke: ["That's a delay, that is. That goes in the book.", "Steady! There's strawberries standing."],
    helped: ["Good work. That's us back on schedule.", "Right place, right time. I'd have given you a badge."],
    water: ["Not on the leaves. Lovely. That's how she did it.", "Bang on time. Did you see them perk up?", "Two more days and those are supper."],
    hens: ["That's Brenda, Mrs Patel, Express and Other Brenda.", "Express won't come. Express never comes. That's why she's called it."],
  },
  kit: {
    passing: ["Hold on. No. That note's gone home.", "I had six strings this morning.", "This one's in G. Mostly."],
    talk: ["I order a new string, another one goes. I think they talk.", "I haven't slept properly since a drummer moved in upstairs. But today was all right.", "My band's called The Waiting Room. We're very good at it.", "You can sing if you like. Nobody here's going to clap on the wrong beat. Well, Walter.", "It's quiet in the soft room. I wrote half a chorus under that blanket."],
    broke: ["Whoa. That was nearly in time.", "Not the piano. Anything but the piano."],
    helped: ["Cheers. That was bugging everybody and nobody said.", "Nice. Tidy person, tidy chorus."],
    play: ["That's the one with the hole in it. You got used to it, didn't you?", "I left the gap in. It's the best bit now."],
  },
  ines: {
    passing: ["Your move. No, no. I'm not looking.", "In Porto I played nine men at once. Eight of them cried.", "That piece was always there. Ask anyone."],
    talk: ["Draughts is chess with its shoes off. One can relax. One can also cheat.", "I was champion for eleven days. The twelfth was a Tuesday.", "Sit. You have the face of someone who lets old women win.", "The button is a queen today. Don't argue, she's had a difficult week.", "Desmond counts the pieces every night. I admire hope in a man."],
    aside: ["You walk as if the floor were two floors. Careful on the seam.", "That chair remembers you. No? It must be thinking of somebody taller.", "Some rooms have a back, like a card. One shouldn't look too long. Your move."],
    broke: ["Ah. The impatient opening.", "I've seen better. In Lisbon. With a harp."],
    helped: ["Every piece on its square. Now that is manners.", "Good. Now nobody can prove anything."],
    game: ["Three of my pieces are now four. The game has many mysteries.", "You win! No. Look again. I win.", "A draw. I'm as shocked as you are, I had arranged otherwise."],
  },
};
// heard while a day goes by with the eyes shut
export const EVENINGS = [['walter', "Supper's in. Sit anywhere. Not there."], ['kit', 'Night, everyone. Night, Desmond. Night, fridge.'], ['wren', "Leave the brushes. They'll still be sticky tomorrow."], ['desmond', "Lights are down. I'm just along the hall, with the crossword and no pen."], ['ines', "Sleep well. I shan't touch the board. I shan't."]];

// said once each time he is here again, by how often he has been: js/places/unit/folk.js. Subtitles only, not recorded
export const AGAIN = {
  desmond: ["Hello again. I never rubbed your name out. I'd only have had to write it back.", "You know where everything is. Tell me, because I don't.", "Same room, new curtains. Well. Washed curtains."],
  wren: ["Your painting's still up. Somebody asked who did it. I said, a regular.", "I've got a new green. I've been saving it. I don't know who for. You, apparently.", "We're doing potato prints. Desmond's hidden the potatoes."],
  walter: ["The beans you watered are up to my elbow. I told them you'd be through again.", "You've missed the radishes. There'll be another lot along in a minute.", "Other Brenda's laid an egg. Express has taken the credit."],
  kit: ["I finished that one with the hole in it. I've put the hole back.", "New string. Same tune. I got a clap from the laundry man.", "I slept, you know. Four hours. I've written it down. It's going to be a song."],
  ines: ["Ah. You owe me a game. You also owe me the last one.", "I kept your chair cold. People will sit anywhere.", "I've promoted a grape. Don't eat him."],
};
export const BOARD = ["The board says: today is calm. Under that: says who?", "It says: supper, six. Bring a spoon. Don't ask why.", "Somebody's drawn a hen. Somebody else has signed it: Brenda.", "It says: jigsaw, nine hundred and ninety-nine pieces, free to a good home."];
export const CALLER = ["Hello! Come in, the kettle's on. You don't need to sign anything. I've lost the thing you sign.", "A visitor. We'd have tidied. We wouldn't, but we'd have talked about it."];
// at the front door while he stays there
export const DOOR = ["It opens after a few good days. A good day's breakfast, something with your hands, and a chat. That's the whole system.", "Not today. Today's for toast and the garden. I'll tell you the minute it's your day, and I'll carry the bag."];
// Eggs, tomatoes, a game that can be won, and a piece that was missing. By how often he has been; [who, text], one after the other. Subtitles only, not recorded
export const FINDS = {
  eggs: [
    [['hero', "Two eggs. Still warm. One of the hens is looking at me."], ['walter', "That'll be Brenda. She counts them. She's never been wrong yet."]],
    [['hero', "One egg, and one table tennis ball."], ['walter', "The ball's Mrs Patel's. She's been sitting on it since Easter. We don't like to say."]],
    [['hero', "Three. One of them's white. Nobody here is a white hen."], ['walter', "I don't ask. A platform with an extra passenger is still a full platform."]],
    [['hero', "No eggs. Just straw, and four hens looking innocent."], ['walter', "Nothing due before the ten past. Try the ten past."]],
  ],
  kitchen: [["desmond", "Look at that. Breakfast's stopped being a rumour."], ["desmond", "Oh, well done. I'll do them soft. I only know the one way, and it's soft."], ["desmond", "A white one. I'll put it at the back. I don't want the others asking."], ["desmond", "In my hands, still warm. Twenty-six years, and that's the best bit of the form."]],
  tomato: [
    [['hero', "It's warm. It smells of the whole summer at once."], ['walter', "You took the crooked one. Good. The crooked ones have had an interesting time."]],
    [['walter', "That one wasn't due until Thursday."], ['walter', "Go on, then. I'll alter the timetable."]],
    [['hero', "There's a label on the best one. It says: hers."], ['walter', "That was my wife's rule. The first one's hers, the rest is for whoever's standing here. You're standing here."]],
    [['hero', "They're all still green. He has written them a card. It says: no hurry."], ['walter', "Well. There isn't."]],
  ],
  piece: [['hero', "A piece of a jigsaw. It's sky. It's been under here so long it has its own weather."]],
  jigsaw: [['hero', "It goes in. It makes a small, very good noise."], ['desmond', "Nine hundred and ninety-nine. And one."], ['desmond', "I'm going to sit down for a minute. Here. I was saving this. I didn't know what for."]],
};
// after the piece is in, instead of a board of the day, once
export const WHOLE = "It says: jigsaw, one thousand pieces. Not free. Not to anybody. We're just looking at it.";
// a game that can be won. Each move: what she says and does, what one may answer, and which answer keeps her honest
export const GAME = {
  moves: [
    { say: "Your move. I haven't touched a thing.", ask: ["Take the grape", "Why are there four kings?", "Move the button"], right: 1, yes: "Four? So there are. How they multiply. All right, I'll take one off.", no: "Good. Good, good. I didn't expect that to work." },
    { say: "I was here. This piece was here. Ask anyone.", ask: ["Ask Desmond", "Say sorry", "Pull a face"], right: 0, yes: "Not Desmond. Desmond writes things down. Very well, it was there.", no: "How charming. It costs you a piece." },
    { say: "Is that a hen, behind you?", ask: ["Look round", "Don't look round", "Say: which hen?"], right: 1, yes: "Hm. In Porto everybody looked round.", no: "No. No hen. But look, now I'm on the last row." },
    { say: "I shall now hum. It means nothing.", ask: ["Hum along", "Watch her left hand", "Put the kettle on"], right: 1, yes: "The left one. Who told you about the left one?", no: "A pretty tune, no? It covers the sound of a piece going home." },
    { say: "Shall we call it a draw? You look tired.", ask: ["Call it a draw", "I'm not tired", "Offer her a biscuit"], right: 1, yes: "No. You aren't, are you? What a pity.", no: "Lovely. I was three moves from losing." },
    { say: "Whose turn is it? I believe it's mine. Again.", ask: ["Let her", "It's mine", "Turn the board round"], right: 1, yes: "Is it? Well. You were listening. People don't.", no: "Too kind. Three in a row. It's hardly sport." },
  ],
  won: [["ines", "You win."], ["ines", "Don't look so surprised, it ages you. Take this. I had it up my sleeve. I have everything up my sleeve."]],
  again: ["You win. That's twice. I'm telling people you cheat.", "You win again. I shall need a bigger sleeve.", "You win. I'm beginning to enjoy it, and I resent that."],
  lost: ["I win. Sit there a moment and admire it. I do.", "Mine, I think. You were nearly dangerous.", "I win. You left me one chance, and I had only cheated for two."],
};
// once, the second or third time he is here: the song has an ending
export const SONG = [
  ['desmond', "Kit. Is it done?"], ['kit', "It's done. Nobody clap until it's done. Walter."], ['walter', "I'll wait for the signal."], { go: ['wren', 'song1'] }, { go: ['walter', 'song2'] }, { go: ['desmond', 'song3'], wait: 3.2 }, { run: 'play', wait: 1.6 },
  ['Kit, singing', "I left a gap for you to come in by."], ['Kit, singing', "It isn't very wide, but then, nor am I."], ['Kit, singing', "The kettle's on. The door's on the latch."], ['Kit, singing', "And nobody minds if the words don't match."], { act: ['walter', 'offer', 1, 3], wait: 0.6 },
  ['walter', "Is that it?"], ['kit', "Nearly."], { wait: 1.2 }, ['Kit, singing', "So come in by the gap."], { run: 'stop', wait: 1.1 }, ['kit', "That's it. That's the end. It's got one now."],
  ['wren', "I'm not crying. It's the turpentine."], ['ines', "In Lisbon they'd have thrown flowers. Somebody throw him a satsuma."], ['walter', "Dead on time. I don't say that to everybody."],
];
