import { hsl, rgb } from './variants.js';
import { look as ASHFALL } from '../kits/ashfall.js';
// Each dimension is Ashfall's streets under different weather: fog, ambient, outline glow and grade. Partial looks,
// laid over the kit's own (kit.look). Dimension 1 is the kit as it is.
export const DIM_LOOK = {
  2: { fog: '1c4a58', fogI: 0.62, outAmb: '2c5c70', outKey: '7cc8d0', rim: '9ce8e0', edgeGlow: '9cffd0', tint: 'e8fff8', sat: 1.0, ink: '0c1e24' },
  3: { fog: '3c1450', fogI: 0.45, outAmb: '581c6c', outKey: 'd060ff', rim: 'ff7cf0', edgeGlow: 'ff4fd8', tint: 'fff0ff', sat: 1.1, ink: '1c0824' },
  4: { fog: '24401c', fogI: 0.6, outAmb: '3c5c28', outKey: 'b8e070', rim: 'd8ff9c', edgeGlow: 'e8ff6c', tint: 'f4ffe8', sat: 1.08, ink: '101c0c' },
  5: { fog: '384868', fogI: 0.66, outAmb: '4c5c80', outKey: 'c8e0ff', rim: 'e0f0ff', edgeGlow: 'ffd060', tint: 'eef4ff', sat: 0.82, ink: '141a2c' },
  6: { fog: '4c1c10', fogI: 0.55, outAmb: '6c2c18', outKey: 'ff9040', rim: 'ffb070', edgeGlow: 'ff8030', tint: 'fff0e0', sat: 1.15, ink: '1c0a06' },
  7: { fog: '3c3038', fogI: 0.6, outAmb: '5c4850', outKey: 'f0d8c0', rim: 'ffe8d0', edgeGlow: 'ff4a3c', tint: 'fff4ee', sat: 0.8, ink: '1c1418' },
  8: { fog: '4c1838', fogI: 0.5, outAmb: '702848', outKey: 'ffc070', rim: 'ffd890', edgeGlow: 'ffe27a', tint: 'fff4e8', sat: 1.3, ink: '200a18' },
  9: { fog: '30302c', fogI: 0.7, outAmb: '484840', outKey: 'e8e0c8', rim: 'f0e8d0', edgeGlow: 'c890ff', tint: 'f8f4ea', sat: 0.55, ink: '141410' },
  10: { fog: '3c2c10', fogI: 0.55, outAmb: '5c4418', outKey: 'ffd870', rim: 'fff0b0', edgeGlow: 'ffd870', tint: 'fff8e0', sat: 1.1, ink: '1c1408' },
};
const SKY = { 2: [-100, 0.8], 3: [40, 1.2], 4: [-150, 0.9], 5: [-40, 0.5], 6: [110, 1.1], 7: [10, 0.35], 8: [70, 1.2], 9: [0, 0.15], 10: [150, 1] };
const shift = (hex, [h, k]) => { const [a, b, c] = hsl(parseInt(hex, 16)); return rgb(a + h, Math.min(1, b * k), c).toString(16).padStart(6, '0'); };
// The Murk keeps Ashfall's darkness whatever its colour: outside light and fog are rescaled to the kit's own luminance.
const lum = (hex) => { const c = parseInt(hex, 16); return 0.3 * (c >> 16 & 255) + 0.59 * (c >> 8 & 255) + 0.11 * (c & 255); };
const match = (hex, ref, k = 1) => { const c = parseInt(hex, 16), f = Math.min(3, k * lum(ref) / Math.max(1, lum(hex))); return [16, 8, 0].map((sh) => Math.min(255, Math.round((c >> sh & 255) * f))).reduce((a, v) => a * 256 + v, 0).toString(16).padStart(6, '0'); };
export const lookFor = (base, dim) => {
  const L = DIM_LOOK[dim]; if (!L || base !== ASHFALL) return base;   // only while Ashfall stands in for a dimension's own kit
  return { ...base, ...L, outAmb: match(L.outAmb, base.outAmb), outKey: match(L.outKey, base.outKey), fog: match(L.fog, base.fog, 0.9), clouds: base.clouds.map((c) => shift(c, SKY[dim])) };
};
