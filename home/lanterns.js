// An occasional release from the lower gardens. Stagger the launch and
// drift so the lanterns separate as they catch the wind above the bridges.
export function lanterns(T, scene, inspect) {
  const count = 19;
  const shell = new T.CylinderGeometry(4,4,12,10,6);
  const pos = shell.attributes.position;
  const colors = [];
  for (let i=0; i<pos.count; i++) {
    const y = pos.getY(i)/6;
    const radius = 1.12 - .43*y*y;
    pos.setX(i,pos.getX(i)*radius);
    pos.setZ(i,pos.getZ(i)*radius);
    const color = new T.Color(y === -1 ? 0x632627 : y === 1 ? 0xff6224 : 0xffc050);
    if (Math.abs(y)<.55) color.lerp(new T.Color(0xfff6bf),.9);
    colors.push(color.r,color.g,color.b);
  }
  shell.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const festival = new T.InstancedMesh(shell,new T.MeshBasicMaterial({vertexColors:true}),count);
  festival.frustumCulled = false;
  festival.visible = false;
  inspect(festival,'Wish lights','At dusk the garden crews release paper lights. Each carries a handwritten wish for someone across the canal.');
  scene.add(festival);
  const pose = new T.Object3D();
  let start = 34+Math.random()*6, paths;
  return seconds => {
    const t = seconds-start;
    if (t<0) return;
    if (t>29) {
      festival.visible = false;
      paths = null;
      start = seconds+45+Math.random()*50;
      return;
    }
    paths ||= Array.from({length:count}, () => ({
      x: Math.random()*206-103, z: -1050-Math.random()*300,
      delay: Math.random()*7, speed: 58+Math.random()*35
    }));
    festival.visible = true;
    festival.count = 0;
    for (const {x,z,delay,speed} of paths) {
      const age = t-delay;
      if (age<0) continue;
      pose.position.set(x+age*3+Math.sin(age*.8+x)*17,-365+age*speed,z+age*11);
      pose.rotation.z = .19*Math.sin(age+x);
      pose.updateMatrix();
      festival.setMatrixAt(festival.count++,pose.matrix);
    }
    festival.instanceMatrix.needsUpdate = true;
    festival.computeBoundingSphere();
  };
}
