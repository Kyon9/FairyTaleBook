import * as T from '../vendor/three.module.min.js';
import {Stage} from './binding.js';
import {clamp,mix,smooth,mapped,box,card,brace,group,v3} from './paper.js';
import {nightMobile,roseArbor,cottageWall} from './models.js';
import {grassCluster,rocks,ridge,mushroomPatch} from './folds.js';
import {baobab,teaTree,pine} from './trees.js';
import {sunStandard,readerShelf,readingLamp,sashWindow,playThings,pullDuck,gardenFence,bedside,fairyDesk,bookStack,coinPurse,littleWood} from './furniture.js';

export const chapters=[
  {key:'prince',original:'Le Petit Prince',lang:'fr',name:'小王子',subtitle:'B-612 的落日',color:'#bb9bc8'},
  {key:'father',original:'Vater und Sohn',lang:'de',name:'父与子',subtitle:'跳过烟圈',color:'#c97b70'},
  {key:'alice',original:'Alice’s Adventures in Wonderland',lang:'en',name:'爱丽丝梦游仙境',subtitle:'永远六点的茶会',color:'#77a59c'},
  {key:'red',original:'Rotkäppchen',lang:'de',name:'小红帽',subtitle:'外婆家的门',color:'#bd7160'},
  {key:'puppet',original:'Le avventure di Pinocchio',lang:'it',name:'匹诺曹',subtitle:'口袋里的四枚金币',color:'#bd9463'}
];
const badge=(action,label)=>({action,label});
function createStage(binding,index,art){
  const stage=new Stage(binding,index), key=chapters[index].key;
  stage.piece=(id,x,z,h,opts={})=>stage.mount(card(art,key+'-'+id,h,opts),x,z,opts);
  return stage;
}
function placeProp(s,object,x,z,size=1,yaw=0){
  object.scale.setScalar(size);
  return s.mount(object,x,z,{yaw});
}
function standAt(n,x,z,y=0){n.x=x;n.z=z;n.y=y;}
function setSquash(n,t){n.anim.scale.set(Math.max(.008,t),1,Math.max(.008,t));}

