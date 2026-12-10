import * as THREE from 'three';
import { createRenderer, createPost } from '../engine/renderer.js';
import { installFog, createSky, buildEnvironment, SUN_DIR, SUN_COLOR, HAZE_COLOR } from '../engine/atmosphere.js';
import { createPlanarReflection, REFLECT_LAYER } from '../fx/reflection.js';
import { createPadRing, createJetMaterial, createMotes, createSkyShadows } from '../fx/effects.js';
import { createMaterials } from './materials.js';
import { winNight } from './windows.js';
import { createBatcher } from './batch.js';
import { createCollision } from './collision.js';
import { createGround } from './ground.js';
import { buildPlaza, kiosk } from './plaza.js';
import { buildAtrium } from './atrium.js';
import { buildBlocks } from './blocks.js';
import { buildVista } from './vista.js';
import { buildSkyline } from './skyline.js';
import { buildTraffic } from './traffic.js';
import { buildSites } from './sites.js';
import { buildFurnish } from './furnish.js';
import { buildBackdrop } from './backdrop.js';
import { createBillboards, addTowerAds } from './holo.js';
import { swayFoliage, fadeMaterial, makeLeafAtlas, createLeafMaterial, FADE_GLSL } from './foliage.js';
import { D2R } from './geo.js';
import { bakeGroundAO, MAX_CONTACTS } from './groundao.js';
import { LIVE_ROBOTS } from '../actors/robots.js';
import { BRIGHTLINE } from './brightline.js';
import { createRelayFx } from '../fx/relay.js';
import { createBreakables } from './breakables.js';
import { createRain } from './rain.js';
import { bakeCrowdAtlas, createFarCrowdMaterial, addFarCrowd } from './farcrowd.js';
import { TERRACES } from './verdant.js';
import { ARCOLOGY, ARCOLOGY_SERVERS } from './nexus.js';
import { PORTSIDE } from './portside.js';
import { STACKS } from './stacks.js';
import { HOME } from './home.js';
import { SOCKET, buildSocketFront } from './socket.js';
import { SALON } from './salon.js';
import { HALL, GARDEN } from './humanplaces.js';
import { CLINIC, GYM } from './humanplaces2.js';
import { SHOWROOM, buildShowroomFront } from './showroom.js';
import { SPINE } from './spine.js';
import { HULLSIDE } from './hullside.js';
import { MERIDIAN } from './meridian.js';
import { HELM } from './helm.js';
import { LANDFALL } from './landfall.js';

export const LAYOUT = {
  bounds: { x0: -58, x1: 47.5, z0: -97, z1: 79 },
  balconies: [[-42, 7], [8, 7]],
  atrium: { cx: -8, cz: -6, th0: 205 * D2R, th1: 325 * D2R },
  terrace: { z: 38, y: 2.4, x0: -50, x1: 36, stairs: [-10, 10], stairZ0: 32 },
  fountain: { x: 0, z: 0 },
  kiosk: { x: -15, z: 13, rot: 0.6 },
  brokerage: { x: -16, z: 24, rot: 0.9 },
  agency: { x: 17, z: 25, rot: -0.9 },
  ckiosk: { x: -26, z: 22, rot: 1.1 },
  pad: { x: 15, z: 15 },
  spawn: { x: 0, z: 24 },
};

const _v = new THREE.Vector3(), _b = new THREE.Vector2();

function buildAurum(ctx, onProgress) {
  createGround(ctx);
  buildPlaza(ctx);
  if (HOME.sandbox) kiosk(ctx, LAYOUT.brokerage, { ad: ['BOT BROKERAGE', 'WORKER BOTS • BUY • UPGRADE', 3, '#3a2350'], sign: 'BOT BROKERAGE', id: 'brokerage', label: 'Bot Brokerage', ring: [1.0, 0.7, 0.35] });
  if (HOME.sandbox) kiosk(ctx, LAYOUT.agency, { ad: ['LETTING AGENCY', 'HOMES • VIEWINGS • MOVE IN', 7, '#1d4a3c'], sign: 'LETTING AGENCY', id: 'agency', label: 'Letting agency', ring: [0.45, 1.0, 0.7] });
  if (HOME.sandbox) kiosk(ctx, LAYOUT.ckiosk, { ad: ['RIDER JOBS', 'POST • PICK UP • GET PAID', 5, '#4a1d42'], sign: 'CONTRACT KIOSK', id: 'ckiosk', label: 'Contract kiosk', ring: [0.8, 0.55, 1.0] });
  if (HOME.sandbox) buildSocketFront(ctx, HOME.sandbox.clock);
  if (HOME.sandbox) buildShowroomFront(ctx, HOME.sandbox.clock);
  buildFurnish(ctx);
  onProgress(0.5, 'Raising the Atrium…');
  buildAtrium(ctx);
  buildBlocks(ctx);
  buildVista(ctx);
  buildBackdrop(ctx);
  buildSites(ctx);
  onProgress(0.65, 'Building the skyline…');
  buildSkyline(ctx);
  buildTraffic(ctx);
}

