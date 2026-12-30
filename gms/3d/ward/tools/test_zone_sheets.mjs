// Exercise actual batched faces in a disposable Chrome profile.
import {openPage} from './lib_cdp.mjs';
import assert from 'node:assert/strict';
const p=await openPage(+(process.argv[2]||9244));
try {
  await p.go('index.html?quality=medium&story=off&fresh=1&place=home');
  assert(await p.until('window.__ready',60000),p.log.join());
  await p.ev('__ward.game.episode.auto=false;__ward.game.thin.enabled=false;1');
  for(const id of ['home','station','unit','park','road','bush','site','docks']){
    if(id!=='home')await p.ev("__ward.go('"+id+"','start').then(()=>true)");
    assert(await p.until('window.__ready',45000));
    const result=await p.ev(`(async()=>{
      const T=await import('three'), {placeSheets}=await import('./js/places/sheets.js');
      const scene=__ward.stage.scene, sheets=placeSheets(scene);
      const group=sheets.groups.find(g=>g.name===({home:'art',station:'prints',unit:'paintings',park:'psign',road:'rsign',bush:'bsign',site:'siteart',docks:'dockprint'})[__ward.stage.place.id]);
      const mesh=group.meshes[0];
      const map=mesh.material.map,geo=mesh.geometry, eye=new T.PerspectiveCamera(60,1,.01,10);
      scene.updateMatrixWorld(true);
      const face=new T.Triangle().setFromAttributeAndIndices(geo.attributes.position,...geo.index.array.slice(0,3));
      for(const pt of [face.a,face.b,face.c])pt.applyMatrix4(mesh.matrixWorld);
      const normal=face.getNormal(new T.Vector3()), centre=face.getMidpoint(new T.Vector3());
      const hidden=[];
      for(let q=mesh;q;q=q.parent)if(!q.visible){hidden.push(q);q.visible=true;}
      function at(d,t){
        eye.position.copy(centre).addScaledVector(normal,d);eye.lookAt(centre);eye.updateMatrixWorld();
        sheets.update(eye,t);return map.image.width;
      }
      sheets.update(eye,0);sheets.sleep();
      const near=at(1,100), hold=at(2.2,250), far=at(100,1000);
      at(1,1300);sheets.dispose();for(const q of hidden)q.visible=false;
      return [group.name,near,hold,far,map.image.width];
    })()`);
    console.log(id,result);
    assert(Array.isArray(result)&&result[1]===result[2]&&result[1]===result[3]*(['site','docks'].includes(id)?2:1.5)&&result[3]===result[4]);
  }
  assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
}finally{await p.close()}
