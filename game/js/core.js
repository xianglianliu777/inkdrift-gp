/* core.js — canvas, constants, track construction, race state.
   INKDRIFT GP 《墨迹卡丁》— Draw the racing line. Then steal it.
   Drifting through marked bends writes your ink racing line onto the
   rice-paper circuit; ride it next lap for +12% top speed. Carry a
   vermilion seal across a rival's line and stamp the crossing: the tail
   beyond the stamp is yours. Campaign nodes （挂印先锋 / 帅帐夺印 /
   烽火传令 / 断墨桥） punctuate the lap. Plain Canvas, no libraries,
   no assets, no network — everything drawn/synthesized in code. */
"use strict";
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const lerp  = (a,b,t)=>a+(b-a)*t;
const overlap = (x1,w1,x2,w2,p=1)=>{ const h1=w1*p/2,h2=w2*p/2; return !(x1+h1<x2-h2||x1-h1>x2+h2); };
const fmtTime = t=>{ if(!isFinite(t)) return "--:--.-"; const m=Math.floor(t/60),s=t-m*60;
  return m+":"+(s<10?"0":"")+s.toFixed(1); };
const wrapZ = z=>((z%trackLength)+trackLength)%trackLength;

/* ---------------- track construction ----------------
   A ring of curved, elevated segments (classic pseudo-3D racer technique).
   Each segment also carries ink state: who painted it, at what lane offset,
   and how wet it still is — the heart of the INKDRIFT mechanic. */
const SEG_LEN = 200, RUMBLE = 3, ROAD_W = 2000, LANES = 3;
const CAM_H = 1150, CAM_DEPTH = 0.84, DRAW_DIST = 130, FOG_DENSITY = 3.6;
const MAX_SPEED = SEG_LEN*62, CENTRIFUGAL = 0.31;
let segments = [], trackLength = 0;

function lastY(){ return segments.length===0 ? 0 : segments[segments.length-1].p2.world.y; }
function addSegment(curve,y){
  const n = segments.length;
  segments.push({
    index:n, curve:curve,
    p1:{world:{x:0,y:lastY(),z:n*SEG_LEN},     camera:{},screen:{}},
    p2:{world:{x:0,y:y,      z:(n+1)*SEG_LEN}, camera:{},screen:{}},
    sprites:[], stamp:null,
    ink:null,               // rendered ink line slice {owner,off,lineId,locked,fading}
    clip:0, fog:0, color: Math.floor(n/RUMBLE)%2
  });
}
function addRoad(enter,hold,leave,curve,y){
  const startY = lastY(), endY = startY + y*SEG_LEN, total = enter+hold+leave;
  for(let n=0;n<enter;n++) addSegment(curve*(n/enter), lerp(startY,endY,n/total));
  for(let n=0;n<hold;n++)  addSegment(curve,          lerp(startY,endY,(enter+n)/total));
  for(let n=0;n<leave;n++) addSegment(curve*(1-n/leave), lerp(startY,endY,(enter+hold+n)/total));
}
function addStraight(n){ addRoad(n,n,n,0,0); }
function addCurve(n,curve,y){ addRoad(n,n,n,curve,y||0); }
function addHill(n,y){ addRoad(n,n,n,0,y); }

function buildTrack(){
  segments = [];
  addStraight(25);            // start straight under the paifang gate
  addCurve(30, 2, 10);        // pagoda sweeper, climbing
  addStraight(18);            // lakeside straight, willows + boats
  addCurve(35,-3,-6);         // cliff left-hander
  addHill(25, 26);            // the big climb to the pavilion
  addCurve(28, 4,-18);        // downhill right, boost pads
  addStraight(15);
  addCurve(40,-2, 8);         // village esses
  addCurve(30, 5,-10);        // hairpin (ink shortcut inside)
  addHill(20,-22);
  addCurve(32,-4, 12);
  addStraight(20);            // harbour straight
  addCurve(26, 3,-14);
  addHill(18, 16);
  addCurve(36,-5,-8);         // final hairpin under the lanterns
  addStraight(30);            // run to the line
  const dy = lastY(), fix = Math.min(40, segments.length);
  for(let i=0;i<fix;i++){
    const s = segments[segments.length-1-i], t = (fix-i)/fix;
    s.p1.world.y -= dy*t*0.5; s.p2.world.y -= dy*t;
  }
  segments[segments.length-1].p2.world.y = 0;
  trackLength = segments.length*SEG_LEN;
  dressTrack();
}

