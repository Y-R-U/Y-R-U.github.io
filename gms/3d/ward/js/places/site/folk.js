// Who is still on the site after hours: Nev, who laid the slab and is resting his eyes in the lunch corner. And what there is to read, and the key of the hoist. Same shape as js/places/station/folk.js.
import * as THREE from 'three';
import { createFamily } from '../../people/family.js';
import { createDoings } from '../doings.js';
import { turnOf } from '../../game/turns.js';
import { C, SEAT } from './plan.js';
const S = Math.PI / 2, CHAIR = { x: -6.9, z: C[0] - 4.35, yaw: S - 0.1 }, STANDS = { x: -6.3, z: C[0] - 3.1, yaw: S }, far = (a, x, z) => Math.hypot(a.x - x, a.z - z);
// a cloth hat with a brim: over his eyes when he rests, back on his head when he does not
function wear(person) {
  const B = person.rig.B, m = new THREE.MeshStandardMaterial({ color: '#7d7a5e', roughness: 0.95, side: THREE.DoubleSide }), g = new THREE.LatheGeometry([[0.146, -0.052], [0.142, -0.046], [0.106, 0.0], [0.103, 0.045], [0.092, 0.078], [0.066, 0.092], [0, 0.094]].map(p => new THREE.Vector2(...p)), 22), hat = new THREE.Mesh(g, m); hat.scale.set(1, 1, 1.12); person.object.add(hat);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), t = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(), rest = new THREE.Matrix4().copy(person.meshes[0].skeleton.boneInverses[person.meshes[0].skeleton.bones.indexOf(B.head)]), turn = new THREE.Quaternion().setFromRotationMatrix(rest); let low = 0;
  const own = { hat, sleeps: false, B, update(n, dt) { low += ((own.sleeps ? 1 : 0) - low) * (1 - Math.exp(-dt * 5)); person.object.updateWorldMatrix(true, false); B.head.updateWorldMatrix(true, false); p.setFromMatrixPosition(B.head.matrixWorld); person.object.worldToLocal(p); person.object.getWorldQuaternion(r).invert(); B.head.getWorldQuaternion(q).premultiply(r).multiply(turn); up.set(0, 0.150 - 0.028 * low, 0.022 + 0.055 * low).applyQuaternion(q); hat.position.copy(p).add(up); hat.quaternion.copy(q).multiply(t.setFromAxisAngle(X, -0.06 + 0.62 * low)); }, dispose() { g.dispose(); m.dispose(); } };
  return own;
}
const CREW = [{ id: 'nev', label: 'Nev', x: -6.9, z: -20.95, yaw: S - 0.1, young: 0.2, wear, who: { sex: 'man', outfit: 'visitor', seed: 26, skin: 'medium', hair: 'short02', hairColor: 'white', age: 'old', top: '#d9641e', legs: '#4a4a3c', build: 0.55 } }];
const LINES = {
  wake: ["Mm. I'm not asleep. I'm curing. Same as the slab.", "Mm? If it's about the wall, it was like that.", "Five minutes. I said five minutes. Which day is it?"],
  talk: ["Everyone's gone home. I'm the last one. I'm always the last one. I live closest.", "They'll finish it in the spring. They don't say which spring. I asked.", "You're not from the council? You've got a look. No, all right. It's just a look.", "Concrete's an honest thing. It goes hard and it stays put. Name me a person.", "Mind the edges up top. There's a rail. I put the rail in. Lean on it, but don't tell it I said so.", "I'd offer you a sandwich, but it's from Tuesday. I'm hoping it isn't last Tuesday."],
  hoist: ["The hoist? Needs the key. I put the key somewhere sensible. With the fruit, I think. It looked safe with the fruit.", "Key's upstairs, in the flat that's finished. In the bowl. Nobody ever touches that fruit."],
  key: ["You found it, then. Hold on to the rail, and don't look at the cable. I never do."],
  broke: ["Oi! Somebody has to pick that up. It's going to be me, isn't it?", "That was standing up a minute ago. So was I."],
  lord: ["The tarp's off again upstairs. I tied it. I tied it with my good knot."],
  helped: ["Well, look at that. You're hired. You'd have to talk to somebody. Not me.", "Straight, too. The last bloke never got it straight."],
};
// what one stops to read, and what the hero has to say to it. h: height
const READ = [
  { id: 'board', x: -7.75, h: 1.5, z: C[0] + 1.65, r: 1.5, icon: 'read', text: 'Read the board', say: ["Days since the last accident: eleven. Days since the last excuse: none.", "Hard hats, boots, trousers. The trousers are a rule because of somebody called Kel."] },
  { id: 'plan', x: 5.9, h: 1.6, z: C[0] - 5.55, r: 1.6, icon: 'read', text: 'Look at the drawing', say: ["Level one, scale: roughly. Somebody has circled a wall and written 'wall?'. I know the feeling."] },
  { id: 'tea', x: -6.95, h: 1.5, z: C[0] - 5.55, r: 1.1, icon: 'read', text: 'Read the note', say: ["'Kettle here. Not in the mixer. Again.' There's a whole story in that 'again'."] },
  { id: 'show', x: 3.45, h: 1.6, z: C[1] - 0.28, r: 1.2, icon: 'read', text: 'Read the sign', say: ["'Please remove your boots. Please do not remove the fruit.' One finished flat, and it has rules already."] },
  { id: 'bed', x: 7.1, h: 0.6, z: C[1] - 4.45, r: 1.5, icon: 'brush', text: 'Try the bed', say: ["The pillow still has its price on. It's the most expensive I've ever felt lying down."] },
  { id: 'bath', x: -6.2, h: 0.5, z: C[1] + 2.9, r: 1.3, icon: 'read', text: 'Look inside', say: ["There's a rubber duck in here with a hard hat on. It takes its job seriously."] },
  { id: 'seat', x: SEAT.x, h: 0.6, z: SEAT.z, r: 1.5, icon: 'read', text: 'Read the sign', say: ["'Wet concrete. It remembers.' I believe it. It isn't even wet.", "It'll be a planter, I suppose. It looks like it's waiting for somebody, though."], tarp: ["Somebody's put it under a tarp. For a chair nobody's sat in, that's a lot of knots."] },
  { id: 'view', x: -7.3, h: 1.5, z: C[2] - 3.6, r: 1.2, icon: 'leaf', text: 'Look at the view', say: ["You can see our roof from here. Mum's got the kitchen light on.", "All those windows. In every one of them somebody is looking for their other sock."] },
];
export async function createFolk({ camera, surface, world, player, twin, lighting, quality, labels, turn, prepare, say, busy, data, custody = null, rig = null, noise = () => {}, random = Math.random }) {
  const D = data.site ||= {}, read = D.read ||= {}, group = new THREE.Group(); group.name = 'folk'; group.userData.dynamic = true;
  const crew = await createFamily({ cast: CREW, scene: group, camera, surface, world, player, quality, labels, turn, prepare: null, adopt: o => { twin.paintPerson(o, true); lighting.adopt(o); } }); await turn(true); await prepare(group); crew.busy = busy;
  const [nev] = crew.list, view = new THREE.Vector3(), eyes = () => view.copy(camera.position); let t = 0, quiet = 0, awake = 0, told = 0, news = 0, done = {};
  const here = (x, z) => (z < -8.3 ? 0 : z < 8.3 ? 1 : 2) === (player.pos.z < -8.3 ? 0 : player.pos.z < 8.3 ? 1 : 2), chair = () => { const e = twin.sim.get('plasticchair1'); return !!e && !e.step && far(e, CHAIR.x, CHAIR.z) < 0.08; };
  function tell(text, group) { nev.talk = 1.2 + text.length * 0.05; quiet = nev.talk + 4; const from = t; nev.gaze = eyes; nev.mouth = () => t - from < text.length / 15 ? Math.max(0, 0.35 + 0.4 * Math.sin(t * 13) * Math.sin(t * 4.3) + 0.2 * Math.sin(t * 21)) : 0; crew.stare(nev); say(text, group, 0, 'Nev'); }
  function speak(kind, force = false) { const l = LINES[kind]; if (api.quiet || !force && quiet > 0) return false; const i = turnOf('nev' + kind, l.length, { force, random }); if (i < 0) return false; tell(l[i], kind); return true; }
  const rise = () => { nev.own.sleeps = false; if (nev.still) crew.pose(nev, 'stand'); };
  function sleep(now) { if (!chair() || far(player.pos, CHAIR.x, CHAIR.z) < 0.6) return false; nev.path = []; nev.def.x = CHAIR.x; nev.def.z = CHAIR.z; nev.def.yaw = CHAIR.yaw; crew.pose(nev, 'sit', { seat: 0.45, depth: 0.27, recline: 0.24 }, now); nev.own.sleeps = true; nev.gaze = null; awake = 0; return true; }
  const doings = createDoings({ crew, player, rig, custody, hush: () => api.quiet, talk: (w, text) => { if (w === 'hero') say(text, 'visit', 0, 'You'); else tell(text, 'visit'); } });
  crew.onTap = () => { if (nev.own.sleeps) { nev.own.sleeps = false; awake = t; speak('wake', true); return; } awake = t; if (!(nev.talk > 0.8)) speak(D.key && !D.thanked ? (D.thanked = 1, 'key') : !D.key && ++told % 2 === 0 ? 'hoist' : 'talk', true); };
  const off = twin.sim.on(ev => { const e = ev.entity; if (!e || ev.entry?.by === 'story' || twin.world !== 'real' || nev.taken || !here(nev.def.x, nev.def.z)) return; const near = far(e, nev.def.x, nev.def.z) < 7; if (ev.type === 'hit' && ev.changed && near) { if (e.id === 'plasticchair1' || nev.own.sleeps) { rise(); crew.walk(nev, STANDS.x, STANDS.z, { yaw: STANDS.yaw, pace: 1.1 }); } awake = t; quiet = Math.min(quiet, 0); speak('broke'); } if (ev.type === 'repair' && ev.by === 'player' && near) { nev.own.sleeps = false; awake = t; quiet = 0; speak('helped'); } });
  const KEY = { text: 'Take the key', icon: 'piece', need: 1.2, done() { D.key = 1; key.visible = false; noise('keys', { x: 5.6, z: 4.75 }); say("The key of the hoist. It was with the fruit. That's somewhere sensible, if you're a pear.", 'visit', 0, 'You'); quiet = 6; } };
  // the key in the bowl, on a tag nobody could overlook
  const key = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: '#d9641e', roughness: 0.6 }), b = new THREE.MeshStandardMaterial({ color: '#c9b066', roughness: 0.35, metalness: 0.7 }), tag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.035), m), bow = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 5, 12), b), bit = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.004, 0.007), b); tag.position.set(0.05, 0, 0); bow.position.set(-0.006, 0.004, 0); bow.rotation.x = S; bit.position.set(-0.04, 0.004, 0); key.add(tag, bow, bit); const e = twin.sim.get('fruitbowl1'); key.position.set(e.home?.x ?? e.x, 0.768, (e.home?.z ?? e.z) - 0.21); key.rotation.set(0, 0.5, 0); key.scale.setScalar(1.7); key.visible = !D.key; twin.paintPerson(key, true); lighting.adopt(key); await prepare(key); group.add(key); }
  const api = {
    group, crew, nev, get quiet() { return crew.quiet; }, set quiet(q) { crew.quiet = q; }, bodies: () => crew.bodies(), sleep,
    offer(p) {
      if (api.quiet || doings.busy || nev.taken) return null; const b = twin.sim.get('fruitbowl1'); if (!D.key && b && far(p, b.x, b.z) < 1.35 && here(b.x, b.z)) return KEY;
      const d = READ.find(q => !done[q.id] && far(p, q.x, q.z) < q.r && here(q.x, q.z)); return d ? { text: d.text, icon: d.icon, need: 0.9, at: { x: d.x, z: d.z }, done() { done[d.id] = 1; const i = read[d.id] = (read[d.id] || 0) + 1; const l = d.tarp && twin.sim.get('tarp1')?.state === 'here' ? d.tarp : d.say; say(l[(i - 1) % l.length], 'visit', 0, 'You'); } } : null;
    },
    update(dt) {
      t += dt; quiet -= dt; doings.update(dt); if (!D.top && player.pos.z > 8.3) D.top = 1; const n = nev, on = here(n.def.x, n.def.z); if (n.o.visible !== on) { n.o.visible = on; n.shadow.visible = on && !n.still; } key.visible = !D.key && here(5.6, 4.75);
      const L = data.lairs?.lord; if (L && L.won > (L.told || 0) && on && !api.quiet && !n.taken && !(quiet > 0) && far(player.pos, n.def.x, n.def.z) < 5 && twin.world === 'real' && (news += dt) > 3) { news = 0; L.told = L.won; n.own.sleeps = false; awake = t; speak('lord', true); }
      if (n.talk > 0 && (n.talk -= dt) <= 0 && !n.taken) n.gaze = n.mouth = null;
      if (!n.taken) {
        if (n.still && !chair()) { rise(); crew.walk(n, STANDS.x, STANDS.z, { yaw: STANDS.yaw }); awake = t; }
        if (n.still && !n.own.sleeps && t - awake > 24 && !(n.talk > 0)) n.own.sleeps = true;
        if (!n.still && !n.path.length && t - awake > 16 && !(n.talk > 0) && chair()) { if (far(n.def, CHAIR.x, CHAIR.z) < 1.15) sleep(); else crew.walk(n, CHAIR.x + 0.5, CHAIR.z + 0.1, { yaw: CHAIR.yaw, pace: 0.8 }); }
      } else n.own.sleeps = false;
      n.lids = n.own.sleeps ? () => 1 : null; crew.update(dt);
    },
    dispose() { off(); doings.stop(); key.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); crew.dispose(); group.removeFromParent(); },
  };
  if (!sleep(true)) { nev.def.x = STANDS.x; nev.def.z = STANDS.z; } return api;
}
