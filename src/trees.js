import * as T from '../vendor/three.module.min.js';
import {group,box,ink,mesh,v3} from './paper.js';
import {at,facet,laminate,polygon,seeded,strut} from './folds.js';

// Closed polygon rings give the trunks a changing girth and recognizable
// profiles from the side. Each ring shares the crease directions of the next.
function trunk(root,rings,palette,seed){
  const sides=10,r=seeded(seed);
  const rib=Array.from({length:sides},()=>.88+r()*.23);
  const rows=rings.map(([x,y,z,radius],row)=>rib.map((j,i)=>{
    const a=i*2*Math.PI/sides+.04*row;
    return [x+Math.cos(a)*radius*j,y,z+Math.sin(a)*radius*j];
  }));
  const pos=[],uv=[],geo=new T.BufferGeometry();
  for(let i=0;i<sides;i++){
    const next=(i+1)%sides,start=pos.length/3;
    for(let j=0;j<rows.length-1;j++){
      const a=rows[j][i],b=rows[j][next],c=rows[j+1][i],d=rows[j+1][next];
      for(const p of [a,c,b,b,c,d]){pos.push(...p);uv.push(p[0]*1.3+p[2],p[1]);}
    }
    geo.addGroup(start,pos.length/3-start,i%palette.length);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  mesh(geo,palette.map(ink),root);
}
function roots(root,width,bark){
  for(let i=0;i<7;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a);
    strut(root,[x*width*.46,.29,z*width*.46],[x*width*1.37,.035,z*width*1.37],width*.37,.035,bark[i%bark.length],5);
  }
}
function leaves(root,x,y,z,size,green,seed){
  const r=seeded(seed);
  for(let i=0;i<7;i++){
    const xx=x+(r()-.5)*size*1.40,yy=y+(r()-.45)*size*.42,zz=z+size*(.37+r()*.16);
    const blade=polygon([[-.095,.002],[-.023,.065],[.11,.022],[.04,-.036]],.019,green[i%green.length],'#b6b078');
    at(root,blade,xx,yy,zz);blade.scale.setScalar(.62+r()*.62);
    blade.rotation.z=(r()-.45)*1.65;blade.rotation.y=(r()-.5)*1.05;
  }
}

export function baobab(seed=7){
  const root=group(),r=seeded(seed);
  const bark=['#a37c54','#b59369','#937453','#c0a077'],green=['#748359','#87975f','#a4aa6d','#647b59'];
  trunk(root,[[0,.02,0,.43],[-.025,.20,0,.48],[.015,.65,.013,.455],[.035,1.00,.01,.375],[.04,1.32,.02,.285],[.02,1.54,0,.20]],bark,seed);
  roots(root,.46,bark);
  for(let i=0;i<8;i++){
    const a=i*2*Math.PI/8+.2,radius=.61+r()*.26;
    const x=radius*Math.cos(a),z=radius*Math.sin(a),y=1.79+r()*.26;
    const start=[.045,1.29+r()*.19,.01],elbow=[x*.68,1.51+r()*.14,z*.70];
    strut(root,start,elbow,.13,.091,bark[(i+1)%4]);
    strut(root,elbow,[x,y,z],.10,.054,bark[i%4]);
    strut(root,[x*.81,y-.12,z*.8],[x+.15,y+.10,z-.07],.053,.026,bark[(i+2)%4],5);
    facet(root,x,y+.13,z,.32+r()*.105,.212+r()*.067,.30,green[i%4],a);
    if(z>-.22)leaves(root,x,y+.13,z,.39,green,i+seed*12);
  }
  facet(root,.02,2.13,-.04,.46,.22,.38,green[1],.6);
  leaves(root,.02,2.13,-.04,.48,green,seed*23);
  // Narrow downward folds trace the swollen trunk instead of a flat bark print.
  for(const [x,z,top] of [[-.15,.25,1.10],[.17,.26,.88],[-.29,.15,.66]]){
    strut(root,[x*1.36,.16,z*1.20],[x,top,z],.018,.009,'#bb9769',4);
  }
  root.name='猴面包树 · 多面树干、板根与伞冠';return laminate(root);
}

