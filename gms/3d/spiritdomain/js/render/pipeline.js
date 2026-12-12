import * as THREE from 'three';
import { SIN_P, COS_P, TPM, ZOOM_MAX, PX } from '../config.js';
import { rgb } from './px.js';
import * as S from './shaders.js';

// Deferred pixel pipeline. Per frame: light grid -> shadow -> g-buffer (albedo+emissive, normal+flag, depth) -> light,
// outline, fog, reflections in one pass -> additive fx -> bloom -> grade + dither -> one nearest blit with a sub-texel shift.
const lin = (hex, k = 1) => { const c = rgb(hex); return new THREE.Color().setRGB((c[0] / 255) ** 2 * k, (c[1] / 255) ** 2 * k, (c[2] / 255) ** 2 * k); };
const DIST = 90;

export function createPipeline(canvas, look, quality) {
  let q = quality;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.autoClear = true; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; renderer.setClearColor(0x000000, 0);
  const gl = renderer.getContext();
  const scene = new THREE.Scene(), fx = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, DIST * 2);
  camera.up.set(0, 1, 0); camera.rotation.set(-Math.asin(SIN_P), 0, 0);
  const sunDir = new THREE.Vector3(-0.62, 0.72, 0.36).normalize();
  const sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140);

  // Values every g-buffer material shares (the same uniform objects are handed out, so one write reaches all).
  const shared = { uTime: { value: 0 }, uHole: { value: new THREE.Vector4() }, uWorldTexel: { value: new THREE.Vector2() }, uView: { value: new THREE.Vector2(1, 1) } };

  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quadScene = new THREE.Scene(), quad = new THREE.Mesh(tri); quad.frustumCulled = false; quadScene.add(quad);
  const nullCam = new THREE.Camera();
  const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.FULL_VERT, fragmentShader: frag, uniforms: { uUsed: { value: new THREE.Vector2(1, 1) }, uTexel: { value: new THREE.Vector2() }, ...uniforms }, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  const u = (v) => ({ value: v });

  const mLit = pass(S.LIT_FRAG, {
    uA: u(null), uN: u(null), uD: u(null), uShadow: u(null), uHalf: u(new THREE.Vector2()), uCam: u(new THREE.Vector3()), uNear: u(0), uFar: u(1), uTime: shared.uTime, uWorldTexel: shared.uWorldTexel, uHole: shared.uHole,
    uShadowMat: u(new THREE.Matrix4()), uSun: u(sunDir), uShadowOn: u(1), uShadowTexel: u(1 / 1024),
    uInKey: u(0), uInAmb: u(0), uOutKey: u(0), uOutAmb: u(0), uFog: u(0), uRim: u(0), uEdgeGlow: u(0), uInk: u(0), uOutSat: u(0), uFogI: u(0), uWetSky: u(new THREE.Color(0.3, 0.2, 0.2)), uLightGrid: u(null), uGrid: u(new THREE.Vector4()), uHD: u(null),
  }, { AO: 1, SSR: 1 });
  const mBright = pass(S.BRIGHT_FRAG, { uT: u(null), uThresh: u(0.62) });
  const mBlur = pass(S.BLUR_FRAG, { uT: u(null), uDir: u(new THREE.Vector2()) });
  const mGrade = pass(S.GRADE_FRAG, { uT: u(null), uB0: u(null), uB1: u(null), uB2: u(null), uWorldTexel: shared.uWorldTexel, uSat: u(1), uContrast: u(1), uLevels: u(24), uBloom: u(0.9), uTint: u(new THREE.Color(1, 1, 1)), uFade: u(0), uPulse: u(0) });
  const mBlit = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'void main(){ gl_Position = vec4(position.xy,0.0,1.0); }', fragmentShader: S.BLIT_FRAG, depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { uT: u(null), uAlloc: u(new THREE.Vector2()), uUsedPx: u(new THREE.Vector2()), uSub: u(new THREE.Vector2()), uScreen: u(new THREE.Vector2()), uScale: u(3) } });

  let T = null, view = { W: 0, H: 0, N: 3, dpr: 1 }, shadowRT = null, casters = null;
  const setLook = (l) => {
    look = l; const U = mLit.uniforms;
    U.uInKey.value = lin(l.inKey, l.inKeyI); U.uInAmb.value = lin(l.inAmb, l.inAmbI); U.uOutKey.value = lin(l.outKey, l.outKeyI); U.uOutAmb.value = lin(l.outAmb, l.outAmbI);
    U.uFog.value = lin(l.fog); U.uFogI.value = l.fogI; U.uRim.value = lin(l.rim, l.rimI); U.uEdgeGlow.value = lin(l.edgeGlow); U.uInk.value = lin(l.ink, 1); U.uOutSat.value = l.outSat; U.uWetSky.value = l.wetSky ? lin(l.wetSky) : new THREE.Color(0.3, 0.2, 0.2);
    mGrade.uniforms.uSat.value = l.sat; mGrade.uniforms.uContrast.value = l.contrast; mGrade.uniforms.uLevels.value = l.levels; const t = rgb(l.tint); mGrade.uniforms.uTint.value.setRGB(t[0] / 255, t[1] / 255, t[2] / 255);
  };

  function dispose() { if (T) for (const k of Object.values(T)) k.dispose?.(); }
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
    const m = Math.min(w, h), css = (m < 600 ? 1.67 : m / 360) * q.texelScale;
    const N = Math.max(1, Math.round(css * dpr)), DW = Math.round(w * dpr), DH = Math.round(h * dpr);
    const W = (Math.ceil(DW / N / 2) + 1) * 2, H = (Math.ceil(DH / N / 2) + 1) * 2;
    if (T && view.W === W && view.H === H && view.N === N && view.DW === DW && view.DH === DH && view.q === q) return;
    dispose();
    renderer.setPixelRatio(1); renderer.setSize(DW, DH, false);
    const AW = Math.ceil(W * ZOOM_MAX), AH = Math.ceil(H * ZOOM_MAX);
    const near = { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false }, soft = { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false };
    const g = new THREE.WebGLRenderTarget(AW, AH, { ...near, count: 2, depthBuffer: true });
    g.depthTexture = new THREE.DepthTexture(AW, AH, THREE.UnsignedIntType); g.depthTexture.magFilter = g.depthTexture.minFilter = THREE.NearestFilter;
    const half = (k) => new THREE.WebGLRenderTarget(Math.ceil(AW / k), Math.ceil(AH / k), { ...soft, type: THREE.HalfFloatType });
    const hr = new THREE.WebGLRenderTarget(AW, AH, { ...near, depthBuffer: true }); hr.depthTexture = new THREE.DepthTexture(AW, AH, THREE.UnsignedIntType); hr.depthTexture.magFilter = hr.depthTexture.minFilter = THREE.NearestFilter;
    T = { g, h: hr, lit: new THREE.WebGLRenderTarget(AW, AH, { ...soft, type: THREE.HalfFloatType }), fin: new THREE.WebGLRenderTarget(AW, AH, soft), b0: half(2), t0: half(2), b1: half(4), t1: half(4), b2: half(8), t2: half(8) };
    view = { W, H, N, AW, AH, DW, DH, dpr, q, w, h };
    if (shadowRT) { shadowRT.dispose(); shadowRT = null; }
    if (q.shadow) {
      shadowRT = new THREE.WebGLRenderTarget(q.shadow, q.shadow, { ...near }); shadowRT.depthTexture = new THREE.DepthTexture(q.shadow, q.shadow, THREE.UnsignedIntType); shadowRT.depthTexture.magFilter = shadowRT.depthTexture.minFilter = THREE.NearestFilter;
    }
    mLit.defines.AO = q.ao; mLit.defines.SSR = q.ssr; mLit.needsUpdate = true;
  }

  const draw = (mat, target, w, h, used) => {
    quad.material = mat; if (mat.uniforms.uUsed) mat.uniforms.uUsed.value.copy(used);
    renderer.setRenderTarget(target); if (target) { target.viewport.set(0, 0, w, h); target.scissorTest = false; renderer.setRenderTarget(target); }
    renderer.render(quadScene, nullCam);
  };
  const used = new THREE.Vector2(), right = new THREE.Vector3(), upv = new THREE.Vector3(), snap = new THREE.Vector3();

  const pipe = {
    renderer, scene, fx, camera, shared, heroScene: new THREE.Scene(), sunDir, get view() { return view; }, get targets() { return T; }, setLook, resize,
    setQuality(n) { q = n; view.q = null; resize(); },
    setCasters(list) { casters = list; },
    grade: mGrade.uniforms,
    worldMaterial(atlasTex, flag, cut) {
      return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GBUF_VERT, fragmentShader: S.GBUF_FRAG, side: THREE.DoubleSide, uniforms: { uAtlas: u(atlasTex), uFlag: u(flag), uCut: u(cut ? 1 : 0), ...shared } });
    },
    shadowMaterial(atlasTex) { return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: S.GBUF_VERT, fragmentShader: S.SHADOW_FRAG, side: THREE.DoubleSide, uniforms: { uAtlas: u(atlasTex) } }); },
    // World metres -> CSS pixels, for UI that follows things.
    project(x, y, z, out = {}) {
      const s = view.N / pipe.zoom / view.dpr;
      out.x = view.w / 2 + (x - pipe.tx) * TPM * s; out.y = view.h / 2 - ((y * COS_P - (z - pipe.tz) * SIN_P) * TPM) * s; return out;
    },
    groundAt(cx, cy, out = {}) { const s = view.N / pipe.zoom / view.dpr; out.x = pipe.tx + (cx - view.w / 2) / s / TPM; out.z = pipe.tz + (cy - view.h / 2) / s / TPM / SIN_P; return out; },
    zoom: 1, tx: 0, tz: 0,
    // target = point on the ground in the middle of the screen; hole = {x,y,z,r} hero to keep visible
    render({ tx, tz, zoom, time, lights, hole }) {
      renderer.info.reset();
      pipe.zoom = zoom; pipe.tx = tx; pipe.tz = tz; shared.uTime.value = time;
      const uw = Math.min(view.AW, Math.ceil((view.W * zoom) / 2) * 2), uh = Math.min(view.AH, Math.ceil((view.H * zoom) / 2) * 2);
      used.set(uw / view.AW, uh / view.AH); shared.uView.value.set(uw, uh);
      const fxp = tx * TPM, fyp = -tz * TPM * SIN_P, ix = Math.floor(fxp), iy = Math.floor(fyp);
      const sx = ix / TPM, sz = -iy / (TPM * SIN_P);
      camera.left = -uw / 2 * PX; camera.right = uw / 2 * PX; camera.top = uh / 2 * PX; camera.bottom = -uh / 2 * PX;
      camera.position.set(sx, SIN_P * DIST, sz + COS_P * DIST); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      shared.uWorldTexel.value.set(((ix - uw / 2) % 4 + 8) % 4, ((iy - uh / 2) % 4 + 8) % 4);
      const D = DIST * 2 - 0.1;
      if (hole) {
        const px = (hole.x - sx) * TPM + uw / 2, py = (hole.y * COS_P - (hole.z - sz) * SIN_P) * TPM + uh / 2;
        const dist = DIST - 0.1 - (hole.y * SIN_P + (hole.z - sz) * COS_P);
        shared.uHole.value.set(px, py, hole.r * TPM, (dist - 1.1) / D);
      } else shared.uHole.value.z = 0;

      const U = mLit.uniforms;
      U.uShadowOn.value = shadowRT ? 1 : 0;
      if (shadowRT) {
        const R = Math.max(uw, uh / SIN_P * 1.05) * PX * 0.5 + 5, wpt = (2 * R) / q.shadow;
        sunCam.left = sunCam.bottom = -R; sunCam.right = sunCam.top = R; sunCam.updateProjectionMatrix();
        sunCam.position.set(0, 0, 0); sunCam.lookAt(-sunDir.x, -sunDir.y, -sunDir.z); sunCam.updateMatrixWorld();
        right.setFromMatrixColumn(sunCam.matrixWorld, 0); upv.setFromMatrixColumn(sunCam.matrixWorld, 1);
        snap.set(sx, 0, sz); const a = Math.round(snap.dot(right) / wpt) * wpt, b = Math.round(snap.dot(upv) / wpt) * wpt;
        sunCam.position.copy(sunDir).multiplyScalar(70 + snap.dot(sunDir)).addScaledVector(right, a).addScaledVector(upv, b); sunCam.updateMatrixWorld();
        U.uShadowMat.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse); U.uShadowTexel.value = 1 / q.shadow; U.uShadow.value = shadowRT.depthTexture;
        casters?.(true); renderer.setRenderTarget(shadowRT); renderer.render(scene, sunCam); casters?.(false);
      }

      T.g.viewport.set(0, 0, uw, uh); renderer.setRenderTarget(T.g); renderer.render(scene, camera);
      // The hero alone, depth only: the lighting pass draws his silhouette wherever something nearer covers him.
      T.h.viewport.set(0, 0, uw, uh); renderer.setRenderTarget(T.h); renderer.render(pipe.heroScene, camera); U.uHD.value = T.h.depthTexture;

      U.uA.value = T.g.textures[0]; U.uN.value = T.g.textures[1]; U.uD.value = T.g.depthTexture; U.uTexel.value.set(1 / view.AW, 1 / view.AH); U.uHalf.value.set(uw / 2 * PX, uh / 2 * PX);
      U.uCam.value.copy(camera.position); U.uNear.value = camera.near; U.uFar.value = camera.far; U.uLightGrid.value = lights.rt.texture; U.uGrid.value.copy(lights.uGrid);
      draw(mLit, T.lit, uw, uh, used);

      pipe.depth.uGD.value = T.g.depthTexture; pipe.depth.uGTexel.value.set(1 / view.AW, 1 / view.AH);
      renderer.autoClear = false; T.lit.viewport.set(0, 0, uw, uh); renderer.setRenderTarget(T.lit); renderer.render(fx, camera); renderer.autoClear = true;

      let src = T.lit, sw = view.AW, sh = view.AH;
      for (let k = 0; k < 3; k++) {
        const b = T['b' + k], t = T['t' + k], w = Math.max(1, Math.floor(b.width * used.x)), h = Math.max(1, Math.floor(b.height * used.y));
        if (k >= q.bloom) { continue; }
        mBright.uniforms.uT.value = src.texture; mBright.uniforms.uTexel.value.set(1 / sw, 1 / sh); mBright.uniforms.uThresh.value = k ? 0 : 0.7; draw(mBright, b, w, h, used);
        mBlur.uniforms.uT.value = b.texture; mBlur.uniforms.uDir.value.set(1 / b.width, 0); draw(mBlur, t, w, h, used);
        mBlur.uniforms.uT.value = t.texture; mBlur.uniforms.uDir.value.set(0, 1 / b.height); draw(mBlur, b, w, h, used);
        src = b; sw = b.width; sh = b.height;
      }
      const G = mGrade.uniforms; G.uT.value = T.lit.texture; G.uB0.value = T.b0.texture; G.uB1.value = T.b1.texture; G.uB2.value = T.b2.texture;
      draw(mGrade, T.fin, uw, uh, used);

      const B = mBlit.uniforms; B.uT.value = T.fin.texture; B.uAlloc.value.set(view.AW, view.AH); B.uUsedPx.value.set(uw, uh); B.uSub.value.set(fxp - ix, fyp - iy); B.uScreen.value.set(view.DW, view.DH); B.uScale.value = view.N / zoom;
      quad.material = mBlit; renderer.setRenderTarget(null); renderer.setViewport(0, 0, view.DW, view.DH); renderer.render(quadScene, nullCam);
    },
    depth: { uGD: u(null), uGTexel: u(new THREE.Vector2()) },
    info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, W: view.W, H: view.H, N: view.N, geoms: renderer.info.memory.geometries }),
    lost: () => gl.isContextLost(),
  };
  setLook(look); resize();
  return pipe;
}