// Everything a district changes about the light. Aurum = the P1 look, unchanged.
const AURUM_AMBIENCE = {
  sun: [SUN_COLOR.r, SUN_COLOR.g, SUN_COLOR.b], sunI: 3.3, hemiSky: 0xbcd4ff, hemiGround: 0x8a7358, hemiI: 0.3,
  fog: [HAZE_COLOR.r, HAZE_COLOR.g, HAZE_COLOR.b], fogDensity: 0.00055, env: 0.75,
  gain: [1.05, 1.0, 0.93], lift: [0.01, 0.006, 0.0], sat: 1.16, contrast: 1.14,
};

export const DISTRICT_DEFS = {
  aurum_plaza: {
    id: 'aurum_plaza', name: 'Aurum Plaza', layout: LAYOUT, bounds: LAYOUT.bounds, build: buildAurum, ambience: AURUM_AMBIENCE,
    spawnPoints: (L) => ({ player: [L.spawn.x, L.spawn.z], kiosk: [L.kiosk.x, L.kiosk.z + 2.5], pad: [L.pad.x, L.pad.z], relay: [27, 31.5], socket: [20, -64.4], showroom: [-22.5, -64.4], agency: [L.agency.x - 1.6, L.agency.z + 2.4], ckiosk: [L.ckiosk.x + 2.2, L.ckiosk.z + 1.2] }),
  },
  brightline: BRIGHTLINE,
  terraces: TERRACES,
  arcology: ARCOLOGY,
  arcology_servers: ARCOLOGY_SERVERS,
  portside: PORTSIDE,
  stacks: STACKS,
  home: HOME,
  socket: SOCKET,
  salon: SALON,
  hall: HALL,
  garden: GARDEN,
  clinic: CLINIC,
  gym: GYM,
  showroom: SHOWROOM,
  spine: SPINE,
  hullside: HULLSIDE,
  meridian: MERIDIAN,
  helm: HELM,
  landfall: LANDFALL,
};
export const DISTRICT_IDS = Object.keys(DISTRICT_DEFS);
// [{id, label}] for pickers (the ?dev panel); world.districtList() returns the same
export const DISTRICT_LIST = DISTRICT_IDS.map((id) => ({ id, label: DISTRICT_DEFS[id].name }));
// ids the P3 brief used; the sim (js/data/districts.js) uses the canonical ones
export const DISTRICT_ALIASES = { verdant: 'terraces', verdant_terraces: 'terraces', nexus: 'arcology', nexus_arcology: 'arcology', nexus_servers: 'arcology_servers', docks: 'portside', spaceport: 'portside', the_stacks: 'stacks', undercity: 'stacks', pod_4471: 'home', pod: 'home', the_spine: 'spine', hull: 'hullside', meridian_wreck: 'meridian', wreck: 'meridian', the_helm: 'helm', bridge: 'helm', verdance: 'landfall', verdance_landfall: 'landfall' };
const canon = (id) => DISTRICT_ALIASES[id] || id;


