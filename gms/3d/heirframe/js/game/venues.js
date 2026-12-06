import * as THREE from 'three';
import { VENUES, LOOK_KEYS, lookOption } from '../data/salon.js';
import { lookPaint, dressRobot } from '../actors/livery.js';
import { DISTRICT_NAMES } from './districts.js';

// S9 venues: Lacquer (frame salon, Brightline) and the Nexus Frames showroom + parts bazaar (Aurum). Door-slide fade in
// and out like the Socket; the salon's turntable shows a live preview of the look being built in the side panel.
const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:00`;
const ease = (u) => u * u * (3 - 2 * u);
const SHOWPIECE = { kind: 'gunner', look: { pri: 'magenta', sec: 'white', acc: 'cyan', finish: 'pearl', decal: 'comet', face: 'visor' } };

export function createVenues(G, { world, ui, audio, player, rig, overlay, robots, tier, openWarehouse }) {
  const sim = G.sim, sb = sim.state.sandbox;
  const subs = [];
  const here = () => world.district?.id;
  const inVenue = () => !!VENUES[here()];

  async function enter(id) {
    const v = VENUES[id];
    if (G.runner.active) { ui.toast('Finish your contract first', 'warn'); return; }
    const c = sim.sandboxClock();
    if (!v.openAt(c.minute)) { ui.toast(`${v.name} · closed`, 'info', { sub: `Opens at ${hh(v.open)} · it's ${c.hhmm}`, ms: 3200 }); audio.sfx('ui_deny'); return; }
    sim.venueEnter(id, here());
    if (!await G.districts.travel(id, { via: 'fade', spawn: 'relay', quiet: true })) { sim.venueLeave(); return; }
    ui.toast(v.name, 'info', { sub: id === 'salon' ? `Open till ${hh(v.close)} · step up to the turntable to style a frame` : `Open till ${hh(v.close)} · frames on the plinths, parts at the counter`, ms: 3400 });
    G.sandbox?.ownerNote(id);
    sim.save();
  }
  async function leave() {
    const id = here(), v = VENUES[id];
    if (!v) return;
    const from = sb.venue?.from, to = from && (world.districts || []).includes(from) ? from : v.street;
    if (!await G.districts.travel(to, { via: 'fade', spawn: id, quiet: true })) return;
    sim.venueLeave();
    ui.toast(DISTRICT_NAMES[to] || to, 'info', { sub: 'Back on the street', ms: 1800 });
    sim.save();
  }

  // ---- turntable: the showpiece by default, the frame being styled while the panel is open ----
  let stand = null, onStand = null, standKey = '';
  function putOnStand(kind, look, base = false) {
    const key = kind + JSON.stringify(look) + base;
    if (key === standKey && onStand) return;
    standKey = key;
    onStand?.dispose(); onStand = null;
    const t = world.ctx?.turntable;
    if (!t || !robots?.createRobot) return;
    try {
      onStand = robots.createRobot({ kind, seed: 1, quality: tier.name, owned: base, paint: lookPaint(kind, look) });
      dressRobot(onStand, look);
    } catch (e) { console.warn('turntable robot', e); onStand = null; return; }
    onStand.root.position.set(t.x, t.y + 0.04, t.z);
    onStand.root.traverse((o) => { o.castShadow = o.isSkinnedMesh; });
    onStand.play('idle', { loop: true });
    world.scene.add(onStand.root);
    stand = t;
  }
  function clearStand() { onStand?.dispose(); onStand = null; stand = null; standKey = ''; }

  // ---- studio camera: frames the turntable beside the docked panel ----
  let studio = null, hold = null;
  function studioPose() {
    const t = world.ctx?.turntable || { x: 0, z: 0 }, cam = world.camera, portrait = cam.aspect < 1;
    const fov = portrait ? 56 : 34, d = portrait ? 6.0 : 5.4;
    const T = new THREE.Vector3(t.x, 1.05, t.z), n = new THREE.Vector3(portrait ? 0.15 : 0.28, 0.3, 1).normalize();
    const pos = T.clone().addScaledVector(n, d);
    const fwd = T.clone().sub(pos).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
    const vh = 2 * d * Math.tan(fov * Math.PI / 360), vw = vh * cam.aspect;
    const look = portrait ? T.clone().addScaledVector(up, -vh * 0.19) : T.clone().addScaledVector(right, vw * 0.21);
    return { pos, look, fov };
  }
  function camPose() {
    const c = world.camera, dir = c.getWorldDirection(new THREE.Vector3());
    return { pos: c.position.clone(), look: c.position.clone().addScaledVector(dir, 6), fov: c.fov };
  }
  function studioOn() {
    if (studio?.dir > 0) return;
    studio = { dir: 1, u: studio ? studio.u : 0, from: studio?.from || camPose(), cur: { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 40 } };
    rig.fixed = studio.cur;
    if (player.actor?.root) player.actor.root.visible = false;
  }
  function studioOff() { if (studio) studio.dir = -1; if (player.actor?.root) player.actor.root.visible = true; }
  function studioStep(dt) {
    if (!studio) return;
    studio.u = Math.min(1, Math.max(0, studio.u + studio.dir * dt / 0.7));
    const to = studioPose(), e = ease(studio.u), c = studio.cur, f = studio.from;
    c.pos.lerpVectors(f.pos, to.pos, e); c.look.lerpVectors(f.look, to.look, e); c.fov = f.fov + (to.fov - f.fov) * e;
    if (studio.dir < 0 && studio.u <= 0) { if (rig.fixed === c) rig.fixed = null; studio = null; }
  }

  // ---- salon panel ----
  let styling = null;
  function salonData(uid) {
    const d = sim.salonState();
    const sel = d.frames.find((f) => f.uid === uid) || d.frames.find((f) => f.uid === d.active) || d.frames[0];
    return { ...d, uid: sel?.uid || null };
  }
  function preview(uid, look) {
    const f = sim.salonState().frames.find((x) => x.uid === uid);
    if (!f) return;
    styling = { uid, look };
    putOnStand(f.kind, look, f.base);
  }
  function salon() {
    if (here() !== 'salon') return;
    const d = salonData();
    if (!d.frames.length) { ui.toast('No frame to style', 'info', { sub: 'HireFrame rentals stay HireFrame orange. Own a frame first.' }); return; }
    player.setTarget?.(null);
    preview(d.uid, d.frames.find((f) => f.uid === d.uid)?.look || null);
    ui.panel.open('salon', d);
    studioOn();
  }
  subs.push(ui.on('salon:preview', ({ uid, look }) => preview(uid, look)));
  subs.push(ui.on('salon:buy', ({ uid, look }) => {
    const r = sim.buyLook(uid, look);
    if (!r.ok) {
      ui.toast(r.reason === 'credits' ? `Need ${r.need} cr` : r.reason === 'closed' ? 'Lacquer is closed' : r.reason === 'rental' ? 'Rentals belong to HireFrame' : r.reason === 'same' ? 'That is the look already' : 'Can\'t do that', r.reason === 'same' ? 'info' : 'warn');
      if (r.reason !== 'same') audio.sfx('ui_deny');
      return;
    }
    audio.sfx('credits', { vol: 0.5 });
    const bits = r.look ? LOOK_KEYS.filter((k) => r.look[k]).map((k) => lookOption(k, r.look[k])?.name).join(' · ') : 'Back to factory';
    ui.toast(r.cost ? `Restyled · −${r.cost} cr` : 'Restyled', 'gold', { sub: bits, ms: 3200 });
    if (uid === sim.state.activeFrame) G.frames.sync();
    sim.save();
    if (ui.panel.current === 'salon') ui.panel.update(salonData(uid));
  }));
  subs.push(ui.on('panel:close', (name) => {
    if (name !== 'salon') return;
    studioOff(); styling = null;
    if (here() === 'salon') putOnStand(SHOWPIECE.kind, SHOWPIECE.look);
  }));

  const LINES = {
    stylist_vee: ['Pearl on a Wisp? Bold. I love bold.', 'Step onto the turntable, rider. Let\'s see what we\'re working with.', 'Decals come off clean. Regret is optional.', 'Factory paint is a cry for help.'],
    reg_kit: ['Third respray this week. My frame has moods.', 'Chrome looks great until the sun comes out.', 'Vee did my halo. Worth every credit.'],
    reg_ash: ['One day I\'m buying the Longarm. One day.', 'They polish those plinths every hour. I asked.', 'Mk VI costs more than my building.'],
  };
  const said = {};
  function talk(n) {
    const lines = LINES[n.id];
    if (!lines) return false;
    const i = said[n.id] = ((said[n.id] ?? -1) + 1) % lines.length;
    overlay.subtitle(n.label.split(' · ')[0], lines[i], 3600);
    n.bot?.play?.('talk', { loop: true });
    setTimeout(() => n.bot?.play?.(n.sit ? 'sit' : n.anim || 'idle', { loop: true }), 3600);
    if (n.id === 'stylist_vee') setTimeout(salon, 900);
    return true;
  }

  function interact(n) {
    const id = n.id;
    if (id === 'salon' || id === 'showroom') { enter(id); return true; }
    if (id === 'salon_exit' || id === 'showroom_exit') { leave(); return true; }
    if (id === 'salon_stand' || id === 'salon_desk') { salon(); return true; }
    if (id === 'showroom_frames') { openWarehouse('frames'); return true; }
    if (id === 'bazaar') { openWarehouse('market'); return true; }
    if (LINES[id]) return talk(n);
    return false;
  }

  const off = world.onDistrict?.((w, id) => {
    if (!VENUES[id]) sim.venueLeave();
    clearStand();
    if (studio) { if (rig.fixed === studio.cur) rig.fixed = null; studio = null; if (player.actor?.root) player.actor.root.visible = true; }
    if (id === 'salon') putOnStand(SHOWPIECE.kind, SHOWPIECE.look);
  });
  if (here() === 'salon') putOnStand(SHOWPIECE.kind, SHOWPIECE.look);

  function update(dt) {
    studioStep(dt);
    if (onStand && stand?.stand) { if (hold != null) stand.stand.rotation.y = hold; onStand.root.rotation.y = stand.stand.rotation.y; onStand.update(dt); }
  }

  return {
    enter, leave, salon, interact, update, preview, get inVenue() { return inVenue(); }, get styling() { return styling; },
    get standKey() { return standKey; }, set hold(v) { hold = v; },
    dispose: () => { off?.(); clearStand(); if (studio && rig.fixed === studio.cur) rig.fixed = null; for (const u of subs) u?.(); },
  };
}
