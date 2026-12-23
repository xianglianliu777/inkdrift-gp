/* seal-steal.js — 夺线 Steal the Line: cross a rival's ink line while
   carrying a seal, stamp the crossing, and everything beyond the stamp
   becomes yours. Detection compares the signed lateral gap to the line
   across consecutive frames (sign change + longitudinal overlap,
   interpolated crossing, small dead-zone against jitter, sub-stepped at
   speed). One steal per written line; too-short remainders are refused. */
"use strict";

const STEAL_WINDOW = 0.25;                 // ±0.25s press window
const STEAL_MIN_REMAIN = SEG_LEN*14;       // refuse wasting a seal on crumbs
const STEAL_DEADZONE = 0.008;

/* detectLineCrossing: did racer cross `line` between prev and now?
   Returns {s,x,remaining} at the interpolated crossing, or null. */
function detectLineCrossing(racer,line,prevTotal,prevX,total,x){
  if(line.owner===racer.id||line.locked||line.fading) return null;
  if(ownerAt(line,total)===racer.id) return null;
  const steps=Math.max(1,Math.ceil(Math.abs(total-prevTotal)/(SEG_LEN*0.8)));
  let pT=prevTotal,pX=prevX;
  for(let i=1;i<=steps;i++){
    const t=prevTotal+(total-prevTotal)*i/steps;
    const cx=prevX+(x-prevX)*i/steps;
    const lx0=sampleLineAt(line,pT), lx1=sampleLineAt(line,t);
    if(lx0!==null&&lx1!==null){
      const d0=pX-lx0, d1=cx-lx1;
      if(Math.max(Math.abs(d0),Math.abs(d1))>STEAL_DEADZONE
         &&d0!==0&&d1!==0&&Math.sign(d0)!==Math.sign(d1)){
        const f=Math.abs(d0)/(Math.abs(d0)+Math.abs(d1));
        const crossS=wrapZ(pT+(t-pT)*f);
        const crossX=lerp(pX,cx,f);
        const remaining=lineRemaining(line,crossS);
        if(remaining>=STEAL_MIN_REMAIN)
          return {line,s:crossS,x:crossX,remaining};
      }
    }
    pT=t; pX=cx;
  }
  return null;
}

/* splitOwnership: stamp the crossing; head stays with the author, the
   tail beyond the stamp changes owner and the line locks. */
function splitOwnership(line,crossS,crossX,newOwner){
  line.splitS=crossS; line.splitX=crossX;
  line.splitOwner=newOwner; line.locked=true;
  syncSegmentInk();
  return line;
}

/* Execute a steal if the racer can pay: a command seal （帅帐） makes it
   free and the exit boost longer; otherwise one carried seal is spent. */
function executeSteal(racer,candidate){
  if(!candidate||candidate.line.locked) return false;
  const free=racer.commandSeal;
  if(!free&&!racer.seal) return false;
  if(free) racer.commandSeal=false; else racer.seal=false;
  splitOwnership(candidate.line,candidate.s,candidate.x,racer.id);
  racer.steals=(racer.steals||0)+1;
  racer.boostT=Math.max(racer.boostT||0,free?2.2:1.2);
  racer.pendingSteal=null;
  if(racer.id===-1){
    showBanner("LINE STOLEN! 夺线","beyond the stamp, the line is yours");
    beep(392,0.25,"triangle",0.1);
    setTimeout(()=>beep(784,0.35,"triangle",0.1),130);
    spawnSealBurst(); shake=Math.max(shake,4);
  }else if(Math.abs(racer.total-playerTotal)<SEG_LEN*45){
    showMsg(racer.name+" 夺走了墨线！ Line stolen!");
  }
  return true;
}

/* Per-frame steal scan for one racer. AI steals instantly on crossing;
   the player gets a [E] STEAL prompt with a ±0.25s window (pressing E
   slightly early is buffered too). */
function scanStealCrossings(racer,prevTotal,prevX,total,x,dt){
  if(racer.stealBufferT>0) racer.stealBufferT-=dt;
  if(racer.pendingSteal){
    racer.pendingSteal.expires-=dt;
    if(racer.pendingSteal.expires<=0) racer.pendingSteal=null;
  }
  if(!racer.seal&&!racer.commandSeal) return;
  let best=null;
  for(const line of inkLines){
    const hit=detectLineCrossing(racer,line,prevTotal,prevX,total,x);
    if(hit&&(!best||hit.remaining>best.remaining)) best=hit;
  }
  if(!best) return;
  if(racer.id!== -1){ attemptSealSteal(racer,best); return; }
  racer.pendingSteal={...best,expires:STEAL_WINDOW};
  if(racer.stealBufferT>0){ racer.stealBufferT=0; executeSteal(racer,best); }
}
function playerPressSteal(){
  const r=playerR;
  if(r.pendingSteal&&executeSteal(r,r.pendingSteal)) return true;
  r.stealBufferT=STEAL_WINDOW;   // early press: honoured at the crossing
  return false;
}

/* applyLineBoost: riding your own line (within half a kart width) lifts
   the speed target to +12%; leaving it decays smoothly over ~0.2s.
   The Wet Ink Bridge cancels the bonus. Returns the speed factor. */
function applyLineBoost(racer,total,x,dt,dz){
  let onLine=false;
  if(!onBrokenBridge(total)){
    for(const line of inkLines){
      if(line.fading) continue;
      if(ownerAt(line,total)!==racer.id) continue;
      const lx=sampleLineAt(line,total);
      if(lx!==null&&Math.abs(x-lx)<=LINE_RIDE_HALF){ onLine=true; break; }
    }
  }
  const target=onLine?LINE_BOOST:1;
  const rate=onLine?dt/0.12:dt/0.2;
  racer.lineFactor=clamp((racer.lineFactor||1)
    +clamp(target-(racer.lineFactor||1),-0.12*rate,0.12*rate),1,LINE_BOOST);
  if(onLine) racer.lineDist=(racer.lineDist||0)+Math.abs(dz);
  racer.onOwnLine=onLine;
  return racer.lineFactor;
}
