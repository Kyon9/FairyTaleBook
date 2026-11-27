import * as T from '../vendor/three.module.min.js';
import {loadArt,clamp,smooth,mix,v3,canvasMap} from './paper.js';
import {Binding,W} from './binding.js';
import {chapters,buildStages} from './stories.js';

const by=id=>document.getElementById(id), canvas=by('world');
const reader=document.querySelector('.reader');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const ordinals=['一','二','三','四','五'];
function failure(error){
  console.error(error);by('loading').hidden=true;
  const message=by('error');message.hidden=false;
  message.textContent='立体舞台未能打开。请用启动脚本在支持 WebGL 2 的浏览器中打开，并启用图形加速。';
}
function initAudio(){
  let context=null,on=false,noise=null;
  by('audio').onclick=async()=>{
    if(!context){
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      context=new Audio();
      noise=context.createBuffer(1,Math.floor(context.sampleRate*.38),context.sampleRate);
      const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    on=!on;if(on)await context.resume();
    by('audio').setAttribute('aria-pressed',String(on));by('audio').setAttribute('aria-label',on?'关闭翻页声':'打开翻页声');
    by('audio').querySelector('use').setAttribute('href',on?'#i-audio':'#i-silent');
    if(on)rustle();
  };
  function rustle(){
    if(!on||context?.state!=='running')return;
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain(),now=context.currentTime;
    src.buffer=noise;filter.type='bandpass';filter.Q.value=.82;
    filter.frequency.setValueAtTime(1000,now);filter.frequency.exponentialRampToValueAtTime(3900,now+.13);
    filter.frequency.exponentialRampToValueAtTime(900,now+.35);
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.13,now+.08);gain.gain.exponentialRampToValueAtTime(.001,now+.37);
    src.connect(filter).connect(gain).connect(context.destination);src.start(now);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  }
  return rustle;
}
async function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const art=await loadArt(renderer,(n,m)=>document.querySelector('progress').value=n/m);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.07,100);
  const binding=new Binding(art,chapters.map(s=>s.key));scene.add(binding.root);
  const stages=buildStages(binding,art);for(const stage of stages)scene.add(stage.root);
  scene.add(new T.HemisphereLight(0xfffcf1,0xc9d7d0,1.47));
  const key=new T.DirectionalLight(0xfff4db,2.22);key.position.set(-4.7,6.9,4.2);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=2.7;key.shadow.normalBias=.008;key.shadow.bias=-.00025;
  Object.assign(key.shadow.camera,{left:-6,right:6,top:5.4,bottom:-5.4,near:.3,far:24});
  scene.add(key);
  const fill=new T.PointLight(0xf9e9d5,9.0,20,2);fill.position.set(4,4,4);scene.add(fill);
  const ground=new T.Mesh(new T.PlaneGeometry(75,75),new T.ShadowMaterial({color:'#071e1b',opacity:.37,depthWrite:false}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-.045;ground.receiveShadow=true;scene.add(ground);
  const contact=new T.Mesh(new T.PlaneGeometry(9.65,5.88),new T.MeshBasicMaterial({
    map:canvasMap(384,256,(ctx)=>{ctx.shadowColor='#071d17';ctx.shadowBlur=12;ctx.fillStyle='#071d17';ctx.fillRect(28,26,328,204);}),
    transparent:true,opacity:.43,depthWrite:false
  }));contact.rotation.x=-Math.PI/2;contact.position.y=-.02;scene.add(contact);

  const ray=new T.Raycaster(), pointerNDC=new T.Vector2(),target=v3(0,1.02,.015);
  const rustle=initAudio(), menu=by('menu'), scrub=by('scrub');
  let position=0,grip=0,turn=null,pointer=null,frame=0,previousTime=0,lastShadow=0,clock=0;
  let yaw=0,pitch=.54,zoom=1,aspect=1,camDirty=true,displayKey='';
  let lastTouched=0;
  const fitDistances=chapters.map(()=>10);
  const current=()=>stages[Math.round(position)];
  const settled=()=>Math.abs(position-Math.round(position))<.00002&&!turn;
  const homeYaw=i=>i===3?-.40:-.055;
  const blend=(p,values)=>mix(values[Math.floor(p)],values[Math.ceil(p)],smooth(0,1,p%1));
  const homeAngles=chapters.map((_,i)=>homeYaw(i));
  const viewDistance=p=>blend(p,fitDistances)*(1+.32*Math.sin(Math.PI*p)**2)/zoom;
  const pageLift=p=>.90*Math.sin(Math.PI*p)**2;
  const aim=new T.Vector3();
  function cameraPose(){
    const angle=yaw+blend(position,homeAngles);
    const n=v3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch));
    aim.copy(target);aim.y+=pageLift(position);
    camera.position.copy(aim).addScaledVector(n,viewDistance(position));
    camera.lookAt(aim);camera.updateMatrixWorld();camDirty=false;
  }
  function fit(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    aspect=w/h;camera.aspect=aspect;camera.updateProjectionMatrix();
    const t=Math.tan(T.MathUtils.degToRad(camera.fov/2)),p=.54;
    for(const [i,a] of homeAngles.entries()){
      const n=v3(Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p));
      const right=v3(Math.cos(a),0,-Math.sin(a)),up=new T.Vector3().crossVectors(n,right);
      let fit=0;
      for(const x of [-4.18,4.18])for(const z of [-2.44,2.44]){
        const v=v3(x,.04,z).sub(target);
        fit=Math.max(fit,v.dot(n)+Math.abs(v.dot(right))/(aspect*t*.985),v.dot(n)+Math.abs(v.dot(up))/(t*.975));
      }
      for(const xyz of [[-3,3,-1.48],[1.06,3.34,-1.76]]){
        const v=v3(...xyz).sub(target);
        fit=Math.max(fit,v.dot(n)+v.dot(up)/(t*.96));
      }
      fitDistances[i]=fit;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75,Math.sqrt(2600000/(w*h))));
    renderer.setSize(w,h,false);camDirty=true;request();
  }
  function resetView(){yaw=0;pitch=.54;zoom=1;fit();}
  function updateUI(){
    const index=Math.round(position),s=stages[index],info=chapters[index];
    const moving=!settled(),items=moving?[]:s.actions();
    const stamp=[index,moving,s.state,items.map(o=>o.action).join()].join('/');
    scrub.value=String(position);
    scrub.setAttribute('aria-valuetext',info.name+(moving?'，正在翻页':''));
    by('prev').disabled=position<=.00001;by('next').disabled=position>=3.99999;
    if(stamp===displayKey)return;displayKey=stamp;
    by('original').textContent=info.original;by('original').lang=info.lang;
    by('story-name').textContent=info.name;by('subtitle').textContent=info.subtitle;by('chapter-num').textContent='第'+ordinals[index]+'章';
    by('count').innerHTML='0'+(index+1)+' <em>/</em> 05';
    by('caption').textContent=moving?'纸偶正在随书页收折。':s.caption();
    const pane=by('actions');
    const focus=document.activeElement?.dataset?.action;
    pane.replaceChildren(...items.map(o=>{
      const b=document.createElement('button');b.type='button';b.dataset.action=o.action;
      b.innerHTML='<svg aria-hidden="true"><use href="#i-hand"/></svg>';b.append(o.label);
      if(index===4)b.setAttribute('aria-pressed',String(s.state===o.action));b.onclick=()=>activate(o.action);
      return b;
    }));
    if(focus) pane.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
    by('status').textContent=moving?'':info.name+'，'+s.caption();
    reader.dataset.page=String(index);reader.dataset.state=s.state;
    document.title=info.name+' · 纸间童话';
    for(const [i,b] of [...by('chapters').children].entries())b.setAttribute('aria-current',i===index?'page':'false');
  }
  function activate(action){
    if(!settled()||menu.open)return;
    const s=current();
    if(!s.actions().some(a=>a.action===action))return;
    s.act(action);lastTouched=performance.now();updateUI();request();
  }
  function place(p){
    position=clamp(p,0,4);binding.pose(position,grip);
    for(const s of stages)s.pose(position);
    camDirty=true;renderer.shadowMap.needsUpdate=true;updateUI();request();
  }
  function travel(dest,noise=true){
    dest=clamp(Math.round(dest),0,4);
    const diff=dest-position;
    if(noise&&Math.abs(diff)>.04)rustle();
    if(reduce.matches||Math.abs(diff)<.0001){turn=null;grip=0;place(dest);return;}
    turn={from:position,to:dest,start:performance.now(),duration:Math.min(2500,260+Math.abs(diff)*630)};
    updateUI();request();
  }
  function step(dir){const origin=turn?turn.to:position;travel(dir>0?Math.floor(origin+.0001)+1:Math.ceil(origin-.0001)-1);}
  function request(){if(!frame)frame=requestAnimationFrame(draw);}
  function draw(now){
    frame=0;const dt=previousTime?Math.min((now-previousTime)/1000,.16):0;previousTime=now;
    if(turn){
      const a=turn,t=clamp((now-a.start)/a.duration);
      if(t>=1){turn=null;grip=0;place(a.to);}
      else place(mix(a.from,a.to,smooth(0,1,t)));
    }
    if(settled()&&!menu.open&&!document.hidden){
      const s=current(),before=s.state;clock+=dt;
      s.tick(reduce.matches&&['flying','moving','walking','opening','rescuing','answering'].includes(s.state)?Math.max(dt,.35):dt,clock);
      s.pose(position);
      if(before!==s.state)renderer.shadowMap.needsUpdate=true;
      if(!['initial','arrived','rescued','shifted','lie','truth','asleep'].includes(s.state)||s.index===1||now-lastTouched<1600){
        if(now-lastShadow>55){renderer.shadowMap.needsUpdate=true;lastShadow=now;}
      }
      updateUI();
    }
    if(camDirty)cameraPose();
    renderer.render(scene,camera);
    const live=settled()&&!menu.open&&((current().index<=2&&!reduce.matches)||['flying','moving','walking','opening','rescuing','answering','jumping'].includes(current().state));
    if(!document.hidden&&(turn||live))request();
  }
  function cursorRay(e){
    const rect=canvas.getBoundingClientRect();
    pointerNDC.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(pointerNDC,camera);
  }
  function obstructed(s,distance,owner){
    const previousFar=ray.far;
    ray.far=distance-.016;
    let blocked=false;
    for(const n of s.nodes){
      if(n===owner||!n.base.visible||n.object.userData.passThrough)continue;
      n.object.traverseVisible(part=>{
        if(!blocked&&part.isMesh&&ray.intersectObject(part,false).length)blocked=true;
      });
      if(blocked)break;
    }
    ray.far=previousFar;return blocked;
  }
  function pick(e){
    cursorRay(e);const s=current();
    if(settled()){
      const allowed=s.actions(),hits=[];
      for(const h of s.hotspots){
        if(!h.node.show||!allowed.some(a=>a.action===h.action))continue;
        const hit=ray.intersectObject(h.mesh,true)[0];
        if(hit)hits.push({node:h.node,action:h.action,distance:hit.distance});
      }
      for(const h of hits.sort((a,b)=>a.distance-b.distance)){
        if(!obstructed(s,h.distance,h.node))return {kind:'action',action:h.action};
      }
    }
    const hit=ray.intersectObjects(binding.surfaces,false)[0];
    if(hit){
      const side=hit.point.x>0?1:-1;
      if(Math.abs(Math.cos(yaw+blend(position,homeAngles)))>.35&&(Math.abs(hit.point.x)>W*.67||(!settled()&&hit.point.y>.55))){
        const leaf=settled()?Math.round(position)-(side<0?1:0):Math.floor(position);
        if(leaf>=0&&leaf<4&&(!settled()||!obstructed(s,hit.distance)))return {kind:'turn',leaf,side,u:clamp(hit.face.materialIndex===1?1-hit.uv.x:hit.uv.x,.25,1),v:1-hit.uv.y};
      }
    }
    return {kind:'orbit'};
  }
  const gripWorld=new T.Vector3(),rightAxis=new T.Vector3(),viewAxis=new T.Vector3(),sample={};
  function screenX(drag,t){
    binding.gripPoint(drag.leaf,t,drag.u,drag.v,grip,sample);
    gripWorld.set(sample.x,sample.y,sample.z).sub(target);
    gripWorld.y-=pageLift(drag.leaf+t);
    rightAxis.setFromMatrixColumn(camera.matrixWorld,0);viewAxis.setFromMatrixColumn(camera.matrixWorld,2);
    const depth=viewDistance(drag.leaf+t)-gripWorld.dot(viewAxis);
    const x=gripWorld.dot(rightAxis)/(depth*aspect*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
    return (x+1)*canvas.clientWidth/2;
  }
  function dragTurn(drag,dx){
    const desired=drag.startProjected+dx;let lo=0,hi=1;
    for(let i=0;i<16;i++){const mid=(lo+hi)/2;if((screenX(drag,mid)<desired)===drag.increasing)lo=mid;else hi=mid;}
    return drag.leaf+(lo+hi)/2;
  }
  const fingers=new Map();
  let pinch=null;
  function fingerSpan(){
    const [a,b]=fingers.values();
    return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.onpointerdown=e=>{
    if(e.pointerType==='touch'){
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(fingers.size===2){
        release(null,true);
        for(const id of fingers.keys())canvas.setPointerCapture(id);
        pinch={span:fingerSpan(),zoom};e.preventDefault();return;
      }
    }
    if(pinch)return;
    if(pointer||!e.isPrimary||e.button!==0)return;
    const hit=pick(e);canvas.dataset.pointerFocus='';canvas.focus({preventScroll:true});e.preventDefault();
    pointer={...hit,id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false,lastX:e.clientX,lastTime:e.timeStamp,speed:0};
    if(hit.kind==='turn'){
      turn=null;grip=(hit.v-.5)*2;
      pointer.startProjected=screenX(pointer,position-hit.leaf);
      pointer.increasing=screenX(pointer,1)>screenX(pointer,0);
    }
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(fingers.has(e.pointerId))fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch){
      if(fingers.size>=2){zoom=clamp(pinch.zoom*fingerSpan()/pinch.span,.72,2.5);camDirty=true;request();}
      return;
    }
    if(!pointer){const h=pick(e);canvas.dataset.cursor=h.kind==='action'?'pointer':h.kind;return;}
    if(e.pointerId!==pointer.id)return;
    const d=pointer,dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.moved&&Math.hypot(dx,dy)<4)return;
    if(!d.moved&&d.kind==='turn')rustle();
    d.moved=true;
    if(d.kind==='turn')place(dragTurn(d,dx));
    if(d.kind==='orbit'){
      yaw=d.yaw-dx*.005;pitch=clamp(d.pitch+dy*.004,.22,1.25);camDirty=true;
    }else if(d.kind==='action'&&d.action==='open'){
      current().previewDoor(Math.abs(dx)/Math.max(50,canvas.clientWidth*.12));
      current().pose(position);renderer.shadowMap.needsUpdate=true;
    }
    d.speed=(e.clientX-d.lastX)/Math.max(1,e.timeStamp-d.lastTime);d.lastX=e.clientX;d.lastTime=e.timeStamp;request();
  };
  function release(e,cancel=false){
    if(!pointer||(e?.pointerId!==undefined&&e.pointerId!==pointer.id))return;
    const d=pointer;pointer=null;if(canvas.hasPointerCapture(d.id))canvas.releasePointerCapture(d.id);
    if(d.kind==='turn'){
      if(cancel)travel(Math.round(position),false);
      else if(!d.moved)step(d.side);
      else{const flick=e.timeStamp-d.lastTime<130&&Math.abs(d.speed)>.6;
        travel(d.leaf+Number(flick?(d.speed>0)===d.increasing:position-d.leaf>.5),false);}
    }else if(d.kind==='action'){
      if(!cancel&&(!d.moved||(d.action==='open'&&current().doorValue()>.18)))activate(d.action);
      else if(d.action==='open'){current().cancelDoor();renderer.shadowMap.needsUpdate=true;request();}
    }
  }
  function endPointer(e,cancel){
    fingers.delete(e.pointerId);
    if(pinch){if(!fingers.size)pinch=null;return;}
    release(e,cancel);
  }
  canvas.onpointerup=e=>endPointer(e,false);canvas.onpointercancel=e=>endPointer(e,true);
  canvas.onlostpointercapture=e=>{if(!pinch)release(e,true);};
  window.addEventListener('blur',()=>{fingers.clear();pinch=null;release(null,true);});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0009),.72,2.5);camDirty=true;request();},{passive:false});
  by('prev').onclick=()=>step(-1);by('next').onclick=()=>step(1);by('reset').onclick=resetView;
  scrub.oninput=()=>{turn=null;grip=0;place(+scrub.value);};scrub.onchange=()=>travel(Math.round(+scrub.value),false);
  scrub.onkeydown=e=>{
    const keys={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1};
    if(!(e.key in keys))return;
    e.preventDefault();e.stopPropagation();step(keys[e.key]);
  };
  for(const [i,c] of chapters.entries()){
    const b=document.createElement('button');
    b.innerHTML='<span>0'+(i+1)+'</span><b>'+c.name+'</b><small>'+c.subtitle+'</small>';
    b.onclick=()=>{menu.close();travel(i);};by('chapters').append(b);
  }
  by('contents').onclick=()=>menu.showModal();by('close').onclick=()=>menu.close();
  menu.onclick=e=>{if(e.target===menu){const b=menu.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)menu.close();}};
  menu.onclose=()=>{previousTime=0;request();};
  window.onkeydown=e=>{
    if(e.key==='Tab')delete canvas.dataset.pointerFocus;
    if(menu.open||pointer||e.altKey||e.ctrlKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(e.target===scrub&&['arrowleft','arrowright','home','end','arrowup','arrowdown'].includes(k))return;
    if(k==='arrowleft')step(-1);else if(k==='arrowright')step(1);
    else if(k==='r')resetView();else if(k==='home')travel(0);else if(k==='end')travel(4);
    else if(k==='a'||k==='d'){yaw+=k==='a'?-.12:.12;camDirty=true;}
    else if(k==='w'||k==='s'){pitch=clamp(pitch+(k==='w'?.08:-.08),.24,1.16);camDirty=true;}
    else return;
    e.preventDefault();request();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  document.addEventListener('visibilitychange',()=>{previousTime=0;if(!document.hidden)request();});
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;fit();});
  by('photo').disabled=false;
  by('photo').onclick=()=>{
    if(camDirty)cameraPose();
    renderer.render(scene,camera);
    const photo=document.createElement('canvas');
    photo.width=canvas.width;photo.height=canvas.height;
    const ctx=photo.getContext('2d'),w=photo.width,h=photo.height;
    const style=getComputedStyle(reader);
    const bg=ctx.createRadialGradient(w*.53,h*.48,0,w*.53,h*.48,Math.hypot(w,h)*.63);
    bg.addColorStop(0,style.getPropertyValue('--mid').trim());bg.addColorStop(.82,style.getPropertyValue('--deep').trim());bg.addColorStop(1,'#172922');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.25;
    ctx.fillStyle=ctx.createPattern(art.maps.get('linen').image,'repeat');ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(canvas,0,0);
    const name='纸间童话-'+chapters[Math.round(position)].name+'.png';
    photo.toBlob(blob=>{
      if(!blob){by('status').textContent='书页图片生成失败。';return;}
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download=name;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
    },'image/png');
  };
  by('loading').hidden=true;place(0);fit();
}
start().catch(failure);

