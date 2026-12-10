import * as THREE from 'three';
import { HUMANS, GARDEN_CAST, CLINIC_CAST, GYM_CAST, HALL_CAST, ARC_LINES, PELL_AFTER, HINTS, eveningAt, NOTE_TEXT, tierLine } from '../data/humans.js';
import { ACTIVITIES, openAt, hoursText, ARC_END } from '../sim/humans.js';
import { driftLook, driftLabel } from '../sim/body.js';
import { GARDEN_SPOTS, HALL_LAYOUT, GARDEN_LAYOUT, CELLS } from '../world/humanplaces.js';
import { CLINIC_LAYOUT, CLINIC_SPOTS, GYM_LAYOUT, GYM_SPOTS } from '../world/humanplaces2.js';
import { createFaceCam } from './humanface.js';

// The human side (Sandbox only; docs/HUMANS.md). H3: get up out of the rig and walk in your own body, the Lullaby Rest
// corridor, the note, the Glasshouse and its Livers, activities that undo drift. H4: the corridor neighbours and its
// rare moments, the Rest Clinic, the Boiler Room, human dialogue portraits, the "Pell stands up" arc. Story builds none.
export const HUMAN_PLACES = new Set(['hall', 'garden', 'clinic', 'gym']);
const humanMod = () => import('../actors/human.js');
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _sph = new THREE.Sphere(), _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (d) => Math.round(d * 100);
const first = (id) => HUMANS[id].name.split(' ')[0];
const debugQ = (k) => { try { return new URLSearchParams(location.search).get(k); } catch { return null; } };

// a human as the player controller's actor: walk/run/idle from the stick, clip overrides for activity beats
function actorFor(h) {
  let cur = '', lock = false;
  return {
    root: h.object, height: 1.7, radius: 0.28, runSpeed: 3.2, sockets: {}, isHuman: true,
    setMove(k, v) {
      if (lock) return;
      const want = v > 2.05 ? 'run' : v > 0.12 ? 'walk' : 'idle';
      if (want !== cur) { cur = want; h.play(want); }
      h.anim.speed = want === 'walk' ? clampN(v / 1.3, 0.55, 1.6) : want === 'run' ? clampN(v / 3.3, 0.7, 1.25) : 1;
    },
    beat(clip, speed = 1) { lock = true; cur = ''; h.anim.speed = speed; h.play(clip); },
    free() { lock = false; cur = ''; h.anim.speed = 1; },
    update(dt) { h.update(dt); },
    play() {}, setAim() {}, hitFlash() {}, setAlert() {}, dispose() {},
  };
}

// lie a human on a bed {y, head:{x,z}, yaw}: head on the pillow end, body along the bed
export function layHuman(h, bed) {
  const o = h.object;
  o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true);
  const hd = h.bones.head.getWorldPosition(_a), ft = h.bones.foot_l.getWorldPosition(_b).add(h.bones.foot_r.getWorldPosition(_c)).multiplyScalar(0.5);
  o.rotation.y = Math.PI - Math.atan2(hd.x - ft.x, hd.z - ft.z) + (bed.yaw || 0);
  o.updateMatrixWorld(true);
  h.bones.head.getWorldPosition(_a);
  o.position.set(bed.head.x - _a.x, bed.y, bed.head.z - _a.z);
}

// a generated Lock-in (H1 generator, seeded) with the preset's overrides; deterministic
const genCache = new Map();
async function lookOf(id, m) {
  const H = HUMANS[id];
  if (H.look) return H.look;
  if (genCache.has(id)) return genCache.get(id);
  const man = await m.loadManifest(), g = H.gen;
  let st = null;
  for (let k = 0; k < 12; k++) { st = m.randomState(man, m.blankState(man), g.seed + k * 101, 'lockin'); if (g.female == null || (st.body.gender < 0) === g.female) break; }
  for (const [k, v] of Object.entries(g.over || {})) st[k] = typeof v === 'object' ? { ...st[k], ...v } : v;
  genCache.set(id, st);
  return st;
}

