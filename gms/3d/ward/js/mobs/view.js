// The visible side of a mob: body, face, clothes, shadow, shine. It is told what the brain decided and never decides anything itself.
import { land } from '../engine/land.js';
import * as THREE from 'three';
import { loadBody } from './load.js';
import { mobMaterial, LIGHT } from './material.js';
import { createMotes, K } from './motes.js';
import { KINDS, LOOKS, stats } from './data.js';
import { ACTORS } from './actors.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), e = new THREE.Vector3();

export async function createView({ scene, kinds = Object.keys(KINDS) }) {
  const bodies = Object.fromEntries(await Promise.all(kinds.map(async k => [k, await loadBody(KINDS[k].body)]))), motes = createMotes(scene), live = new Set(), idle = new Map(kinds.map(k => [k, []])), cam = new THREE.Vector3(); let serial = 0;
  const mats = [];
  function build(kind) {
    const body = bodies[kind], mat = mobMaterial(), actor = new ACTORS[kind](body, KINDS[kind]), L = LOOKS[kind], mesh = new THREE.SkinnedMesh(body.geometry(['body']), mat); mats.push(mat);
    mesh.bindMode = 'detached'; mesh.bind(actor.b.skeleton, new THREE.Matrix4()); mesh.name = 'mob-' + kind; mesh.castShadow = mesh.receiveShadow = false; mesh.boundingSphere = mesh.geometry.boundingSphere;
    const group = new THREE.Group(); group.name = 'mob'; group.userData.dynamic = mesh.userData.dynamic = mesh.userData.noOcclude = true; group.add(mesh); const u = mat.uniforms; u.mbEyeA.value.set(L.eye[0]); u.mbEyeB.value.set(L.eye[1]); u.mbEye.value.fromArray(L.pupil);
    return { kind, body, mat, actor, mesh, group };
  }
  const view = {
    motes, bodies, live, has: k => !!bodies[k],
    // a kind this place did not say it had
    async need(k) { if (!bodies[k]) { const b = await loadBody(KINDS[k].body); if (!bodies[k]) { bodies[k] = b; idle.set(k, []); kinds = [...kinds, k]; } } },
    make(kind, { seed = 1, level = 1, variant = null } = {}) {
      const it = idle.get(kind).pop() || build(kind), { group, mesh, mat, actor, body } = it, S = stats(kind, level), L = LOOKS[kind], own = L.variants.filter(v => !v.rare), q = variant === null ? own[seed % own.length] : L.variants[variant], u = mat.uniforms, dark = 1 - 0.18 * (S.level - 1) / 19;
      mesh.geometry = body.geometry(['body', ...q.parts]); q.pal.forEach((c, i) => u.mbPal.value[i].set(c).multiplyScalar(i === 2 ? 1 : dark)); u.mbSkin.value.copy(u.mbPal.value[kind === 'thorn' ? 2 : 0]).lerp(u.mbPal.value[2], 0.22).multiplyScalar(0.62); group.scale.setScalar(S.size); const pale = u.mbPal.value[0], lum = Math.min(1, (pale.r * 0.3 + pale.g * 0.6 + pale.b * 0.1) * 2.4); u.mbFade.value = u.mbHit.value = u.mbShed.value = u.mbChill.value = u.mbSwell.value = 0; u.mbHeat.value = 1;
      const m = { ...it, id: ++serial, def: KINDS[kind], look: q, stats: S, size: S.size, root: { x: 0, z: 0, yaw: 0, scale: S.size }, flash: 0, blinkAt: 2, t: seed * 1.7 % 9, eyes: ['eyeL', 'eyeR', 'eyeL2', 'eyeR2'].filter(n => body.marks[n]).map(n => body.marks[n]), glow: S.glow, pale: lum, fade: 0, dim: 1 };
      actor.begin?.(m); actor.feet?.legs.forEach(l => { l.set = false; l.swing = false; l.u = 1; });
      m.idleTime = s => actor.idles[s]?.dur ?? 3;
      m.idles = Object.keys(actor.idles);
      m.flashNow = (dir, k = 1) => { m.flash = k; if (dir) u.mbHitD.value.set(-dir.x, 0.3, -dir.z).normalize(); };
      m.update = (dt, brain) => {
        const r = m.root; r.x = brain.x; r.z = brain.z; r.yaw = brain.yaw; m.t += dt; m.brain = brain; group.position.set(r.x, land.at(r.x, r.z), r.z); group.rotation.y = r.yaw;
        actor.update(dt, r, brain, m); group.rotation.y = r.yaw; m.flash = Math.max(0, m.flash - dt * 5.5); m.blinkAt -= dt; if (m.blinkAt < 0) m.blinkAt = 1.6 + ((m.t * 7.13) % 1) * 3.4;
        const c = actor.c, bl = m.blinkAt < 0.13 ? Math.sin(m.blinkAt / 0.13 * Math.PI) : 0; u.mbOut.value = brain.dire ? 1 : 0; u.mbLid.value = Math.min(1, Math.max(c.lid, bl)); u.mbAnger.value = c.anger; u.mbSwell.value = c.swell; u.mbHit.value = m.flash; u.mbFade.value = m.fade; u.mbEyePow.value = (0.95 + 0.75 * m.glow) * m.dim * (1 + 0.9 * (brain.phase === 'wind' ? brain.u : 0)); mesh.visible = m.fade < 0.995;
      };
      // where a named spot of the body is in the world
      m.mark = (n, o) => { const k = body.marks[n]; actor.b.point(k.bone, k.p, o); return o.applyMatrix4(group.matrixWorld); };
      m.remove = () => { if (!live.delete(m)) return; scene.remove(group); idle.get(kind).push(it); };
      scene.add(group); live.add(m); return m;
    },
    update(dt, camera) {
      LIGHT.mbTime.value += dt; motes.begin(); cam.setFromMatrixPosition(camera.matrixWorld);
      for (const m of live) {
        if (!m.brain || m.fade > 0.98) continue; m.group.updateMatrixWorld(true); const r = m.root, s = m.size, lift = Math.max(0, m.actor.c.lift), a = (1 - m.fade) * 0.62 / (1 + lift * 2.4); m.actor.shadows(m, (x, z, sx, sz, k = 1) => { const c = Math.cos(r.yaw), n = Math.sin(r.yaw), X = r.x + (x * c + z * n) * s, Z = r.z + (z * c - x * n) * s; motes.put(K.shadow, X, land.at(X, Z) + (land.flat ? 0.013 : 0.03), Z, s * (1 + lift * 0.5), '#000', a * k, sx, sz, 0, r.yaw); }, motes);
      }
      motes.simulate(dt);
      for (const m of live) {
        if (!m.brain || m.fade > 0.6 || m.dim < 0.05) continue; const L = LOOKS[m.kind], wind = m.brain.phase === 'wind' ? Math.min(1, m.brain.u * 1.6) : 0, open = Math.max(0, 1 - 1.15 * m.mat.uniforms.mbLid.value) * (1 - m.fade * 1.6) * m.dim;
        for (const k of m.eyes) { if (m.actor.wreck && k.r > 0.06) continue; m.actor.b.point(k.bone, k.p, v).applyMatrix4(m.group.matrixWorld); const o = k.bone * 4, Q = m.actor.b.Q; w.set(k.p[0] > 0 ? 0.42 : -0.42, 0, 1).applyQuaternion(e.q ||= new THREE.Quaternion()).applyQuaternion(tmp.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3])).applyAxisAngle(UP, m.root.yaw).normalize(); e.copy(cam).sub(v); const d = e.length(), f = w.dot(e) / d, see = Math.min(1, Math.max(0, (f + 0.05) * 2.2)); if (see > 0.01) motes.put(K.halo, v.x, v.y, v.z, k.r * m.size * (2.4 + 0.95 * Math.min(8, d)), k.r > 0.06 ? '#ff7a10' : L.eye[1], see * (k.r > 0.06 ? 1 - m.fade : open) * m.glow * (1 + 1.6 * wind) * (0.55 - 0.3 * m.pale) * (LIGHT.mbUse.value ? 0.24 : 0.5 - 0.40 * Math.min(1, LIGHT.mbSky.value.y * 1.6)), k.r * m.size * 1.6); }
      }
      view.extra?.(motes, dt); motes.end();
    },
    // compile, upload and pre-build so that the first arrival costs nothing. many = { mouse: 4, ... }
    async warm(renderer, camera, many = {}) {
      const vis = motes.mesh.visible, seen = []; for (const k of kinds) { const need = many[k] ?? 1; while (idle.get(k).length < need) idle.get(k).push(build(k)); for (const it of idle.get(k)) { scene.add(it.group); it.actor.b.solve(); it.actor.b.write(); it.mesh.frustumCulled = false; it.mesh.visible = true; seen.push(it); } for (const x of LOOKS[k].variants) bodies[k].geometry(['body', ...x.parts]); }
      motes.mesh.visible = true; motes.mesh.geometry.instanceCount = 1; await renderer.compileAsync(scene, camera); const rt = new THREE.WebGLRenderTarget(4, 4), was = renderer.getRenderTarget(); const other = []; scene.traverse(o => { if (o.isMesh && o.visible && !o.name.startsWith('mob-')) { other.push(o); o.visible = false; } }); renderer.setRenderTarget(rt); renderer.render(scene, camera); for (const k of kinds) for (const x of LOOKS[k].variants) { const it = seen.find(s => s.kind === k); if (!it) continue; it.mesh.geometry = bodies[k].geometry(['body', ...x.parts]); renderer.render(scene, camera); } renderer.setRenderTarget(was); rt.dispose(); other.forEach(o => { o.visible = true; });
      for (const it of seen) { scene.remove(it.group); it.mesh.frustumCulled = true; } motes.mesh.visible = vis; motes.mesh.geometry.instanceCount = 0;
    },
    // the same with the game running: shapes, bodies and shaders one after the other
    async warmSteps(forge, scene, turn, many, target = null) {
      const items = []; for (const k of kinds) { for (const x of LOOKS[k].variants) { await turn(); bodies[k].geometry(['body', ...x.parts]); } while (idle.get(k).length + [...live].filter(m => m.kind === k).length < (many[k] ?? 1)) { await turn(); idle.get(k).push(build(k)); } for (const it of idle.get(k)) { await turn(); it.actor.b.solve(); it.actor.b.write(); items.push(...LOOKS[k].variants.slice(0, it === idle.get(k)[0] ? 9 : 1).map(x => ({ o: Object.assign(Object.create(it.mesh), { geometry: bodies[k].geometry(['body', ...x.parts]) }), m: it.mat }))); } }
      const all = [...items, { o: motes.mesh, m: motes.mesh.material }]; await forge.build(scene, all, turn); if (target) await forge.build(scene, all, turn, { draw: false, target });
    },
    dispose() { for (const m of [...live]) m.remove(); for (const l of idle.values()) for (const it of l) it.mesh.skeleton.dispose(); scene.remove(motes.mesh); motes.mesh.geometry.dispose(); motes.mesh.material.dispose(); mats.forEach(m => m.dispose()); Object.values(bodies).forEach(b => LOOKS[b.name] && b.geometry(['body']).dispose()); },
  };
  const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Quaternion(); e.q = new THREE.Quaternion();
  return view;
}
