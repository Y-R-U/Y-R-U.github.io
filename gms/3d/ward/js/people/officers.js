// The two on nights at the station. Who they are, what they wear, where they like to be and what they say; js/places/station/folk.js lets them live.
// They are decent people. They never explain why the hero is here, what counts, or what would help.
import * as THREE from 'three';
import { clothOf } from './cling.js';
const S = Math.PI / 2;
function wear(person, { stripes, lunch }) {
  const body = person.meshes[0], pos = body.geometry.attributes.position, sk = body.skeleton, B = person.rig.B, made = [], at = b => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(b)]).invert()), chest = at(B.spine_03), arm = at(B.upperarm_l), neck = at(B.neck_01);
  const mesh = (g, color, rough, more) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, ...more })); m.castShadow = m.receiveShadow = false; made.push(m); return m; };
  const front = (x, y) => { let z = -9; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.028 && Math.abs(pos.getY(i) - y) < 0.028) z = Math.max(z, pos.getZ(i)); return z; }, top = x => { let y = -9, z = 0; for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < 0.016 && pos.getY(i) < arm.y + 0.13 && pos.getY(i) > y && Math.abs(pos.getZ(i) - arm.z) < 0.07) { y = pos.getY(i); z = pos.getZ(i); } return [y, z]; };
  const g = new THREE.Group(), y = neck.y - 0.16, add = (m, x, yy, z, rx = 0) => { m.position.set(x, yy, z); m.rotation.x = rx; g.add(m); return m; }; g.position.copy(chest).negate(); B.spine_03.add(g);
  const star = new THREE.Shape(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.017 : 0.024; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  add(mesh(new THREE.ExtrudeGeometry(star, { depth: 0.004, bevelEnabled: false }), '#cfd6da', 0.25, { metalness: 0.9 }), 0.085, y, front(0.085, y) + 0.002, -0.12);
  const radio = add(mesh(new THREE.BoxGeometry(0.042, 0.07, 0.026), '#15181b', 0.6), -0.095, y + 0.005, front(-0.095, y) + 0.013, -0.1), stick = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6), '#15181b', 0.6); stick.position.set(-0.014, 0.065, 0); radio.add(stick);
  // boards on the slope between neck and shoulder joint: a flat pad and its stripes in one piece that lies on the cloth
  { const on = clothOf(person), pos = [], col = [], idx = [], p = new THREE.Vector3(); let ya, yb; const slab = (s, x0, x1, half, lift, c, n) => { const o = pos.length / 3, k = new THREE.Color(c), row = 5; for (let i = 0; i <= n; i++) for (const [z, h] of [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0]]) { const x = x0 + (x1 - x0) * i / n, t = (x / arm.x - 0.70) / 0.38; on.put(p.set(s * x, ya[0] + (yb[0] - ya[0]) * t, arm.z + 0.004 + z * half), h ? lift : -0.002); pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); } for (let i = 0; i < n; i++) for (let q = 0; q < row - 1; q++) { const a = o + i * row + q, b = a + row; s > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } for (const i of [0, n]) { const a = o + i * row; for (const [u, v, w] of [[0, 1, 2], [0, 2, 4], [2, 3, 4]]) (i > 0) === (s > 0) ? idx.push(a + u, a + v, a + w) : idx.push(a + u, a + w, a + v); } };
    for (const s of [-1, 1]) { const x0 = arm.x * 0.70, x1 = arm.x * 1.08; ya = top(s * x0); yb = top(s * x1); const l = x1 - x0; slab(s, x0, x1, 0.021, 0.006, '#141c28', 6); for (let i = 0; i < stripes; i++) slab(s, x0 + l * (0.30 + i * 0.22), x0 + l * (0.30 + i * 0.22) + 0.007, 0.0185, 0.0085, '#c3cacd', 2); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); q.computeVertexNormals(); on.cling(mesh(q, '#ffffff', 0.75, { vertexColors: true, side: THREE.DoubleSide })); }
  let mug = null; if (lunch) { mug = new THREE.Group(); const b = mesh(new THREE.BoxGeometry(0.17, 0.075, 0.12), '#5f93a8', 0.45), l = mesh(new THREE.BoxGeometry(0.178, 0.018, 0.128), '#e6e2d4', 0.45); b.position.y = 0.04; l.position.y = 0.084; mug.add(b, l); mug.visible = false; person.object.add(mug); }
  return { mug, dispose() { for (const m of made) { m.geometry.dispose(); m.material.dispose(); } } };
}
export const OFFICERS = [
  { id: 'sergeant', label: 'Sergeant', x: -2.8, z: 3.3, yaw: 0, young: 0.35, wear: p => wear(p, { stripes: 3 }), who: { sex: 'woman', outfit: 'visitor', seed: 33, skin: 'medium', hair: 'ponytail01', hairColor: 'grey', age: 'old', top: '#2a3b55', legs: '#1d2433', build: 0.2 } },
  { id: 'constable', label: 'Constable', x: 1.3, z: 4.4, yaw: S, young: 0.95, wear: p => wear(p, { stripes: 0, lunch: true }), who: { sex: 'man', outfit: 'visitor', seed: 6, skin: 'fair', hair: 'short02', hairColor: 'auburn', top: '#31435f', legs: '#1f2737', build: -0.55 } },
];
// where they stand: x, z, which way they look
export const SPOTS = {
  desk: [-2.8, 4.25, 0], kettle: [-0.45, 1.5, Math.PI], printer: [-5.25, 4.8, -S], files: [-0.45, 2.6, S], counter: [-3.2, 3.95, 0], rota: [-4.2, 1.75, Math.PI], bars: [1.75, 3.2, S], gate: [1.7, 4.05, S], bars2: [1.75, 0.9, S], board: [1.85, 7.2, S], street: [-1.2, 9.7, 0], yardDoor: [1.5, -2.2, Math.PI], phone: [1.4, 2.35, -S], cooler: [0.95, 6.45, Math.PI],
};
export const ROUND = { sergeant: ['desk', 'desk', 'kettle', 'gate', 'desk', 'rota', 'desk', 'files'], constable: ['bars', 'printer', 'cooler', 'board', 'kettle', 'phone', 'bars', 'street', 'yardDoor', 'files'] };
// Voices: assets/voice/sergeant and assets/voice/constable, `<group>_<n>`; after a change: tools/story/voice.py make --set sergeant (or constable)
export const LINES = {
  sergeant: {
    wake: ["Morning. Well, no. But you know what I mean.", "There you are. Blanket all right? It's the good one.", "You again. I kept your pillow."],
    passing: ["Seven letters, unexpected guest. No? Me neither.", "Rain on that roof. Best sound in the building.", "Thirty-one years of nights. The biscuits have got worse.", "You're no trouble. The drinks machine, now. That's trouble."],
    talk: ["Four down. Quiet, at last. Five letters.", "I have a sister who talks to her tomatoes. Best tomatoes in the street.", "You remind me of somebody. She turned out lovely.", "Nobody sleeps the first night. Second night, snores like a tractor.", "Take your time. I'm paid until six.", "Peace! Five letters. Thank you. I'd have been at that till dawn."],
    broke: ["Right. Well, that made a noise.", "I felt that in my fillings.", "Easy, love. Easy."],
    helped: ["Oh, you're a neat one. I could use you on Thursdays.", "Look at that. Hospital corners."],
    open: ["Come on, then. Kettle's boiled.", "Door's open. Mind the step, everybody forgets the step."],
    bye: ["Coat on. It's still coming down out there.", "Off you go, love. Say hello to your mum."],
  },
  constable: {
    wake: ["Oh! You're up. Hello. Sorry. Hello.", "Hi. I'm not staring. I was checking. Sorry."],
    food: ["I made too many sandwiches. I always make too many sandwiches.", "There's egg, there's cheese, and there's one I'm not sure about.", "Do you like flapjack? Please like flapjack.", "My nan did the sausage rolls. She thinks there are forty of us."],
    passing: ["It's only the pipes. That noise. I looked it up.", "I like nights. I don't, actually. I like the toast.", "Don't mind me. Counting cones. We're one cone up."],
    talk: ["Is it always this quiet? I shouldn't have said that.", "Third week. I haven't lost a single key. Well, one.", "I wanted to be a vet. Then I met a goose.", "If the phone goes, I'm allowed to answer it now.", "You can have my crossword clue, she never uses them."],
    broke: ["Oh. Oh dear. Sarge?", "That was, um. That was loud.", "I'll just stand slightly further over here."],
    helped: ["Oh, brilliant. That was on my list.", "You did that nicer than I do it."],
    bye: ["Bye! Take a sausage roll. Take four.", "Nice to meet you. Is that a thing we say? Nice to meet you."],
  },
};
// Something else each time he is here, by how often he has been: `visit` in js/places/station/folk.js. Subtitles only, not recorded
export const VISITS = {
  crossword: [['sergeant', "Go on, then. Eleven letters, begins with a B. I've put biscuit-tins. It's not biscuit-tins."], ['sergeant', "You've filled in nine down. It's wrong. It's nicer than the right one, though. Leave it."], ['sergeant', "Tim got one last night. All by himself. We had cake."], ['sergeant', "My sister does it in pen. That's all you need to know about my sister."]],
  tea: [['constable', "That's my mug. No, have it. I like the chipped one. I do now."], ['constable', "Two sugars? I put two in everything. I put two in soup once."], ['sergeant', "That kettle was evidence. Nineteen ninety-one. Nobody came back for it."], ['constable', "Sarge says I make it like a puddle. You make it like a road."]],
  notices: [['hero', "Lost: one tortoise. Last seen going quite fast."], ['hero', "Lost tortoise, found. Would the owner of the other tortoise please ring."], ['hero', "Wanted: volunteer for the choir. Somebody's written, not Tim."], ['hero', "Police cricket team. Eleven names. Nine of them are Tim's nan."]],
  wall: [['hero', "Somebody's scratched into the wall: good blanket."], ['hero', "There's a new one. It says: ask for the egg ones."], ['hero', "Noughts and crosses. Somebody was playing against himself. He lost."], ['hero', "It says: nobody shouted at me. That's all it says."]],
  food: [['constable', "Cheese and pickle. I cut the crusts off. Then I ate the crusts. So it's a team effort."], ['constable', "My nan's asked about you. I said, I can't say. She's made you a pie."], ['constable', "I've written egg on the egg ones this time. There was an incident."], ['constable', "It's soup today. I did think about the bars. I've brought a straw."]],
};
// he looks in, and nobody has brought him
export const CALLER = { sergeant: ["Well, look at that. In by the front door. Sit down, love, I'll find the good mugs.", "Visiting hours. We haven't got any. So you're right on time."], constable: ["You came back! On purpose! Sarge, look who came on purpose!", "Hello! Have you lost something? Do you want to look through the box? There's a good umbrella."] };
// at the bars, looking out
export const GATE = ["It opens when we've all calmed down, love. Me included. Have a word with Tim. He's dying for somebody to have a word with.", "Nearly. Fold that blanket, eat something, sit a minute. I've never yet kept anybody who could sit a minute.", "I've got the key in my hand, look. I'm only waiting for your shoulders to come down."];
