// Compare actual half-float lighting pixels with a full live bake.
import assert from 'node:assert/strict';
import {openPage} from './lib_cdp.mjs';
const p=await openPage(+(process.argv[2]||9461));
try {
  for(const id of ['home','station','unit','ward']){
    const results=[];
    for(const mode of ['&light=live&bake=full','']){
      await p.go('index.html?fresh=1&quality=medium&story=off&place='+id+mode);
      assert(await p.until('window.__ready',60000),p.log.join());
      const data=await p.ev(`(async()=>{
        const w=__ward, r=w.renderer, gl=r.getContext(), old=gl.getParameter(gl.FRAMEBUFFER_BINDING);
        const {U}=await import(w.stage.place.id==='ward'?'./js/room/shading.js':'./js/places/light/shading.js');
        const checks=[];
        for(const label of ['FloorLM','WallLM']){
          const map=U[(w.stage.place.id==='ward'?'w':'p')+label].value;
          const {width,height}=map.image;
          const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,r.properties.get(map).__webglTexture,0);
          const pixels=new Float32Array(width*height*4);
          gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,pixels);
          gl.bindFramebuffer(gl.FRAMEBUFFER,old);gl.deleteFramebuffer(f);
          let hash=0;for(const x of new Uint8Array(pixels.buffer))hash=Math.imul(hash^x,16777619);
          checks.push(hash);
        }
        return [w.lighting.info?.prebaked,checks,gl.getError()];
      })()`);
      console.log(id,mode||'default',data);
      assert.equal(data[2],0);
      if(id!=='ward')assert.equal(data[0],!mode);
      assert(data[1].every(Boolean));results.push(data[1]);
      assert.deepEqual(p.log.filter(l=>/^EXCEPTION|^error/.test(l)),[]);
    }
    assert.deepEqual(results[0],results[1]);
  }
} finally {await p.close()}
