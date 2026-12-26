// All dimensions are relative to the earcup. Its positive X axis points out.
window.createOrbit = function createOrbit() {
  const tau = Math.PI * 2;
  const {Vector3, Group, MeshStandardMaterial} = THREE;
  function mesh(parent, geometry, material, x=0, y=0, z=0) {
    const object = new THREE.Mesh(geometry,material);
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function round(parent, width, height, depth, radius, material, x=0, y=0, z=0) {
    const size = new Vector3(width,height,depth);
    const inset = Math.min(radius,width/2,height/2,depth/2);
    const bounds = size.clone().multiplyScalar(.5).addScalar(-inset);
    const geometry = new THREE.BoxGeometry(width,height,depth,8,8,8);
    const point = new Vector3();
    const center = new Vector3();
    const min = bounds.clone().negate();
    const position = geometry.attributes.position;
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i);
      center.copy(point).clamp(min,bounds);
      point.sub(center).normalize();
      geometry.attributes.normal.setXYZ(i,point.x,point.y,point.z);
      point.multiplyScalar(inset).add(center);
      position.setXYZ(i,point.x,point.y,point.z);
    }
    return mesh(parent,geometry,material,x,y,z);
  }
  function texture(width,height,draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'));
    const map = new THREE.CanvasTexture(canvas);
    map.anisotropy = 4;
    return map;
  }
  const grain = texture(256,256,ctx=>{
    const data = ctx.createImageData(256,256);
    for(let i=0;i<data.data.length;i+=4){
      const shade = Math.random()*255;
      data.data.set([shade,shade,shade,255],i);
    }
    ctx.putImageData(data,0,0);
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(3,2);
  const finish = (color,metalness,roughness,detail=0) =>
    new MeshStandardMaterial({color,metalness,roughness,...(detail ? {bumpMap:grain,bumpScale:detail} : {})});
  const mat = {
    body:finish(0x48494c,.67,.34,.001),
    pad:finish(0x212122,.04,.64,.007),
    metal:finish(0xb3b4b6,.9,.28),
    dark:finish(0x222326,.75,.32),
    accent:finish(0xff5308,.32,.32),
    rubber:finish(0x151517,.12,.58),
    black:finish(0x080809,.1,.76),
    polished:finish(0xdfe1e3,.98,.14),
    seam:finish(0x535355,.24,.63),
    fabric:finish(0x353639,.03,.87,.008)
  };
  function tube(parent,points,radius,material,segments=32,radial=10) {
    const path = new THREE.CatmullRomCurve3(points);
    return mesh(parent,new THREE.TubeGeometry(path,segments,radius,radial),material);
  }
  const kit = {mat,mesh,round,tube};
  const root = new Group();
  const band = new Group();
  root.add(band);
  makeOrbitBand(band,kit);

  // Profiles run along the spindle from the listener to the outside.
  function spindle(parent,profile,material,y=0,z=0,stretch=1,sides=96) {
    const points = profile.map(([x,r])=>new THREE.Vector2(r,x));
    const geometry = new THREE.LatheGeometry(points,sides);
    geometry.rotateZ(-Math.PI/2);
    geometry.scale(1,stretch,1);
    return mesh(parent,geometry,material,0,y,z);
  }
  function ring(parent,x,radius,width,material,stretch=1) {
    const geometry = new THREE.TorusGeometry(radius,width,8,144);
    geometry.rotateY(Math.PI/2);
    geometry.scale(1,stretch,1);
    mesh(parent,geometry,material,x);
  }
  function repeat(parent,geometry,material,count,place) {
    const objects = new THREE.InstancedMesh(geometry,material,count);
    const piece = new THREE.Object3D();
    for(let i=0;i<count;i++){
      place(piece,i);
      piece.updateMatrix();
      objects.setMatrixAt(i,piece.matrix);
    }
    parent.add(objects);
  }
  function label(parent,text,width,height,material,x,y,z,side) {
    const map = texture(512,128,ctx=>{
      ctx.fillStyle = 'white';
      ctx.font = 'bold 104px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(text,256,97);
    });
    const ink = material.clone();
    ink.map = map;
    ink.transparent = true;
    ink.depthWrite = false;
    const plane = mesh(parent,new THREE.PlaneGeometry(width,height),ink,x,y,z);
    plane.rotation.y = Math.PI/2;
    plane.scale.x = side;
    return plane;
  }
  function earPad(parent) {
    // Narrow leather gathers near the welt soften towards the contact surface.
    const profile = [
      [-.26,.48],[-.26,.73],[-.27,.777],[-.315,.802],[-.38,.824],
      [-.49,.839],[-.58,.837],[-.65,.823],[-.7,.795],[-.738,.75],
      [-.753,.7],[-.756,.64],[-.748,.572],[-.733,.532],[-.691,.49],
      [-.63,.464],[-.49,.445],[-.345,.443],[-.26,.48]
    ];
    const pad = spindle(parent,profile.reverse(),mat.pad,0,0,1.255,288);
    const coords = pad.geometry.attributes.position;
    for(let i=0;i<coords.count;i++){
      const x = coords.getX(i), y = coords.getY(i), z = coords.getZ(i);
      const angle = Math.atan2(y/1.255,z);
      const crease = Math.pow(.5+.5*Math.cos(angle*67+3*Math.sin(13*angle)+x*2),5);
      const gather = Math.exp(-Math.pow((x+.38)/.18,2));
      const variation = .0025*Math.sin(23*angle+x*10) - .017*gather*crease;
      coords.setXYZ(i,x+variation*.35,y*(1+variation),z*(1+variation));
    }
    pad.geometry.computeVertexNormals();
    ring(parent,-.324,.807,.009,mat.rubber,1.255);
    repeat(parent,new THREE.SphereGeometry(1,6,4),mat.seam,150,(piece,i)=>{
      const a = i*tau/150;
      piece.position.set(-.35,1.255*.817*Math.cos(a),.817*Math.sin(a));
      piece.rotation.x = a;
      piece.scale.set(.0035,.004,.012);
    });
  }
  function baffle(parent,side) {
    spindle(parent,[[-.279,0],[-.279,.55],[-.285,.69],[-.28,.75],[-.265,.782],
      [-.235,.791],[-.21,.785],[-.202,.72],[-.202,.64],[-.21,0]],mat.dark,0,0,1.255);
    ring(parent,-.21,.778,.008,mat.polished,1.255);
    const cloth = texture(512,512,ctx=>{
      ctx.fillStyle = '#303033';
      ctx.fillRect(0,0,512,512);
      ctx.fillStyle='#88888a';
      ctx.font = '300 164px Arial';
      ctx.textAlign='center';
      ctx.fillText(side===1?'R':'L',256,316);
      ctx.fillStyle = '#101011';
      for(let y=0;y<512;y+=6){
        for(let x=(y%12)/2;x<512;x+=6) ctx.fillRect(x,y,3,3);
      }
    });
    cloth.colorSpace = THREE.SRGBColorSpace;
    const cover = mesh(parent,new THREE.CircleGeometry(.506,96),
      new MeshStandardMaterial({map:cloth,roughness:.92}),-.283);
    cover.rotation.y = -Math.PI/2;
    cover.scale.set(side,1.26,1);
    ring(parent,-.284,.51,.013,mat.seam,1.255);
    repeat(parent,new THREE.CylinderGeometry(.021,.021,.01,12),mat.metal,8,(piece,i)=>{
      piece.position.set(-.286,.853*Math.sin(i*tau/8),.68*Math.cos(i*tau/8));
      piece.rotation.z = Math.PI/2;
    });
  }
  function shell(parent,side) {
    const oval = 1.255;
    spindle(parent,[[-.196,0],[-.196,.734],[-.192,.801],[-.17,.82],[-.13,.82],[-.125,.8]],mat.rubber,0,0,oval);
    spindle(parent,[[-.133,.798],[-.125,.819],[-.106,.833],[-.084,.834],[-.073,.821]],mat.metal,0,0,oval);
    spindle(parent,[[-.084,.8],[-.071,.816],[-.053,.827],[.047,.823],[.105,.812],
      [.155,.793],[.205,.759],[.244,.709],[.27,.649],[.293,.571],
      [.32,.43],[.339,.265],[.341,.177],[.328,.17],[.328,0]],mat.body,0,0,oval);
    ring(parent,.154,.794,.004,mat.dark,oval);
    ring(parent,-.101,.834,.004,mat.polished,oval);
    spindle(parent,[[.328,0],[.328,.16],[.335,.16],[.342,.15],[.342,0]],mat.dark);
    // Machined volume wheel, knurled grip and inset cap.
    const wheel = new Group();
    parent.add(wheel);
    wheel.position.set(.273,-.275,.423);
    wheel.rotation.y = -.215;
    wheel.rotation.z = -.095;
    spindle(wheel,[[-.03,0],[-.025,.155],[.028,.154],[.037,.14],[.04,0]],mat.rubber);
    spindle(wheel,[[.025,.128],[.04,.136],[.116,.136],[.129,.129],[.133,.112],[.133,0]],mat.accent);
    repeat(wheel,new THREE.CylinderGeometry(.0045,.0045,.071,7),mat.accent,68,(piece,i)=>{
      piece.position.set(.078,.136*Math.cos(i*tau/68),.136*Math.sin(i*tau/68));
      piece.rotation.z = Math.PI/2;
    });
    for(let j=1;j<=6;j++) ring(wheel,.133,.017*j,.0012,mat.accent);
    round(wheel,.003,.036,.009,.001,mat.black,.134,.088,0);
    const emblem = label(parent,'tono.',.55,.14,mat.polished,.322,-.625,0,side);
    emblem.rotation.order = 'ZYX';
    emblem.rotation.z = -.169;
    const port = new Group();
    parent.add(port);
    port.position.set(.019,-1.03,0);
    round(port,.099,.026,.26,.013,mat.metal);
    round(port,.075,.025,.233,.012,mat.black,0,-.011);
    round(port,.016,.018,.16,.008,mat.dark,0,-.017);
    for(const direction of [-1,1]){
      repeat(parent,new THREE.SphereGeometry(.014,10,8),mat.black,7,(piece,i)=>{
        const angle = direction*(.24+.052*i);
        piece.position.set(.023,-1.027*Math.cos(angle),.82*Math.sin(angle));
      });
    }
    const mic = new Group();
    parent.add(mic);
    mic.position.set(.01,.08,.82);
    mic.rotation.x = -.06;
    round(mic,.055,.304,.024,.012,mat.rubber);
    repeat(mic,new THREE.SphereGeometry(.009,8,6),mat.black,11,(piece,i)=>{
      piece.position.set(0,i*.024-.12,.009);
    });
    // The inside of the enclosure becomes visible when the parts separate.
    spindle(parent,[[-.201,0],[-.201,.57],[-.218,.62],[-.223,.68],[-.222,.707],[-.193,.71]],mat.black);
    ring(parent,-.221,.688,.012,mat.metal);
    repeat(parent,new THREE.BoxGeometry(.012,.036,.105),mat.dark,40,(piece,i)=>{
      const a = i*tau/40;
      piece.position.set(-.209,.535*Math.sin(a),.535*Math.cos(a));
      piece.rotation.x = -a;
    });
  }
  const cups = [];
  for(const side of [-1,1]){
    const cup = new Group();
    cup.scale.x = side;
    cup.position.set(side*1.41,-.83,0);
    cup.rotation.z = side*.145;
    root.add(cup);
    const parts = [new Group(),new Group(),new Group(),new Group()];
    cup.add(...parts);
    earPad(parts[0]);
    baffle(parts[1],side);
    if(side===1) makeOrbitDriver(parts[2],kit);
    shell(parts[3],side);
    cups.push({cup,parts});
  }
  const [left,right] = cups;
  function split(t,focus) {
    left.cup.visible = band.visible = t < 1;
    band.position.y = 5.6*t*t;
    left.cup.position.x = -1.41-6*t;
    right.cup.position.set(1.41*(1-t),-.83*(1-t),0);
    right.cup.rotation.z = .145*(1-t);
    const offsets = [-1.4*t,-.42*t,-.2+.67*t,1.76*t];
    const centers = [-.5,-.24,0,.07];
    for(let i=0;i<right.parts.length;i++){
      const part = right.parts[i];
      part.visible = (i!==2 || t>.015) && (focus===-1 || focus===i);
      part.position.x = focus===i ? -centers[i] : offsets[i];
    }
  }
  split(0);
  return {root,mat,split};
};
