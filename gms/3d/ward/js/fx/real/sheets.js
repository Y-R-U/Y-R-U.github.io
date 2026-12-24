// Each texture channel travels as its own grey picture: far smaller than one RGBA file, and lossy packing cannot mix the channels.
import * as THREE from 'three';
async function pack(name, w, h, wrap) {
  const data = new Uint8Array(w * h * 4), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
  const imgs = await Promise.all([0, 1, 2, 3].map(async i => { const m = new Image(); m.src = new URL(`./tex/${name}${i}.webp`, import.meta.url).href; await m.decode(); return m; }));
  for (let i = 0; i < 4; i++) { g.drawImage(imgs[i], 0, 0); const p = g.getImageData(0, 0, w, h).data; for (let k = 0, n = w * h * 4; k < n; k += 4) data[k + i] = p[k]; await new Promise(r => setTimeout(r)); }
  c.width = c.height = 1;
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = wrap ? 4 : 1; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; };   // the picture lives on the GPU now
  return t;
}
export async function loadSheets() { const [sheet, frost, crack] = await Promise.all([pack('sheet', 2560, 2048), pack('frost', 1024, 1024, true), pack('crack', 1024, 1024, true)]); return { sheet, frost, crack }; }
