'use strict';
const byId = id => document.getElementById(id);
const hero = byId('overview');
const model = byId('model');
const variants = [
  {name:'Графит',swatch:'#38383a',ink:'#f44912',body:0x48494c,pad:0x212122,metal:0xb3b4b6,seam:0x535355,accent:0xff5308},
  {name:'Фарфор',swatch:'#ede4d6',ink:'#baa080',body:0xfff2de,pad:0xe9dcc9,metal:0xd3c5b3,seam:0xa99f8c,accent:0xfe5b0c},
  {name:'Шалфей',swatch:'#849688',ink:'#58816c',body:0x97b09e,pad:0x505c52,metal:0xc2cec1,seam:0x86998c,accent:0xffbf73},
  {name:'Кобальт',swatch:'#344dba',ink:'#3455d7',body:0x334ec6,pad:0x1d254c,metal:0x9eaada,seam:0x616ea2,accent:0xeeff78}
];
let active = 0;
let stage;
try {
  stage = initOrbitStage(model);
  requestAnimationFrame(()=>byId('fallback').hidden = true);
} catch(error) {
  console.warn('3D недоступно',error);
}
function showFallback(){
  if(hero.classList.contains('inspect')) inspect(false);
  stage = null;
  hero.classList.remove('inspect','exploded','enlarged');
  byId('fallback').hidden = false;
  byId('shade').textContent = variants[0].name;
  active = 0;
  hero.style.removeProperty('--accent');
  hero.querySelectorAll('.tools,.options,.details,.hint,canvas').forEach(element=>element.hidden=true);
}
if(!stage) showFallback();
model.addEventListener('webglcontextlost',showFallback);
const options = document.querySelector('.options');
variants.forEach((variant,i)=>{
  const button = document.createElement('button');
  button.title = variant.name;
  button.setAttribute('aria-label',variant.name);
  button.setAttribute('aria-pressed',i===0);
  button.style.setProperty('--swatch',variant.swatch);
  button.onclick = ()=>{
    active = i;
    const {name,ink,swatch,...palette} = variant;
    byId('shade').textContent = name;
    hero.style.setProperty('--accent',ink);
    for(const choice of options.children) choice.setAttribute('aria-pressed',choice===button);
    stage.color(palette);
  };
  options.append(button);
});
function setButton(id,pressed,label) {
  const button = byId(id);
  button.setAttribute('aria-pressed',pressed);
  button.title = label;
  button.setAttribute('aria-label',label);
}
function setZoom(enlarged){
  hero.classList.toggle('enlarged',enlarged);
  setButton('zoom',enlarged,enlarged?'Отдалить':'Увеличить');
  stage.zoom(enlarged);
}
const parts = document.querySelectorAll('.details button');
const descriptions = ['Вращайте модель','Мягкая подушка с двойным швом','Акустическая ткань','40 мм · Катушка на обороте','Регулятор громкости и порт USB-C'];
function showParts(open,index=-1){
  parts.forEach((button,i)=>button.setAttribute('aria-pressed',i===index+1));
  document.querySelector('.hint span').textContent=descriptions[index+1];
  hero.classList.toggle('exploded',open);
  document.querySelector('.details').hidden = !open;
  byId('split').querySelector('span').textContent = open ? 'Собрать' : 'Разобрать';
  byId('split').setAttribute('aria-pressed',open);
  setZoom(false);
  stage.display(open,index);
}
parts.forEach((button,i)=>button.onclick=()=>showParts(true,i-1));
byId('split').onclick = ()=>showParts(!hero.classList.contains('exploded'));
byId('reset').onclick = ()=>showParts(false);
byId('zoom').onclick = ()=>setZoom(!hero.classList.contains('enlarged'));
function inspect(open){
  hero.classList.toggle('inspect',open);
  setButton('expand',open,open?'Выйти из просмотра':'На весь экран');
  document.querySelectorAll('#listen,#spec,footer').forEach(part=>part.inert=open);
  if(!open) window.scrollTo({top:0,behavior:'instant'});
}
byId('expand').onclick = ()=>inspect(!hero.classList.contains('inspect'));
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && hero.classList.contains('inspect')) inspect(false);
});

