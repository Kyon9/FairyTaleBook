import * as T from '../vendor/three.module.min.js';
import {group,box,ink,mesh,brace} from './paper.js';
import {at,polygon,spool,strut,facet,laminate} from './folds.js';
import {pine} from './trees.js';

const walnut='#845c43',honey='#bf945f',gold='#cbab62',cream='#eee0b8';
const block=(parent,x,y,z,w,h,d,color)=>box(parent,x,y,z,w,h,d,ink(color));

export function sunStandard(){
  const root=group(),head=group();
  spool(root,0,.026,0,.13,.16,.05,8,'#b19164');
  strut(root,[0,.03,-.045],[0,2.03,-.045],.022,.016,'#bf9b62');
  at(root,head,0,2.00,0);head.rotation.x=-.13;
  const disc=spool(head,0,0,0,.53,.53,.055,64,'#eaba52');
  disc.rotation.x=Math.PI/2;
  const face=spool(head,0,0,.03,.521,.521,.012,64,'#f6c45e');
  face.rotation.x=Math.PI/2;
  for(let i=0;i<14;i++){
    const a=i*Math.PI/7+.08,r=.68;
    const ray=block(head,r*Math.cos(a),r*Math.sin(a),0,.126,.031,.028,'#e6b455');
    ray.rotation.z=a;
  }
  root.name='日轮 · 金色厚纸和分离的短光芒';return laminate(root);
}

function littleTable(width,height,depth,color=walnut){
  const g=group();
  block(g,0,height-.035,0,width,.07,depth,color);
  block(g,0,height-.095,0,width-.07,.07,depth-.075,honey);
  for(const x of [-1,1])for(const z of [-1,1]){
    strut(g,[x*(width/2-.05),.01,z*(depth/2-.04)],[x*(width/2-.095),height-.09,z*(depth/2-.08)],.033,.046,color,6);
  }
  return g;
}
function volume(g,x,y,z,w,h,d,color){
  block(g,x,y+h*.5,z,w-.016,h-.024,d-.028,cream);
  for(const sign of [-1,1])block(g,x,y+h*.5,z+sign*(d-.018)/2,w,h,.02,color);
  block(g,x-w*.5+.017,y+h*.5,z,.038,h,d,color);
  for(const t of [.21,.79])block(g,x-w*.5+.020,y+h*t,z+.004,.043,.015,d+.012,gold);
}
export function readerShelf(){
  const root=littleTable(1.30,.39,.45);
  for(const [i,h,color] of [[0,.77,'#69786a'],[1,.61,'#a35745'],[2,.83,'#b6965c'],[3,.66,'#546d70']]){
    const book=group();at(root,book,-.47+i*.225,.39,.014);
    volume(book,0,0,0,.18,h,.29,color);book.rotation.z=i===3?-.15:.015;
  }
  return laminate(root);
}
export function readingLamp(){
  const g=group(),h=1.80;
  spool(g,0,.035,0,.19,.23,.07,12,walnut);spool(g,0,.105,0,.085,.15,.08,12,gold);
  strut(g,[0,.12,0],[0,h-.28,0],.032,.027,honey,9);
  for(const y of [.27,1.14,1.38])spool(g,0,y,0,.062,.054,.050,10,gold);
  const shade=mesh(new T.CylinderGeometry(.17,.35,.40,12,1,true),ink('#d29a60'),g);
  shade.position.y=h-.10;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,u=Math.sin(a),v=Math.cos(a);
    strut(g,[.345*u,h-.30,.345*v],[.17*u,h+.10,.17*v],.012,.009,'#edc994',4);
  }
  spool(g,0,h-.305,0,.35,.35,.034,12,'#e3bc82');spool(g,0,h+.11,0,.17,.17,.028,12,gold);
  facet(g,0,h+.16,0,.047,.06,.047,gold);return laminate(g);
}

