import {canvasMap} from './paper.js';

const grounds=[
  ['#b8afc9','#e4be83'],['#d2b491','#ddc09b'],['#a8bb95','#bac6a4'],
  ['#a5b780','#d6b387'],['#b4c4ba','#d5bd99']
];
const plates=['B–612','VATER UND SOHN','WONDERLAND','ROTKÄPPCHEN','PINOCCHIO'];

function line(c,path,color,width=2,dashes=[]){
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashes);c.stroke(new Path2D(path));c.setLineDash([]);
}
function ellipse(c,x,y,rx,ry,fill,stroke,width=2){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function planet(c){
  c.fillStyle='#c5bdd2';
  c.fill(new Path2D('M 23 632 Q 171 599 230 647 T 429 687 Q 539 666 655 691 T 800 669 L 800 778 Q 682 800 515 770 T 205 725 L 23 735 Z'));
  c.fillStyle='#e9ca97';
  c.fill(new Path2D('M 800 540 Q 907 555 1029 510 T 1296 494 Q 1464 487 1576 387 L 1576 523 Q 1491 597 1313 581 T 1031 600 Q 912 647 800 633 Z'));
  c.fillStyle='#d9ae79';
  c.fill(new Path2D('M 800 207 Q 996 265 1130 241 T 1376 198 Q 1492 163 1576 167 L 1576 207 Q 1465 203 1350 244 T 1116 275 Q 961 291 800 249 Z'));
  const light=c.createRadialGradient(485,515,12,485,515,264);
  light.addColorStop(0,'#ede3e89c');light.addColorStop(.64,'#ddd3e73c');light.addColorStop(1,'#e1cfe800');
  c.save();c.translate(0,176);c.scale(1,.68);c.fillStyle=light;c.fillRect(50,80,730,780);c.restore();
  for(const [x,y,r] of [[155,700,48],[278,289,33],[651,763,26],[707,282,17],[110,362,22],[478,125,24],[352,687,12]]){
    ellipse(c,x,y,r,r*.35,'#827e9924','#837b983f',2);
    c.beginPath();c.ellipse(x,y+3,r-3,r*.34,0,.18,2.9);c.strokeStyle='#faf0dc9e';c.stroke();
  }
  line(c,'M 42 574 Q 125 543 202 547 T 352 516 M 505 737 Q 628 690 759 715','#8179956b');
  line(c,'M 122 208 L 180 169 221 193 276 139','#fff2cc80',1.7,[6,5]);
  for(const [x,y] of [[122,208],[180,169],[221,193],[276,139]])ellipse(c,x,y,3.3,3.3,'#fff0c3');
  for(let i=0;i<4;i++){
    const y=365+i*131;
    line(c,'M 806 '+y+' C 992 '+(y-89)+' 1000 '+(y+35)+' 1178 '+(y-1)+' S 1430 '+(y-107)+' 1580 '+(y-62),'#ab805462',2);
  }
}
function boards(c,start,end){
  for(let i=1;i<7;i++){
    const z=68+i*110;line(c,'M '+start+' '+z+' L '+end+' '+(z+4),'#8e71514d',2.2);
    for(let x=start+180+(i%2)*170;x<end-10;x+=395)line(c,'M '+x+' '+z+' v 110','#8e715137',2);
  }
}
function livingRoom(c){
  boards(c,35,1570);
  const rug=new Path2D('M 167 386 L 1448 386 1465 402 1465 706 1440 722 167 722 146 699 146 406 Z');
  c.fillStyle='#c68c72';c.fill(rug);c.strokeStyle='#8e6958';c.lineWidth=3;c.stroke(rug);
  c.strokeStyle='#f2dbac';c.lineWidth=3;c.strokeRect(170,407,1266,291);c.lineWidth=1.7;c.strokeRect(181,418,1244,270);
  for(let x=212;x<1410;x+=68){
    for(const y of [435,670])line(c,'M '+(x-9)+' '+y+' l 9 -5 9 5 -9 5 Z','#825e516e',2);
  }
  for(let y=404;y<702;y+=14){line(c,'M 146 '+y+' l -15 4 M 1466 '+y+' l 15 3','#996d51a8',3);}
}
function route(c,path,width,color){
  c.lineCap='round';c.lineJoin='round';
  line(c,path,'#867e5e55',width+4);line(c,path,color,width);
  line(c,path,'#fff2ce89',2,[7,16]);
}
function garden(c){
  route(c,'M 32 657 C 218 680 234 501 444 509 S 740 668 952 540 S 1295 348 1582 409',89,'#d8caa6');
  line(c,'M 90 234 Q 240 177 337 197 M 1180 728 Q 1330 670 1483 706','#657f655c',2);
}
function cottage(c){
  route(c,'M 29 675 C 168 703 196 579 357 596 S 582 513 651 426 Q 704 363 812 374',112,'#d1c69d');
  boards(c,801,1570);
  for(const [rx,ry,color] of [[223,105,'#b97759'],[207,94,'#e2c99c'],[197,86,'#9c7764'],[188,78,'#c59170']])ellipse(c,1203,540,rx,ry,color);
  ellipse(c,1203,540,135,53,null,'#ead0a377',2);
}
function fairyRoom(c){
  boards(c,34,1560);
  c.fillStyle='#adbc9b';c.fill(new Path2D('M 1134 43 L 1564 43 1564 405 Q 1472 414 1416 367 T 1283 318 Q 1226 289 1246 219 T 1192 117 Z'));
  line(c,'M 1282 57 Q 1421 155 1415 243 T 1562 344','#dfd4a5',24);
  const oct=new Path2D('M 112 257 L 549 257 635 347 635 606 551 675 116 675 54 613 54 330 Z');
  c.fillStyle='#8eaaa1';c.fill(oct);c.strokeStyle='#ddcd9f';c.lineWidth=7;c.stroke(oct);
  line(c,'M 76 344 L 131 276 535 276 612 353 M 110 637 L 142 652 534 652 614 590','#5b827b',3);
  line(c,'M 866 729 C 1100 661 1340 747 1536 602','#a17e5660',2,[9,7]);
}

// Paint in continuous spread coordinates, then expose the appropriate half on
// each side of a deforming leaf. The paper rim and the gutter remain unprinted.
export function pagePrint(art,index,left){
  const w=768,h=900;
  return canvasMap(w,h,c=>{
    c.drawImage(art.maps.get('ivory').image,0,0,w,h);
    c.save();c.scale(w/800,h/900);c.translate(left?0:-800,0);
    const outline=new Path2D('M 58 33 L 1540 33 1561 56 1564 803 1538 840 64 840 35 808 38 58 Z');
    c.save();c.clip(outline);
    const [a,b]=grounds[index];c.fillStyle=a;c.fillRect(0,0,800,900);c.fillStyle=b;c.fillRect(800,0,800,900);
    [planet,livingRoom,garden,cottage,fairyRoom][index](c);
    c.globalCompositeOperation='multiply';c.globalAlpha=.19;
    c.drawImage(art.maps.get('ivory').image,0,0,1600,900);c.restore();
    c.strokeStyle='#8f794d87';c.lineWidth=1.2;c.stroke(outline);
    c.lineWidth=1.5;c.strokeStyle='#a78d5c98';c.beginPath();c.roundRect(17,15,1566,865,12);c.stroke();
    c.strokeStyle='#ac8e635c';c.lineWidth=.8;c.beginPath();c.roundRect(22,20,1556,855,9);c.stroke();
    for(let y=56;y<835;y+=71){
      line(c,'M 794 '+y+' q 7 6 13 0','#8c6c4b9c',3.1);
      line(c,'M 795 '+(y-1)+' q 6 4 11 0','#f5dfae',1.4);
    }
    c.font='italic 15px Georgia,serif';c.fillStyle='#7b6b51';c.textAlign='left';c.fillText(plates[index],52,862);
    c.textAlign='right';c.font='14px Georgia,serif';c.fillText(String(index*2+2).padStart(2,'0'),1546,862);
    c.restore();
  });
}