// A case is optional for each unit. Keep different finishes and kits separate.
const bag = document.querySelector('dialog');
const items = byId('items');
const money = value => value.toLocaleString('ru-RU')+' ₽';
const lines = [];
function changeCount(color,withCase,delta){
  let line = lines.find(row=>row.color===color && row.withCase===withCase);
  if(!line){
    line = {color,withCase,count:0};
    lines.push(line);
  }
  line.count+=delta;
  if(!line.count) lines.splice(lines.indexOf(line),1);
}
function renderCart(){
  let total=0;
  let quantity=0;
  items.replaceChildren();
  for(const line of lines){
    const {color,withCase,count} = line;
    const item = document.createElement('div');
    item.className='item';
    const name = 'Orbit · '+variants[color].name;
    item.innerHTML = '<div class="line"><b></b><button>−</button><span></span><button>+</button></div>'+
      '<label><input type="checkbox">Жёсткий кейс<span></span></label>';
    item.querySelector('b').textContent = name;
    item.querySelector('.line span').textContent = count;
    item.querySelector('label span').textContent = '+ '+money(1500*count);
    const checkbox=item.querySelector('input');
    checkbox.checked=withCase;
    checkbox.onchange=()=>{
      changeCount(color,withCase,-count);
      changeCount(color,!withCase,count);
      renderCart();
    };
    item.querySelectorAll('button').forEach((button,i)=>{
      button.setAttribute('aria-label',(i?'Добавить ':'Убрать ')+name);
      button.onclick=()=>{
        changeCount(color,withCase,i ? 1 : -1);
        renderCart();
      };
    });
    quantity+=count;
    total+=count*(withCase?14490:12990);
    items.append(item);
  }
  byId('quantity').textContent=quantity;
  byId('order').hidden=!quantity;
  byId('summary').textContent=quantity?'Итого '+money(total):'Корзина пуста';
}
byId('bag').onclick=()=>{
  renderCart();
  bag.showModal();
};
byId('add').onclick=()=>{
  changeCount(active,false,1);
  byId('bag').click();
};
byId('close').onclick=()=>bag.close();
byId('order').onclick=()=>{
  const cost=byId('summary').textContent;
  lines.length=0;
  renderCart();
  byId('summary').textContent='Демо-заказ оформлен. '+cost;
};

// Read the same music buffer for playback and the waveform. The local script
// supplies the track even when the site is opened directly from a ZIP extract.
const play = byId('play');
const seek = byId('seek');
const wave = byId('wave');
const profiles = document.querySelectorAll('#presets button');
const gains = [[0,0],[8,-2],[-3,7]];
let profile = 0;
let context, bass, treble, buffer, source, started;
let position=0;
let frame;
let peaks=[];
function showProgress(){
  const area=wave.getContext('2d');
  const ratio=position/24;
  const bars=Math.floor(wave.width/9);
  area.clearRect(0,0,wave.width,wave.height);
  for(let i=0;i<bars;i++){
    const t=i/bars;
    const peak=peaks[Math.floor(t*peaks.length)] ?? (.35+.25*Math.sin(i*.32)*Math.cos(i*.83));
    const height=6+peak*74;
    area.fillStyle=t<ratio?'#ff602b':'#9e9d99';
    area.fillRect(i*9,(wave.height-height)/2,4,height);
  }
  seek.value=position;
  document.querySelector('time').textContent='0:'+String(Math.floor(position)).padStart(2,'0')+' / 0:24';
}
new ResizeObserver(()=>{
  wave.width=wave.clientWidth*2;
  wave.height=wave.clientHeight*2;
  showProgress();
}).observe(wave);
function setProfile(index){
  profile=index;
  profiles.forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
  if(!bass) return;
  bass.gain.setTargetAtTime(gains[index][0],context.currentTime,.045);
  treble.gain.setTargetAtTime(gains[index][1],context.currentTime,.045);
}
profiles.forEach((button,i)=>button.onclick=()=>setProfile(i));
async function loadMusic(){
  context ??= new AudioContext();
  await context.resume();
  if(buffer) return;
  if(!window.orbitAudio){
    await new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='orbit-track.js';
      script.onload=resolve;
      script.onerror=reject;
      document.head.append(script);
    });
  }
  const bytes=Uint8Array.from(atob(window.orbitAudio.split(',')[1]),c=>c.charCodeAt(0));
  buffer=await context.decodeAudioData(bytes.buffer);
  const channel=buffer.getChannelData(0);
  for(let i=0;i<300;i++){
    let max=0;
    for(let j=Math.floor(i*channel.length/300);j<(i+1)*channel.length/300;j+=4){
      max=Math.max(max,Math.abs(channel[j]));
    }
    peaks.push(max);
  }
  bass=context.createBiquadFilter();
  bass.type='lowshelf';
  bass.frequency.value=170;
  treble=context.createBiquadFilter();
  treble.type='highshelf';
  treble.frequency.value=3700;
  const volume=context.createGain();
  volume.gain.value=.46;
  bass.connect(treble).connect(volume).connect(context.destination);
  setProfile(profile);
}
function stopMusic(){
  cancelAnimationFrame(frame);
  source?.stop();
  source=null;
  setButton('play',false,'Слушать');
}
function startMusic(){
  stopMusic();
  if(position>=24) position=0;
  source=context.createBufferSource();
  source.buffer=buffer;
  source.connect(bass);
  started=context.currentTime-position;
  source.start(0,position);
  setButton('play',true,'Пауза');
  function tick(){
    position=context.currentTime-started;
    if(position>=24){
      stopMusic();
      position=0;
    }else frame=requestAnimationFrame(tick);
    showProgress();
  }
  tick();
}
play.onclick=async()=>{
  if(source) return stopMusic();
  play.disabled=true;
  byId('audio-error').hidden=true;
  try {
    await loadMusic();
    startMusic();
  } catch {
    byId('audio-error').hidden=false;
    byId('audio-error').textContent='Не удалось загрузить трек. Попробуйте ещё раз.';
  } finally {
    play.disabled=false;
  }
};
seek.oninput=()=>{
  position=Number(seek.value);
  if(source) startMusic();
  else showProgress();
};
window.addEventListener('pagehide',stopMusic);
