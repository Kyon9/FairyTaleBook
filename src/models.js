import * as T from '../vendor/three.module.min.js';
import {group,mesh,ink,v3,tube,box,beam,brace,card,canvasMap,mapped,paperGrain} from './paper.js';
import {at,laminate,polygon,strut} from './folds.js';

function starShape(){
  const s=new T.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI*.5+i*Math.PI/5,r=i%2?.067:.155;
    if(i===0)s.moveTo(r*Math.cos(a),r*Math.sin(a));else s.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  s.closePath();return new T.ExtrudeGeometry(s,{depth:.028,bevelEnabled:true,bevelSize:.006,bevelThickness:.005,bevelSegments:1});
}
export function nightMobile(art){
  const rig=group();
  const arch=[v3(-1.46,0,-.03),v3(-1.39,1.58,-.04),v3(-1.13,2.30,0),v3(-.55,2.57,0),v3(.24,2.63,0),v3(1.37,2.47,.01)];
  tube(rig,arch,.018,ink('#937651'),36);
  box(rig,-1.45,.022,-.02,.19,.035,.23,art.back);
  brace(rig,-1.42,.46,-.02,.06,art.back);
  const sparkle=canvasMap(64,64,(ctx)=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,237,250,.78)');g.addColorStop(.32,'rgba(227,183,255,.37)');g.addColorStop(1,'rgba(221,159,252,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  const lamps=[],star=starShape(),disc=new T.CylinderGeometry(.086,.086,.028,22);
  disc.rotateX(Math.PI*.5);
  const material=new T.MeshPhongMaterial({color:'#e1d4ee',map:paperGrain(),emissive:'#b8a9d5',emissiveIntensity:.35,shininess:1,specular:0x040305});
  const points=[[-1.18,2.23,.34,1],[-.85,2.47,.27,0],[-.40,2.59,.60,1],[.04,2.63,.38,0],[.53,2.61,.50,1],[.96,2.55,.28,0]];
  for(const [x,y,length,isStar] of points){
    const hang=group();hang.position.set(x,y,0);rig.add(hang);
    beam(hang,v3(0,0,0),v3(0,-length,0),.009,.009,ink('#d3c2ad'));
    const lamp=mesh(isStar?star:disc,material,hang);lamp.position.y=-length-.065;
    const glow=new T.Sprite(new T.SpriteMaterial({map:sparkle,transparent:true,depthWrite:false,opacity:.59}));
    glow.position.set(0,lamp.position.y,.035);glow.scale.setScalar(isStar?.5:.32);hang.add(glow);lamps.push(hang);
  }
  return {rig,lamps};
}

function petalGeometry(leaf){
  const pos=[],idx=[];
  for(let j=0;j<=5;j++)for(let k=0;k<=5;k++){
    const u=k/5,v=j/5;
    const width=(leaf?Math.sin(Math.PI*v):(.18+.82*Math.sin(v*Math.PI*.65)))*.54;
    pos.push((u-.5)*width*2,v,(.12+(u-.5)**2*.65)*Math.sin(Math.PI*v)+v*v*(leaf?.22:.42));
    if(k&&j){const n=j*6+k;idx.push(n-7,n-6,n,n-7,n,n-1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function roseArbor(art){
  const root=group(),wood=ink('#97703c'),green=ink('#655e34');
  const photos=[],leaves=[];
  const span=(a,z)=>v3(1.22*Math.cos(a)*(1+.045*z), .12+1.88*Math.sin(a),z);
  const zs=[.65,-.10,-.88];
  for(const z of zs){
    const pts=Array.from({length:23},(_,i)=>span(i*Math.PI/22,z));
    tube(root,pts,.046,wood,28,8);
    for(const s of [-1,1])box(root,s*1.22*(1+.045*z),.085,z,.13,.17,.14,wood);
  }
  for(let k=0;k<9;k++){
    const a=(k+.4)*Math.PI/9;
    const path=Array.from({length:12},(_,i)=>{
      const z=.7-i*.15;
      return span(a+.055*Math.sin(i*.81+k),z);
    });
    tube(root,path,.022,green,15,5);
  }
  const leafColors=['#78925f','#4e7555','#a0a266'];
  const redColors=['#a54447','#c65d58','#d98470','#b34c48'];
  let seed=303;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<173;i++){
    const a=rand()*Math.PI,z=-.94+rand()*1.68,p=span(a,z);
    const obj=new T.Object3D();obj.position.copy(p);
    obj.rotation.set(rand()*.8-.30,rand()*3.8-1.9,(Math.PI/2-a)+(rand()-.5)*2.8);
    const s=.11+rand()*.18;obj.scale.set(s*.8,s,s);obj.updateMatrix();leaves.push([i%3,obj.matrix.clone()]);
  }
  for(let i=0;i<27;i++){
    const a=.11+rand()*(Math.PI-.22),z=i<10?.68:-.90+rand()*1.47;
    const base=span(a,z);base.z+=.025;
    const size=.105+rand()*.058;
    // Each bloom is a shallow cup of individually curled paper petals.
    for(let j=0;j<13;j++){
      const t=j/12,angle=j*2.4;const part=new T.Object3D();
      part.position.copy(base);part.position.x+=Math.cos(angle)*.036*t;part.position.y+=Math.sin(angle)*.036*t;
      part.position.z+=.055*(1-t);part.rotation.set(.58*(1-t),.28*Math.sin(angle),angle);
      part.scale.set(size*(.38+.59*t),size*(.42+.74*t),size);part.updateMatrix();
      photos.push([j%4,part.matrix.clone()]);
    }
  }
  function instances(geo,entries,colors){
    for(const [i,color] of colors.entries()){
      const entriesForColor=entries.filter(e=>e[0]===i);
      const material=new T.MeshPhongMaterial({color,map:paperGrain(),side:T.DoubleSide,shininess:1,specular:0x060402});
      const inst=new T.InstancedMesh(geo,material,entriesForColor.length);
      entriesForColor.forEach((e,k)=>inst.setMatrixAt(k,e[1]));
      inst.castShadow=inst.receiveShadow=true;root.add(inst);
    }
  }
  instances(petalGeometry(true),leaves,leafColors);instances(petalGeometry(false),photos,redColors);
  // Raised printed corollas sit over the folded petals on the reader's side.
  for(const [a,z,size,tilt] of [[.21,.66,.21,-.3],[.64,.65,.25,.12],[1.08,.66,.25,-.24],[1.56,.68,.29,.2],[2.03,.66,.23,-.16],[2.53,.66,.26,.28],[2.91,.66,.20,-.1],[.88,-.11,.18,.22],[2.36,-.87,.17,-.25]]){
    const rose=card(art,'prince-arbor-rose',size,{support:false});
    rose.position.copy(span(a,z));rose.position.y-=size*.44;rose.position.z+=.095;
    rose.rotation.set(-.15,.16*Math.cos(a),tilt);root.add(rose);
  }
  root.name='玫瑰拱廊 · 三排连拱与纵藤';return root;
}

// A cottage cutaway. The gable and little wings frame a fully open doorway.
export function cottageWall(art){
  const wall=group(),width=1.07,height=1.64,jamb=width/2;
  const wood=ink('#92684a'),trim=ink('#c19765'),stone=ink('#c8ad88');
  for(const s of [-1,1]){
    const x=s*(jamb+.054);
    box(wall,x,height/2,0,.115,height,.16,wood);
    box(wall,x,.15,0,.19,.30,.22,stone);
    box(wall,x,height-.12,0,.16,.095,.19,trim);
    const w=s<0?.41:.24,end=s*(jamb+.12+w*.5);
    box(wall,end,.315,0,w,.63,.11,ink('#dcc99e'));
    box(wall,end,.64,0,w+.06,.064,.16,wood);
    box(wall,end,.09,0,w,.10,.15,stone);
    const out=s*(jamb+.105+w);
    box(wall,out,.33,0,.055,.66,.15,trim);
    for(const side of [-1,1])strut(wall,[x,.13,side*.073],[out,.56,side*.073],.025,.025,'#967954',4);
  }
  box(wall,0,height+.015,0,width+.28,.14,.17,wood);
  const gable=polygon([[-.85,0],[0,.49],[.85,0]],.15,'#d2af7a','#b58f5e');
  at(wall,gable,0,height+.08,0);
  const tile=ink('#ae5c43'),lip=ink('#f0d0a0');
  for(const s of [-1,1]){
    const r=box(wall,s*.447,height+.336,0,1.04,.085,.55,tile);r.rotation.z=-s*.52;
    const e=box(wall,s*.447,height+.312,.274,1.045,.061,.037,lip);e.rotation.z=-s*.52;
    for(const t of [.28,.52,.76]){
      const rib=box(wall,s*t,height+.614-t*.575,0,.035,.037,.55,ink('#cd8058'));rib.rotation.z=-s*.52;
    }
  }
  laminate(wall);
  const hinge=group();hinge.position.set(jamb-.017,.014,.047);wall.add(hinge);
  const doorMat=mapped(art.maps.get('red-door'),{alphaTest:.36});
  const slab=box(hinge,-(width-.035)/2,(height-.036)/2,0,width-.035,height-.036,.062,[wood,wood,wood,wood,doorMat,doorMat]);
  slab.name='可拉动的门扇';
  for(const z of [.050,-.050]){
    const ring=mesh(new T.TorusGeometry(.051,.012,6,14),ink('#6e5a3e'),hinge);
    ring.position.set(-width+.18,height*.48,z);
  }
  wall.name='屋脊折页 · 分隔林地与外婆的卧室';return {wall,hinge,slab};
}