export function createWorld(canvas, { quality, toneMapping = 'aces', onProgress = () => {}, district = null } = {}) {
  const tier = quality;
  const Q = new URLSearchParams(location.search);
  district = canon(district || Q.get('district') || 'aurum_plaza');
  if (!DISTRICT_DEFS[district]) district = 'aurum_plaza';
  installFog();
  const renderer = createRenderer(canvas, tier, toneMapping);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(HAZE_COLOR.clone(), 0.00055);
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.5, 3000);
  camera.layers.enable(REFLECT_LAYER);

  const time = { value: 0 };
  const pxScale = { value: 1 };
  const reflection = createPlanarReflection(renderer, { scale: tier.reflect, planeY: 0, samples: tier.mirrorMsaa || 0 });
  // med: the mirror re-renders every other frame (the texture keeps its own world→texture matrix, so the floor still
  // lines up while the camera moves; only moving reflections update at 30 Hz)
  reflection.skip = tier.reflectSkip || 0;
  const sky = createSky();
  scene.add(sky);
  const skyEnv = buildEnvironment(renderer, tier.envSize);
  scene.environment = skyEnv;
  const sunDir = SUN_DIR.clone();
  scene.environmentIntensity = 0.75;
  onProgress(0.2, 'Lighting the sky…');

  const sun = new THREE.DirectionalLight(SUN_COLOR, 3.3);
  sun.position.copy(SUN_DIR).multiplyScalar(90);
  sun.layers.enable(REFLECT_LAYER);
  sun.target.layers.enable(REFLECT_LAYER);
  if (tier.shadowMap) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(tier.shadowMap, tier.shadowMap);
    const S = 22;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 1, far: 220 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    sun.shadow.radius = 3;
  }
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbcd4ff, 0x8a7358, 0.3);
  hemi.layers.enable(REFLECT_LAYER);
  scene.add(hemi);

  const M = createMaterials(reflection, tier, time);
  const fade = { uFadeVP: { value: new THREE.Matrix4() }, uFadeS: { value: new THREE.Vector4(0, 0, 1, 1) }, uFadeD: { value: 0 }, uFadeY: { value: 0 }, uFadeK: { value: 0 }, uFadeOn: { value: 0 } };
  let fadeSet = false, fadeK = 0;
  const fadeAt = new THREE.Vector3(), _fv = new THREE.Vector3();
  swayFoliage(M.foliage, time, fade);
  M.leaves = createLeafMaterial(makeLeafAtlas(), time, fade);
  M.leaves.name = 'leaves';
  // anything tall enough to stand between the camera and the player dithers away around them
  for (const k of ['bark', 'chrome', 'darkMetal', 'gold', 'stone', 'stoneUpper', 'glassRail', 'canopyA', 'warmGlow', 'blueGlow', 'facade', 'facadeWarm', 'shopGlow', 'officeGlow', 'uber']) fadeMaterial(M[k], fade, { a2c: tier.msaa > 0 });
  const farN = /[?&]nofar/.test(location.search) ? 0 : tier.farCrowd || 0;
  const farAtlas = farN ? bakeCrowdAtlas(renderer, scene.environment) : null;
  if (farAtlas) { M.farCrowd = createFarCrowdMaterial(farAtlas.texture, time, { a2c: tier.msaa > 0 }); M.farCrowd.userData.atlas = farAtlas; if (M.farCrowd.userData.mirror) M.farCrowdMirror = M.farCrowd.userData.mirror; }
  const col = createCollision(LAYOUT.bounds);
  const jetMaterial = createJetMaterial(time);
  const makePadRing = (r, c, busy) => createPadRing(time, r, c, busy);
  // materials/textures that outlive a district
  const shared = new Set([jetMaterial]);
  for (const k in M) if (M[k]?.isMaterial) shared.add(M[k]);
  const sharedTex = new Set();
  for (const m of shared) for (const v of Object.values(m)) if (v?.isTexture) sharedTex.add(v);
  for (const k in M.stoneTex) for (const v of Object.values(M.stoneTex[k])) if (v?.isTexture) sharedTex.add(v);

  const near = [];
  const motes = createMotes(time, pxScale, tier.name === 'low' ? 80 : 220);
  scene.add(motes);
  const skyShadows = createSkyShadows(time, tier.name === 'low' ? 2 : 5);
  scene.add(skyShadows.mesh);
  const shadowAnchor = new THREE.Vector3();

  const post = createPost(renderer, scene, camera, tier);
  const relayFx = createRelayFx(post);
  const listeners = [];
  const expQ = Q.get('exp');

  // ---- districts: every static thing lives under one Group with its own ctx (collision is reset in place) ----
  let D = null;
  function applyAmbience(a) {
    sun.color.setRGB(...a.sun); sun.intensity = a.sunI;
    hemi.color.set(a.hemiSky); hemi.groundColor.set(a.hemiGround); hemi.intensity = a.hemiI;
    scene.fog.color.setRGB(...a.fog); scene.fog.density = a.fogDensity;
    scene.environmentIntensity = a.env;
    const g = post.grade.uniforms;
    g.uGain.value.set(...a.gain); g.uLift.value.set(...a.lift); g.uSat.value = a.sat; g.uContrast.value = a.contrast;
    if (!expQ && a.exposure) renderer.toneMappingExposure = a.exposure;
    else if (!expQ) renderer.toneMappingExposure = 0.85;
    sunDir.copy(a.sunDir ? new THREE.Vector3(...a.sunDir).normalize() : SUN_DIR);
    sky.material.uniforms.uSun.value.copy(a.skySun ? new THREE.Vector3(...a.skySun).normalize() : sunDir); sky.material.uniforms.uDusk.value = a.dusk || 0;
    // interiors: no sky dome, cloud shadows or sun motes; their own env map (built by the district, disposed with it)
    const inside = !!a.interior;
    sky.visible = !inside; skyShadows.mesh.visible = !inside; motes.visible = !inside;
    scene.background = inside ? new THREE.Color(a.background ?? 0x05070a) : null;
    scene.environment = D?.ctx.env || skyEnv;
    baseExp = renderer.toneMappingExposure;
    applySky();
  }
  // P4 time of day + scheduled rain over the district's own light (open-sky districts only; interiors and space ignore it)
  const tod = { night: 0, rain: 0 };
  let baseExp = 0.85;
  const rain = createRain(time, { count: tier.name === 'low' ? 700 : 1800 });
  scene.add(rain.mesh);
  const MOON = new THREE.Color(0.5, 0.62, 1.0), NIGHT_FOG = new THREE.Color(0.035, 0.05, 0.1), RAIN_FOG = new THREE.Color(0.42, 0.45, 0.5), NIGHT_HEMI = new THREE.Color(0.22, 0.3, 0.55);
  function applySky() {
    const a = D?.def.ambience;
    if (!a) return;
    const open = !a.interior, n = open ? tod.night : 0, r = open ? tod.rain : 0;
    sun.color.setRGB(...a.sun).lerp(MOON, n); sun.intensity = a.sunI * (1 - 0.8 * n) * (1 - 0.5 * r);
    if ('intensity' in sun.shadow) sun.shadow.intensity = 1 - 0.45 * n - 0.35 * r * (1 - n);
    hemi.color.set(a.hemiSky).lerp(NIGHT_HEMI, n); hemi.intensity = a.hemiI * (1 - 0.2 * n);
    scene.fog.color.setRGB(...a.fog).lerp(RAIN_FOG, r * 0.6).lerp(NIGHT_FOG, n); scene.fog.density = a.fogDensity * (1 + 2.5 * r) * (1 + 0.6 * n);
    scene.environmentIntensity = a.env * (1 - 0.65 * n) * (1 - 0.25 * r);
    post.grade.uniforms.uSat.value = a.sat * (1 - 0.12 * r);
    sky.material.uniforms.uNight.value = n; sky.material.uniforms.uRain.value = r; winNight.value = n;
    if (!expQ) renderer.toneMappingExposure = baseExp * (1 + 0.2 * n);
    rain.set(r);
  }
  function disposeDistrict(d) {
    scene.remove(d.group);
    const mats = new Set(), texs = new Set();
    d.group.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) if (!shared.has(m)) mats.add(m);
    });
    for (const m of mats) {
      for (const v of Object.values(m)) if (v?.isTexture && !sharedTex.has(v)) texs.add(v);
      for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture && !sharedTex.has(u.value)) texs.add(u.value);
      m.dispose();
    }
    for (const t of texs) t.dispose();
    for (const t of Object.values(d.ctx.cache)) t?.isTexture && t.dispose();
    d.ctx.groundAOBake?.rt.dispose();
    for (const f of d.ctx.disposers || []) f();
    if (d.ctx.env) (d.ctx.env.userData.rt || d.ctx.env).dispose();
  }
  function buildDistrict(id, progress = () => {}) {
    const t0 = performance.now();
    const def = DISTRICT_DEFS[id];
    const group = new THREE.Group();
    group.name = 'district:' + id;
    scene.add(group);
    col.reset(def.bounds);
    const ctx = {
      scene: group, root: scene, renderer, camera, M, col, tier, time, pxScale, reflection, layout: def.layout, district: id,
      batch: createBatcher({ cell: def.batchCell || 56, uber: /[?&]nouber/.test(location.search) ? null : M.uber }),
      updaters: [], interactables: [], cache: {}, stats: {}, gather: [], billboards: [], faceCam: [], farSky: [], disposers: [],
      jetMaterial, makePadRing, get focus() { return world.focus; }, fadeMat: (m) => fadeMaterial(m, fade, { a2c: tier.msaa > 0 }),
    };
    // districts with no mirror floor skip the planar-reflection pass (set before build: materials check it)
    reflection.enabled = tier.reflect > 0 && def.mirror !== false;
    if (def.env) ctx.env = def.env(renderer, tier);
    def.build(ctx, progress);
    if (M.farCrowd && def.farCrowd !== 0) addFarCrowd(ctx, M.farCrowd, Math.round(farN * (def.farCrowd ?? 1)), { extra: def.farLanes || [] });
    const built = ctx.batch.build(group);
    if (!/[?&]noads/.test(location.search)) addTowerAds(ctx, def.adOrigins || [[0, 0], [0, 30], [-20, -30], [20, -40]], { count: def.adCount || 8 });
    // holo signs/posters fade out (alpha) instead of dithering
    group.traverse((o) => {
      const m = o.material;
      if (!m?.isShaderMaterial || !m.uniforms?.uBright || m.userData.faded) return;
      m.userData.faded = true;
      Object.assign(m.uniforms, fade);
      m.fragmentShader = m.fragmentShader.replace('#include <fog_pars_fragment>', '#include <fog_pars_fragment>\n' + FADE_GLSL)
        .replace('#include <fog_fragment>', 'gl_FragColor.a *= 1.0 - 0.85 * hfFade( vFogWorldPos, vFogDepth );\n#include <fog_fragment>');
    });
    ctx.stats.staticMeshes = built.meshes; ctx.stats.staticTris = built.tris;
    if (ctx.groundAO && !/[?&]noao/.test(location.search)) {
      const ao = bakeGroundAO(renderer, scene, def.bounds, { root: group });
      ctx.groundAO.tAO.value = ao.texture; ctx.groundAO.uAOMat.value.copy(ao.uvMat); ctx.groundAO.uAOOn.value = 1;
      ctx.stats.groundAO = { meshes: ao.meshes, size: ao.size }; ctx.groundAOBake = ao;
    }
    const L = def.layout, sp = def.spawnPoints(L);
    const v = (p) => new THREE.Vector3(p[0], col.groundAt(p[0], p[1]), p[1]);
    const d = {
      id, def, group, ctx,
      info: { id, name: def.name, city: 'Halcyon', bounds: def.bounds, layout: L, crowd: def.crowd || null,
        // movement flags gameplay can read: gravity scale (1 = normal), mag boots, vacuum (no air: no sound carry / breath fx)
        gravity: def.gravity ?? 1, magBoots: !!def.magBoots, vacuum: !!def.vacuum, zeroG: !!def.zeroG },
      spawnPoints: Object.fromEntries(Object.entries(sp).map(([k, p]) => [k, v(p)])),
      billboards: createBillboards(ctx),
    };
    ctx.breakables ||= createBreakables(ctx, []);
    ctx.stats.buildMs = Math.round(performance.now() - t0);
    return d;
  }

  const world = {
    renderer, scene, camera, sun, hemi, post, reflection, tier, time, collision: col,
    get ctx() { return D.ctx; },
    // night 0..1, rain 0..1 (cheap: light/fog/sky uniforms only; the env map is dimmed, not rebuilt)
    setSky({ night = tod.night, rain: rn = tod.rain } = {}) {
      if (Math.abs(night - tod.night) < 0.002 && Math.abs(rn - tod.rain) < 0.002) return;
      tod.night = night; tod.rain = rn; applySky();
    },
    get sky() { return { ...tod, open: !D.def.ambience.interior }; },
    districts: DISTRICT_IDS,
    districtList: () => DISTRICT_LIST.map((d) => ({ ...d })),
    district: null, sites: null, billboards: null, spawnPoints: null, interactables: null, breakables: null,
    groundAt: (x, z) => col.groundAt(x, z),
    blocked: (x, z, r) => col.blocked(x, z, r),
    focus: new THREE.Vector3(),
    fade,
    // fn(world, districtId) after every district swap (crowd re-homes itself here)
    onDistrict(fn) { listeners.push(fn); return () => listeners.splice(listeners.indexOf(fn), 1); },
    // Swap districts in place: disposes the old geometry/materials/textures, builds the new one, re-points
    // sites/interactables/collision/spawnPoints/billboards/breakables and applies its light. Synchronous; returns build ms.
    loadDistrict(id, { compile = true } = {}) {
      const t0 = performance.now();
      id = canon(id);
      if (!DISTRICT_DEFS[id]) throw new Error('unknown district ' + id);
      if (D) disposeDistrict(D);
      D = buildDistrict(id);
      applyAmbience(D.def.ambience);
      world.district = D.info; world.sites = D.ctx.sites || []; world.interactables = D.ctx.interactables;
      world.spawnPoints = D.spawnPoints; world.billboards = D.billboards; world.breakables = D.ctx.breakables || null;
      if (compile && world.ready) renderer.compile(scene, camera);
      for (const f of listeners.slice()) { try { f(world, id); } catch (e) { console.error('onDistrict listener failed', e); } }
      return Math.round(performance.now() - t0);
    },
    // Light-tunnel transition: streaks + zoom blur to white, swap at the peak (onSwap(world) → place the player there),
    // then back out. Resolves when the view is clear. toId === current district just plays the tunnel.
    relayTransition(toId, { onSwap = null, inS = 0.85, holdS = 0.15, outS = 0.9 } = {}) {
      return relayFx.run({ inS, holdS, outS, swap: () => {
        const ms = toId && canon(toId) !== D.id ? world.loadDistrict(toId) : 0;
        onSwap?.(world, toId);
        return ms;
      } });
    },
    // Lift between arcology floors (each floor is its own district id): the same tunnel, shorter. onSwap(world, toId)
    // should put the player on world.spawnPoints.lift.
    liftTransition(toId, { onSwap = null } = {}) {
      return world.relayTransition(toId, { onSwap, inS: 0.45, holdS: 0.1, outS: 0.55 });
    },
    // see-through capsule from the camera to a world point (the player); call every frame, or the fade switches off
    setFadeTarget(p) {
      fadeAt.set(p.x, p.y + 1.0, p.z);
      fadeSet = true;
    },
    resize(w, h, dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const b = renderer.getDrawingBufferSize(new THREE.Vector2());
      reflection.setSize(b.x, b.y);
      post.setSize(w, h, dpr);
      pxScale.value = b.y / (2 * Math.tan(camera.fov * D2R / 2));
    },
    // governor stage 2, one-way. Returns false when the step changes nothing on this tier.
    degrade(step) {
      const mats = () => { const set = new Set(); scene.traverse((o) => { for (const m of [].concat(o.material || [])) set.add(m); }); for (const k in M) if (M[k]?.isMaterial) set.add(M[k]); return set; };
      if (step === 'msaa') {
        if (!tier.msaa) return false;
        tier.msaa = 0;
        const rt = post.composer.renderTarget2; rt.samples = 0; rt.dispose();
        for (const m of mats()) if (m.alphaToCoverage) { m.alphaToCoverage = false; if (m.defines) delete m.defines.HF_A2C; if (m.userData.cutout) m.alphaTest = m.userData.cutout; m.needsUpdate = true; }
        // the far crowd's a2c shader needs MSAA: use its cutout copy everywhere, mirror included
        const cut = M.farCrowdMirror;
        if (cut) {
          M.farCrowd = cut; M.farCrowdMirror = null;
          scene.traverse((o) => { if (o.name === 'farCrowd') { o.material = cut; o.layers.enable(REFLECT_LAYER); } else if (o.name === 'farCrowdMirror') o.visible = false; });
        }
        return true;
      }
      if (step === 'mirror') {
        if (!reflection.enabled || reflection.skip >= 1) return false;
        reflection.skip = 1;
        return true;
      }
      if (step === 'shadows') {
        if (!renderer.shadowMap.enabled || renderer.shadowMap.type === THREE.PCFShadowMap) return false;
        tier.shadowSoft = false;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        for (const m of mats()) m.needsUpdate = true;
        return true;
      }
      return false;
    },
    update(dt) {
      time.value += dt;
      relayFx.update(dt);
      const ctx = D.ctx;
      for (const u of ctx.updaters) u(dt, time.value);
      camera.getWorldDirection(_v); _v.y = 0;
      const lead = _v.lengthSq() > 1e-6 ? _v.normalize() : _v.set(0, 0, 0);
      for (const m of ctx.faceCam) m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z);
      // shadow frustum follows the focus (led a little toward where the camera looks), snapped to texels to stop shimmering
      if (sun.castShadow) {
        const f = world.focus, texel = (2 * 22) / tier.shadowMap;
        const fx = Math.round((f.x + lead.x * 6) / texel) * texel, fz = Math.round((f.z + lead.z * 6) / texel) * texel;
        sun.target.position.set(fx, f.y, fz);
        sun.position.set(fx + sunDir.x * 90, f.y + sunDir.y * 90, fz + sunDir.z * 90);
        sun.target.updateMatrixWorld();
      } else sun.position.copy(sunDir).multiplyScalar(90);
      motes.material.uniforms.uCenter.value.copy(world.focus);
      if (rain.mesh.visible) rain.set(tod.rain * (D.def.ambience.interior ? 0 : 1), camera.position);
      // soft contact disks under the robots nearest the focus
      if (ctx.groundAO) {
        near.length = 0;
        for (const b of LIVE_ROBOTS) {
          if (b.hover || !b.root.parent || !b.root.visible) continue;
          const p = b.root.getWorldPosition(_v);
          if (Math.abs(p.y - col.groundAt(p.x, p.z)) > 0.3) continue;
          const d = (p.x - world.focus.x) ** 2 + (p.z - world.focus.z) ** 2;
          if (d < 900) near.push([d, p.x, p.z, b.radius]);
        }
        near.sort((a, b) => a[0] - b[0]);
        const C = ctx.groundAO.uContacts.value;
        for (let i = 0; i < MAX_CONTACTS; i++) { const n = near[i]; if (n) C[i].set(n[1], n[2], n[3] * 2.2); else C[i].z = 0; }
      }
      shadowAnchor.set(Math.round(world.focus.x / 60) * 60, 0, Math.round(world.focus.z / 60) * 60);
      skyShadows.update(dt, shadowAnchor);
    },
    render(dt) {
      renderer.info.reset();
      fade.uFadeOn.value = 0;
      reflection.update(scene, camera);
      fadeK += ((fadeSet ? 1 : 0) - fadeK) * (1 - Math.exp(-(dt || 0.016) / 0.07));
      if (fadeK < 0.003) fadeK = 0;
      fadeSet = false;
      fade.uFadeK.value = fadeK; fade.uFadeOn.value = fadeK > 0 ? 1 : 0;
      if (fadeK > 0) {
        camera.updateMatrixWorld();
        fade.uFadeVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const D = Math.max(0.5, -_fv.copy(fadeAt).applyMatrix4(camera.matrixWorldInverse).z), pe = camera.projectionMatrix.elements;
        _fv.copy(fadeAt).applyMatrix4(fade.uFadeVP.value);
        fade.uFadeS.value.set(_fv.x, _fv.y, 1.6 * pe[0] / D, 1.95 * pe[5] / D);
        fade.uFadeD.value = D; fade.uFadeY.value = fadeAt.y - 1.0;
      }
      // the skyline only shows in the mirror while the view's top edge is below the horizon
      camera.getWorldDirection(_v);
      const hideSky = Math.asin(Math.max(-1, Math.min(1, _v.y))) + camera.fov * D2R * 0.5 < -0.04;
      const far = D.ctx.farSky;
      if (hideSky) for (const m of far) m.visible = false;
      post.render(dt);
      if (hideSky) for (const m of far) m.visible = true;
    },
  };
  onProgress(0.35, 'Laying the marble…');
  world.loadDistrict(district, { compile: false });
  world.ready = true;
  world.resize(innerWidth, innerHeight, tier.dpr);
  onProgress(0.8, 'Waking the citizens…');
  return world;
}
