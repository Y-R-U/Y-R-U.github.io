// H2 "your body in the game" (Sandbox only): the human lying in its rig in every room tier, the Linkday / Mirror body
// card, and body drift on the look. js/actors/human.js and the ~3-4 MB of assets load lazily on the first room visit.
import * as THREE from 'three';
import { driftLook } from '../sim/body.js';

const humanMod = () => import('../actors/human.js');
const seedOf = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 99991 + 1; };
// lie_idle spreads the arms for the floor mat; in the rig they rest along the sides, down on the mattress
const LIE_ARMS = { z: 0.12, x: 0.2 };
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export function createSandboxBody(G, { world, ui, audio, player }) {
  const sim = G.sim, sb = sim.state.sandbox;
  let human = null, gen = 0, wake = null, applied = '', bedRef = null, hinted = false, standing = false;
  const atHome = () => world.district?.id === 'home';
  const lowTier = () => world.tier.name === 'low';

  async function savedLook(m) {
    if (sim.bodyState().look) return sim.bodyState().look;
    const man = await m.loadManifest();
    if (!sim.bodyState().look) {
      sim.setBodyLook(m.schoolLeaver(man, seedOf(sim.state.player.name + ':' + sim.state.seed), sb.pronouns));
      sb.body.seeded = true;
      sim.save();
    }
    return sim.bodyState().look;
  }
  // shoes off in bed
  const liveLook = () => { const l = driftLook(sim.bodyState().look, sim.bodyState().drift); return l && { ...l, shoes: { ...l.shoes, id: '' } }; };

  // lie the body on the bed: head on the pillow, feet toward the foot end
  function layOn(bed) {
    const o = human.object;
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true);
    const hd = human.bones.head.getWorldPosition(_a), ft = human.bones.foot_l.getWorldPosition(_b).add(human.bones.foot_r.getWorldPosition(_c)).multiplyScalar(0.5);
    o.rotation.y = Math.PI - Math.atan2(hd.x - ft.x, hd.z - ft.z);
    o.updateMatrixWorld(true);
    human.bones.head.getWorldPosition(_a);
    o.position.set(bed.head.x - _a.x, bed.y, bed.head.z - _a.z);
  }

  async function show() {
    if (standing) return;
    const my = ++gen, bed = world.ctx.homeBed;
    if (!bed) return;
    try {
      const m = await humanMod();
      await savedLook(m);
      if (my !== gen) return;
      if (!human) {
        // the warm room lights push the skin's wrap-lit red too far; grade it back toward the creator's neutral look
        const h = await m.createHuman({ props: false, shadows: false, skinGrade: new THREE.Color(0.78, 0.93, 1.06), a2c: world.tier.msaa > 0, fx: { pores: lowTier() ? 0 : 1, eyes: 1, sheen: 1 }, breathe: 1 });
        if (my !== gen) { h.dispose(); return; }
        human = h;
        human.face.open = 0;
        human.armAdd = LIE_ARMS;
        human.play('lie_idle', true);
      }
      const key = JSON.stringify(liveLook());
      if (key !== applied) { applied = key; await human.apply(liveLook()); }
      if (my !== gen || world.ctx.homeBed !== bed) return;
      human.update(0); human.update(0.016);
      layOn(bed);
      world.scene.add(human.object);
      bed.sleeper.visible = false; bed.props.visible = true;
      bedRef = bed;
      if (sb.body.seeded && !hinted) { hinted = true; sb.body.seeded = false; setTimeout(() => ui.toast('That\'s you, asleep in the rig', 'info', { sub: 'Change your look at the room terminal · Mirror', ms: 3600 }), 1200); }
    } catch (e) { console.warn('body load failed', e); }
  }
  function hide() {
    gen++;
    if (standing) return;
    wake = null; bedRef = null; applied = '';
    if (human) { human.dispose({ textures: true }); human = null; }
  }
  const off = world.onDistrict?.((w, id) => { if (id === 'home') show(); else hide(); });
  if (atHome()) show();

  // waking from the Link: eyes open, a deeper breath, then back under to walk the frame round the room
  function wakeBeat() { wake = { t: 0 }; }
  function update(dt) {
    if (standing || !human || !bedRef) return;
    if (wake) {
      const t = (wake.t += dt);
      human.face.open = t < 0.6 ? 0 : t < 1.2 ? (t - 0.6) / 0.6 : t < 4.6 ? 1 : t < 6 ? 1 - (t - 4.6) / 1.4 : 0;
      human.breathe = 1 + 0.9 * Math.max(0, Math.sin(Math.min(1, t / 5) * Math.PI));
      if (t > 6) { wake = null; human.face.open = 0; human.breathe = 1; }
    }
    human.update(Math.min(dt, 0.05));
  }

  // ---------- the body card (Linkday step + room Mirror) ----------
  async function creator({ linkday = false } = {}) {
    let m, man;
    try { m = await humanMod(); man = await m.loadManifest(); } catch (e) { console.warn('creator load failed', e); return null; }
    const start = m.normaliseState(man, sim.bodyState().look || m.schoolLeaver(man, seedOf(sim.state.player.name + ':' + sim.state.seed), sb.pronouns));
    let look = JSON.parse(JSON.stringify(start)), prev = null;
    const res = await ui.screen('body', {
      kicker: linkday ? 'Linkday' : 'Mirror', title: linkday ? 'Your body' : 'Your look',
      sub: linkday ? 'This is you, fresh out of school. You will spend most days in your frame; your body waits in the rig.' : 'Changes show on your body in the rig.',
      skipLabel: linkday ? 'Skip' : 'Cancel', doneLabel: linkday ? 'Link up' : 'Done',
      mount: (el) => { prev = mountCreator(m, man, el, () => look, (l) => { look = l; }, linkday); },
      onRandom: () => prev?.randomise(),
    });
    prev?.dispose();
    if (res === 'done' || (linkday && res === 'skip')) {
      const keep = res === 'done' ? look : start;
      sim.setBodyLook(keep);
      sim.save();
      if (human && atHome()) { applied = JSON.stringify(liveLook()); await human.apply(liveLook()); if (bedRef) { human.update(0); layOn(bedRef); } }
      return keep;
    }
    return null;
  }

  // H3: hand the body to js/game/humanside.js while you walk around in it, and take it back when you lie down
  function takeHuman() {
    gen++; standing = true; wake = null; bedRef = null; applied = '';
    const b = world.ctx.homeBed; if (b) { b.sleeper.visible = false; b.props.visible = true; }
    human.object.removeFromParent();
    return human;
  }
  async function returnHuman() {
    standing = false;
    if (!human) return show();
    human.armAdd = LIE_ARMS; human.face.open = 0; human.breathe = 1; human.anim.talk = false;
    human.play('lie_idle', true);
    await show();
  }

  return {
    creator, wake: wakeBeat, update, takeHuman, returnHuman, get standing() { return standing; },
    get loaded() { return !!(human && bedRef); }, get human() { return human; },
    dispose() { off?.(); hide(); },
  };
}