function prince(binding,art){
  const s=createStage(binding,0,art);
  placeProp(s,baobab(14),-1.48,-1.72,.99,.24);
  placeProp(s,baobab(29),-3.31,-1.60,.55,-.55);
  placeProp(s,ridge(1.39,.41,'#9693aa',5),-2.06,-1.91);
  placeProp(s,ridge(1.72,.57,'#c99a78',4),1.06,-1.51);
  placeProp(s,ridge(1.24,.34,'#d4a479',12),3.24,-1.82);
  s.mount(sunStandard(),1.06,-1.81);
  const mobile=nightMobile(art);placeProp(s,mobile.rig,-1.73,-.60,.94);
  const pool=new T.SpotLight('#e7d2fd',10,5,.57,.62,1.5);
  pool.position.set(-2.15,3,-.30);pool.target.position.set(-2.1,.40,.57);s.root.add(pool,pool.target);
  placeProp(s,roseArbor(art),2.53,-.54,.94,-.15);
  s.piece('rose-cloche',-.80,.80,1.32,{alpha:true});
  placeProp(s,rocks(33),-3.20,.45,.94);
  placeProp(s,rocks(20),-.54,-.40,.66);
  placeProp(s,rocks(10,'sun'),3.46,1.23,.86);
  placeProp(s,grassCluster(29,true,'dust'),3.32,.90,.91);
  placeProp(s,grassCluster(31,false,'dust'),1.03,.78,.83);
  placeProp(s,grassCluster(47,true,'dust'),2.81,1.66,.86,.45);
  const chair=s.piece('chair',-2.18,.52,1.12), seated=s.piece('prince-chair',-2.18,.59,1.44,{support:false});
  const a=art.catalog['prince-chair'],b=art.catalog['prince-prince-chair'];
  const chairSeat=a.anchors.seat, princeSeat=b.anchors.seat;
  seated.x=chair.x+(chairSeat[0]-.5)*1.12*a.width/a.height-(princeSeat[0]-.5)*1.44*b.width/b.height;
  seated.y=1.12*(1-chairSeat[1])-1.44*(1-princeSeat[1]);
  box(seated.object,(princeSeat[0]-.5)*1.44*b.width/b.height,1.44*(1-princeSeat[1]),-.053,.16,.047,.113,art.back);
  s.piece('fox',1.46,.97,1.03);
  const arrival=s.piece('prince-sunset',2.49,.94,1.28);
  const bird=s.piece('white-bird',seated.x,seated.z,.61,{support:false});
  let time=0;
  function show(){
    const t=time/2.55;
    seated.show=t<.16;bird.show=t>=.16&&t<.84;arrival.show=t>=.84;
    setSquash(seated,1-smooth(0,.16,t));
    const fly=smooth(.12,.88,t);
    standAt(bird,mix(seated.x,arrival.x,fly),mix(seated.z,arrival.z,fly)-.20*Math.sin(Math.PI*fly),
      mix(seated.y+.60,.57,fly)+1.48*Math.sin(Math.PI*fly));
    bird.anim.rotation.z=.12*Math.sin(fly*Math.PI*3);
    const reveal=Math.min(smooth(.153,.24,t),1-smooth(.76,.845,t));
    bird.anim.scale.set(Math.max(.02,reveal),Math.max(.02,reveal*(.91+.09*Math.cos(fly*Math.PI*8))),1);
    setSquash(arrival,smooth(.838,.99,t));
  }
  s.reset=()=>{time=0;s.state='initial';show();};
  s.act=a=>{if(a==='fly'&&s.state==='initial')s.state='flying';};
  s.hit(seated,'fly');s.hit(chair,'fly');
  s.actions=()=>s.state==='initial'?[badge('fly','点椅子上的小王子')]:[];
  s.caption=()=>s.state==='arrived'?'小王子和狐狸并肩看着落日。':s.state==='flying'?'白鸟正飞过书脊。':'小王子的围巾在星光下轻轻垂着。';
  s.tick=(dt,clock)=>{
    mobile.lamps.forEach((l,i)=>l.rotation.z=.025*Math.sin(clock*1.05+i*.85));
    if(s.state==='flying'){time=Math.min(2.55,time+dt);show();if(time>=2.55)s.state='arrived';}
  };
  s.reset();return s;
}
function father(binding,art){
  const s=createStage(binding,1,art);
  placeProp(s,readerShelf(),-2.03,-1.62,.97,-.12);
  placeProp(s,readingLamp(),-.72,-1.62,.99,.17);
  placeProp(s,sashWindow(),2.32,-1.55,1.15,-.10);
  placeProp(s,playThings(),3.08,.64,.85,-.31);
  placeProp(s,pullDuck(),2.56,1.43,1.06,-.27);
  const dad=s.piece('father',-2.43,.10,2.03), stand=s.piece('son-stand',1.99,.34,1.16);
  const jump=s.piece('son-jump',1.99,.34,1.16,{support:false});
  const spring=s.mount(group(),stand.x,stand.z-.058);
  const strips=[0,1].map(()=>box(spring.object,0,0,0,.12,1,.015,art.back));
  const joints=[v3(0,.016,-.05),v3(0,0,0),v3(0,0,0)],axis=v3(0,1,0),direction=v3(0,0,0);
  function openSpring(lift){
    spring.show=lift>.006;
    if(!spring.show)return;
    const half=lift*.5;
    joints[1].set(0,.016+half,-.05-Math.sqrt(Math.max(0,.39**2-half**2)));
    joints[2].set(0,.016+lift,-.05);
    strips.forEach((strip,i)=>{
      direction.subVectors(joints[i+1],joints[i]);strip.scale.y=direction.length();
      strip.position.copy(joints[i]).addScaledVector(direction,.5);
      strip.quaternion.setFromUnitVectors(axis,direction.normalize());
    });
  }
  const anchor=art.catalog['father-father'].anchors.mouth;
  const fatherArt=art.catalog['father-father'];
  const start=dad.x+(anchor[0]-.5)*2.03*fatherArt.width/fatherArt.height, emitY=2.03*(1-anchor[1]);
  const rings=Array.from({length:6},(_,i)=>{
    const n=s.piece('smoke-ring',.1,-.02,1,{support:false});
    const front=n.object.userData.face;front.material=front.material.map(m=>{const c=m.clone();c.transparent=true;c.depthWrite=false;c.emissive.set('#bdbbb3');c.emissiveIntensity=.39;return c;});
    n.object.userData.passThrough=true;front.castShadow=false;n.phase=i/6;return n;
  });
  let age=0,jt=-1;
  s.hit(stand,'jump');s.hit(jump,'jump');
  s.actions=()=>[badge('jump','点孩子跳过烟圈')];s.caption=()=> '烟圈慢慢飘过来，看准时机跳一下。';
  s.act=a=>{if(a==='jump'&&jt<0){jt=0;s.state='jumping';}};
  s.tick=(dt)=>{
    age+=dt;
    if(jt>=0){jt+=dt;if(jt>=.87){jt=-1;s.state='initial';}}
    const wave=jt<0?0:Math.sin(Math.PI*jt/.87);
    stand.show=jt<0;jump.show=jt>=0;jump.y=wave*.72;jump.anim.rotation.z=-wave*.14;openSpring(jump.y);
    for(const n of rings){
      const t=(age/6.6+n.phase)%1,h=.075+Math.pow(t,1.05)*1.76;
      n.x=mix(start+.05,3.72,t);n.y=emitY+Math.sin(t*7)*.08-t*.12-h*.54;
      n.z=mix(.15,.40,t)-.13*Math.sin(t*8);n.anim.scale.set(h,h,.62);n.yaw=.18*Math.sin(t*5);n.anim.rotation.z=.09*Math.sin(t*10);
      const opacity=smooth(0,.025,t)*(1-smooth(.77,1,t))*.76;
      n.object.userData.face.material.forEach(m=>m.opacity=opacity);
    }
  };
  s.reset=()=>{age=.20;jt=-1;s.state='initial';s.tick(0);};s.reset();return s;
}
function alice(binding,art){
  const s=createStage(binding,2,art);
  const oak=teaTree(art,card);
  placeProp(s,oak.tree,1.39,-1.65,1.02);
  placeProp(s,gardenFence(1.18),2.15,-1.62,1.04,-.16);
  placeProp(s,grassCluster(55,true),3.17,-1.42,1.20,.23);
  placeProp(s,mushroomPatch(3),-3.43,1.04,.98);
  placeProp(s,mushroomPatch(7),3.47,.70,.82,.39);
  placeProp(s,grassCluster(17,true),2.89,1.22,.89);
  const xs=[-3.10,-1.70,-.58,1.00,2.78], seatZ=-.46;
  const seats=xs.map((x,i)=>s.piece(i===4?'petal-chair':'wood-chair',x,seatZ-.12,i===4?2.04:1.52));
  const cast=[['hatter',1.19,.88],['dormouse',.65,1.00],['march-hare',1.50,.85],['alice',1.51,.42]];
  const actors=cast.map(([id,h,y],i)=>{
    const n=s.piece(id,xs[i+1],seatZ+.055,h,{y,support:false});
    brace(n.object,0,h*.22,-.018,.066,art.back,.14);return n;
  });
  // Keep one physical tabletop per leaf; its printed front is a continuous design.
  const fullWidth=7.36, height=1.12, tabletop=mapped(art.maps.get('ivory'),{color:0xf2dcc1});
  function halfTable(left){
    const name=left?'alice-table-left':'alice-table-right';
    const half=card(art,name,height,{width:fullWidth/2});
    const offset=left?.23:-.23;
    box(half,offset,height*.90,-.24,fullWidth/2-.46,.035,.49,tabletop);
    box(half,offset,height*.85,-.45,fullWidth/2-.46,.065,.07,art.back);
    for(const side of [-1,1])box(half,offset+side*(fullWidth/4-.40),height*.45,-.43,.08,height*.89,.08,art.back);
    s.mount(half,(left?-1:1)*fullWidth*.25,.44);
  }
  halfTable(true);halfTable(false);
  const tableY=height*.94;
  s.piece('teapot',.36,.39,.53,{y:tableY+.09,support:false});
  for(const [i,h] of [[0,.27],[1,.25],[2,.20],[4,.25]])s.piece('clean-cup',xs[i],.49,h,{y:tableY,support:false});
  s.piece('milk-spill',1.10,.49,.32,{y:tableY,support:false});
  const riddle=s.piece('riddle-card',-2.62,.93,.41,{lean:-.25});
  s.hit(riddle,'riddle');
  s.hit(seats[0],'shift');s.hit(seats[4],'unshift');
  let t=0,dir=0,asked=false;
  function layout(){
    actors.forEach((node,i)=>{
      const offset=dir===-1?3-i:i;
      const mid=smooth(offset*.13,offset*.13+.5,t);
      const value=dir===-1?1-mid:mid;
      node.x=mix(xs[i+1],xs[i],value);
      node.y=cast[i][2]+.16*Math.sin(value*Math.PI);
      node.anim.rotation.z=Math.sin(value*Math.PI)*.055*(i%2?1:-1);
    });
  }
  s.reset=()=>{s.state='initial';dir=0;t=0;asked=false;riddle.lean=-.25;layout();};
  s.act=a=>{
    if(a==='riddle'){asked=true;riddle.lean=-.06;return;}
    if((a==='shift'&&s.state==='initial')||(a==='unshift'&&s.state==='shifted')){
      dir=a==='shift'?1:-1;t=0;asked=false;riddle.lean=-.25;s.state='moving';
    }
  };
  s.tick=(dt,clock)=>{
    oak.hang.rotation.z=.026*Math.sin(clock*.83);
    if(s.state!=='moving')return;t=Math.min(1,t+dt*.83);layout();
    if(t>=1)s.state=dir===1?'shifted':'initial';
  };
  s.actions=()=>{
    if(s.state==='moving')return [];
    const seat=s.state==='initial'?badge('shift','点左端的空椅'):badge('unshift','点空出的花瓣椅');
    return asked?[seat]:[seat,badge('riddle','翻开谜语牌')];
  };
  s.caption=()=>asked?'帽匠问：“为什么乌鸦像写字台？”':s.state==='shifted'?'帽匠得到了干净杯子，爱丽丝面前却洒着牛奶。':'钟停在六点，帽匠想换一只干净的杯子。';
  s.reset();return s;
}
function red(binding,art){
  const s=createStage(binding,3,art);
  for(const [x,z,size,id] of [[-3.29,-1.60,1.43,31],[-2.53,-1.81,1.10,23],[-1.94,-1.52,1.33,7],[-1.38,-1.77,.91,14],[-3.50,.54,.83,38]]){
    placeProp(s,pine(id),x,z,size,id*.09);
  }
  placeProp(s,gardenFence(1.42),-2.24,-.81,.94,-.19);
  placeProp(s,grassCluster(24,true),-2.16,1.18,1.02,.23);
  placeProp(s,grassCluster(6),-.96,-.77,1.01);
  placeProp(s,mushroomPatch(19),-3.21,.87,.76);
  placeProp(s,sashWindow(false,true),2.56,-1.77,.83,-.05);
  placeProp(s,bedside(),3.43,-.32,.97,.15);
  const cottage=cottageWall(art);
  const wall=s.mount(cottage.wall,.035,-.07,{yaw:-Math.PI/2});
  const knocking=s.piece('red-knock',-.85,.47,1.58,{yaw:.10});
  const wolfStart={x:1.14,z:-.08},threshold={x:.035,z:-.21};
  const waiting=s.piece('wolf-disguised',wolfStart.x,wolfStart.z,1.60,{yaw:-.13});
  const sleeping=s.piece('wolf-asleep',1.78,.74,1.01);
  const hunter=s.piece('hunter-rest',-2.81,.05,1.44);
  const firing=s.piece('hunter-action',-1.98,.55,1.61);
  const flash=s.piece('paper-puff',-1.30,.60,.23,{y:1.22,support:false});
  const together=s.piece('reunion',2.06,.57,1.65);
  s.piece('bed',2.70,-.82,1.06,{yaw:-.09});
  let door=0,age=0,openFrom=0;
  function opening(){
    cottage.hinge.rotation.y=-1.57*door;
  }
  function fall(node,t){node.lean=-1.52*t;node.y=-.02*t;node.show=t<.995;}
  function stageWalk(){
    const v=smooth(.08,.98,age);
    if(v<.55){
      waiting.x=mix(wolfStart.x,threshold.x,v/.55);waiting.z=mix(wolfStart.z,threshold.z,v/.55);
    }else{
      waiting.x=mix(threshold.x,-.63,(v-.55)/.45);waiting.z=mix(threshold.z,.32,(v-.55)/.45);
    }
    waiting.y=.06*Math.abs(Math.sin(v*Math.PI*3));
    fall(knocking,smooth(.90,1.28,age));
    waiting.lean=-1.5*smooth(1.20,1.55,age);waiting.show=age<1.55;
    sleeping.show=age>=1.53;sleeping.lean=-1.5*(1-smooth(1.53,2.00,age));
    if(age>=2.07)s.state='asleep';
  }
  s.reset=()=>{
    door=age=openFrom=0;s.state='initial';opening();
    knocking.show=waiting.show=hunter.show=true;
    for(const n of [knocking,waiting,sleeping,together]){n.lean=0;n.y=0;}
    standAt(waiting,wolfStart.x,wolfStart.z);sleeping.show=firing.show=flash.show=together.show=false;
  };
  s.previewDoor=t=>{if(s.state==='initial'){door=clamp(t);opening();}};
  s.doorValue=()=>door;
  s.cancelDoor=()=>{if(s.state==='initial'){door=0;opening();}};
  s.act=a=>{
    if(a==='open'&&s.state==='initial'){openFrom=door;age=0;s.state='opening';}
    if(a==='rescue'&&s.state==='asleep'){age=0;s.state='rescuing';hunter.show=false;firing.show=true;}
  };
  s.tick=dt=>{
    age+=dt;
    if(s.state==='opening'){door=mix(openFrom,1,smooth(0,.52,age));opening();if(age>=.52){age=0;s.state='walking';}}
    else if(s.state==='walking')stageWalk();
    else if(s.state==='rescuing'){
      flash.show=age>.13&&age<.38;fall(sleeping,smooth(.24,.70,age));
      together.show=age>=.65;together.lean=-1.49*(1-smooth(.65,1.22,age));
      if(age>1.36){firing.show=false;hunter.show=true;s.state='rescued';}
    }
  };
  s.hit(wall,'open',cottage.slab);s.hit(knocking,'open');s.hit(hunter,'rescue');
  s.actions=()=>s.state==='initial'?[badge('open','拉开木门')]:s.state==='asleep'?[badge('rescue','点林边的猎人')]:[];
  s.caption=()=>s.state==='rescued'?'门敞开了。小红帽握住了奶奶的手。':s.state==='asleep'?'狼在地毯上睡着了，林边还有一个人。':'小红帽敲了敲门，门后传来窸窣声。';
  s.reset();return s;
}
function puppet(binding,art){
  const s=createStage(binding,4,art);
  placeProp(s,fairyDesk(),-2.96,-.90,.99,-.24);
  placeProp(s,sashWindow(true),1.44,-1.64,1.12,-.045);
  const grove=placeProp(s,littleWood(),2.98,-1.45,1.11,-.13);
  placeProp(s,grassCluster(8,true),3.43,-.68,.77);
  placeProp(s,gardenFence(.65),3.55,-1.19,.66,-.23);
  placeProp(s,bookStack(),-2.83,1.04,.99,.21);
  s.piece('fairy',-1.59,.20,2.05);
  const h=2.11, boy=s.piece('pinocchio',1.68,.59,h);
  const b=art.catalog['puppet-pinocchio'], w=h*b.width/b.height;
  const pt=(id)=>[(b.anchors[id][0]-.5)*w,h*(1-b.anchors[id][1])];
  const [noseX,noseY]=pt('noseRoot'),[pocketX,pocketY]=pt('pocketLip');
  function attached(id,height,width,x,y,z){
    const piece=card(art,'puppet-'+id,height,{support:false,width});
    piece.position.set(x,y,z);boy.object.add(piece);return piece;
  }
  const nose=attached('nose',.12,1.40,noseX,noseY-.052,.076);
  nose.userData.face.position.x=-1.40/2+.012;
  const coin=attached('coins',.22,.33,pocketX+.08,pocketY-.13,.102);
  const bag=coinPurse();boy.object.add(bag);bag.position.set(pocketX+.07,pocketY-.245,.12);
  s.hit(boy,'truth',bag);s.hit(grove,'lie',grove.object);
  let amount=0,gold=0,age=0,oldN=0,oldC=0,choice='';
  function pose(){
    nose.visible=amount>.008;nose.scale.x=Math.max(.001,amount);
    coin.visible=gold>.01;coin.position.y=pocketY-.17+.22*gold;
  }
  s.reset=()=>{amount=gold=age=0;choice='';s.state='initial';pose();};
  s.act=action=>{
    if(!['truth','lie'].includes(action))return;
    choice=action;age=0;oldN=amount;oldC=gold;s.state='answering';
  };
  s.tick=dt=>{
    if(s.state!=='answering')return;age+=dt;
    const retract=1-smooth(0,.20,age);
    if(age<.20){amount=oldN*retract;gold=oldC*retract;}
    else{
      amount=choice==='lie'?.79*smooth(.20,.77,age)+.21*smooth(.91,1.22,age):0;
      gold=choice==='truth'?smooth(.2,.78,age):0;
    }
    pose();if(age>1.24)s.state=choice;
  };
  s.actions=()=>[badge('truth','点钱袋 · 说真话'),badge('lie','点窗边树林 · 说谎')];
  s.caption=()=>s.state==='lie'?'木鼻子伸了出来，金币还藏在口袋里。':s.state==='truth'?'四枚金币从口袋里露了出来。':'仙女问：“你把那四枚金币放哪儿了？”';
  s.reset();return s;
}
export function buildStages(binding,art){return [prince,father,alice,red,puppet].map(fn=>fn(binding,art));}

