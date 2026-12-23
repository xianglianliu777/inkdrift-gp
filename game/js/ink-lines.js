/* ink-lines.js — Steal the Line core data: drift-written racing lines.
   A line is a polyline in track coordinates: s = distance along the
   circuit (wrapped), x = normalized lateral offset (-1..1 road edge).
   Every racer (player + 7 AI) may write one live line per marked bend;
   riding your own line pays +12% top speed next lap. */
"use strict";

/* Marked bends where drifting writes a line (segment ranges). */
const BEND_ZONES = [
  {id:0, from:38,  to:112, name:"pagoda sweeper"},
  {id:1, from:150, to:212, name:"cliff left-hander"},
  {id:2, from:402, to:478, name:"downhill right"},
  {id:3, from:532, to:642, name:"village esses"},
  {id:4, from:652, to:732, name:"hairpin"},
  {id:5, from:800, to:888, name:"inkstone curve"},
  {id:6, from:958, to:1026,name:"lantern curve"},
  {id:7, from:1092,to:1188,name:"final bend · 帅帐"}
];
function bendAtSegment(idx){
  for(const b of BEND_ZONES) if(idx>=b.from&&idx<=b.to) return b;
  return null;
}
function bendAtTotal(total){ return bendAtSegment(Math.floor(wrapZ(total)/SEG_LEN)); }

let inkLines = [];        // live + fading lines
let nextLineId = 1;
const LINE_WRITE_TIME = 0.35;   // sustained drift needed to commit a line
const LINE_RIDE_HALF = 0.28;    // half a kart width, in road units
const LINE_BOOST = 1.12;        // +12% top speed on your own line
const SPEED_CAP = 1.20;         // shared cap: line boost + drift boost

function racerColor(id){
  if(id===-1) return "#c0392b";                    // player: vermilion 朱红
  const d=AI_DEFS[id]; return d?d.body:"#555";     // rivals: kart colour
}
function racerName(id){ return id===-1?"YOU":(AI_DEFS[id]?AI_DEFS[id].name:"#"+id); }

/* Begin / extend a drift stroke. Points are sampled by segment so the
   polyline follows the road; commit happens in recordDriftLine once the
   drift has lasted LINE_WRITE_TIME inside a marked bend. */
function beginStroke(racer,bend){
  racer.stroke={bend:bend.id,points:[],time:0,committed:null,lastSeg:-1};
}
function sampleStroke(racer,total,x){
  const st=racer.stroke; if(!st) return;
  const segIdx=Math.floor(wrapZ(total)/SEG_LEN);
  if(segIdx===st.lastSeg){
    if(st.points.length) st.points[st.points.length-1].x=clamp(x,-0.95,0.95);
    return;
  }
  st.lastSeg=segIdx;
  st.points.push({s:wrapZ(total),x:clamp(x,-0.95,0.95)});
}

/* recordDriftLine: commit the stroke as the racer's line for this bend,
   replacing (fading) their previous line in the same bend. Short drifts
   never overwrite a good old line. Returns the line or null. */
function recordDriftLine(racer){
  const st=racer.stroke;
  if(!st||st.time<LINE_WRITE_TIME||st.points.length<4) return null;
  if(st.committed){ st.committed.points=st.points.slice(); syncSegmentInk(); return st.committed; }
  for(const l of inkLines)
    if(l.owner===racer.id&&l.bend===st.bend&&!l.fading) l.fading=1;
  const line={id:nextLineId++,owner:racer.id,bend:st.bend,
    points:st.points.slice(),splitS:null,splitOwner:null,splitX:0,
    locked:false,fading:0,createdAt:raceTime};
  inkLines.push(line); st.committed=line;
  syncSegmentInk();
  return line;
}
function endStroke(racer){ racer.stroke=null; }

/* sampleLineAt: lateral x of a line at track distance s, or null when s
   is outside the written stretch. Handles the start/finish wrap. */
function sampleLineAt(line,s){
  const pts=line.points; if(!pts.length) return null;
  s=wrapZ(s);
  for(let i=0;i<pts.length-1;i++){
    const a=pts[i],b=pts[i+1];
    let span=b.s-a.s; if(span<0) span+=trackLength;
    let rel=s-a.s;    if(rel<0) rel+=trackLength;
    if(rel<=span&&span>0) return lerp(a.x,b.x,rel/span);
  }
  return null;
}
function lineStartS(line){ return line.points.length?line.points[0].s:0; }
function lineEndS(line){ return line.points.length?line.points[line.points.length-1].s:0; }
function lineLength(line){
  let len=0; const p=line.points;
  for(let i=0;i<p.length-1;i++){ let d=p[i+1].s-p[i].s; if(d<0)d+=trackLength; len+=d; }
  return len;
}
/* Distance from s to the end of the line along travel direction. */
function lineRemaining(line,s){
  let rem=lineEndS(line)-wrapZ(s); if(rem<0) rem+=trackLength;
  return rem>lineLength(line)+SEG_LEN?0:rem;
}
/* ownerAt: who owns the line at distance s (split-aware). */
function ownerAt(line,s){
  if(line.splitS===null) return line.owner;
  let rel=wrapZ(s)-line.splitS; if(rel<0) rel+=trackLength;
  const rem=lineRemaining(line,line.splitS);
  return rel<=rem?line.splitOwner:line.owner;
}

/* Paint lines into segment.ink for the renderer. Player line drawn last
   so it stays readable; fading lines thin out. Stamps anchor to segments. */
function syncSegmentInk(){
  for(const s of segments){ s.ink=null; s.stamp=null; }
  const ordered=inkLines.slice().sort((a,b)=>(a.owner===-1)-(b.owner===-1));
  for(const line of ordered){
    for(const p of line.points){
      const seg=findSegment(p.s);
      seg.ink={owner:ownerAt(line,p.s),off:p.x,lineId:line.id,
               locked:line.locked,fading:line.fading||0,
               splat:(seg.index*37%13)/13};
    }
    if(line.splitS!==null){
      const seg=findSegment(line.splitS);
      seg.stamp={owner:line.splitOwner,off:line.splitX};
    }
  }
  inkCoverage=segments.reduce((a,s)=>a+(s.ink&&s.ink.owner===-1?1:0),0)
    /Math.max(1,segments.length);
}
function updateInkLines(dt){
  let dirty=false;
  for(const l of inkLines) if(l.fading>0){ l.fading-=dt*0.5; dirty=true; }
  const before=inkLines.length;
  inkLines=inkLines.filter(l=>l.fading===0||l.fading>0);
  if(dirty||inkLines.length!==before) syncSegmentInk();
}
function resetInkLines(){ inkLines=[]; nextLineId=1; }
