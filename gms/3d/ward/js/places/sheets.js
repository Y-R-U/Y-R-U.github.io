// The UVs refer to the whole sheet. Only its resolution changes with distance.
import { textureMode, reduce } from '../props/textures.js';
import { readableLabels } from './ward/labels.js';

const levels = new WeakMap();
export function printSheet(map, fineScale = 0.75) {
  if (textureMode === 'original') return map;
  const source = map.image;
  const resize = scale => reduce(source, [source.width * scale, source.height * scale]);
  const lite = textureMode === 'fine' ? null : resize(0.5);
  const fine = textureMode === 'lite' ? null : fineScale === 1 ? source : resize(fineScale);
  map.image = lite || fine;
  if (textureMode === 'auto') levels.set(map, { lite, fine });
  return map;
}

function change(name, fine, meshes) {
  for (const mesh of meshes) {
    const map = mesh.material.map, pair = levels.get(map);
    if (!pair) continue;
    const image = fine ? pair.fine : pair.lite;
    if (map.image === image) continue;
    map.dispose();
    map.image = image;
    map.needsUpdate = true;
  }
}

export function placeSheets(scene) {
  if (textureMode !== 'auto') return null;
  const labels = readableLabels(['art','prints','paintings','bsign','psign','rsign','siteart','dockprint'], change, groups => {
    for (const g of groups) if (g.fine) change(g.name, false, g.meshes);
  });
  labels.collect(scene);
  return labels;
}
