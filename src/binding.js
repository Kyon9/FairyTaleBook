import * as T from '../vendor/three.module.min.js';
import {clamp,mix,smooth,group,mesh,mapped,ink} from './paper.js';
import {pagePrint} from './page-print.js';

export const W=4.05,D=4.65;
const COUNT=5, BASE=.305, PITCH=.033, HALF=.012;
const nx=42,nz=14;

// The fixed-length strips turn about the spine. Their tangent varies along
// the width so pulling a corner lifts it before the rest of the sheet.
function sample(u,v,t,level,grip,out){
  const phi=Math.PI*t,bend=Math.sin(phi),sign=Math.cos(phi);
  const slope=bend*(.94+.30*grip*(v*2-1));
  const start=phi-bend*.47,half=.5*slope*u;
  const arc=W*u*(Math.abs(half)<1e-6?1:Math.sin(half)/half);
  const a=start+half,ang=start+2*half;
  const spring=1-Math.exp(-8*u),bow=Math.sin(Math.PI*u);
  out.x=arc*Math.cos(a)+.003*sign;
  out.y=BASE+arc*Math.sin(a)+spring*(.065*sign*sign+level*PITCH)+.075*bow*sign*sign;
  out.z=(v-.5)*D;
  const dx=W*Math.cos(ang);
  const dy=W*Math.sin(ang)+8*Math.exp(-8*u)*(.065*sign*sign+level*PITCH)+.075*Math.PI*Math.cos(Math.PI*u)*sign*sign;
  const len=Math.hypot(dx,dy);
  out.cos=dx/len;out.sin=dy/len;
}
function leafMaterial(art,map){ return mapped(map,{side:T.DoubleSide}); }
function makeLeaf(front,back,edge,name){
  const n=(nx+1)*(nz+1), uv=[], indices=[],rim=[];
  for(let f=0;f<2;f++){
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      uv.push(f?1-i/nx:i/nx,1-j/nz);
      if(i===nx||j===nz)continue;
      const a=f*n+j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
      indices.push(...(f?[a,b,c,b,d,c]:[a,c,b,b,c,d]));
    }
  }
  const count=indices.length/2;
  function segment(a,b){
    const k=uv.length/2;rim.push(a,b,a+n,b+n);
    uv.push(0,1,1,1,0,0,1,0);indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  for(let i=0;i<nx;i++){segment(i,i+1);segment(n-1-i,n-2-i);}
  for(let j=0;j<nz;j++){segment(j*(nx+1)+nx,(j+1)*(nx+1)+nx);segment((j+1)*(nx+1),j*(nx+1));}
  const geo=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.addGroup(0,count,0);geo.addGroup(count,count,1);geo.addGroup(count*2,indices.length-count*2,2);
  const sheet=mesh(geo,[front,back,edge]);sheet.name=name;
  let previous='';const p={};
  function pose(t,level,grip){
    const key=[t,level,grip].join(',');
    if(previous===key)return;previous=key;
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,k=j*(nx+1)+i;
      sample(u,j/nz,t,level,grip,p);
      const d=HALF*(.12+.88*(1-Math.exp(-9*u)));
      pos.setXYZ(k,p.x-d*p.sin,p.y+d*p.cos,p.z);
      pos.setXYZ(n+k,p.x+d*p.sin,p.y-d*p.cos,p.z);
    }
    for(let i=0;i<rim.length;i++)pos.setXYZ(2*n+i,pos.getX(rim[i]),pos.getY(rim[i]),pos.getZ(rim[i]));
    pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
  }
  return {sheet,pose};
}
function signatureGeometry(side){
  const geo=new T.BoxGeometry(W,.2,D-.018,36,1,1),pos=geo.attributes.position,p={};
  for(let i=0;i<pos.count;i++){
    const u=clamp(.5+side*pos.getX(i)/W);
    sample(u,.5,side<0?1:0,0,0,p);
    pos.setY(i,pos.getY(i)>0?p.y-HALF-.002:.083+.011*Math.sin(Math.PI*u));
  }
  geo.computeVertexNormals();return geo;
}
function boardGeometry(w,d,h,r){
  const s=new T.Shape(),x=-w/2,y=-d/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
  s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSegments:2,bevelThickness:.012,bevelSize:.012,curveSegments:5});
  geo.rotateX(-Math.PI/2);return geo;
}
export class Binding{
  constructor(art,stories){
    this.root=group();this.root.name='布面精装书';this.leaves=[];this.surfaces=[];
    const edge=ink('#d7bb8f'),cloth=mapped(art.maps.get('linen'));
    const edgeTexture=art.maps.get('edges').clone();edgeTexture.wrapS=T.RepeatWrapping;edgeTexture.repeat.set(3,.135);edgeTexture.offset.y=.28;edgeTexture.needsUpdate=true;
    const blockMat=mapped(edgeTexture);
    for(const sign of [-1,1]){
      const cover=mesh(boardGeometry(W+.14,D+.24,.07,.11),cloth,this.root);
      cover.position.set(sign*(W+.10)/2,.005,0);
      const block=mesh(signatureGeometry(sign),blockMat,this.root);block.position.x=sign*(W/2+.005);
      block.name='层叠书口';
    }
    const spine=mesh(new T.CylinderGeometry(.14,.14,D+.19,32),cloth,this.root);
    spine.rotation.x=Math.PI/2;spine.scale.z=.64;spine.position.y=.075;
    const mats=stories.map((s,i)=>[true,false].map(l=>leafMaterial(art,pagePrint(art,i,l))));
    const fixedLeft=makeLeaf(edge,mats[0][0],edge,'左衬页'), fixedRight=makeLeaf(mats.at(-1)[1],edge,edge,'右衬页');
    fixedLeft.pose(1,0,0);fixedRight.pose(0,0,0);
    this.root.add(fixedLeft.sheet,fixedRight.sheet);this.surfaces.push(fixedLeft.sheet,fixedRight.sheet);
    for(let i=0;i<COUNT-1;i++){
      const l=makeLeaf(mats[i][1],mats[i+1][0],edge,'活动书页 '+(i+1));
      this.root.add(l.sheet);this.leaves.push(l);this.surfaces.push(l.sheet);
    }
    this.pose(0,0);
  }
  pose(p,grip){
    this.position=p;this.grip=grip;
    this.leaves.forEach((leaf,i)=>{
      const t=clamp(p-i);
      leaf.pose(t,mix(COUNT-1-i,i+1,t),t>0&&t<1?grip:0);
    });
  }
  gripPoint(leaf,t,u,v,grip,out){
    sample(u,v,t,mix(COUNT-1-leaf,leaf+1,t),grip,out);
  }
  anchor(index,x,z,out){
    const left=x<0, leaf=left?index-1:index;
    const rest=left?1:0;
    let t=rest,level=0,grip=0;
    if(leaf>=0&&leaf<COUNT-1){
      t=clamp(this.position-leaf);level=mix(COUNT-1-leaf,leaf+1,t);
      if(t>0&&t<1)grip=this.grip;
    }
    const u=clamp(Math.abs(x)/W);
    sample(u,clamp(z/D+.5),t,level,grip,out);
    const sign=left?-1:1;
    // A glued foot follows the page, but its folding bracket is cut to keep
    // the cutout upright even where the open sheet slopes into the gutter.
    const restLevel=leaf<0||leaf>=COUNT-1?0:left?leaf+1:COUNT-1-leaf;
    const restSlope=8*Math.exp(-8*u)*(.065+restLevel*PITCH)+.075*Math.PI*Math.cos(Math.PI*u);
    out.roll=Math.atan2(out.sin*sign,out.cos*sign)-sign*Math.atan2(restSlope,W)*(1-smooth(0,.45,Math.abs(t-rest)));
    out.x-=sign*HALF*out.sin;out.y+=sign*HALF*out.cos+.008;
  }
}