export function sashWindow(arched=false,shutters=false){
  const g=group(),w=arched?.74:.65,bottom=.38,shoulder=arched?1.46:1.42,top=arched?2.16:1.71;
  const wood=arched?'#827052':'#8f6e4f',edge=arched?'#bb9e66':'#d6b581';
  for(const x of [-w,w]){
    block(g,x,(shoulder+.06)/2,0,.083,shoulder+.06,.12,wood);
    block(g,x,.035,-.03,.24,.055,.38,edge);
    brace(g,x,.53,-.025,.074,ink(edge),.32);
  }
  // Individual pieces of glazed tracing paper, set into the frame. The small
  // areas of coloured sky end at the sash, so all around it the view is open.
  const mullionY=(bottom+shoulder)/2;
  for(const sign of [-1,1]){
    const tint=arched?['#a9bdaf','#b5c7bd']:shutters?['#b7bba4','#c9c8ae']:['#b5c1bf','#aec3c1'];
    for(const [i,lower] of [bottom,mullionY].entries()){
      block(g,sign*w*.5,lower+(shoulder-bottom)*.25,-.043,w-.024,(shoulder-bottom)*.5-.041,.019,tint[(i+(sign>0?1:0))%2]);
    }
  }
  for(const y of [bottom,(shoulder+bottom)/2,shoulder])block(g,0,y,0,2*w,.053,.085,edge);
  block(g,0,bottom-.044,0,w*2+.24,.085,.26,wood);
  if(arched){
    const arc=[];
    for(let i=0;i<=14;i++){
      const a=i*Math.PI/14;arc.push([w*Math.cos(a),shoulder+(top-shoulder)*Math.sin(a),0]);
    }
    for(let i=1;i<arc.length;i++)strut(g,arc[i-1],arc[i],.047,.047,edge,6);
    for(const a of [.25,.5,.75])strut(g,[0,shoulder,0],[w*Math.cos(a*Math.PI),shoulder+(top-shoulder)*Math.sin(a*Math.PI),0],.017,.017,edge,5);
    for(const sign of [-1,1]){
      const drape=polygon([[0,0],[sign*.17,.045],[sign*.13,.24],[sign*.20,.58],[sign*.30,.96],[sign*.23,1.03],[0,.96]],.035,'#729590','#abbea9');
      at(g,drape,sign*(w-.025),bottom+.12,.095);drape.scale.x=-1;
      const pleat=polygon([[0,0],[sign*.038,.018],[sign*.08,.22],[sign*.052,.51],[sign*.15,.89],[sign*.18,.96],[sign*.13,.91],[sign*.013,.54]],.018,'#99b2a3','#a9bdac');
      at(g,pleat,sign*(w-.06),bottom+.15,.118);pleat.scale.x=-1;
      block(g,sign*(w-.09),.79,.132,.15,.045,.045,gold);
    }
    facet(g,0,top+.025,0,.072,.08,.068,gold);
  }else{
    block(g,0,top,0,2*w+.15,.085,.16,wood);
    for(const x of [-w,w])block(g,x,(shoulder+top)/2,0,.083,top-shoulder,.12,wood);
  }
  if(shutters)for(const sign of [-1,1]){
    const wing=group();at(g,wing,sign*w,bottom,0);wing.rotation.y=-sign*.52;
    block(wing,sign*.146,(shoulder-bottom)*.50,.01,.276,shoulder-bottom,.05,'#648071');
    for(let i=0;i<5;i++)block(wing,sign*.146,.13+i*.184,.044,.225,.045,.025,'#91a18a');
  }
  strut(g,[0,bottom,0],[0,arched?shoulder:top,0],.026,.026,edge,5);
  return laminate(g);
}

export function playThings(){
  const g=group();
  for(const [x,z,s,c] of [[-.22,-.055,.22,'#bd795b'],[.01,-.06,.22,'#d6b46a'],[-.12,-.05,.18,'#718e80']]){
    const y=s===.18?.22+s/2:s/2;
    const cube=block(g,x,y,z,s,s,s,c);cube.rotation.y=x*.58;
    block(g,x,y,z+s/2+.008,s*.54,.018,.016,cream);
  }
  const ball=at(g,mesh(new T.IcosahedronGeometry(.166,1),ink('#c28a55')),.33,.164,.10);
  const belt=mesh(new T.TorusGeometry(.158,.016,5,18),ink('#e8c987'),ball);belt.rotation.set(.65,.4,0);
  return laminate(g);
}

