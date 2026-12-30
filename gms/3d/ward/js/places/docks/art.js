import * as THREE from 'three';
import { printSheet } from '../sheets.js';
import { addMaterial } from '../kit.js';
addMaterial('dockprint', () => {
  const c = document.createElement('canvas'); c.width=1024; c.height=512;
  const g=c.getContext('2d');
  g.fillStyle='#183744'; g.fillRect(0,0,1024,512);
  g.fillStyle='#efbd47'; g.fillRect(0,0,1024,124);
  g.font='bold 85px Arial';g.fillStyle='#142735';g.fillText('09   HARBOUR RD',32,94);
  g.fillStyle='#fff7dc';g.font='bold 54px Arial';g.fillText('BERTH NINE   /   CARGO',36,205);
  g.fillStyle='#76cec6';g.fillRect(36,231,952,5);
  g.font='bold 43px Arial';g.fillText('WEST    01      APRON    02      EAST    03',36,305,945);
  g.fillStyle='#fff7dc';g.fillText('REPORT SHORTAGES AT THE GATE',36,387,944);
  g.fillStyle='#efbd47';g.fillText('←   EXIT     •     KEEP CLEAR OF EDGE',36,469,948);
  const map=printSheet(new THREE.CanvasTexture(c),1);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide});
});