/* Roadside dressing + gameplay furniture, seeded for determinism. */
function dressTrack(){
  let seed = 20261223;
  const rnd = ()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
  const N = segments.length, at = i=>segments[((i%N)+N)%N];
  for(let i=8;i<N;i++){
    const s = segments[i];
    const lakeside = (i>70&&i<150)||(i>430&&i<520);
    if(i%7===0)  s.sprites.push({type:lakeside?"willow":"pine", offset:-(2.2+rnd()*1.7), s:0.9+rnd()*0.7});
    if(i%11===0) s.sprites.push({type:lakeside?"willow":"pine", offset: (2.2+rnd()*1.7), s:0.9+rnd()*0.7});
    if(i%17===0) s.sprites.push({type:"bamboo", offset:(i%34===0?-1:1)*(2.0+rnd()*1.2), s:0.9+rnd()*0.6});
    if(i%31===0) s.sprites.push({type:"rock", offset:-(1.9+rnd()), s:0.7+rnd()*0.6});
    if(i%53===0) s.sprites.push({type:"house", offset:(2.6+rnd()), s:0.9+rnd()*0.4,
      c:["#e8dcc3","#dcc7a8","#efe3cb","#e2cfae"][Math.floor(rnd()*4)]});
    if(Math.abs(s.curve)>=3.4 && i%2===0){           // ink-stone walls outside corners
      const out = s.curve>0?-1:1;
      s.sprites.push({type:"inkstone", offset:out*1.78, s:1});
      if(i%4===0) s.sprites.push({type:"lantern", offset:-out*1.45, s:1});
    }
    if(Math.abs(s.curve)<0.6 && i%13===0)            // vermilion banners on straights
      s.sprites.push({type:"banner", offset:(i%26===0?-1.55:1.55), s:1,
        txt:["墨","疾","风","云","驰"][Math.floor(rnd()*5)]});
    if(i%12===0)                                     // vermilion distance markers 测距桩
      s.sprites.push({type:"marker", offset:(i%24===0?-1.32:1.32), s:1,
        num:Math.floor(i/12)%10});
  }
  // --- landmarks: the scroll's postcard scenes ---
  at(58).sprites.push({type:"pagoda", offset:-3.4, s:1});
  at(196).sprites.push({type:"pavilion", offset:3.1, s:1});
  at(452).sprites.push({type:"pagoda", offset:3.6, s:0.8});
    for(const i of [4,16,28]) at(i).sprites.push({type:"grandstand", offset:-2.9, s:1});
  at(10).sprites.push({type:"grandstand", offset:2.9, s:1});
  at(2).sprites.push({type:"arch", offset:0, s:1});           // paifang start gate
  // --- campaign nodes: 帅帐 command tent, 烽火 beacon, 断墨桥 bridge ---
  at(1152).sprites.push({type:"commandtent", offset:1.85, s:1});
  at(918).sprites.push({type:"beacon", offset:-1.95, s:1});
  at(120).sprites.push({type:"bridge", offset:0, s:1.15});
  at(138).sprites.push({type:"bridge", offset:0, s:1.15});
  at(112).sprites.push({type:"sign", offset:1.6, s:1, txt:"断墨桥 WET INK"});
  at(1140).sprites.push({type:"sign", offset:-1.6, s:1, txt:"帅帐 COMMAND"});
  at(912).sprites.push({type:"sign", offset:1.6, s:1, txt:"烽火 BEACON"});
  at(140).sprites.push({type:"sign", offset:1.6, s:1, txt:"墨迹大奖赛"});
  at(500).sprites.push({type:"sign", offset:-1.6, s:1, txt:"STEAL THE LINE"});
  at(600).sprites.push({type:"sign", offset:1.6, s:1, txt:"最后一弯"});
}
function findSegment(z){ return segments[Math.floor(wrapZ(z)/SEG_LEN)%segments.length]; }

