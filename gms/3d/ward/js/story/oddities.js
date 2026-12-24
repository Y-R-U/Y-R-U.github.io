// The two small things that are wrong before the first switch: what the television says, and what is under the chair.
import * as THREE from 'three';
export function createOddities({ twin, scene }) {
  const b = twin.describe('real'), box = b.tv.box, W = box[3] - box[0], H = box[4] - box[1], group = new THREE.Group(); group.name = 'oddities'; group.userData.dynamic = true; scene.add(group);
  const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d'), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const tv = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.955, H * 0.925), new THREE.MeshBasicMaterial({ map, toneMapped: false })); tv.position.set((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, box[5] + 0.006); group.add(tv);
  const s = twin.sim.get('tv'); void s;
  const chair = b.armchair4, eyes = new THREE.Group(), glow = document.createElement('canvas'); glow.width = glow.height = 64; const h = glow.getContext('2d'), r = h.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#ffd0a0'); r.addColorStop(0.16, '#ff2a14'); r.addColorStop(0.4, 'rgba(200,10,4,.5)'); r.addColorStop(1, 'rgba(120,0,0,0)'); h.fillStyle = r; h.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(glow); tex.colorSpace = THREE.SRGBColorSpace; const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }); for (const d of [-1, 1]) { const e = new THREE.Sprite(mat); e.scale.set(0.15, 0.1, 1); e.position.x = d * 0.07; eyes.add(e); } eyes.position.set(chair.x, 0.17, chair.z); group.add(eyes);
  let t = 0, says = false, shine = 0, want = 0, last = -1, words = 'You are late.';
  function draw(k) { const f = g.createLinearGradient(0, 0, 512, 288); f.addColorStop(0, '#17616a'); f.addColorStop(1, '#17324f'); g.fillStyle = f; g.fillRect(0, 0, 512, 288); g.fillStyle = '#fff'; g.font = '700 40px system-ui, Arial'; g.fillText('Good morning', 34, 66); g.textAlign = 'right'; g.font = '700 34px system-ui, Arial'; g.fillText('10:09', 480, 64); g.textAlign = 'center'; g.font = '800 62px system-ui, Arial'; g.fillText(words, 256, 188, 470); g.textAlign = 'start'; if (k) { for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${200 + i * 5},255,250,${0.1 + 0.2 * Math.random()})`; g.fillRect(0, Math.random() * 288, 512, 3 + Math.random() * 16); } g.drawImage(c, 0, 90, 512, 60, 14 - Math.random() * 28, 90, 512, 60); } map.needsUpdate = true; }
  draw(0); tv.visible = false;
  return {
    group, tvAt: tv.position.clone(), eyesAt: eyes.position.clone(),
    tv(on, text) { if (text) words = text; if (says !== on) { says = on; t = 0; last = -1; } }, eyes(on) { want = on ? 1 : 0; },
    update(dt, camera) {
      t += dt; const noisy = t < 0.5; tv.visible = says ? t > 0.06 : t < 0.35 && t > 0.1 && last > -2; if (says || t < 0.35) { const n = noisy ? (t * 14 | 0) : 99; if (n !== last) { last = n; draw(noisy); } } else last = -3;
      shine += (want - shine) * (1 - Math.exp(-dt * (want ? 2.2 : 14))); const blink = (t % 3.1) < 0.13 ? 0.08 : 1; mat.opacity = shine * blink; eyes.visible = shine > 0.02; eyes.children.forEach(e => { e.scale.y = 0.1 * blink; }); const a = Math.atan2(camera.position.x - chair.x, camera.position.z - chair.z); eyes.rotation.y = a; eyes.position.set(chair.x + Math.sin(a) * 0.3, 0.17, chair.z + Math.cos(a) * 0.3);
    },
    show(on) { tv.visible = eyes.visible = on; if (on) mat.opacity = 0.01; }, dispose() { group.removeFromParent(); tv.geometry.dispose(); tv.material.dispose(); map.dispose(); tex.dispose(); mat.dispose(); },
  };
}