export function pullDuck(){
  const g=group();
  const profile=[[-.28,.31],[-.22,.26],[-.055,.245],[.04,.265],[.077,.35],[.044,.41],[.08,.50],[.17,.55],[.247,.53],[.288,.46],[.249,.39],[.22,.28],[.14,.193],[.015,.146],[-.14,.15],[-.235,.20]];
  g.add(polygon(profile,.115,'#d4a443','#d5b178'));
  at(g,polygon([[-.075,.22],[-.183,.28],[-.11,.308],[.03,.295],[.068,.251],[.004,.22]],.029,'#e2b859','#b08851'),0,0,.072);
  at(g,polygon([[.241,.47],[.353,.433],[.286,.407],[.237,.411]],.09,'#ac6847','#b38458'),0,0,.005);
  facet(g,.202,.475,.072,.018,.018,.012,'#474338');
  block(g,0,.116,0,.56,.062,.22,'#929476');
  for(const x of [-.171,.171])for(const z of [-.13,.13]){
    const wheel=spool(g,x,.084,z,.082,.082,.049,12,'#a75d4c');wheel.rotation.x=Math.PI/2;
    facet(g,x,.084,z+Math.sign(z)*.025,.025,.025,.012,'#ebcb89');
  }
  strut(g,[.27,.13,0],[.47,.026,.066],.011,.009,'#af8e62',4);
  strut(g,[.47,.026,.066],[.66,.018,.038],.009,.009,'#af8e62',4);
  return laminate(g);
}
export function gardenFence(length=1.40){
  const g=group(),count=Math.ceil(length/.27)+1,start=-length/2;
  for(let i=0;i<count;i++){
    const x=start+i*length/(count-1),h=.39+.045*Math.cos(i*2),w=.05;
    const slat=polygon([[-w,0],[w,0],[w,h],[.004,h+.075],[-w,h]],.042,'#bd9f72','#d8c198');
    at(g,slat,x,0,0);
  }
  for(const y of [.13,.32])block(g,0,y,-.039,length+.07,.046,.056,'#9d805d');
  return laminate(g);
}
export function bedside(){
  const g=littleTable(.64,.52,.48,'#8a7054');
  spool(g,0,.555,0,.085,.116,.060,8,'#b4945c');spool(g,0,.662,0,.04,.075,.17,8,gold);
  spool(g,0,.83,0,.071,.148,.23,10,'#e5bb80');spool(g,0,.958,0,.030,.035,.04,8,honey);
  return laminate(g);
}
export function fairyDesk(){
  const g=littleTable(1.23,.72,.54,'#6e7770');
  const open=group();at(g,open,-.15,.735,.0);open.rotation.y=-.16;
  for(const s of [-1,1]){
    const panel=group();at(open,panel,0,.047,0);panel.rotation.z=-s*.13;
    block(panel,.14*s,0,0,.285,.040,.35,'#9c7154');
    block(panel,.14*s,.027,0,.26,.037,.32,cream);
    for(const z of [-.080,-.036,.018,.078])block(panel,.14*s,.048,z,.16,.005,.009,'#b69f79');
  }
  spool(g,.363,.81,-.07,.065,.08,.18,8,'#6f9793');spool(g,.363,.928,-.07,.036,.036,.07,8,'#709b99');
  spool(g,.363,.979,-.07,.040,.034,.034,8,'#b6875e');
  return laminate(g);
}
export function bookStack(){
  const g=group();
  for(const [i,w,h,color,a] of [[0,.52,.073,'#6e8681',-.17],[1,.48,.067,'#a06b51',.05],[2,.44,.058,'#9c9c73',.23]]){
    const cover=group();at(g,cover,.027*i,.010+i*.082,0);cover.rotation.y=a;
    block(cover,0,h*.49,0,w-.012,h-.014,.35,cream);
    for(const y of [0,h])block(cover,0,y,0,w,.015,.37,color);
    block(cover,-w/2+.015,h/2,0,.03,h,.37,color);
    block(cover,.06,h+.01,.163,.045,.01,.085,'#c18561');
  }
  return laminate(g);
}
export function coinPurse(){
  const g=group(),body=polygon([[-.17,.047],[-.215,.13],[-.18,.26],[-.093,.315],[.095,.315],[.18,.26],[.21,.12],[.15,.041],[.036,.012],[-.075,.014]],.078,'#ac7044','#e0ba82');
  g.add(body);
  at(g,polygon([[-.165,.27],[-.1,.34],[.1,.34],[.166,.27],[.09,.16],[-.07,.16]],.035,'#bc8351','#d8af77'),0,0,.052);
  block(g,.005,.20,.083,.080,.084,.029,'#d9b362');
  block(g,.005,.20,.101,.038,.036,.009,'#7e6240');
  for(let i=0;i<6;i++)block(g,-.12+i*.05,.09+.035*Math.abs(i-2.5),.045,.022,.012,.013,'#efd2a0');
  g.name='盛金币的皮钱袋';return laminate(g);
}
export function littleWood(){
  const g=group();
  for(const [x,z,s,id] of [[-.39,.08,1.03,14],[.08,-.18,1.48,7],[.52,.03,1.14,3],[.21,.20,.64,9]]){
    const tree=pine(id);tree.scale.setScalar(s);at(g,tree,x,0,z);
  }
  g.name='窗边的小树林';return g;
}
