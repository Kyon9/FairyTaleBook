import * as T from '../vendor/three.module.min.js';

export const clamp = (n,a=0,b=1) => Math.min(b,Math.max(a,n));
export function smooth(a,b,v) { const t=clamp((v-a)/(b-a)); return t*t*(3-2*t); }
export const mix = T.MathUtils.lerp;
export const v3 = (x,y,z) => new T.Vector3(x,y,z);
export const group = () => new T.Group();
const solid = new Map();
let fiber;
export function paperGrain(){
  if(fiber)return fiber;
  fiber=canvasMap(192,192,(ctx,w,h)=>{
    let seed=761;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pixels=ctx.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const v=219+Math.floor(random()*35);
      pixels.data.set([v,v,v,255],i);
    }
    ctx.putImageData(pixels,0,0);ctx.lineWidth=.65;
    for(let i=0;i<780;i++){
      const x=random()*w,y=random()*h;ctx.strokeStyle=i%3?'#ffffff36':'#8d765124';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*4-1,y+random()*2);ctx.stroke();
    }
  });
  fiber.wrapS=fiber.wrapT=T.RepeatWrapping;return fiber;
}
export function ink(color) {
  if (!solid.has(color)) solid.set(color,new T.MeshPhongMaterial({color,map:paperGrain(),flatShading:true,shininess:1,specular:0x030302}));
  return solid.get(color);
}
export function mesh(geo, mat, parent) {
  const obj=new T.Mesh(geo,mat);
  obj.castShadow=true; obj.receiveShadow=true;
  parent?.add(obj);
  return obj;
}
export function box(parent,x,y,z,w,h,d,mat) {
  const obj=mesh(new T.BoxGeometry(w,h,d),mat,parent);
  obj.position.set(x,y,z); return obj;
}
export function beam(parent,a,b,w,thickness,mat) {
  const dir=b.clone().sub(a);
  const obj=box(parent,0,0,0,w,dir.length(),thickness,mat);
  obj.position.copy(a).addScaledVector(dir,.5);
  obj.quaternion.setFromUnitVectors(v3(0,1,0),dir.normalize());
  return obj;
}
export function tube(parent,points,r,mat,segments=28,sides=6) {
  return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,sides,false),mat,parent);
}
export function brace(parent,x,height,z=0,width=height*.1,material=ink('#c5a780'),foot=height*.57) {
  beam(parent,v3(x,.012,z-foot),v3(x,height,z-.012),width,.014,material);
  box(parent,x,.012,z-foot*.51,width*1.26,.018,foot,material);
}

export async function loadArt(renderer,progress) {
  const url=new URL('../art/',import.meta.url);
  const res=await fetch(new URL('catalog.json',url));
  if(!res.ok) throw Error('素材索引读取失败');
  const catalog=await res.json();
  // Keep the original art library on disk. Fetch the prints used by this edition.
  const retired=/(-page-(left|right)$|^prince-(baobab|arbor-rib|arbor-vine|star|disc)$|^alice-tea-table$|^puppet-(pocket|question|answer-.*)$)/;
  const keys=Object.keys(catalog).filter(key=>!retired.test(key)),total=keys.length;
  const maps=new Map(), loader=new T.TextureLoader();
  let n=0;
  async function worker(){
    for(let key; (key=keys.shift())!==undefined;){
      const tex=await loader.loadAsync(new URL(key+'.webp',url).href);
      tex.colorSpace=T.SRGBColorSpace;
      tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      maps.set(key,tex); progress(++n,total);
    }
  }
  await Promise.all(Array.from({length:8},worker));
  return {maps,catalog,geometry:new Map(),front:new Map(),
    back:new T.MeshPhongMaterial({map:maps.get('kraft'),color:0xf7e9cf,shininess:3,specular:0x11100e}),
    edge:ink('#e3c99e'),core:ink('#987348')};
}
export function mapped(map,extras={}) {
  return new T.MeshPhongMaterial({map,shininess:5,specular:0x13120d,...extras});
}
function contains(poly,p) {
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i], b=poly[j];
    if((a.y>p.y)!==(b.y>p.y) && p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
  }
  return inside;
}

// One continuous die-cut: matching front, back, and a wall along each outer
// silhouette and interior hole. Coordinates stay registered to the source PNG.
function dieGeometry(loops,aspect,depth=.049) {
  const poly=loops.map(l=>({hole:l.hole,pts:l.uv.map(([u,v])=>new T.Vector2((u-.5)*aspect,1-v))}));
  const outer=poly.filter(l=>!l.hole);
  const holes=poly.filter(l=>l.hole);
  const sections=[[],[],[],[]],uvs=[[],[],[],[]];
  function vertex(section,p,z){
    sections[section].push(p.x,p.y,z);
    uvs[section].push(p.x/aspect+.5,p.y);
  }
  for(const ring of outer){
    const inside=holes.filter(h=>contains(ring.pts,h.pts[0]));
    const outlines=[ring.pts,...inside.map(h=>h.pts)];
    const triangles=T.ShapeUtils.triangulateShape(ring.pts,outlines.slice(1));
    const all=outlines.flat();
    for(const tri of triangles){
      let [a,b,c]=tri.map(i=>all[i]);
      if((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)<0) [b,c]=[c,b];
      for(const p of [a,b,c]) vertex(0,p,depth/2);
      for(const p of [c,b,a]) vertex(1,p,-depth/2);
    }
    for(const path of outlines) for(let i=0;i<path.length;i++){
      const a=path[i], b=path[(i+1)%path.length];
      for(const [section,top,bottom] of [[2,.5,.17],[3,.17,-.10],[2,-.10,-.5]]){
        for(const [p,z] of [[a,top],[b,top],[a,bottom],[b,top],[b,bottom],[a,bottom]])vertex(section,p,z*depth);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(sections.flat(),3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs.flat(),2));
  let offset=0;
  sections.forEach((s,i)=>{geo.addGroup(offset,s.length/3,i);offset+=s.length/3;});
  geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
export function card(art,key,height,{support=true,width,alpha=false}={}) {
  const item=art.catalog[key],ratio=item.width/item.height;
  if(!art.geometry.has(key)) art.geometry.set(key,dieGeometry(item.loops,ratio));
  if(!art.front.has(key)) art.front.set(key,mapped(art.maps.get(key),{alphaTest:.11,transparent:alpha}));
  const mats=[art.front.get(key),art.back,art.edge,art.core];
  const obj=group(),body=mesh(art.geometry.get(key),mats,obj);
  obj.name=item.label; body.name=key; obj.userData.face=body;
  body.scale.set(width===undefined?height:width/ratio,height,Math.min(height,1.35));
  (item.relief||[]).forEach((layer,i)=>{
    const id=key+'#'+i;
    if(!art.geometry.has(id))art.geometry.set(id,dieGeometry(layer,ratio,.012));
    const appliqué=mesh(art.geometry.get(id),mats,body);appliqué.position.z=.034+i*.011;
  });
  if(support){
    const w=Math.min(height*.13,(width??height*ratio)*.23);
    if(alpha){
      for(const sign of [-1,1])brace(obj,sign*height*ratio*.24,height*.12,-.018,w*.67,art.back,height*.13);
    }else{
      brace(obj,0,height*.46,-.022,w,art.back);
      box(obj,0,.012,.033,w*1.5,.016,.10,art.back);
    }
  }
  return obj;
}
export function canvasMap(w,h,paint) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

