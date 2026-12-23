/* rivals.js — seven AI calligraphers playing the same Steal the Line
   rules as the player: they drift-write lines in marked bends, ride
   their own ink, hunt seal points, and cross rival lines to steal the
   tail beyond the stamp. No wet-ink traps, no signature boost — the
   contest is purely lines and seals. */
"use strict";

/* chooseRacingLine: own line ahead > seal point ahead > bend inside. */
function chooseRacingLine(ai){
  const ahead=ai.total+SEG_LEN*16;
  for(const line of inkLines){
    if(line.fading||ownerAt(line,ahead)!==ai.id) continue;
    const lx=sampleLineAt(line,ahead);
    if(lx!==null) return clamp(lx,-0.8,0.8);
  }
  if(!ai.seal){
    const lap=Math.floor(ai.total/trackLength);
    for(const p of sealPointState){
      if(p.takenLap===lap) continue;
      let d=p.seg*SEG_LEN-wrapZ(ai.total); if(d<0)d+=trackLength;
      if(d<SEG_LEN*42) return clamp(p.offset,-0.8,0.8);
    }
  }
  if(ai.commandSeal||ai.seal){
    // hunt the longest stealable rival line ahead and aim across it
    let best=null,bestRem=0;
    for(const line of inkLines){
      if(line.locked||line.fading||line.owner===ai.id) continue;
      const lx=sampleLineAt(line,ahead);
      if(lx===null) continue;
      const rem=lineRemaining(line,ahead);
      if(rem>bestRem){ bestRem=rem; best=lx; }
    }
    if(best!==null) return clamp(best+(ai.offset<=best?0.55:-0.55),-0.85,0.85);
  }
  const seg=findSegment(ahead);
  const inside=seg.curve>0.4?0.5:seg.curve<-0.4?-0.5:0;
  return clamp(inside+(ai.wob%0.3)-0.15,-0.78,0.78);
}

/* attemptSealSteal: AI commits the moment it crosses a rival line. */
function attemptSealSteal(ai,candidate){
  if(!candidate) return false;
  return executeSteal(ai,candidate);
}

function updateRivals(dt){
  ais.forEach((ai,aiIndex)=>{
    if(ai.finished) return;
    const prevTotal=ai.total, prevX=ai.offset;
    ai.laneT-=dt;
    if(ai.laneT<=0){ ai.laneT=0.5+Math.random()*0.7; ai.lane=chooseRacingLine(ai); }

    const diff=ai.total-playerTotal;
    let target=ai.base*(1+Math.sin(raceTime*0.35+ai.wob)*0.02);
    if(diff>26000) target*=0.94; else if(diff<-26000) target*=1.05;
    const lineFactor=applyLineBoost(ai,ai.total,ai.offset,dt,ai.speed*dt);
    target*=lineFactor;
    if(ai.boostT>0){ ai.boostT-=dt; target=Math.min(target*1.18,MAX_SPEED*SPEED_CAP); }
    if(ai.slowT>0){ ai.slowT-=dt; target*=0.6; }
    ai.speed=lerp(ai.speed,target,Math.min(1,dt*0.7));
    ai.total+=ai.speed*dt;
    const slide=onBrokenBridge(ai.total)?0.45:1;
    ai.offset=lerp(ai.offset,ai.lane,Math.min(1,dt*1.15*slide));
    ai.offset=clamp(ai.offset,-0.92,0.92);

    /* drift-write in marked bends (never on the Wet Ink Bridge) */
    const bend=bendAtTotal(ai.total);
    ai.driftT-=dt;
    if(bend&&!onBrokenBridge(ai.total)&&ai.driftT<=0&&ai.drifting<=0){
      ai.drifting=0.9+Math.random()*0.9;
      ai.driftT=4+Math.random()*6;
      beginStroke(ai,bend);
    }
    if(ai.drifting>0){
      ai.drifting-=dt;
      if(ai.stroke){
        ai.stroke.time+=dt;
        sampleStroke(ai,ai.total,ai.offset);
        recordDriftLine(ai);
      }
      if(ai.drifting<=0){ endStroke(ai); ai.boostT=Math.max(ai.boostT,0.7); }
    }

    checkNodePickups(ai,prevTotal,ai.total,ai.offset);
    scanStealCrossings(ai,prevTotal,prevX,ai.total,ai.offset,dt);

    if(ai.total>=TOTAL_LAPS*trackLength){
      ai.finished=true; ai.finishTime=raceTime;
    }
    /* contact with the player */
    const rel=ai.total-playerTotal;
    if(Math.abs(rel)<SEG_LEN*1.15
       &&overlap(playerX,0.52,ai.offset,0.52,0.95)
       &&speed>ai.speed*0.55){
      speed=Math.min(speed,ai.speed*0.82); shake=Math.max(shake,5);
      playerX+=(playerX<ai.offset?-1:1)*dt*2.4;
      beep(140,0.15,"square",0.08);
      showMsg("碰撞！ Bump!");
    }
  });
}
