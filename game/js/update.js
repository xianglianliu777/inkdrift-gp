/* update.js — simulation: driving, drift-writing ink lines, seal
   pickups, Steal the Line crossings, campaign nodes, laps, particles.
   Lines live in ink-lines.js, stealing in seal-steal.js, nodes in
   campaign-nodes.js, rivals in rivals.js. */
function showMsg(t){ message=t; messageT=2.2; }
function showBanner(t,sub){ banner=t; bannerSub=sub||""; bannerT=2.6; }

function update(dt){
  if(typeof shotFreeze!=="undefined"&&shotFreeze){ updateParticles(dt); return; }
  if(messageT>0) messageT-=dt;
  if(bannerT>0) bannerT-=dt;
  updateParticles(dt);
  updateInkLines(dt);
  updateCampaignNodes(dt);
  if(state==="countdown"){
    const before=Math.ceil(countdownT);
    countdownT-=dt;
    const after=Math.ceil(countdownT);
    if(after!==before && after>0) beep(440,0.12);
    if(countdownT<=0){ state="racing"; raceTime=0; lapStart=0;
      beep(880,0.35,"square",0.09); showBanner("GO!","画线 · 夺线 — draw it, then steal it"); }
    return;
  }
  if(state!=="racing"){ if(engineGain) engineGain.gain.value=0; return; }

  raceTime+=dt;
  const prevTotal=playerTotal, prevX=playerX;
  const playerSeg=findSegment(position+playerZ);
  const speedPct=speed/MAX_SPEED;
  const steer=(keys.left?-1:0)+(keys.right?1:0);
  steerVis=lerp(steerVis,steer,Math.min(1,dt*10));
  const onBridge=onBrokenBridge(playerTotal);
  const dx=dt*2.3*Math.min(1,speedPct*1.6+0.12)*(onBridge?0.62:1);

  /* --- drift = write. Sustained drift inside a marked bend commits an
         ink racing line (recordDriftLine); release pays a small boost.
         The Wet Ink Bridge forbids writing. --- */
  const bend=bendAtTotal(playerTotal);
  const wantDrift=keys.drift&&steer!==0&&speedPct>0.42;
  if(wantDrift){
    if(!drifting){ drifting=true; driftCharge=0;
      if(bend&&!onBridge) beginStroke(playerR,bend); }
    driftCharge=Math.min(1,driftCharge+dt*0.85);
    playerX+=dx*steer*1.55;
    if(playerR.stroke){
      if(!bend||onBridge){ /* stroke pauses outside the bend */ }
      else{
        playerR.stroke.time+=dt;
        sampleStroke(playerR,playerTotal,playerX);
        const line=recordDriftLine(playerR);
        if(line&&playerR.stroke.time-dt<LINE_WRITE_TIME)
          showBanner("LINE WRITTEN 墨线写成","YOUR LINE +12% NEXT LAP · 下圈沿线加速");
      }
    }
    spawnInkDrops(steer);
  }else{
    if(drifting){
      drifting=false; endStroke(playerR);
      if(driftCharge>0.35){ boosting=Math.max(boosting,0.7+driftCharge*1.1);
        playerR.boostT=boosting; beep(660,0.25,"sawtooth",0.05); }
      driftCharge=0;
    }
    playerX+=dx*steer;
  }
  playerX-=dx*speedPct*playerSeg.curve*CENTRIFUGAL
    *(drifting?0.45:1)*(onBridge?1.5:1);
  playerX=clamp(playerX,-2.6,2.6);

  /* --- speed: own-line +12%, drift/node boost, shared 1.20 cap --- */
  const dz0=speed*dt;
  const lineFactor=applyLineBoost(playerR,playerTotal,playerX,dt,dz0);
  if(playerR.boostT>0) playerR.boostT-=dt;
  boosting=Math.max(0,playerR.boostT);
  let top=MAX_SPEED*Math.min(SPEED_CAP,lineFactor+(boosting>0?0.14:0));
  if(boosting>0) spawnFlame();
  if(playerR.vanguardT>0) spawnVanguardTrail();
  const offRoad=Math.abs(playerX)>1.02;
  if(keys.up)        speed+=MAX_SPEED*0.46*dt*(boosting>0?1.6:1);
  else if(keys.down) speed-=MAX_SPEED*0.85*dt;
  else               speed-=MAX_SPEED*0.16*dt;
  if(drifting) speed-=MAX_SPEED*0.10*dt;
  if(offRoad&&speed>MAX_SPEED*0.34){
    speed-=MAX_SPEED*0.75*dt; shake=Math.max(shake,3.2);
    if(Math.random()<0.5) spawnDirt();
  }
  speed=clamp(speed,0,Math.max(top,speed-MAX_SPEED*0.5*dt));

  const dz=speed*dt;
  position+=dz; playerTotal+=dz;
  while(position>=trackLength) position-=trackLength;
  skyOff+=playerSeg.curve*speedPct*dt*1.4;
  hillOff+=playerSeg.curve*speedPct*dt*4.2;
  playerR.total=playerTotal; playerR.offset=playerX;

  /* --- nodes + stealing --- */
  checkNodePickups(playerR,prevTotal,playerTotal,playerX);
  scanStealCrossings(playerR,prevTotal,prevX,playerTotal,playerX,dt);
  if(onBridge&&!update._bridgeWarned){
    update._bridgeWarned=true;
    showMsg("断墨桥 WET INK BRIDGE — no writing, no line bonus");
  }
  if(!onBridge) update._bridgeWarned=false;

  updateRivals(dt);

  /* --- rank, laps, finish --- */
  prevRank=rankNow;
  rankNow=1+ais.filter(a=>a.total>playerTotal).length;
  if(mode==="gp"&&rankNow<prevRank)
    showMsg("P"+rankNow+" — 名次提升！ Position up");
  const lap=Math.floor(playerTotal/trackLength)+1;
  const prevLap=Math.floor((playerTotal-dz)/trackLength)+1;
  if(lap>prevLap&&lap<=TOTAL_LAPS){
    const lt=raceTime-lapStart; lapTimes.push(lt); lapStart=raceTime;
    if(lt<bestLap) bestLap=lt;
    if(lap===TOTAL_LAPS) showBanner("FINAL LAP","最后一圈 · 帅帐夺印 at the final bend");
    else showBanner("LAP "+lap,"第 "+lap+" 圈 · seals refreshed 印章刷新");
    beep(760,0.18,"square",0.06);
  }
  if(playerTotal>=TOTAL_LAPS*trackLength){
    const lt=raceTime-lapStart; lapTimes.push(lt); if(lt<bestLap) bestLap=lt;
    finishRank=1+ais.filter(a=>a.finished).length;
    state="finished"; spawnConfetti(); spawnSealBurst();
    beep(880,0.4,"square",0.09); setTimeout(()=>beep(1174,0.5,"square",0.09),220);
  }
  if(engineOsc&&engineGain&&!muted){
    engineOsc.frequency.value=55+speedPct*165+(boosting>0?45:0);
    engineGain.gain.value=0.016+speedPct*0.02;
  }
  shake=Math.max(0,shake-dt*14);
}
function spawnVanguardTrail(){
  particles.push({type:"sealbit",x:W/2+(Math.random()-0.5)*60,y:H-52,
    vx:(Math.random()-0.5)*50,vy:60+Math.random()*70,life:0.5,t:0,
    r:4+Math.random()*5,rot:Math.random()*6.28});
}

