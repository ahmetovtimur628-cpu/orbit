function orbitStudio(renderer) {
  // Softboxes reflected by the anodised shell and the machined edges.
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x28272a);
  const panel = new THREE.PlaneGeometry(1,1);
  function lightCard(x,y,z,w,h,power) {
    const material = new THREE.MeshBasicMaterial({color:new THREE.Color(power,power,power)});
    const surface = new THREE.Mesh(panel,material);
    surface.position.set(x,y,z);
    surface.scale.set(w,h,1);
    surface.lookAt(0,0,0);
    room.add(surface);
  }
  lightCard(0,5,0,7,5,3);
  lightCard(-5,1,1,3,7,2.1);
  lightCard(5,1,-2,2,7,3.8);
  lightCard(3,3,5,6,3,1.3);
  lightCard(-1,-3,3,4,3,.34);
  lightCard(0,-1,-5,7,1.8,1.7);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room,0,.1,30,{size:128});
  pmrem.dispose();
  panel.dispose();
  room.children.forEach(child=>child.material.dispose());
  return target.texture;
}

function initOrbitStage(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-3,3,3,-3,.1,40);
  camera.position.z = 15;
  const {root,mat,split} = createOrbit();
  scene.environment = orbitStudio(renderer);
  const rig = new THREE.Group();
  rig.add(root);
  scene.add(rig);
  function key(x,y,z,color,intensity) {
    const light = new THREE.DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }
  key(-3,6,2,0xfffcf8,1.75);
  key(4,2,-3,0xe5edff,2.5);
  key(1,-2,3,0xfff1de,.32);
  const start = {yaw:-.98,pitch:.16,roll:-.23,spread:0,zoom:1};
  const exploded = {yaw:.56,pitch:-.09,roll:.13,spread:1,zoom:1};
  const views = [
    {yaw:1.04,zoom:1.58},
    {yaw:1.15,zoom:1.65},
    {yaw:1.03,zoom:2.55},
    {yaw:-1.07,zoom:1.6}
  ];
  let focus=-1;
  let normalZoom=1;
  const current = {...start};
  const target = {...start};
  const instant = matchMedia('(prefers-reduced-motion: reduce)');
  let baseSize = 1;
  let frame = 0;
  let previousTime = 0;
  function draw(time){
    const elapsed = Math.min(64,time-previousTime);
    previousTime = time;
    const gain = instant.matches ? 1 : 1-Math.exp(-elapsed/125);
    let active = false;
    for (const prop in target) {
      const gap = target[prop]-current[prop];
      if(Math.abs(gap)<.001 || instant.matches) current[prop]=target[prop];
      else {
        current[prop]+=gap*gain;
        active = true;
      }
    }
    rig.rotation.set(current.pitch,current.yaw,current.roll,'ZXY');
    rig.position.y = .105*(1-current.spread);
    rig.position.x = .18*(1-current.spread);
    split(current.spread,focus);
    camera.zoom = baseSize * current.zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    frame = active ? requestAnimationFrame(draw) : 0;
  }
  function refresh(){
    if(!frame) frame = requestAnimationFrame(draw);
  }
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if(!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,1850/Math.max(w,h)));
    renderer.setSize(w,h,false);
    camera.left = -w/2;
    camera.right = w/2;
    camera.top = h/2;
    camera.bottom = -h/2;
    baseSize = Math.min(w/4.64,h/4.75);
    refresh();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
  let drag;
  canvas.onpointerdown = event=>{
    if(!event.isPrimary) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {x:event.clientX,y:event.clientY,yaw:current.yaw,pitch:current.pitch};
  };
  canvas.onpointermove = event=>{
    if(!drag || !event.isPrimary) return;
    target.yaw = drag.yaw+(event.clientX-drag.x)*.011;
    target.pitch = THREE.MathUtils.clamp(drag.pitch+(event.clientY-drag.y)*.009,-1.45,1.45);
    refresh();
  };
  canvas.onlostpointercapture = ()=>drag=null;
  canvas.onkeydown = event=>{
    if(!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    if(event.key==='ArrowRight') target.yaw += .3;
    if(event.key==='ArrowLeft') target.yaw -= .3;
    if(event.key==='ArrowUp') target.pitch -= .2;
    if(event.key==='ArrowDown') target.pitch += .2;
    refresh();
  };
  function preset(view){
    const turns = Math.round((current.yaw-view.yaw)/(2*Math.PI));
    Object.assign(target,view,{yaw:view.yaw+turns*2*Math.PI});
    refresh();
  }
  return {
    color(palette) {
      for (const [part,value] of Object.entries(palette)) mat[part].color.set(value);
      refresh();
    },
    display(open,index=-1){
      focus=index;
      const view = open ? {...exploded,...views[index]} : start;
      normalZoom=view.zoom;
      if(index!==-1) current.spread=1;
      preset(view);
    },
    zoom(enlarged){target.zoom = normalZoom*(enlarged ? 1.55 : 1); refresh()}
  };
}