export function teaTree(art,makeClock){
  const root=group(),wood=['#665b51','#756551','#584e46','#837158'];
  const greens=['#526e62','#62826b','#7d9173','#425e58'];
  trunk(root,[[0,.02,0,.34],[-.15,.47,.02,.25],[-.12,.94,.01,.23],[.06,1.47,.02,.19],[.16,1.87,0,.13],[.09,2.19,-.035,.08]],wood,13);
  roots(root,.37,wood);
  const limbs=[
    [[.04,1.41,.02],[.50,1.86,.04],[1.10,2.05,.12],[1.54,2.10,.17]],
    [[-.09,1.03,.02],[-.50,1.51,.01],[-.79,1.80,-.12],[-.93,2.02,-.16]],
    [[.10,1.78,0],[.01,2.17,-.28],[-.18,2.43,-.39],[-.33,2.50,-.45]],
    [[.05,1.51,-.02],[.44,1.83,-.39],[.68,2.14,-.49],[.79,2.23,-.50]]
  ];
  for(const path of limbs)for(let j=0;j<path.length-1;j++)strut(root,path[j],path[j+1],.133-j*.037,.102-j*.038,wood[j],7);
  for(const [x,y,z,size,tint] of [[-.67,2.06,-.14,.59,1],[-.22,2.38,-.37,.68,0],[.30,2.30,-.18,.67,2],[.71,2.25,-.49,.54,0],[1.06,2.32,-.17,.42,1],[-.85,1.93,.10,.41,2]]){
    facet(root,x,y,z,size,size*.55,size*.76,greens[tint],size*6);
    leaves(root,x,y,z,size,greens,Math.round(500*size));
  }
  laminate(root);
  const tree=group();
  root.scale.x=-1;tree.add(root);
  const hang=group();hang.position.set(-1.36,2.075,.16);tree.add(hang);
  strut(hang,[0,0,0],[0,-.29,0],.012,.012,'#d3aa60',8);
  const clock=makeClock(art,'alice-six-clock',.63,{support:false});
  clock.position.set(0,-.91,.012);hang.add(clock);
  tree.name='茶树 · 横枝悬挂六点钟怀表';return {tree,hang};
}

export function pine(seed=1){
  const root=group(),r=seeded(seed),colors=['#436952','#5b805e','#789674'];
  strut(root,[0,0,0],[0,1.02,0],.067,.025,'#906e4a',6);
  const outline=[[-.32,.20],[-.19,.47],[-.235,.45],[-.115,.70],[-.145,.69],[0,1.15],[.145,.67],[.099,.71],[.23,.45],[.18,.46],[.32,.20]];
  for(let i=0;i<3;i++){
    const slot=group();slot.rotation.y=i*Math.PI/3+r()*.06;root.add(slot);
    slot.add(polygon(outline,.032,colors[(i+seed)%3],'#d2c79b'));
    const lit=[[-.30,.217],[-.194,.46],[-.223,.46],[-.113,.696],[-.137,.69],[0,1.13],[-.045,.55],[-.098,.37],[-.075,.42]];
    for(const side of [-1,1]){
      at(slot,polygon(lit,.004,colors[(i+seed+1)%3],'#a3ae86'),0,0,side*.019);
      const bough=polygon([[-.18,.462],[-.105,.61],[.012,.65],[-.045,.55],[.063,.559],[-.050,.498]],.010,'#859c79','#b8bf91');
      at(slot,bough,0,0,side*.025);
    }
  }
  box(root,0,.014,0,.19,.023,.17,ink('#ac9470'));
  root.name='插接纸松';return laminate(root);
}

