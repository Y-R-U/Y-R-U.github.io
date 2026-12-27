// Writes down everything a place puts on the graphics card while it is up, so that leaving can hand all of it back. Three.js frees nothing by itself,
// and render targets made deep inside a light bake cannot be found from the outside later.
// geometry.userData.lists: other index lists it takes turns with; dispose() alone would only free the one in use
export function track(renderer, scene) {
  const targets = new Set(), things = new Set(), side = new Set(), set = renderer.setRenderTarget, add = scene.add, draw = renderer.render;
  renderer.setRenderTarget = function (rt, ...a) { if (rt) targets.add(rt); return set.call(renderer, rt, ...a); };
  scene.add = function (...o) { for (const x of o) { things.add(x); if (mine) own.add(x); } return add.apply(scene, o); };
  // the full-screen scenes of a bake swap textures from one draw to the next, so they are looked at while they draw
  renderer.render = function (s, c) { if (s === scene && s.background?.isTexture) side.add(s.background); if (s !== scene && s.children.length < 4) for (const o of s.children) { if (o.geometry) side.add(o.geometry); for (const m of [].concat(o.material || [])) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v?.isDataTexture) side.add(v); } } return draw.call(renderer, s, c); };
  const hook = [renderer.setRenderTarget, renderer.render], hang = on => { [renderer.setRenderTarget, renderer.render] = on ? hook : [set, draw]; }; let up = true, mine = true; const own = new Set();
  const pixel = t => { const f = t.type === 1016 ? 2 : t.type === 1015 ? 4 : 1; return f * ({ 1028: 1, 1030: 2, 1026: 4 }[t.format] || 4); };
  // everything under `roots`, once: f.geometry, f.material, f.texture
  function walk(roots, skip, f) {
    const tex = new Set(), mats = new Set(), texture = t => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && !tex.has(t)) { tex.add(t); f.texture?.(t); } };
    const material = m => { if (!m || mats.has(m)) return; mats.add(m); for (const k in m) texture(m[k]); const u = renderer.properties.get(m).uniforms || m.uniforms; for (const k in u) { const v = u[k]?.value; Array.isArray(v) ? v.forEach(texture) : texture(v); } f.material?.(m); };
    const visit = o => { if (skip.has(o)) return; if (o.geometry) f.geometry?.(o.geometry); [].concat(o.material || []).forEach(material); if (o.skeleton) f.skeleton?.(o.skeleton); for (const c of o.children) visit(c); }; roots.forEach(visit); return { tex, mats, texture };
  }
  const drop = g => { const l = g.userData.lists || []; l.forEach((a, i) => { g.attributes['list' + i] = a; }); g.dispose(); l.forEach((a, i) => { delete g.attributes['list' + i]; }); };
  // Shader programs go too: three places with two worlds each make nearly four hundred. The browser keeps the finished ones on disk, so coming back costs little.
  const api = { targets,
    // what is added while this is on belongs to the place, anything else is there for one visit
    building(on) { mine = on; },
    // The place is left standing, the guests are let go of, except `stay`. skip: what travels on. Answers the materials that nobody uses any more.
    sleep(stay = [], skip = []) {
      const ours = new Set([...own, ...stay]), hold = new Set(), guests = [...things].filter(o => !ours.has(o)); for (const o of guests) { things.delete(o); if (!skip.includes(o)) o.removeFromParent(); }
      const no = new Set([...skip, ...stay]), base = walk([scene, ...ours], new Set(skip), { geometry: g => hold.add(g) }), gone = walk(guests, no, { geometry: g => { if (!hold.has(g)) drop(g); }, texture: t => { if (!base.tex.has(t)) t.dispose(); }, skeleton: q => q.dispose() });
      hang(false); up = false; renderer.renderLists.dispose(); return [...gone.mats].filter(m => !base.mats.has(m));
    },
    wake() { hang(true); up = true; },
    // what it holds on the graphics card: thing -> bytes, about. Places share some of it.
    weigh(skip = []) {
      const w = new Map(), add = a => { if (a?.array) w.set(a.array, a.array.byteLength); };
      walk([scene, ...things], new Set(skip), { geometry: g => { for (const k in g.attributes) add(g.attributes[k].isInterleavedBufferAttribute ? g.attributes[k].data : g.attributes[k]); add(g.index); (g.userData.lists || []).forEach(add); }, texture: t => { const i = t.image; if (i?.width && renderer.properties.get(t).__webglTexture) w.set(t, i.width * i.height * (i.depth || 1) * pixel(t) * (t.generateMipmaps && t.minFilter > 1007 ? 1.33 : 1)); } });
      for (const t of targets) if (renderer.properties.get(t).__webglFramebuffer) w.set(t, t.width * t.height * (t.depth || 1) * (t.isWebGLCubeRenderTarget ? 6 : 1) * (pixel(t.texture) * (1 + (t.samples || 0)) + (!t.depthBuffer ? 0 : t.depthTexture?.type === 1012 ? 2 : 4))); return w;
    },
    // done: what becomes of a material
    free(keep = [], done = m => m.dispose()) {
    if (up) hang(false); scene.add = add; const n = { targets: targets.size, geometries: 0, textures: 0 };
    things.add(scene); const { tex, mats, texture } = walk(things, new Set(keep), { geometry: g => { drop(g); n.geometries++; }, skeleton: q => q.dispose() }); texture(scene.background); side.forEach(t => t.dispose()); side.clear(); tex.forEach(t => t.dispose()); mats.forEach(done); targets.forEach(t => t.dispose()); renderer.renderLists.dispose();
    n.textures = tex.size; scene.clear(); scene.environment = scene.background = null; scene.onBeforeRender = () => {}; targets.clear(); things.clear(); return n;
  } };
  return api;
}
