import * as THREE from 'three';
import { HUMANS, GARDEN_CAST, eveningAt, NOTE_TEXT, tierLine } from '../data/humans.js';
import { ACTIVITIES } from '../sim/humans.js';
import { driftLook, driftLabel } from '../sim/body.js';
import { GARDEN_SPOTS, HALL_LAYOUT, GARDEN_LAYOUT } from '../world/humanplaces.js';

// H3 the human side (Sandbox only; docs/HUMANS.md): get up out of the rig and walk in your own body, the Lullaby Rest
// corridor with Pell asleep next door, the note under your door, and the Glasshouse on the roof with its Livers,
// their talk (ties), and the activities that undo body drift. Story never builds any of this.
export const HUMAN_PLACES = new Set(['hall', 'garden']);
const humanMod = () => import('../actors/human.js');
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pct = (d) => Math.round(d * 100);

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
    beat(clip) { lock = true; cur = ''; h.anim.speed = 1; h.play(clip); },
    free() { lock = false; cur = ''; },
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

export function createHumanSide(G, { world, ui, audio, player, overlay, rig }) {
  const sim = G.sim;
  const here = () => world.district?.id;
  const subs = [];
  let form = null, busy = false, gen = 0, npcs = [], pell = null, noteMesh = null, look = null;

  // ---------- fade (same veil look as the venues) ----------
  let veil = null;
  async function fade(fn) {
    if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:25;background:#04030a;opacity:0;pointer-events:none;transition:opacity .32s ease'; document.body.append(veil); }
    veil.style.opacity = '1';
    await wait(340);
    try { await fn(); } catch (e) { console.warn('human fade', e); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    veil.style.opacity = '0';
    await wait(300);
  }

  const speedMult = () => (2.6 / 4.6) * (1 - 0.45 * (sim.bodyState()?.drift || 0));
  const fullLook = () => driftLook(sim.bodyState().look, sim.bodyState().drift);
  const homeBed = () => world.ctx?.homeBed;

  // ---------- camera: a human is ~0.4 m shorter than a frame; pull in and look lower ----------
  function frameCam(id) {
    if (!form) return;
    if (id === 'hall') { const L = HALL_LAYOUT; Object.assign(rig, { bounds: L.cam, anchor: null, lookLift: -0.15, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: 0, pitchBias: 2, distScale: L.distP } } }); }
    else if (id === 'garden') { const L = GARDEN_LAYOUT; Object.assign(rig, { bounds: L.cam, anchor: L.anchor, lookLift: -0.1, view: { l: { yaw: 0, pitchBias: -12, distScale: L.dist }, p: { yaw: -0.2, pitchBias: 5, distScale: L.distP } } }); }
    else if (id === 'home' && rig.view) {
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
    const hs = sim.humanState();
    if (!hs?.note || hs.read || here() !== 'home') return;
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
    await ui.dialogue.show({ speaker: 'A note', role: NOTE_TEXT[0], portrait: { kind: 'human', seed: 7, hue: 32 }, text: lines.join(' ') });
    sim.humanRead(); sim.save();
    noteMesh?.removeFromParent(); noteMesh = null;
    const i = world.interactables.findIndex((x) => x.id === 'h_note'); if (i >= 0) world.interactables.splice(i, 1);
    ui.toast('The roof', 'story', { sub: form ? 'Out of the door, to the end of the corridor' : 'Get up from the bed to go on foot · frames can\'t go there', ms: 4200 });
  }

  // ---------- NPC humans ----------
  async function spawnHuman(id, { clip = 'idle', x, z, yaw = 0, lie = null }) {
    const m = await humanMod(), my = gen;
    const h = await m.createHuman({ props: false, shadows: false, a2c: world.tier.msaa > 0, fx: { pores: 0, eyes: 1, sheen: 0 }, breathe: lie ? 1 : 0, skinGrade: new THREE.Color(0.8, 0.93, 1.05) });
    if (my !== gen) { h.dispose({ textures: false }); return null; }
    await h.apply(HUMANS[id].look);
    if (my !== gen) { h.dispose({ textures: false }); return null; }
    h.play(clip, true);
    h.anim.t = Math.random() * 4;
    if (lie) { h.face.open = 0; h.update(0); h.update(0.016); layHuman(h, lie); }
    else { h.object.position.set(x, 0, z); h.object.rotation.y = yaw; }
    world.scene.add(h.object);
    return h;
  }
  function clearNpcs() {
    gen++;
    for (const n of npcs) n.h?.dispose({ textures: false });
    npcs = []; pell = null;
  }
  async function gardenCast() {
    const evening = eveningAt(sim.sandboxClock().minute), my = gen;
    let cap = world.tier.name === 'low' ? 3 : 5;
    for (const c of GARDEN_CAST) {
      if (!evening && !c.always) continue;
      if (cap-- <= 0) break;
      const s = GARDEN_SPOTS[c.spot], H = HUMANS[c.id];
      const n = { id: c.id, clip: c.clip, spot: s, h: null, x: s.x, z: s.z };
      npcs.push(n);
      n.h = await spawnHuman(c.id, { clip: c.clip, x: s.x, z: s.z, yaw: s.yaw });
      if (my !== gen || !n.h) return;
      const ix = s.x + Math.sin(s.yaw) * 0.9, iz = s.z + Math.cos(s.yaw) * 0.9;
      world.interactables.push({ id: 'hn_' + c.id, label: `${H.name.split(' ')[0]} · ${H.role.toLowerCase()}`, x: ix, z: iz, r: 1.0, human: c.id });
    }
  }
  async function hallCast() {
    const b = world.ctx?.pellBed;
    if (!b) return;
    pell = { id: 'pell', h: null };
    npcs.push(pell);
    pell.h = await spawnHuman('pell', { clip: 'lie_idle', lie: b });
    if (pell.h) pell.h.armAdd = { z: 0.12, x: 0.2 };
  }

  async function talk(id) {
    const n = npcs.find((x) => x.id === id), H = HUMANS[id];
    if (!H) return;
    const r = sim.humanTalk(id), lines = tierLine(id, r.tier) || [];
    const h = n?.h, sitting = /sit/.test(n?.clip || '');
    if (h && !sitting) { h.object.rotation.y = Math.atan2(player.pos.x - h.object.position.x, player.pos.z - h.object.position.z); h.play('talk' + (1 + (id.length % 3))); }
    player.faceYaw?.(Math.atan2((n?.x ?? player.pos.x) - player.pos.x, (n?.z ?? player.pos.z) - player.pos.z), 0.4);
    for (const text of lines) {
      if (h) { h.anim.talk = true; h.anim.text = text; h.resetTalk(); }
      await ui.dialogue.show({ speaker: H.name, role: H.role, portrait: { kind: 'human', seed: id.length * 17, hue: H.hue }, text });
    }
    if (h) { h.anim.talk = false; if (!sitting) { h.play(n.clip); h.object.rotation.y = n.spot?.yaw ?? h.object.rotation.y; } }
    if (r.raised && r.tie > 1) ui.toast(`${H.name.split(' ')[0]} · tie ${r.tie}/5`, 'good', { sub: 'Come back another day to hear more', ms: 2200 });
    sim.save();
  }

  // ---------- Pell: a look through the sticky door; one or two lines if you wake him ----------
  async function pellLook() {
    if (!pell?.h || busy) return;
    busy = true;
    const b = world.ctx.pellBed, c = world.camera;
    const from = { pos: c.position.clone(), look: c.position.clone().addScaledVector(c.getWorldDirection(new THREE.Vector3()), 6), fov: c.fov };
    const to = { pos: new THREE.Vector3(b.x + 0.75, 1.75, -0.15), look: new THREE.Vector3(b.x - (c.aspect < 1 ? 0.8 : 0.35), 0.7, b.z), fov: c.aspect < 1 ? 66 : 54 };
    look = { u: 0, dir: 1, from, to, cur: { pos: from.pos.clone(), look: from.look.clone(), fov: from.fov } };
    rig.fixed = look.cur;
    if (player.actor?.root) player.actor.root.visible = false;
    ui.root?.classList.add('hf-looking');
    await wait(950);
    sim.humanNeighbour();
    const k = sim.humanState().neighbour, H = HUMANS.pell;
    const i = await ui.dialogue.show({ speaker: 'Pod 2209', role: 'Pell Varga · linked 412 days', portrait: { kind: 'human', seed: 29, hue: 210 }, text: 'A man in a ward gown, thin as the sheet. The rig hums. His chest rises, slowly. On the screen his frame is somewhere bright.', choices: ['Knock and say hello', 'Let him sleep'] });
    if (i === 0) {
      pell.h.face.open = 1;
      const lines = H.lines[Math.min(H.lines.length - 1, Math.floor((k - 1) / 1))] || H.lines[0];
      for (const text of lines) { pell.h.anim.talk = true; pell.h.anim.text = text; pell.h.resetTalk(); await ui.dialogue.show({ speaker: H.name, role: H.role, portrait: { kind: 'human', seed: 29, hue: H.hue }, text }); }
      pell.h.anim.talk = false; pell.h.face.open = 0;
    }
    look.dir = -1;
    sim.save();
    await wait(900);
    busy = false;
  }
  function lookStep(dt) {
    if (!look) return;
    look.u = clampN(look.u + look.dir * dt / 0.85, 0, 1);
    const e = look.u * look.u * (3 - 2 * look.u), c = look.cur;
    c.pos.lerpVectors(look.from.pos, look.to.pos, e); c.look.lerpVectors(look.from.look, look.to.look, e); c.fov = look.from.fov + (look.to.fov - look.from.fov) * e;
    if (look.dir < 0 && look.u <= 0) { if (rig.fixed === c) rig.fixed = null; look = null; ui.root?.classList.remove('hf-looking'); if (player.actor?.root) player.actor.root.visible = true; }
  }

  // ---------- activities (short animated beats; game time; drift down) ----------
  const BEAT = { meal: ['sit_down', 5.0, 'stand_up'], dance: ['dance1', 5.0, null], garden: ['talk1', 4.2, null], stretch: ['hands_up', 3.6, null] };
  async function act(kind) {
    if (!form || busy) return;
    const a = ACTIVITIES[kind];
    if (!a || (a.where === 'garden' && here() !== 'garden')) return;
    busy = true;
    const spot = here() === 'garden' ? GARDEN_SPOTS[kind] : null;
    if (spot) player.teleport(spot.x, spot.z, spot.yaw);
    player.frozen = true; player.setTarget?.(null);
    const [clip, secs, after] = BEAT[kind];
    form.actor.beat(clip);
    const june = kind === 'dance' && npcs.find((n) => n.id === 'june')?.h;
    if (june) june.play('dance3');
    ui.toast(a.label, 'info', { sub: kind === 'meal' ? 'Bram\'s peppers, flatbread, something green from the beds' : kind === 'dance' ? 'June counts you in. Badly.' : kind === 'garden' ? 'Mari shows you which ones are weeds' : 'Arms up. Everything creaks, then loosens.', ms: secs * 1000 - 400 });
    await wait(secs * 1000);
    const before = sim.bodyState().drift, r = sim.humanAct(kind);
    if (june) june.play('dance2');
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
    if (!sim.humanState().read) { ui.toast('Maintenance · staff only', 'info', { sub: 'Locked. Somebody has oiled the hinges, though.', ms: 2400 }); audio.sfx('ui_deny'); return; }
    if (!await go('garden', 'door', { x: GARDEN_LAYOUT.spawn.x, z: GARDEN_LAYOUT.spawn.z, yaw: Math.PI / 2 })) return;
    const n = sim.humanFound();
    if (n === 1) ui.sting?.('The Glasshouse', 'Found: a Liver meet-up on the roof', 'story', 3800);
    else ui.toast('The Glasshouse', 'info', { sub: eveningAt(sim.sandboxClock().minute) ? 'Everyone\'s up tonight' : 'Quiet by day · the crowd comes up after 17:00', ms: 2600 });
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
    if (at === 'hall') {
      if (id === 'h_home') { go('home', 'door', null).then(() => { const d = world.spawnPoints.door; const q = G.nav?.nearest?.(d.x - 0.6, d.z) || d; player.teleport(q.x, q.z, -Math.PI / 2); rig.target.copy(player.pos); rig.snap(); }); return true; }
      if (id === 'h_pell') { pellLook(); return true; }
      if (id === 'h_ottilie') { overlay.subtitle('Pod 2211', 'A low hum. A feed jingle, on loop, through the door. Nobody answers.', 3200); return true; }
      if (id === 'h_notice') { overlay.subtitle('Notice board', 'SLEEP WELL · LINK WELL. Quiet hours: always. Please keep your body in its rig.', 3600); return true; }
      if (id === 'h_roof') { roof(); return true; }
      return false;
    }
    if (at === 'garden') {
      if (id === 'g_exit') { go('hall', 'roof', { x: HALL_LAYOUT.roof.x, z: HALL_LAYOUT.roof.z, yaw: -Math.PI / 2 }); return true; }
      if (n.human) { talk(n.human); return true; }
      const k = { g_meal: 'meal', g_dance: 'dance', g_garden: 'garden', g_stretch: 'stretch' }[id];
      if (k) { act(k); return true; }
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
    frameCam(id);
  });
  if (here() === 'home') { relabelHome(); placeNote(); }

  function update(dt) {
    lookStep(dt);
    for (const n of npcs) n.h?.update(Math.min(dt, 0.05));
  }

  return {
    interact, update, getUp, lieDown, act, talk,
    get form() { return !!form; }, speedMult, get busy() { return busy; }, get npcs() { return npcs; },
    dispose() { off?.(); clearNpcs(); for (const u of subs) u?.(); },
  };
}
