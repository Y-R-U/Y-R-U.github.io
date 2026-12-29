// The way over that the hero finds alone: one spot in every place where reality is worn thin. Nothing is ever said about it. In reality there is trembling air, colder light,
// a shadow that falls towards the sun with nobody there, a hum; in the magical world a patch of plain daylight. Standing on it is all it takes, both ways.
// It closes behind the hero and comes back near whatever has been put right, or by itself after a quiet while.
//   thin.enabled = false | true | null      the story may keep it shut or open; null: open whenever no scene is running
//   thin.move(x, z)                         here and now, whatever has been tidied
import * as THREE from 'three';
import { land } from '../engine/land.js';
import { T } from '../twin/look.js';
import { TUNE } from './tuning.js';
const Q = TUNE.thin, ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, OTHERS = new Set(['story', 'debug', 'test']);

export function createThin({ save, player, rig, fight, episode, audio, story, quiet = false, pull = () => 0, known = () => true }) {
  const D = save.data, all = D.thin ||= {}; let stage = null, twin = null, rec = null, k = 0, hold = 0, armed = false, checked = 0, going = false, hum = null, away = 9, fixed = {};
  const uni = { twTime: T.twTime, uP: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector4() } }, mesh = new THREE.Mesh(shape(), new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VS, fragmentShader: FS }));
  mesh.name = 'fx:thin'; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false; mesh.userData.dynamic = mesh.userData.noOcclude = mesh.userData.noMerge = true;
  // a place with several floors has spots on each, and only those of the hero's floor count
  const level = (x, z) => stage.place.storey?.(x, z) ?? 0, spots = () => { const l = Q.at[stage.place.id] || []; return stage.place.storey ? l.filter(s => level(...s) === level(player.pos.x, player.pos.z)) : l; }, far = (x, z) => Math.hypot(player.pos.x - x, player.pos.z - z), put = ([x, z]) => { const p = clear(x, z); rec.x = p.x; rec.z = p.z; };
  // never under something that has fallen over
  function clear(x, z) { const w = stage.world, ok = (a, b) => w.free(a, b) && [0, 1.6, 3.1, 4.7].every(t => w.free(a + Math.cos(t) * 0.35, b + Math.sin(t) * 0.35)); for (let r = 0; r < 3; r += 0.25) for (let i = 0; i < (r ? 12 : 1); i++) { const a = x + Math.cos(i / 12 * 6.283) * r, b = z + Math.sin(i / 12 * 6.283) * r; if (ok(a, b) && stage.place.roomAt(a, b) === stage.place.roomAt(x, z)) return { x: a, z: b }; } return { x, z }; }
  const mess = () => twin.sim.list().some(e => e.step && e.state !== 'away' && far(e.x, e.z) < 14);
  // out of doors or in: not always the same
  const inside = (x, z) => !stage.place.rooms[stage.place.roomAt(x, z)]?.open, both = () => spots().some(s => inside(s[0], s[1])) && spots().some(s => !inside(s[0], s[1])), other = () => !rec.past?.length || !both() ? null : rec.past.at(-1) ? false : rec.past.length >= Q.turns && !rec.past.includes(true) ? true : null;
  const nearest = (x, z, least = 0) => { const o = other(), l = spots().filter(s => far(s[0], s[1]) >= least && (o === null || inside(s[0], s[1]) === o)).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z)); return l[0] || spots()[0]; };
  // at home the first visit to the other garden is the gnome's; until then his scene is on its way anyway
  const rule = () => !!rec && !quiet && (api.enabled ?? !(stage.place.id === 'home' && D.story?.home && !D.story.home.done?.found)) && !story();
  const api = {
    enabled: null, mesh, get at() { return rec; }, get open() { return !!rec?.open && known(); }, get strength() { return k; }, get hold() { return hold; }, get allowed() { return rule(); }, get fixed() { return fixed; },
    // what has been put right since the last visit over there, as a share of what it takes
    get work() { return rec ? Math.min(1, rec.work / Q.need) : 0; },
    enter(s) { stage = s; twin = s.twin; k = hold = 0; armed = going = false; fixed = {}; const first = spots()[0]; rec = first ? all[stage.place.id] ||= { x: first[0], z: first[1], open: true, work: 0, shut: 0 } : null; },
    leave() { T.twThin.value.w = 0; hush(); mesh.removeFromParent(); mesh.visible = false; stage = twin = rec = null; },
    // target: the ward's mirror, which needs shaders of its own
    async grow(forge, turn, target = null) { const s = stage; if (!rec) return; await forge.build(s.scene, forge.meshes(mesh), turn); if (target) await forge.build(s.scene, forge.meshes(mesh), turn, { draw: false, target }); if (stage === s) s.scene.add(mesh); },
    move(x, z) { if (rec) { Object.assign(rec, { open: true, work: 0 }); put([x, z]); hold = 0; } },
    mended(ev) {
      if (!rec || twin.world !== 'real' || OTHERS.has(ev.by)) return; const h = ev.entity.home, mine = ev.by === 'player'; if (mine) fixed[ev.entity.id] = 1; if (rec.open) return;
      if (!rec.work) put(nearest(h.x, h.z, 1.6)); rec.work += mine ? 1 : 0.4;
      const left = twin.sim.list().some(e => e.step && e.state !== 'away' && Math.hypot(e.x - h.x, e.z - h.z) < Q.round); if (rec.work >= Q.need || mine && !left) rec.open = true;
    },
    onSwitch(ev) {
      if (!rec) return; hold = 0; armed = false;
      if (ev.phase === 'start' && ev.to === 'magic') { rec.open = false; rec.past = [...(rec.past || []), inside(player.pos.x, player.pos.z)].slice(-Q.turns); if (far(rec.x, rec.z) > 14) put(nearest(player.pos.x, player.pos.z)); }
      if (ev.phase === 'end') { going = false; if (ev.to === 'real') Object.assign(rec, { open: false, work: 0, shut: D.clock }); else fixed = {}; }
    },
    // busy: the hands are full, or somebody else decides at the moment
    update(dt, busy) {
      if (!rec) return; if (stage.place.storey && level(rec.x, rec.z) !== level(player.pos.x, player.pos.z)) { put(nearest(player.pos.x, player.pos.z, 2)); armed = false; hold = 0; } const real = twin.world === 'real', may = twin.open && !twin.switching && known() && rule(), f = fight(); let want = 0;
      if (real && !rec.open && D.clock - rec.shut > (rec.work || mess() ? Q.quiet : Q.tidy)) { rec.open = true; if (!rec.work) put(nearest(player.pos.x, player.pos.z, 3)); }
      const d = away = far(rec.x, rec.z), in1 = d < Q.radius; if ((checked -= dt) < 0) { checked = 1; if (d > 2.5 && !stage.world.free(rec.x, rec.z)) put([rec.x, rec.z]); }
      const calm = !f.engaged && !f.down && f.calm > Q.calm; if (real) want = may ? rec.open ? 1 : 0.4 * api.work : 0; else want = !may || f.down ? 0 : f.engaged ? 0.25 : 1; k += (want - k) * (1 - Math.exp(-dt * 1.6)); if (k < 0.003) k = 0;
      if (d > Q.radius + 0.6) armed = true; const on = may && !busy && !going && in1 && (real ? rec.open && armed : armed && calm); hold = on ? Math.min(1, hold + dt / (real ? Q.stand : Q.back)) : Math.max(0, hold - dt / 1.3);
      twin.lean(Math.max(pull(), real ? k * (0.17 * (1 - ss(Q.radius, 5, d)) + 0.62 * hold ** 1.4) : 0.45 * hold));
      if (hold >= 1 && !going) { going = true; hold = 0.999; episode.call(real ? 'magic' : 'real', { warn: 0, reason: 'thin' }).then(ok => { if (!ok) going = false; }); }
      const y = land.at(rec.x, rec.z), sun = stage.place.sun?.dir || [0.6, 1, 0.8], l = Math.hypot(sun[0], sun[2]) || 1; T.twThin.value.set(rec.x, y, rec.z, k); T.twThinS.value.set(sun[0] / l, sun[2] / l, Q.radius, hold);
      mesh.visible = k > 0.01 && d < 26; uni.uP.value.set(rec.x, y, rec.z, Q.radius); uni.uK.value.set(k, hold, real ? 0 : 1, 0); sound(real, d);
    },
  };
  // its own voice, above what a phone's speaker can still say, from where it is
  function sound(real, d) {
    const a = audio(); if (!a?.running) return; const c = a.core.ctx; if (!hum) { const g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null, t = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); g.gain.value = 0; t.gain.value = 0.75; lfo.frequency.value = 2.3; lg.gain.value = 0.22; lfo.connect(lg).connect(t.gain); lfo.start(); for (const [hz, v] of [[220, 0.5], [221.3, 0.45], [330.6, 0.3], [441, 0.16], [663, 0.07]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = hz; q.gain.value = v; o.connect(q).connect(t); o.start(); } t.connect(g); (p ? g.connect(p) : g).connect(a.core.bus.ambience); hum = { g, p, c }; }
    const n = hum.c.currentTime, v = 0.13 * k * (real ? 1 : 0.5) / (1 + (d / 2.4) ** 2) * (1 + 0.6 * hold); if (!Number.isFinite(v + d)) return; hum.g.gain.setTargetAtTime(d > 13 ? 0 : v, n, 0.12); if (hum.p) { const x = rec.x - player.pos.x, z = rec.z - player.pos.z; hum.p.pan.setTargetAtTime(d < 0.4 ? 0 : (x * Math.cos(rig.yaw) - z * Math.sin(rig.yaw)) / d * 0.8 * Math.min(1, d / 1.5), n, 0.1); }
  }
  function hush() { hum?.g.gain.setTargetAtTime(0, hum.c.currentTime, 0.1); }
  return api;
}
// upright threads of air (z < 0.5) and specks that go up instead of down
function shape() {
  const p = [], q = [], ix = []; let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, N = 11;
  for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.15 + 0.75 * Math.sqrt(R()), f = R() * 0.49; for (let j = 0; j <= N; j++) for (const x of [-1, 1]) { p.push(x, j / N, f); q.push(a, r, R0(i), 0.05 + 0.07 * R0(i + 9)); } const o = p.length / 3 - 2 * N - 2; for (let j = 0; j < N; j++) ix.push(o + j * 2, o + j * 2 + 1, o + j * 2 + 3, o + j * 2, o + j * 2 + 3, o + j * 2 + 2); }
  for (let i = 0; i < 34; i++) { const a = R() * 6.283, r = 0.2 + 1.0 * Math.sqrt(R()), f = R(), o = p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, 1); q.push(a, r, f, 0.008 + 0.012 * R0(i)); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 4)); g.setIndex(ix); return g;
}
const R0 = i => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
const VS = `attribute vec4 q; uniform float twTime; uniform vec4 uP, uK; varying vec4 vA; varying vec2 vU;
void main() { vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), U = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), c; vec2 dir = vec2(cos(q.x), sin(q.x)); float t = twTime;
  if (position.z < 0.5) { R = normalize(vec3(R.x, 0.0, R.z)); float y = position.y, h = 1.75 + 0.5 * q.z, w = sin(y * 9.0 - t * 5.2 + q.z * 40.0) * 0.028 + sin(y * 23.0 - t * 9.0 + q.z * 9.0) * 0.010; c = uP.xyz + vec3(dir.x, 0.0, dir.y) * q.y * uP.w * (1.0 - 0.35 * uK.y); c.y += 0.03 + y * h; c += R * (position.x * q.w + w * (1.0 + 1.5 * uK.y)); vU = vec2(position.x, y); vA = vec4(0.0, q.z, 0.5 + 0.5 * sin(y * 5.0 - t * 2.6 + q.z * 30.0), 0.0); }
  else { float f = fract(t * (0.10 + 0.08 * q.z + 0.12 * uK.y) + q.z * 7.0), a = q.x + t * 0.35 * (q.z - 0.3) + f * 1.3; c = uP.xyz + vec3(cos(a), 0.0, sin(a)) * q.y * uP.w * (1.15 - 0.5 * f - 0.4 * uK.y); c.y += 0.04 + f * 2.3; c += (R * position.x + U * position.y) * q.w; vU = position.xy; vA = vec4(1.0, q.z, sin(3.1416 * min(1.0, f * 1.15)), 0.0); }
  gl_Position = projectionMatrix * viewMatrix * vec4(c, 1.0); }`;
const FS = `uniform vec4 uK; varying vec4 vA; varying vec2 vU; void main() { vec3 c = mix(vec3(0.74, 0.90, 1.0), vec3(1.0, 0.93, 0.78), uK.z); float a;
  if (vA.x < 0.5) { float e = 1.0 - vU.x * vU.x; a = e * e * smoothstep(0.0, 0.12, vU.y) * smoothstep(1.0, 0.45, vU.y) * (0.25 + 0.75 * vA.z) * (0.17 + 0.20 * uK.y); if (vA.y > 0.62) { c = vec3(0.10, 0.14, 0.20); a *= 0.8; } }
  else a = smoothstep(1.0, 0.2, length(vU)) * vA.z * (0.75 + 0.25 * uK.y);
  gl_FragColor = vec4(c, a * uK.x); }`;