// The page, fold at the glue line, and local story motion are separate frames.
export class Stage{
  constructor(binding,index){
    this.index=index;this.binding=binding;this.root=group();this.nodes=[];this.hotspots=[];
    this.state='initial';this.tick=()=>{};this.reset=()=>{};
  }
  mount(object,x,z,{y=0,yaw=0,lean=0}={}){
    const base=group(),fold=group(),anim=group();
    base.add(fold);fold.add(anim);anim.add(object);this.root.add(base);
    const node={base,fold,anim,object,x,z,y,yaw,lean,show:true,point:{}};
    this.nodes.push(node);return node;
  }
  hit(node,action,mesh=node.object.userData.face||node.object){
    this.hotspots.push({node,mesh,action});
  }
  pose(p){
    const d=Math.abs(p-this.index);
    if(d>=.985){
      if(this.root.visible)this.reset();
      this.root.visible=false;return;
    }
    this.root.visible=true;
    const shut=smooth(.015,.615,d);
    for(const n of this.nodes){
      n.base.visible=n.show;
      if(!n.show)continue;
      this.binding.anchor(this.index,n.x,n.z,n.point);
      n.base.position.set(n.point.x,n.point.y,n.point.z);n.base.rotation.z=n.point.roll;
      // Fold toward the page interior so rear scenery stays inside the fore-edge.
      n.fold.rotation.x=(n.z<-.35?1:-1)*1.564*shut;
      n.fold.scale.set(1,1-.78*shut,1-.91*shut);
      n.anim.position.y=n.y;n.anim.rotation.y=n.yaw;
      n.object.rotation.x=n.lean;
    }
  }
}

