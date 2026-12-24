// Writes down everything a place puts on the graphics card while it is up, so that leaving can hand all of it back. Three.js frees nothing by itself,
// and render targets made deep inside a light bake cannot be found from the outside later.
// geometry.userData.lists: other index lists it takes turns with; dispose() alone would only free the one in use
export function track(renderer, scene) {
  const targets = new Set(), things = new Set(), side = new Set(), set = renderer.setRenderTarget, add = scene.add, draw = renderer.render;
  renderer.setRenderTarget = function (rt, ...a) { if (rt) targets.add(rt); return set.call(renderer, rt, ...a); };
  scene.add = function (...o) { for (const x of o) things.add(x); return add.apply(scene, o); };
  // the full-screen scenes of a bake swap textures from one draw to the next, so they are looked at while they draw
  renderer.render = function (s, c) { if (s === scene && s.background?.isTexture) side.add(s.background); if (s !== scene && s.children.length < 4) for (const o of s.children) { if (o.geometry) side.add(o.geometry); for (const m of [].concat(o.material || [])) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v?.isDataTexture) side.add(v); } } return draw.call(renderer, s, c); };
  // Shader programs go too: three places with two worlds each make nearly four hundred. The browser keeps the finished ones on disk, so coming back costs little.
  return { targets, free(keep = []) {
    renderer.setRenderTarget = set; scene.add = add; renderer.render = draw; const skip = new Set(keep), tex = new Set(), n = { targets: targets.size, geometries: 0, textures: 0 }, mats = new Set();
    const texture = t => { if (t?.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture) tex.add(t); };
    const material = m => { if (!m || mats.has(m)) return; mats.add(m); for (const k in m) texture(m[k]); const u = renderer.properties.get(m).uniforms || m.uniforms; for (const k in u) { const v = u[k]?.value; Array.isArray(v) ? v.forEach(texture) : texture(v); } };
    const visit = o => { if (skip.has(o)) return; if (o.geometry) { const g = o.geometry, l = g.userData.lists || []; l.forEach((a, i) => { g.attributes['list' + i] = a; }); g.dispose(); l.forEach((a, i) => { delete g.attributes['list' + i]; }); n.geometries++; } for (const m of [].concat(o.material || [])) material(m); o.skeleton?.dispose(); for (const c of o.children) visit(c); };
    things.add(scene); things.forEach(visit); texture(scene.background); side.forEach(t => t.dispose()); side.clear(); tex.forEach(t => t.dispose()); mats.forEach(m => m.dispose()); targets.forEach(t => t.dispose()); renderer.renderLists.dispose();
    n.textures = tex.size; scene.clear(); scene.environment = scene.background = null; scene.onBeforeRender = () => {}; targets.clear(); things.clear(); return n;
  } };
}