/* ---------------- particles ---------------- */
function spawnInkDrops(steer){ for(let i=0;i<4;i++) particles.push({type:"inkdrop",
  x:W/2-steer*52+(Math.random()-0.5)*70,y:H-46+Math.random()*12,
  vx:-steer*(40+Math.random()*70)+(Math.random()-0.5)*40,vy:-30-Math.random()*60,
  life:0.55,t:0,r:2.5+Math.random()*4.5}); }
function spawnInkSplash(c){ for(let i=0;i<18;i++) particles.push({type:"inkdrop",
  x:W/2+(Math.random()-0.5)*90,y:H-60,vx:(Math.random()-0.5)*260,
  vy:-60-Math.random()*160,life:0.7,t:0,r:2+Math.random()*5,c}); }
function spawnFlame(){ particles.push({type:"flame",x:W/2+(Math.random()-0.5)*54,y:H-44,
  vx:(Math.random()-0.5)*40,vy:120+Math.random()*90,life:0.32,t:0,r:11+Math.random()*10}); }
function spawnDirt(){ particles.push({type:"dirt",x:W/2+(Math.random()-0.5)*130,y:H-40,
  vx:(Math.random()-0.5)*190,vy:-90-Math.random()*110,life:0.55,t:0,r:3+Math.random()*5}); }
function spawnSparkle(){ for(let i=0;i<14;i++) particles.push({type:"spark",
  x:W/2+(Math.random()-0.5)*90,y:H-130+(Math.random()-0.5)*60,
  vx:(Math.random()-0.5)*160,vy:-40-Math.random()*90,life:0.6,t:0,r:2.5+Math.random()*3}); }
function spawnSealBurst(){ for(let i=0;i<36;i++){ const a=i/36*6.283;
  particles.push({type:"sealbit",x:W/2,y:H-150,vx:Math.cos(a)*(90+Math.random()*130),
  vy:Math.sin(a)*90-70,life:0.9,t:0,r:3+Math.random()*5,rot:Math.random()*6.28}); } }
function spawnConfetti(){ const cols=["#c0392b","#2c3e50","#d4ac0d","#148f77","#f5e6c8"];
  for(let i=0;i<130;i++) particles.push({type:"confetti",x:Math.random()*W,y:-20-Math.random()*160,
  vx:(Math.random()-0.5)*70,vy:90+Math.random()*150,life:3.2,t:0,r:4+Math.random()*5,
  c:cols[i%cols.length],rot:Math.random()*6.28}); }
function updateParticles(dt){
  for(const p of particles){ p.t+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.type==="dirt"||p.type==="confetti"||p.type==="sealbit"||p.type==="inkdrop")
      p.vy+=(p.type==="confetti"?60:520)*dt;
    if(p.rot!==undefined) p.rot+=dt*5; }
  particles=particles.filter(p=>p.t<p.life);
}
function drawParticles(){
  for(const p of particles){
    const a=1-p.t/p.life;
    if(p.type==="inkdrop"){ ctx.fillStyle=p.c||`rgba(28,30,38,${a*0.9})`;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.29); ctx.fill(); }
    else if(p.type==="flame"){ ctx.fillStyle=`rgba(255,${140+Math.floor(a*90)},30,${a*0.85})`;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r*a+3,0,6.29); ctx.fill(); }
    else if(p.type==="dirt"){ ctx.fillStyle=`rgba(150,124,84,${a})`;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.29); ctx.fill(); }
    else if(p.type==="spark"){ ctx.fillStyle=`rgba(44,62,80,${a})`;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.29); ctx.fill(); }
    else if(p.type==="sealbit"){ ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot||0);
      ctx.fillStyle=`rgba(192,57,43,${a})`; ctx.fillRect(-p.r/2,-p.r/2,p.r,p.r);
      ctx.restore(); }
    else if(p.type==="confetti"){ ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot||0);
      ctx.fillStyle=p.c; ctx.globalAlpha=a; ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);
      ctx.restore(); ctx.globalAlpha=1; }
  }
}