export function createHumanSide(G, { world, ui, audio, player, overlay, rig }) {
  const sim = G.sim;
  const here = () => world.district?.id;
  const subs = [];
  const face = createFaceCam(world);
  let form = null, busy = false, gen = 0, npcs = [], noteMesh = null, look = null, moment = null, momentT = 0, beatFx = null, frameNo = 0;

  // ---------- phone safety: fewer animated humans and half-rate posing on weak or very dense screens ----------
  const budget = () => {
    const t = world.tier, dpr = (typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
    if (t.name === 'low' || debugQ('npccap') === 'low') return { cap: 3, half: true };
    if (t.isMobile || dpr >= 2.5) return { cap: 4, half: true };
    return { cap: 6, half: false };
  };

  // ---------- fade (same veil look as the venues) ----------
  let veil = null;
  async function fade(fn, ms = 340) {
    if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:25;background:#04030a;opacity:0;pointer-events:none;transition:opacity .32s ease'; document.body.append(veil); }
    veil.style.transition = `opacity ${ms / 1000}s ease`;
    veil.style.opacity = '1';
    await wait(ms);
    try { await fn(); } catch (e) { console.warn('human fade', e); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    veil.style.opacity = '0';
    await wait(ms - 40);
  }

  const speedMult = () => (2.6 / 4.6) * (1 - 0.45 * (sim.bodyState()?.drift || 0));
  const fullLook = () => driftLook(sim.bodyState().look, sim.bodyState().drift);
  const homeBed = () => world.ctx?.homeBed;
  const hs = () => sim.humanState();

  // ---------- camera: a human is ~0.4 m shorter than a frame; pull in and look lower ----------
  function frameCam(id) {
    if (!form) return;
    if (id === 'hall') { const L = HALL_LAYOUT; Object.assign(rig, { bounds: L.cam, anchor: null, lookLift: -0.15, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: 0, pitchBias: 2, distScale: L.distP } } }); }
    else if (id === 'garden' || id === 'clinic' || id === 'gym') {
      const L = { garden: GARDEN_LAYOUT, clinic: CLINIC_LAYOUT, gym: GYM_LAYOUT }[id];
      Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: -0.25, view: { l: { yaw: 0, pitchBias: L.pitch, distScale: L.dist }, p: { yaw: -0.15, pitchBias: L.pitchP, distScale: L.distP } } });
    } else if (id === 'home' && rig.view) {
      const v = rig.view, s = (o) => ({ ...o, distScale: o.distScale * 0.78, pitchBias: o.pitchBias - 3 });
      Object.assign(rig, { lookLift: 0.05, view: { l: s(v.l), p: s(v.p) } });
    }
  }

  // ---------- get up / lie down ----------
  function canGetUp() { return G.state === 'free' && !busy && !form && here() === 'home' && !G.sandbox?.viewing && !G.sandbox?.preview && !ui.panel.current && !ui.dialogue.open; }
  async function getUp() {
    if (!canGetUp()) return;
    if (!G.body?.loaded) { ui.toast('Your body is still waking up', 'info', { sub: 'Give it a moment', ms: 1800 }); return; }
    busy = true;
    player.setTarget?.(null);
    await fade(async () => {
      const h = G.body.takeHuman();
      const frame = player.actor, pad = world.spawnPoints.pad;
      h.armAdd = null; h.face.open = 1; h.breathe = 0; h.resetTalk?.();
      await h.apply({ ...fullLook() });
      h.play('idle', true);
      frame.root.position.set(pad.x, world.groundAt(pad.x, pad.z), pad.z);
      frame.root.rotation.y = 0;
      frame.setMove?.(0, 0); frame.play?.('idle', { loop: true }); frame.update?.(0.016);
      form = { h, frame, actor: actorFor(h) };
      world.scene.add(h.object);
      player.setActor(form.actor);
      const b = homeBed(), p = G.nav?.nearest?.(b.x - 1.15, b.z + 0.1) || { x: b.x - 1.15, z: b.z + 0.1 };
      player.teleport(p.x, p.z, -Math.PI / 2);
      ui.root?.classList.add('hf-humanside');
      relabelHome();
      frameCam('home');
      rig.target.copy(player.pos); rig.snap();
    });
    busy = false;
    audio.sfx('power_down', { vol: 0.3 });
    const st = sim.bodyState();
    ui.toast('On your own feet', 'good', { sub: `Body: ${st.label} · the stick walks you · the bed links you back up`, ms: 3600 });
    G.log?.push('human: get up');
  }
  async function lieDown({ quiet = false } = {}) {
    if (!form || busy || here() !== 'home') return;
    busy = true;
    await fade(async () => {
      const { frame, h } = form;
      world.scene.remove(h.object);
      if (!frame.root.parent) world.scene.add(frame.root);
      player.setActor(frame);
      const pad = world.spawnPoints.pad, q = G.nav?.nearest?.(pad.x, pad.z + 1.2) || pad;
      player.teleport(q.x, q.z, Math.PI);
      form = null;
      ui.root?.classList.remove('hf-humanside');
      await G.body.returnHuman();
      relabelHome();
      G.sandbox?.reframe?.();
      rig.target.copy(player.pos); rig.snap();
    });
    busy = false;
    if (!quiet) ui.toast('Linked back in', 'info', { sub: 'Your body is back in the rig', ms: 2200 });
    G.log?.push('human: lie down');
  }

  // ---------- the room while you're up: relabel the bed, a stretch spot, the note ----------
  function relabelHome() {
    if (here() !== 'home') return;
    const I = world.interactables, b = homeBed();
    if (!b) return;
    let g = I.find((i) => i.id === 'getup');
    if (!g) { g = { id: 'getup', label: '', x: b.x - 1.1, z: b.z - 0.65, r: 0.85 }; I.push(g); }
    g.label = form ? 'Lie down · link up' : 'Get up · in your own body';
    const bed = I.find((i) => i.id === 'bed'); if (bed) bed.label = form ? 'Lie down · link up' : 'Sleep till morning';
    const door = I.find((i) => i.id === 'door'); if (door) door.label = form ? 'Out to the corridor' : 'Head out';
    const s = I.findIndex((i) => i.id === 'h_stretch');
    if (form && s < 0) I.push({ id: 'h_stretch', label: 'A long stretch · 15 min', x: 0.2, z: 0.4, r: 0.8 });
    if (!form && s >= 0) I.splice(s, 1);
  }
  function placeNote() {
    noteMesh?.removeFromParent(); noteMesh = null;
    const st = hs();
    if (!st?.note || st.read || here() !== 'home') return;
    const d = world.interactables.find((i) => i.id === 'door');
    if (!d) return;
    const x = d.x - 0.6, z = d.z - 0.9;
    noteMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.15), new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.9, emissive: 0x3a3020, emissiveIntensity: 0.4 }));
    noteMesh.rotation.set(-Math.PI / 2, 0, 0.4); noteMesh.position.set(x, 0.012, z);
    world.ctx.scene.add(noteMesh);
    world.interactables.push({ id: 'h_note', label: 'A note under the door', x, z, r: 0.75 });
  }
  async function readNote() {
    const [, ...lines] = NOTE_TEXT;
    await ui.dialogue.show({ speaker: 'A note', role: NOTE_TEXT[0], portrait: { img: face.note(), hue: 38 }, text: lines.join(' ') });
    sim.humanRead(); sim.save();
    noteMesh?.removeFromParent(); noteMesh = null;
    const i = world.interactables.findIndex((x) => x.id === 'h_note'); if (i >= 0) world.interactables.splice(i, 1);
    ui.toast('The roof', 'story', { sub: form ? 'Out of the door, to the end of the corridor' : 'Get up from the bed to go on foot · frames can\'t go there', ms: 4200 });
  }

  // ---------- NPC humans ----------
  const LOCKIN_GRADE = new THREE.Color(0.8, 0.94, 1.14), LIVER_GRADE = new THREE.Color(0.8, 0.93, 1.05);
  async function spawnHuman(id, { clip = 'idle', x, z, yaw = 0, lie = null, awake = false }) {
    const m = await humanMod(), my = gen, H = HUMANS[id];
    const st = await lookOf(id, m);
    if (my !== gen) return null;
    const h = await m.createHuman({ props: false, shadows: false, a2c: world.tier.msaa > 0, fx: { pores: 0, eyes: 1, sheen: 0 }, breathe: lie ? 1 : 0, skinGrade: H.kind === 'lockin' ? LOCKIN_GRADE : LIVER_GRADE });
    if (my !== gen) { h.dispose({ textures: false }); return null; }
    await h.apply(st);
    if (my !== gen) { h.dispose({ textures: false }); return null; }
    h.play(clip, true);
    h.anim.t = Math.random() * 4;
    if (lie) { h.face.open = awake ? 1 : 0; h.armAdd = { z: 0.12, x: 0.2 }; h.update(0); h.update(0.016); layHuman(h, lie); }
    else { h.object.position.set(x, 0, z); h.object.rotation.y = yaw; }
    world.scene.add(h.object);
    return h;
  }
  function clearNpcs() {
    gen++;
    for (const n of npcs) n.h?.dispose({ textures: false });
    npcs = [];
    beatFx?.dispose?.(); beatFx = null;
    moment = null;
  }
  const npc = (id) => npcs.find((n) => n.id === id);
  function talkSpot(c, s) {
    const ix = s.x + Math.sin(s.yaw) * 0.9, iz = s.z + Math.cos(s.yaw) * 0.9;
    world.interactables.push({ id: 'hn_' + c.id, label: `${first(c.id)} · ${HUMANS[c.id].role.toLowerCase()}`, x: ix, z: iz, r: 1.0, human: c.id });
  }
  async function placeCast(list, spots, { cap = budget().cap, lieOn = null } = {}) {
    const my = gen;
    for (const c of list) {
      if (cap-- <= 0) break;
      const s = spots[c.spot];
      const n = { id: c.id, clip: c.clip, spot: s, h: null, x: s?.x, z: s?.z, lie: c.lie, bar: c.bar };
      npcs.push(n);
      if (c.lie) n.h = await spawnHuman(c.id, { clip: 'lie_idle', lie: lieOn });
      else n.h = await spawnHuman(c.id, { clip: c.clip, x: s.x, z: s.z, yaw: s.yaw });
      if (my !== gen || !n.h) return;
      if (c.bar) n.barMesh = barbell(n.h);
      if (c.lie) { n.x = lieOn.x; n.z = lieOn.z + 0.6; world.interactables.push({ id: 'hn_' + c.id, label: `${first(c.id)} · ${HUMANS[c.id].role.toLowerCase()}`, x: lieOn.x, z: lieOn.z + 0.95, r: 0.9, human: c.id }); }
      else talkSpot(c, s);
    }
  }
  async function gardenCast() {
    const evening = eveningAt(sim.sandboxClock().minute);
    const list = GARDEN_CAST.filter((c) => evening || c.always);
    await placeCast(list, GARDEN_SPOTS, { cap: Math.min(5, budget().cap) });
    if (hs()?.arc >= ARC_END && evening && sim.sandboxClock().day % 3 === 0) ui.toast('Mari\'s coat is back on its hook', 'info', { sub: 'She says someone in 2209 sent it up. Folded.', ms: 3200 });
  }
  async function hallCast() {
    const beds = world.ctx?.podBeds;
    if (!beds) return;
    const my = gen, cap = budget().cap;
    for (const c of HALL_CAST.slice(0, cap - 1)) {
      const n = { id: c.id, pod: c.pod, h: null, awake: c.awake, twitch: c.twitch ? { t: 4 + Math.random() * 6, k: 0 } : null, lying: true };
      npcs.push(n);
      n.h = await spawnHuman(c.id, { clip: 'lie_idle', lie: beds[c.pod], awake: c.awake });
      if (my !== gen) return;
      if (n.h && c.awake) n.h.anim.speed = 0.6;
    }
    if (hs()?.arc >= ARC_END) coatOnBed();
    const f = debugQ('hallmoment');
    momentT = f ? 1.2 : 6 + Math.random() * 14;
  }
  async function clinicCast() { await placeCast(CLINIC_CAST, CLINIC_SPOTS, { lieOn: world.ctx.clinicBed }); }
  async function gymCast() { await placeCast(GYM_CAST, GYM_SPOTS); }

  // a barbell held between the hands (Tam's lifts, yours)
  function barbell(h) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.6, roughness: 0.4 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 8), m); bar.rotation.z = Math.PI / 2; g.add(bar);
    const pm = new THREE.MeshStandardMaterial({ color: 0xa8241a, roughness: 0.8 });
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16), pm); p.rotation.z = Math.PI / 2; p.position.x = sx * 0.62; g.add(p); }
    world.scene.add(g);
    const lh = h.bones.hand_l, rh = h.bones.hand_r;
    const upd = () => {
      lh.getWorldPosition(_a); rh.getWorldPosition(_b);
      g.position.addVectors(_a, _b).multiplyScalar(0.5);
      _c.subVectors(_a, _b).normalize();
      g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), _c);
    };
    return { g, upd, dispose() { g.removeFromParent(); bar.geometry.dispose(); m.dispose(); pm.dispose(); for (const c of g.children) c.geometry.dispose(); } };
  }

  // ---------- talk: tiers by tie, then the arc beat or a pointer to a new place ----------
  const por = (id, h, o) => { const img = h && face.shoot(id, h, o); return img ? { img, hue: HUMANS[id]?.hue } : { kind: 'unknown', hue: HUMANS[id]?.hue ?? 200 }; };
  async function say(id, h, lines, o = {}) {
    const H = HUMANS[id], p = por(o.key || id, h, { cold: H.kind === 'lockin' || id === 'sena', lying: !!o.lying });
    for (const text of lines) {
      if (h) { h.anim.talk = true; h.anim.text = text; h.resetTalk(); }
      await ui.dialogue.show({ speaker: H.name, role: o.role || H.role, portrait: p, text });
    }
    if (h) h.anim.talk = false;
  }
  async function talk(id) {
    const n = npc(id), H = HUMANS[id];
    if (!H || busy) return;
    busy = true;
    const r = sim.humanTalk(id), lines = tierLine(id, r.tier) || [];
    const h = n?.h, still = /sit|lie|run|hands_up/.test(n?.clip || '') || n?.lie;
    if (h && !still) { h.object.rotation.y = Math.atan2(player.pos.x - h.object.position.x, player.pos.z - h.object.position.z); h.play('talk' + (1 + (id.length % 3))); }
    player.faceYaw?.(Math.atan2((n?.x ?? player.pos.x) - player.pos.x, (n?.z ?? player.pos.z) - player.pos.z), 0.4);
    if (n?.lie && h) h.face.open = 1;
    await say(id, h, lines, { lying: !!n?.lie, key: id + (n?.lie ? ':up' : '') });
    const st = hs();
    // the arc (Mari's coat, Sena off the record)
    if (ARC_LINES[st.arc + 1]?.who === id && sim.humanArc(id)) {
      await say(id, h, ARC_LINES[st.arc + 1].lines, { lying: !!n?.lie, key: id + (n?.lie ? ':up' : '') });
      ui.toast(id === 'mari' ? 'Mari\'s spare coat' : 'Off the record', 'story', { sub: id === 'mari' ? 'For pod 2209. Leave it on the bed.' : 'Pell\'s legs can still take him', ms: 3200 });
    }
    // the Livers point at the new places, once each
    const hint = HINTS[id];
    if (hint) {
      const key = 'hint_' + id, seen = (sim.state.sandbox.human.hinted ??= {});
      const due = hint.when === 'clinic' ? !st.clinic && r.tie >= 2 : hint.when === 'gym' && sim.humanGym() === 'new';
      if (due && !seen[key]) {
        seen[key] = 1;
        await say(id, h, hint.lines, { key: id });
        if (hint.when === 'gym') ui.toast('The Boiler Room', 'story', { sub: `Back stairs, by Bram's grill · ${hoursText('gym')}`, ms: 3800 });
        else ui.toast('The Rest Clinic', 'story', { sub: `The lift at the west end of the corridor · ${hoursText('clinic')}`, ms: 3800 });
      }
    }
    if (n?.lie && h && !n.awake) h.face.open = 0;
    if (h && !still) { h.play(n.clip); h.object.rotation.y = n.spot?.yaw ?? h.object.rotation.y; }
    if (r.raised && r.tie > 1) ui.toast(`${first(id)} · tie ${r.tie}/5`, 'good', { sub: 'Come back another day to hear more', ms: 2200 });
    sim.save();
    busy = false;
  }

  // ---------- the corridor: looking into a pod (camera lerps into the doorway) ----------
  function camInto(pod) {
    const b = world.ctx.podBeds[pod], c = world.camera, cell = CELLS[pod];
    const from = { pos: c.position.clone(), look: c.position.clone().addScaledVector(c.getWorldDirection(new THREE.Vector3()), 6), fov: c.fov };
    const dx = cell.door ? (cell.door[0] + cell.door[1]) / 2 : (cell.win[0] + cell.win[1]) / 2;
    const to = { pos: new THREE.Vector3(dx + 0.4, 1.75, -0.15), look: new THREE.Vector3(b.x - (c.aspect < 1 ? 0.8 : 0.35), 0.7, b.z), fov: c.aspect < 1 ? 66 : 54 };
    look = { u: 0, dir: 1, from, to, cur: { pos: from.pos.clone(), look: from.look.clone(), fov: from.fov } };
    rig.fixed = look.cur;
    if (player.actor?.root) player.actor.root.visible = false;
    ui.root?.classList.add('hf-looking');
  }
  async function camOut() { if (look) look.dir = -1; await wait(900); }
  async function podLook(pod) {
    const n = npcs.find((x) => x.pod === pod);
    if (!n?.h || busy || moment?.kind === 'stand') return;
    busy = true;
    camInto(pod);
    await wait(950);
    try {
      if (pod === 2209) await pell(n);
      else if (pod === 2211) {
        const i = await ui.dialogue.show({ speaker: 'Pod 2211', role: 'Ottilie Marsh · linked 1,290 days', portrait: por('ottilie', n.h, { cold: true, lying: true }), text: 'The door is ajar. A young woman in a lilac shift, eyes open, watching the ceiling as if it were a screen. A feed jingle loops, very quietly.', choices: ['Say hello', 'Leave her be'] });
        if (i === 0) { const r = sim.humanTalk('ottilie'); await say('ottilie', n.h, tierLine('ottilie', r.tier), { lying: true }); }
      } else if (pod === 2213) {
        const i = await ui.dialogue.show({ speaker: 'Pod 2213', role: 'Tobin Rusk · linked 77 days', portrait: { kind: 'unknown', hue: 200 }, text: 'A "wellness window", frosted so staff can check without coming in. A shape in a singlet on the rig bed. Now and then a hand jerks, like a dream of catching something.', choices: ['Tap on the glass', 'Walk on'] });
        if (i === 0) { n.twitch && (n.twitch.t = 0.1); const r = sim.humanTalk('tobin'); await say('tobin', null, tierLine('tobin', r.tier), {}); }
      }
    } finally { sim.save(); await camOut(); busy = false; }
  }
  async function pell(n) {
    sim.humanNeighbour();
    const st = hs(), H = HUMANS.pell, h = n.h;
    const coat = st.arc === 3;
    const i = await ui.dialogue.show({ speaker: 'Pod 2209', role: 'Pell Varga · linked 412 days', portrait: por('pell', h, { cold: true, lying: true }), text: coat ? 'Pell, in his gown, under the rig light. You have Mari\'s coat over your arm.' : 'A man in a ward gown, thin as the sheet. The rig hums. His chest rises, slowly. On the screen his frame is somewhere bright.', choices: coat ? ['Leave the coat on his bed', 'Not today'] : ['Knock and say hello', 'Let him sleep'] });
    if (i !== 0) return;
    h.face.open = 1; h.update(0);
    if (coat) { await standUp(n); return; }
    const k = st.neighbour, lines = st.arc >= ARC_END ? PELL_AFTER[Math.min(PELL_AFTER.length - 1, (k - 1) % 2)] : H.lines[Math.min(H.lines.length - 1, k - 1)] || H.lines[0];
    await say('pell', h, lines, { lying: true, key: 'pell:up' });
    if (sim.humanArc('pell')) await say('pell', h, ARC_LINES[1].lines, { lying: true, key: 'pell:up' });
    h.face.open = 0;
  }
  // the arc's last beat: the coat, a fade, Pell standing in his own doorway for a minute
  async function standUp(n) {
    const h = n.h, A = ARC_LINES[4];
    await say('pell', h, A.lines, { lying: true, key: 'pell:up' });
    sim.humanArc('pell');
    moment = { kind: 'stand' };
    const d = CELLS[2209].door, x = (d[0] + d[1]) / 2;
    await fade(async () => {
      if (look) { look.u = 0; look.dir = -1; lookStep(1); }
      h.breathe = 0; h.armAdd = null; h.face.open = 1;
      h.object.position.set(x, 0, -HZ_HALL + 0.15); h.object.rotation.set(0, 0, 0);
      h.play('idle', true); h.anim.speed = 0.5; h.update(0); h.update(0.016);
      await h.apply({ ...HUMANS.pell.look, outer: { id: 'outer_coat', tint: '#1b8f8a' } });
      h.update(0.016);
      const q = G.nav?.nearest?.(x + 1.1, 0.35) || { x: x + 1.1, z: 0.35 };
      player.teleport(q.x, q.z, -Math.PI / 2 - 0.5);
      if (player.actor?.root) player.actor.root.visible = true;
      rig.target.copy(player.pos); rig.snap();
    }, 600);
    await wait(1800);
    h.object.rotation.y = Math.PI / 2;
    await wait(1400);
    await say('pell', h, A.after, { key: 'pell:standing' });
    h.object.rotation.y = -0.3;
    await wait(900);
    ui.sting?.('Pod 2209', 'Pell stood up', 'story', 3600);
    await wait(1600);
    await fade(async () => { h.armAdd = { z: 0.12, x: 0.2 }; h.breathe = 1; h.play('lie_idle', true); h.anim.speed = 1; h.face.open = 0; h.update(0); h.update(0.016); layHuman(h, world.ctx.podBeds[2209]); coatOnBed(); }, 600);
    moment = null;
    sim.save();
    G.log?.push('human arc: Pell stood up');
  }
  const HZ_HALL = 1.35;
  function coatOnBed() {
    const b = world.ctx?.podBeds?.[2209];
    if (!b || world.ctx.coatMesh) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.7), new THREE.MeshStandardMaterial({ color: 0x1b8f8a, roughness: 0.9 }));
    m.position.set(b.x + 0.85, b.y + 0.1, b.z); m.rotation.y = 0.2; world.ctx.scene.add(m); world.ctx.coatMesh = m;
    world.ctx.disposers?.push(() => { m.geometry.dispose(); m.material.dispose(); });
  }
  function lookStep(dt) {
    if (!look) return;
    look.u = clampN(look.u + look.dir * dt / 0.85, 0, 1);
    const e = look.u * look.u * (3 - 2 * look.u), c = look.cur;
    c.pos.lerpVectors(look.from.pos, look.to.pos, e); c.look.lerpVectors(look.from.look, look.to.look, e); c.fov = look.from.fov + (look.to.fov - look.from.fov) * e;
    if (look.dir < 0 && look.u <= 0) { if (rig.fixed === c) rig.fixed = null; look = null; ui.root?.classList.remove('hf-looking'); if (player.actor?.root) player.actor.root.visible = true; }
  }

  // ---------- rare corridor moments: a neighbour shuffles to the washroom, a drone drops nutrient packs ----------
  async function startMoment(kind) {
    if (moment || here() !== 'hall') return;
    const my = gen;
    if (kind === 'shuffle') {
      moment = { kind, t: 0, h: null };
      const L = HALL_LAYOUT;
      const h = await spawnHuman('edda', { clip: 'walk', x: L.d2215.x, z: L.d2215.z, yaw: -Math.PI / 2 });
      if (my !== gen || !h) { moment = null; return; }
      h.anim.speed = 0.55;
      moment.h = h; moment.x = L.d2215.x; moment.z = -0.55; moment.to = L.wash.x;
      h.object.position.set(moment.x, 0, moment.z);
      npcs.push({ id: 'edda', h, x: moment.x, z: moment.z, clip: 'walk', walker: true });
      world.interactables.push({ id: 'hn_edda', label: 'Edda · in a ward gown', x: moment.x, z: moment.z, r: 1.0, human: 'edda', follow: true });
    } else {
      const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 0.4, roughness: 0.4 }), lm = new THREE.MeshBasicMaterial({ color: 0x7fe8ff });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.32), m); g.add(body);
      for (const [x, z] of [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.2], [0.26, 0.2]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 12), lm); r.position.set(x, 0.07, z); g.add(r); }
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.7 })); pack.position.y = -0.14; g.add(pack);
      g.position.set(8.4, 2.25, -0.4); world.scene.add(g);
      const stops = [6.75, 4.4, 1.36, -2.35];
      moment = { kind, t: 0, g, x: 8.4, stops, si: 0, hold: 0, packs: [], dispose() { g.removeFromParent(); body.geometry.dispose(); m.dispose(); lm.dispose(); pack.geometry.dispose(); pack.material.dispose(); for (const p of moment?.packs || []) p.removeFromParent(); }, pack };
      audio.sfx?.('flyby', { vol: 0.12 });
    }
    G.log?.push('hall moment ' + kind);
  }
  function momentStep(dt) {
    if (here() !== 'hall') return;
    if (!moment) {
      if (busy || look || !npcs.length) return;
      if ((momentT -= dt) > 0) return;
      const f = debugQ('hallmoment');
      momentT = 40 + Math.random() * 50;
      if (f || Math.random() < 0.55) startMoment(f || (Math.random() < 0.5 ? 'drone' : 'shuffle'));
      return;
    }
    if (moment.kind === 'shuffle' && moment.h) {
      const h = moment.h;
      moment.t += dt;
      const sway = Math.sin(moment.t * 1.3) * 0.002;
      moment.x -= dt * 0.55;
      h.object.position.set(moment.x, 0, moment.z + sway);
      const it = world.interactables.find((i) => i.id === 'hn_edda'); if (it) it.x = moment.x;
      const n = npcs.find((x) => x.id === 'edda'); if (n) n.x = moment.x;
      if (moment.x <= moment.to + 0.2 && !moment.gone) {
        moment.gone = true;
        h.object.rotation.y = Math.PI;
        setTimeout(() => {
          if (moment?.h !== h) return;
          audio.sfx?.('door', { vol: 0.25 });
          const k = npcs.findIndex((x) => x.h === h); if (k >= 0) npcs.splice(k, 1);
          const j = world.interactables.findIndex((i) => i.id === 'hn_edda'); if (j >= 0) world.interactables.splice(j, 1);
          h.dispose({ textures: false }); moment = null;
        }, 1200);
      }
    } else if (moment.kind === 'drone') {
      const M = moment, g = M.g;
      M.t += dt;
      g.position.y = 2.25 + Math.sin(M.t * 3) * 0.03;
      if (M.hold > 0) {
        M.hold -= dt;
        if (M.hold < 0.8 && !M.dropped) { M.dropped = true; const p = M.pack.clone(); p.position.set(g.position.x, 0.08, -HZ_HALL + 0.35); world.scene.add(p); M.packs.push(p); M.pack.visible = false; }
        if (M.hold <= 0) { M.si++; M.dropped = false; M.pack.visible = true; }
      } else {
        const tx = M.si < M.stops.length ? M.stops[M.si] : -9.5;
        M.x += Math.sign(tx - M.x) * Math.min(Math.abs(tx - M.x), dt * 1.6);
        g.position.x = M.x;
        if (Math.abs(tx - M.x) < 0.01) { if (M.si < M.stops.length && Math.random() < 0.85) M.hold = 1.6; else if (M.si < M.stops.length) M.si++; else { g.removeFromParent(); M.done = true; moment = null; } }
      }
    }
  }

  // ---------- activities (short animated beats; game time; drift down) ----------
  const BEAT = {
    meal: ['sit_down', 5.0, 'stand_up'], dance: ['dance1', 5.0, null], garden: ['talk1', 4.2, null], stretch: ['hands_up', 3.6, null],
    physio: ['walk', 5.2, null], treadmill: ['run', 5.0, null], lift: ['hands_up', 4.6, null], scan: ['hands_up', 4.2, null],
  };
  const SPOT = (kind) => ({ garden: GARDEN_SPOTS, clinic: { physio: CLINIC_SPOTS.physio, scan: CLINIC_SPOTS.scan }, gym: { treadmill: GYM_SPOTS.treadmill, lift: GYM_SPOTS.lift } }[here()]?.[kind]);
  // walk to the spot on foot; a short fade only if the path is blocked
  async function walkTo(s) {
    const near = () => Math.hypot(player.pos.x - s.x, player.pos.z - s.z) < 0.35;
    if (!near()) {
      const pts = G.nav?.route?.(player.pos, { x: s.x, z: s.z }) || [{ x: s.x, z: s.z }];
      player.setPath(pts, { stopAt: 0.15 });
      const t0 = performance.now();
      while (!near() && performance.now() - t0 < 6000 && (player.moveTarget || player.moving)) await wait(80);
      player.setTarget(null);
      if (!near()) await fade(async () => player.teleport(s.x, s.z, s.yaw), 220);
    }
    player.teleport(s.x, s.z, s.yaw);
  }
  const SUB = {
    meal: 'Bram\'s peppers, flatbread, something green from the beds', dance: 'June counts you in. Badly.', garden: 'Mari shows you which ones are weeds',
    stretch: 'Arms up. Everything creaks, then loosens.', physio: 'One bar each side. Heel, toe. Sena counts without looking up.',
    treadmill: 'Rosa matches your pace, then laps you on the spot', lift: 'Tam spots you and laughs at the face you make',
  };
  async function act(kind) {
    if (!form || busy) return;
    const a = ACTIVITIES[kind];
    if (!a || (a.where && a.where !== 'any' && a.where !== here())) return;
    busy = true;
    player.setTarget?.(null);
    const spot = SPOT(kind);
    if (spot) await walkTo(spot);
    player.frozen = true;
    const [clip, secs, after] = BEAT[kind];
    form.actor.beat(clip, kind === 'physio' ? 0.55 : 1);
    const june = kind === 'dance' && npc('june')?.h;
    if (june) june.play('dance3');
    if (kind === 'treadmill' && world.ctx.belts) { world.ctx.belts.you.on = 1; }
    if (kind === 'lift') beatFx = barbell(form.h);
    if (kind === 'physio') beatFx = { walk: { x0: CLINIC_SPOTS.bars.x0, x1: CLINIC_SPOTS.bars.x1, z: CLINIC_SPOTS.bars.z, t: 0, dur: secs } };
    ui.toast(a.label, 'info', { sub: SUB[kind], ms: secs * 1000 - 400 });
    await wait(secs * 1000);
    const before = sim.bodyState().drift, r = sim.humanAct(kind);
    if (june) june.play('dance2');
    if (world.ctx.belts?.you) world.ctx.belts.you.on = 0;
    beatFx?.dispose?.(); beatFx = null;
    if (after) { form.actor.beat(after); await wait(1600); }
    form.actor.free();
    player.frozen = false;
    busy = false;
    if (!r.ok) return;
    await form.h.apply({ ...fullLook() });
    audio.sfx('pickup', { vol: 0.45 });
    ui.toast(`${a.label} · ${r.min} min`, 'good', { sub: `${r.clock.hhmm} · body ${driftLabel(before)} ${pct(before)}% → ${r.label} ${pct(r.drift)}%${r.cut < a.cut ? ' · less than the first time today' : ''}`, ms: 4200 });
    sim.save();
    G.log?.push(`human act ${kind} ${pct(before)}->${pct(r.drift)}`);
  }

  // the clinic's scan: stand in the ring; an honest readout card
  async function scan() {
    if (!form || busy) return;
    busy = true;
    player.setTarget?.(null);
    await walkTo(CLINIC_SPOTS.scan);
    player.frozen = true;
    form.actor.beat('hands_up');
    const sc = world.ctx.scanner; if (sc) { sc.on = 1; sc.t = 0; }
    audio.sfx?.('scan', { vol: 0.35 });
    await wait(4200);
    if (sc) sc.on = 0;
    form.actor.free(); player.frozen = false;
    const r = sim.humanScan();
    busy = false;
    if (!r) return;
    const R = r.report, prev = R.prev ? ` · last scan day ${R.prev.day}: ${pct(R.prev.drift)}%` : '';
    const bar = (v) => '▮'.repeat(Math.round(v / 10)) + '▯'.repeat(10 - Math.round(v / 10));
    const sena = npc('sena');
    await ui.dialogue.show({ speaker: 'Body scan', role: `Quietlight Human Factors · ${r.clock.hhmm}`, portrait: por('sena', sena?.h, { cold: true }),
      text: `Drift ${pct(R.drift)}% (${r.label})${prev}.  Muscle ${bar(R.muscle)} ${R.muscle}  ·  Bone ${bar(R.bone)} ${R.bone}  ·  Colour ${bar(R.colour)} ${R.colour}.  ${R.drift >= 0.55 ? 'Reads as a Lock-in body.' : `Fully linked, this body reads "wasting" in ${R.toWasting} day${R.toWasting === 1 ? '' : 's'}.`}  Copy filed with Quietlight.` });
    sim.save();
    G.log?.push(`human scan ${pct(R.drift)}`);
  }

  // ---------- doors on foot ----------
  async function go(id, spawn, pos) {
    if (busy) return;
    busy = true;
    const ok = await G.districts.travel(id, { via: 'fade', spawn, quiet: true });
    if (ok && pos) { const q = G.nav?.nearest?.(pos.x, pos.z) || pos; player.teleport(q.x, q.z, pos.yaw ?? player.yaw); rig.target.copy(player.pos); rig.snap(); }
    busy = false;
    return ok;
  }
  async function roof() {
    if (!hs().read) { ui.toast('Maintenance · staff only', 'info', { sub: 'Locked. Somebody has oiled the hinges, though.', ms: 2400 }); audio.sfx('ui_deny'); return; }
    if (!await go('garden', 'door', { x: GARDEN_LAYOUT.spawn.x, z: GARDEN_LAYOUT.spawn.z, yaw: Math.PI / 2 })) return;
    const n = sim.humanFound();
    if (n === 1) ui.sting?.('The Glasshouse', 'Found: a Liver meet-up on the roof', 'story', 3800);
    else ui.toast('The Glasshouse', 'info', { sub: eveningAt(sim.sandboxClock().minute) ? 'Everyone\'s up tonight' : 'Quiet by day · the crowd comes up after 17:00', ms: 2600 });
    sim.save();
  }
  async function lift() {
    if (!openAt('clinic', sim.sandboxClock().minute)) { ui.toast('Rest Clinic · closed', 'info', { sub: `Open ${hoursText('clinic')}. The lift says "Have a restful night!"`, ms: 2600 }); audio.sfx('ui_deny'); return; }
    if (!await go('clinic', 'door', { x: CLINIC_LAYOUT.spawn.x, z: CLINIC_LAYOUT.spawn.z, yaw: Math.PI / 2 })) return;
    const st = sim.state.sandbox.human;
    if (!st.clinic) ui.sting?.('The Rest Clinic', 'Where Quietlight measures the Lock-ins', 'story', 3800);
    st.clinic = (st.clinic || 0) + 1;
    sim.save();
  }
  async function stairs() {
    const g = sim.humanGym();
    if (!g) { ui.toast('Back stairs', 'info', { sub: 'A padlock with a smiley face drawn on it. Somebody up here has the key.', ms: 2600 }); audio.sfx('ui_deny'); return; }
    if (!openAt('gym', sim.sandboxClock().minute)) { ui.toast('The Boiler Room · nobody down there', 'info', { sub: `Ivo opens up ${hoursText('gym')}`, ms: 2800 }); audio.sfx('ui_deny'); return; }
    if (!await go('gym', 'door', { x: GYM_LAYOUT.spawn.x, z: GYM_LAYOUT.spawn.z, yaw: Math.PI / 2 })) return;
    const st = sim.state.sandbox.human;
    if (!st.gymVisits) ui.sting?.('The Boiler Room', 'Found: the Livers\' gym, under the building', 'story', 3800);
    st.gymVisits = (st.gymVisits || 0) + 1;
    sim.save();
  }

  function interact(n) {
    if (!n) return false;
    const id = n.id, at = here();
    if (id === 'h_note') { readNote(); return true; }
    if (at === 'home') {
      if (id === 'getup') { form ? lieDown() : getUp(); return true; }
      if (!form) return false;
      if (id === 'bed') { lieDown(); return true; }
      if (id === 'door') { go('hall', 'player', { x: HALL_LAYOUT.spawn.x, z: HALL_LAYOUT.spawn.z, yaw: Math.PI / 2 }); return true; }
      if (id === 'warehouse') { ui.toast('Your frame is docked', 'info', { sub: 'Lie down and link up to change frames', ms: 2200 }); return true; }
      if (id === 'h_stretch') { act('stretch'); return true; }
      return false;
    }
    if (n.human) {
      if (n.human === 'edda') { overlay.subtitle('Edda Lom', HUMANS.edda.lines[0][0], 3000); return true; }
      talk(n.human); return true;
    }
    if (at === 'hall') {
      if (id === 'h_home') { go('home', 'door', null).then(() => { const d = world.spawnPoints.door; const q = G.nav?.nearest?.(d.x - 0.6, d.z) || d; player.teleport(q.x, q.z, -Math.PI / 2); rig.target.copy(player.pos); rig.snap(); }); return true; }
      if (id === 'h_pell') { podLook(2209); return true; }
      if (id === 'h_ottilie') { podLook(2211); return true; }
      if (id === 'h_tobin') { podLook(2213); return true; }
      if (id === 'h_notice') { overlay.subtitle('Notice board', 'SLEEP WELL · LINK WELL. Quiet hours: always. Please keep your body in its rig. FREE body check at the Rest Clinic, lift to 1F.', 3800); return true; }
      if (id === 'h_roof') { roof(); return true; }
      if (id === 'h_lift') { lift(); return true; }
      return false;
    }
    if (at === 'garden') {
      if (id === 'g_exit') { go('hall', 'roof', { x: HALL_LAYOUT.roof.x, z: HALL_LAYOUT.roof.z, yaw: -Math.PI / 2 }); return true; }
      if (id === 'g_stairs') { stairs(); return true; }
      const k = { g_meal: 'meal', g_dance: 'dance', g_garden: 'garden', g_stretch: 'stretch' }[id];
      if (k) { act(k); return true; }
    }
    if (at === 'clinic') {
      if (id === 'c_exit') { go('hall', 'lift', { x: HALL_LAYOUT.lift.x + 0.5, z: HALL_LAYOUT.lift.z - 0.3, yaw: Math.PI / 2 }); return true; }
      if (id === 'c_scan') { scan(); return true; }
      if (id === 'c_physio') { act('physio'); return true; }
    }
    if (at === 'gym') {
      if (id === 'y_exit') { go('garden', 'door', { x: GARDEN_LAYOUT.stairs.x - 0.3, z: GARDEN_LAYOUT.stairs.z, yaw: -Math.PI / 2 }); return true; }
      if (id === 'y_treadmill') { act('treadmill'); return true; }
      if (id === 'y_lift') { act('lift'); return true; }
    }
    return false;
  }

  // ---------- district swaps ----------
  const off = world.onDistrict?.((w, id) => {
    clearNpcs();
    if (look) { if (rig.fixed === look.cur) rig.fixed = null; look = null; ui.root?.classList.remove('hf-looking'); }
    noteMesh = null;
    if (form) {
      if (id === 'home') { if (!form.frame.root.parent) world.scene.add(form.frame.root); }
      else form.frame.root.removeFromParent();
    }
    if (id === 'home') {
      if (sim.humanNote()) sim.save();
      relabelHome(); placeNote();
    }
    if (id === 'hall') hallCast();
    if (id === 'garden') gardenCast();
    if (id === 'clinic') clinicCast();
    if (id === 'gym') gymCast();
    frameCam(id);
  });
  if (here() === 'home') { relabelHome(); placeNote(); }

  // off-screen humans skip posing and drawing (and so GPU skinning); on phones the far ones pose every other frame
  function update(dt) {
    lookStep(dt);
    momentStep(dt);
    if (!npcs.length) return;
    frameNo++;
    const cam = world.camera, { half } = budget();
    _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const n of npcs) {
      const h = n.h;
      if (!h) continue;
      _sph.center.copy(h.object.position); _sph.center.y += 0.9; _sph.radius = 1.2;
      const vis = _fr.intersectsSphere(_sph);
      h.object.visible = vis;
      n.acc = (n.acc || 0) + Math.min(dt, 0.05);
      if (!vis) continue;
      if (half && (frameNo + npcs.indexOf(n)) % 2 && _sph.center.distanceTo(cam.position) > 4) continue;
      if (n.twitch) {
        const tw = n.twitch;
        if ((tw.t -= n.acc) <= 0) { tw.k = 0.3; tw.t = 5 + Math.random() * 9; }
        tw.k = Math.max(0, tw.k - n.acc);
        const j = tw.k > 0 ? Math.sin(tw.k * 40) * tw.k : 0;
        h.armAdd = { z: 0.12 + j * 0.5, x: 0.2 + j * 0.3 };
      }
      h.update(Math.min(n.acc, 0.1));
      n.acc = 0;
      n.barMesh?.upd();
    }
    if (beatFx?.upd) beatFx.upd();
    if (beatFx?.walk && form) {
      const w = beatFx.walk; w.t += dt;
      const u = clampN(w.t / w.dur, 0, 1);
      player.pos.x = w.x0 + (w.x1 - w.x0) * u; player.pos.z = w.z; player.yaw = Math.PI / 2;
    }
  }

  return {
    interact, update, getUp, lieDown, act, talk, scan, startMoment,
    get form() { return !!form; }, speedMult, get busy() { return busy; }, get npcs() { return npcs; }, get moment() { return moment; }, face, budget,
    dispose() { off?.(); clearNpcs(); face.dispose(); for (const u of subs) u?.(); },
  };
}
