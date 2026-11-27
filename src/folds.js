import * as T from '../vendor/three.module.min.js';
import {group,ink,mesh,paperGrain,v3,brace,box} from './paper.js';

export function seeded(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
export function polygon(points,depth,face,edge='#c6ad81'){
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  const geometry=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:5});
  geometry.translate(0,0,-depth/2);
  return mesh(geometry,[ink(face),ink(edge)]);
}
export function at(parent,object,x,y,z){
  object.position.set(x,y,z);parent.add(object);return object;
}
export function spool(parent,x,y,z,top,bottom,h,sides,color){
  return at(parent,mesh(new T.CylinderGeometry(top,bottom,h,sides,1,false),ink(color)),x,y,z);
}
export function strut(parent,from,to,startRadius,endRadius,color,sides=7){
  const a=v3(...from),b=v3(...to),v=b.clone().sub(a);
  const piece=mesh(new T.CylinderGeometry(endRadius,startRadius,v.length(),sides),ink(color),parent);
  piece.position.copy(a).addScaledVector(v,.5);
  piece.quaternion.setFromUnitVectors(v3(0,1,0),v.normalize());return piece;
}
export function facet(parent,x,y,z,rx,ry,rz,color,angle=0){
  const piece=at(parent,mesh(new T.DodecahedronGeometry(1),ink(color)),x,y,z);
  piece.rotation.set(.14,angle,.08*Math.sin(angle));piece.scale.set(rx,ry,rz);return piece;
}

// Use one draw call for all the differently inked static folds on one hinge.
// The moving parts and the printed illustrations keep their own meshes.
let printed;
export function laminate(root){
  const parts=[];
  root.traverse(child=>{
    if(!child.isMesh||child.isInstancedMesh)return;
    const list=Array.isArray(child.material)?child.material:[child.material];
    if(list.every(m=>m.map===paperGrain()&&!m.transparent))parts.push(child);
  });
  if(!parts.length)return root;
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert(),positions=[],normals=[],colors=[],uvs=[];
  for(const part of parts){
    const source=part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
    source.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,part.matrixWorld));
    const {position,normal,uv}=source.attributes;
    const materials=Array.isArray(part.material)?part.material:[part.material];
    const runs=materials.length>1?source.groups:[{start:0,count:position.count,materialIndex:0}];
    for(const run of runs){
      const color=materials[run.materialIndex].color;
      for(let i=run.start,end=run.start+run.count;i<end;i++){
        positions.push(position.getX(i),position.getY(i),position.getZ(i));
        normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
        uvs.push(uv?uv.getX(i):position.getX(i),uv?uv.getY(i):position.getY(i));
        colors.push(color.r,color.g,color.b);
      }
    }
    source.dispose();part.removeFromParent();
  }
  const geometry=new T.BufferGeometry();
  for(const [name,array,size] of [['position',positions,3],['normal',normals,3],['uv',uvs,2],['color',colors,3]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(array,size));
  }
  geometry.computeBoundingSphere();
  printed??=new T.MeshPhongMaterial({map:paperGrain(),vertexColors:true,flatShading:true,shininess:1,specular:0x030302,side:T.DoubleSide});
  mesh(geometry,printed,root);return root;
}

export function grassCluster(seed,flowers=false,shade='meadow'){
  const root=group(),r=seeded(seed);
  const greens=shade==='dust'?['#9b854c','#ac9b5a','#7a7950']:['#546d47','#758751','#9aa15e'];
  for(let i=0;i<7;i++){
    const x=(r()-.5)*.34,z=(r()-.5)*.24,h=.12+r()*.20,bend=(r()-.5)*.28,w=.024+r()*.022;
    const blade=polygon([[-w,0],[0,h*.68],[bend,h],[w*.72,h*.32],[w,0]],.012,greens[i%3],'#abac70');
    at(root,blade,x,0,z);blade.rotation.y=(r()-.5)*2.1;
  }
  box(root,0,.009,-.012,.26,.016,.16,ink('#aa9b73'));
  if(flowers)for(let i=0;i<3;i++){
    const x=(i-1)*.10,z=r()*.09,y=.28+r()*.15;
    strut(root,[x*.7,0,z],[x,y,z],.011,.009,greens[0],4);
    const color=shade==='dust'?'#e7bc75':'#ebe0b6';
    for(let n=0;n<5;n++){
      const a=n*2*Math.PI/5;
      facet(root,x+Math.cos(a)*.042,y+Math.sin(a)*.04,z,.046,.045,.021,color,n*.7);
    }
    facet(root,x,y,z+.019,.026,.026,.015,'#c9974e');
  }
  return laminate(root);
}

export function rocks(seed,tone='slate'){
  const root=group(),r=seeded(seed);
  const colors=tone==='sun'?['#c49361','#d5ad73','#ae855c']:['#858793','#a19b9f','#747b83'];
  for(let i=0;i<4;i++){
    const x=(r()-.5)*.55,z=(r()-.5)*.34,size=i===0?.19:.08+r()*.07;
    facet(root,x,size*.42,z,size*1.25,size*.66,size,colors[i%3],r()*5);
  }
  return laminate(root);
}
export function mushroomPatch(seed){
  const root=group(),r=seeded(seed);
  for(const [x,z,h] of [[-.13,.03,.30],[.13,-.07,.45],[.24,.09,.23]]){
    strut(root,[x,0,z],[x+.025,h*.60,z],h*.09,h*.067,'#ddcba0',7);
    const cap=spool(root,x+.025,h*.71,z,.021,h*.32,h*.29,9,iColor(h));
    cap.rotation.z=(r()-.5)*.25;
    spool(root,x+.025,h*.56,z,h*.30,h*.23,.023,9,'#edd3a5');
    for(let i=0;i<4;i++){const a=i*Math.PI*.5;facet(root,x+.025+Math.cos(a)*h*.15,h*.735,z+Math.sin(a)*h*.15,.027,.012,.023,'#f5dcab',a);}
  }
  function iColor(h){return h>.34?'#a04e42':'#bf7555';}
  return laminate(root);
}

export function ridge(width,height,tint,seed){
  const root=group(),r=seeded(seed);
  const top=[[-.5,0],[-.47,.22+r()*.12],[-.32,.40+r()*.12],[-.14,.72+r()*.14],[.03,1],[.18,.86],[.30,.49+r()*.14],[.44,.31],[.5,0]];
  const panel=polygon(top.map(([x,y])=>[x*width,y*height]),.051,tint,'#d8c49d');
  root.add(panel);
  const shadow=polygon([[.03*width,height],[.18*width,.86*height],[.43*width,.23*height],[.25*width,.33*height],[.16*width,.58*height]],.008,
    new T.Color(tint).multiplyScalar(.73).getStyle(),'#baad91');
  shadow.position.z=.031;root.add(shadow);
  for(const side of [-1,1])brace(root,side*width*.22,height*.33,-.028,.069,ink('#c3aa84'),height*.30);
  return laminate(root);
}