/* Minimap outline: integrate curvature into a loop. */
let mapPts = [];
function buildMap(){
  mapPts=[]; let x=0,y=0,ang=-Math.PI/2;
  for(const s of segments){
    ang += s.curve*0.0038;
    x += Math.cos(ang)*3; y += Math.sin(ang)*3;
    mapPts.push({x,y});
  }
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  for(const p of mapPts){ minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);
                         minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y); }
  const scX = 118/(maxX-minX||1), scY = 118/(maxY-minY||1);
  for(const p of mapPts){ p.x=(p.x-minX)*scX; p.y=(p.y-minY)*scY; }
}

/* ---------------- race state ---------------- */
const TOTAL_LAPS = 3;
const AI_DEFS = [
  {name:"A-Fei 阿飞", body:"#8e2434", helmet:"#f5e6c8", num:7, ink:"#5e1622", glyph:"飞", suit:"#4a2430"},
  {name:"Blue 小蓝",  body:"#2e5f8a", helmet:"#f7f3e8", num:3, ink:"#1d3f5c", glyph:"蓝", suit:"#22384e"},
  {name:"Volt 紫电",  body:"#6c3483", helmet:"#f9e79f", num:9, ink:"#4a235a", glyph:"电", suit:"#3a2347"},
  {name:"Mint 青锋",  body:"#148f77", helmet:"#fdfefe", num:5, ink:"#0e6655", glyph:"锋", suit:"#173f38"},
  {name:"Tang 橙子",  body:"#ca6f1e", helmet:"#2c3e50", num:8, ink:"#935116", glyph:"橙", suit:"#4e3418"},
  {name:"Momo 粉桃",  body:"#c2185b", helmet:"#fff0f3", num:2, ink:"#880e4f", glyph:"桃", suit:"#4e1c30"},
  {name:"Wolf 灰狼",  body:"#616a6b", helmet:"#212529", num:6, ink:"#424949", glyph:"狼", suit:"#2e3233"}
];
let state = "menu";           // menu | countdown | racing | paused | finished
let mode = "gp";              // gp = Grand Prix vs AI | tt = Time Trial solo
let position=0, playerX=0, speed=0, playerTotal=0, skyOff=0, hillOff=0;
let raceTime=0, lapStart=0, lapTimes=[], bestLap=Infinity;
let boosting=0, drifting=false, driftCharge=0, shake=0, steerVis=0;
let countdownT=0, finishRank=0, message="", messageT=0, rankNow=8, prevRank=8;
let banner="", bannerSub="", bannerT=0;
let inkCoverage=0;
let playerR=null;   // player racer record (seal/steals/line state)
let ais=[], particles=[], keys={};
const playerZ = CAM_H*CAM_DEPTH;

function resetRace(){
  buildTrack(); buildMap();
  position=0; playerX=0; speed=0; playerTotal=0;
  raceTime=0; lapStart=0; lapTimes=[]; bestLap=Infinity;
  boosting=0; drifting=false; driftCharge=0; shake=0;
  message=""; messageT=0; banner=""; bannerT=0;
  inkCoverage=0;
  resetInkLines(); resetCampaignNodes();
  playerR={id:-1,name:"YOU",total:0,offset:0,seal:false,commandSeal:false,
    steals:0,lineDist:0,lineFactor:1,onOwnLine:false,boostT:0,
    vanguardT:0,beaconT:0,stroke:null,pendingSteal:null,stealBufferT:0};
  rankNow = mode==="tt"?1:8; prevRank=rankNow;
  particles=[];
  ais = mode==="tt" ? [] : AI_DEFS.map((d,i)=>({
    ...d, total:(i+1)*2600 + (i%3)*700, offset:(i%2?0.45:-0.45),
    base:MAX_SPEED*(0.80+(AI_DEFS.length-i)*0.016), speed:0,
    wob:Math.random()*6.28, finished:false, finishTime:0,
    laneT:2+Math.random()*4, lane:(i%2?0.45:-0.45),
    driftT:2+Math.random()*5, drifting:0, boostT:0, slowT:0,
    id:i, seal:false, commandSeal:false, steals:0, lineDist:0,
    lineFactor:1, onOwnLine:false, vanguardT:0, beaconT:0,
    stroke:null, pendingSteal:null, stealBufferT:0
  }));
}
function startRace(m){
  if(m) mode=m;
  resetRace(); state="countdown"; countdownT=3.6; initAudio(); beep(440,0.12);
}