// Compact phone-first controls + a small preview renderer in the card's .bd-view. Returns { randomise, dispose }.
function mountCreator(m, man, el, get, set, linkday) {
  const canvas = el.canvas, view = el.view;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.05, 30);
  const key = new THREE.DirectionalLight(0xfff1e2, 2.6); key.position.set(1.6, 3.0, 2.6); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x9cc4ff, 2.0); rimL.position.set(-2.2, 2.2, -2.4); scene.add(rimL);
  const rimR = new THREE.DirectionalLight(0xffc58a, 1.3); rimR.position.set(2.4, 1.6, -2.0); scene.add(rimR);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.6); fill.position.set(-2.5, 1.2, 2.0); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xcfd8ea, 0x3a2f2a, 0.55));
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.52, 72), new THREE.MeshBasicMaterial({ color: 0xffb44a, transparent: true, opacity: 0.4 }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.002; scene.add(disc);
  let env = null;
  import('three/addons/environments/RoomEnvironment.js').then(({ RoomEnvironment }) => {
    if (dead) return;
    const pm = new THREE.PMREMGenerator(renderer); env = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose();
    scene.environment = env.texture; scene.environmentIntensity = 0.4;
  }).catch(() => {});
  const keyView = { value: new THREE.Vector3() };
  let H = null, dead = false, yaw = -0.45, face = 0, faceK = 0, raf = 0, last = performance.now(), queued = false;
  m.createHuman({ fx: { pores: 1, eyes: 1, sheen: 1 }, keyView, props: false, shadows: false }).then(async (h) => {
    if (dead) { h.dispose({ textures: false }); return; }
    H = h; H.anim.speed = 0.8;
    scene.add(H.object);
    await H.apply(get());
    el.root.classList.add('bd-ready');
  }).catch((e) => console.warn('preview failed', e));
  const refresh = () => {
    if (queued || !H) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; if (H && !dead) H.apply(get()); });
  };
  function size() {
    const w = Math.max(40, view.clientWidth), hh = Math.max(40, view.clientHeight);
    renderer.setSize(w, hh, false); camera.aspect = w / hh; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(view); size();
  const tick = () => {
    if (dead) return;
    raf = requestAnimationFrame(tick);
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!H) return;
    H.update(dt);
    H.object.rotation.y = yaw;
    faceK += (face - faceK) * 0.12;
    const hy = H.headY(), fit = (hy + 0.15) / 2 / Math.tan(camera.fov * Math.PI / 360) / Math.min(1, camera.aspect * 1.6);
    const dist = fit * (1 - faceK) + 1.0 * faceK + 0.25, ty = hy * 0.5 * (1 - faceK) + (hy - 0.1) * faceK;
    camera.position.set(0, ty + 0.08, dist); camera.lookAt(0, ty, 0); camera.updateMatrixWorld();
    keyView.value.copy(key.position).normalize().transformDirection(camera.matrixWorldInverse);
    renderer.render(scene, camera);
  };
  tick();
  let px = null;
  const down = (e) => { px = e.clientX; canvas.setPointerCapture?.(e.pointerId); e.stopPropagation(); };
  const move = (e) => { if (px == null) return; yaw += (e.clientX - px) * 0.012; px = e.clientX; e.stopPropagation(); };
  const up = () => { px = null; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  // ---- controls ----
  const items = (k, filter = () => true) => man.items.filter((i) => i.kind === k && filter(i)).map((i) => [i.id, i.label]);
  const light = (i) => (man.bytes[i.glb] || 0) < 900000;
  const TABS = [['body', 'Body'], ['face', 'Face'], ['skin', 'Skin'], ['hair', 'Hair'], ['clothes', 'Clothes']];
  let tab = 'body';
  const ctl = el.ctl;
  function paintTabs() {
    el.tabs.innerHTML = TABS.map(([id, l]) => `<button type="button" class="hf-live ${id === tab ? 'on' : ''}" data-t="${id}">${l}</button>`).join('');
    el.tabs.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { tab = b.dataset.t; face = tab === 'face' ? 1 : 0; paintTabs(); paint(); });
  }
  const esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  function paint() {
    const L = get(), out = [];
    const slider = (path, label, min = -1, max = 1) => { const v = path.reduce((o, k) => o?.[k], L) ?? 0; out.push(`<label class="bd-sl"><span>${label}</span><input type="range" min="${min}" max="${max}" step="0.02" value="${v}" data-path="${path.join('.')}"></label>`); };
    const chips = (title, list, cur, path) => out.push(`<div class="bd-h">${title}</div><div class="bd-chips">${list.map(([id, l]) => `<button type="button" class="hf-live ${id === cur ? 'on' : ''}" data-set="${path}" data-v="${esc(id)}">${esc(l)}</button>`).join('')}</div>`);
    const sw = (title, list, cur, path) => out.push(`<div class="bd-h">${title}</div><div class="bd-sw">${list.map((c) => `<button type="button" class="${c === cur ? 'on' : ''}" style="background:${c}" data-set="${path}" data-v="${c}" aria-label="${c}"></button>`).join('')}</div>`);
    if (tab === 'body') {
      slider(['body', 'gender'], 'Feminine · masculine');
      slider(['body', 'height'], 'Height');
      slider(['body', 'weight'], 'Weight');
      slider(['body', 'muscle'], 'Muscle');
      slider(['body', 'proportions'], 'Proportions', 0, 1);
      slider(['posture'], 'Posture');
    } else if (tab === 'face') {
      out.push('<div class="bd-chips"><button type="button" class="hf-live" data-act="face">New face</button></div>');
      for (const [n, l] of [['nose_width', 'Nose width'], ['nose_length', 'Nose length'], ['eye_size', 'Eyes'], ['jaw_width', 'Jaw'], ['cheekbones', 'Cheekbones'], ['lips', 'Lips'], ['brow_height', 'Brows'], ['ears', 'Ears']]) slider(['face', n], l);
    } else if (tab === 'skin') {
      chips('Skin', man.skins.map((s) => [s.id, s.id.replace('skin_', '')]), L.skin.tex, 'skin.tex');
      sw('Tone', m.SKIN_TONES, L.skin.tone, 'skin.tone');
      sw('Eyes', m.EYES, L.eyes, 'eyes');
    } else if (tab === 'hair') {
      chips('Style', [['', 'None'], ...items('hair')], L.hair.id, 'hair.id');
      sw('Colour', [...m.HAIR, ...m.NEON], L.hair.color, 'hair.color');
    } else {
      const covers = man.items.find((i) => i.id === L.outfit.id)?.covers;
      chips('Outfit', [['', 'Separates'], ...items('outfit', (i) => !i.sheer && light(i))], L.outfit.id, 'outfit.id');
      if (L.outfit.id) sw('Outfit colour', [...m.TINTS, ...m.VIVID], L.outfit.tint, 'outfit.tint');
      if (!covers) {
        chips('Top', [['', 'Underwear'], ...items('top')], L.top.id, 'top.id');
        if (L.top.id) sw('Top colour', [...m.TINTS, ...m.VIVID], L.top.tint, 'top.tint');
        chips('Bottoms', [['', 'Underwear'], ...items('lower')], L.lower.id, 'lower.id');
        if (L.lower.id) sw('Bottoms colour', [...m.TINTS, ...m.VIVID], L.lower.tint, 'lower.tint');
        chips('Underwear', items('under'), L.under.id, 'under.id');
        sw('Underwear colour', m.UNDER_TINTS, L.under.tint, 'under.tint');
      }
      chips('Jacket', [['', 'None'], ...items('outer')], L.outer.id, 'outer.id');
      if (L.outer.id) sw('Jacket colour', [...m.TINTS, ...m.VIVID], L.outer.tint, 'outer.tint');
      chips('Shoes', [['', 'Barefoot'], ...items('shoes')], L.shoes.id, 'shoes.id');
      if (L.shoes.id) sw('Shoe colour', m.TINTS, L.shoes.tint, 'shoes.tint');
      chips('Extras', [['', 'None'], ...items('head'), ...items('face'), ...items('neck')], L.head.id || L.glasses.id || L.neck.id, 'extra');
    }
    ctl.innerHTML = out.join('');
    ctl.querySelectorAll('input[type=range]').forEach((r) => r.oninput = () => {
      const L2 = get(), p = r.dataset.path.split('.'), last = p.pop(), o = p.reduce((a, k) => a[k], L2);
      o[last] = +r.value; set(L2); refresh();
    });
    ctl.querySelectorAll('[data-set]').forEach((b) => b.onclick = () => {
      const L2 = get(), v = b.dataset.v;
      if (b.dataset.set === 'extra') {
        L2.head.id = L2.glasses.id = L2.neck.id = '';
        const it = man.items.find((i) => i.id === v);
        if (it) L2[m.SK(it.kind)].id = v;
      } else {
        const p = b.dataset.set.split('.'), last = p.pop(), o = p.reduce((a, k) => a[k], L2);
        o[last] = v;
        if (b.dataset.set === 'hair.id' || b.dataset.set === 'hair.color') L2.hair.color2 = L2.hair.color, L2.hair.mode = 'solid';
      }
      set(L2); refresh(); paint();
    });
    ctl.querySelector('[data-act=face]')?.addEventListener('click', () => {
      const L2 = get(), r = Math.random;
      for (const [n] of man.face_sliders) if (!/eye_bags|cheek_hollow/.test(n)) L2.face[n] = Math.round((r() + r() - 1) * 0.5 * 100) / 100;
      set(L2); refresh(); paint();
    });
  }
  // keep the game's keys/drags out of the card
  for (const ev of ['pointerdown', 'touchstart', 'keydown']) el.root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  paintTabs(); paint();
  return {
    randomise() {
      const pr = get().body.gender < -0.2 ? 'she' : get().body.gender > 0.2 ? 'he' : 'they';
      const L = m.schoolLeaver(man, Math.floor(Math.random() * 99991) + 1, Math.random() < 0.15 ? 'they' : pr);
      if (Math.random() < 0.45) { const liver = m.randomState(man, m.blankState(man), Math.floor(Math.random() * 9999), 'liver'); for (const k of ['hair', 'outfit', 'top', 'lower', 'outer', 'shoes', 'under', 'head', 'glasses', 'neck']) L[k] = liver[k]; }
      set(L); refresh(); paint();
    },
    dispose() {
      dead = true; cancelAnimationFrame(raf); ro.disconnect();
      if (H) H.dispose({ textures: false });
      env?.dispose(); disc.geometry.dispose(); disc.material.dispose();
      renderer.dispose(); renderer.forceContextLoss?.();
    },
  };
}
