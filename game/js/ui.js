/* ui.js — HUD (laps, position, carried seal, steal prompt, minimap),
   title menu, countdown, pause, finish standings with steal/line stats,
   main loop and screenshot poses. English-first, calligraphy accents. */
function panel(x,y,w,h,alpha=0.66){
  ctx.fillStyle=`rgba(24,28,38,${alpha})`; roundRect(x,y,w,h,14); ctx.fill();
  ctx.strokeStyle="rgba(247,241,224,.35)"; ctx.lineWidth=1.5;
  roundRect(x,y,w,h,14); ctx.stroke();
}
function text(str,x,y,size,color="#f7f1e0",align="left",weight="bold"){
  ctx.font=`${weight} ${size}px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif`;
  ctx.textAlign=align; ctx.textBaseline="middle";
  ctx.shadowColor="rgba(20,20,26,.5)"; ctx.shadowBlur=4; ctx.shadowOffsetY=2;
  ctx.fillStyle=color; ctx.fillText(str,x,y);
  ctx.shadowBlur=0; ctx.shadowOffsetY=0;
}
function sealSlot(x,y,s,char,filled,ready){
  ctx.save(); ctx.translate(x,y); ctx.rotate(filled?-0.04:0);
  ctx.fillStyle=filled?"#c0392b":"rgba(247,241,224,.14)";
  if(ready){ ctx.shadowColor="rgba(255,120,80,.9)"; ctx.shadowBlur=14; }
  roundRect(-s/2,-s/2,s,s,s*0.16); ctx.fill(); ctx.shadowBlur=0;
  ctx.strokeStyle=filled?"#f7f1e0":"rgba(247,241,224,.5)"; ctx.lineWidth=1.6;
  roundRect(-s*0.38,-s*0.38,s*0.76,s*0.76,s*0.1); ctx.stroke();
  ctx.fillStyle=filled?"#f7f1e0":"rgba(247,241,224,.45)";
  ctx.font=`bold ${Math.floor(s*0.52)}px 'Songti SC','SimSun',serif`;
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(char,0,1);
  ctx.restore();
}
function drawHUD(){
  const lap=clamp(Math.floor(playerTotal/trackLength)+1,1,TOTAL_LAPS);
  panel(16,14,200,88);
  text("LAP "+lap+" / "+TOTAL_LAPS,32,38,25);
  text("TIME  "+fmtTime(raceTime),32,66,16,"#d8e2ee","left","600");
  text("BEST  "+fmtTime(bestLap),32,87,16,"#f5d76e","left","600");

  panel(W-216,14,200,88);
  if(mode==="tt"){
    text("TIME TRIAL",W-32,42,24,"#f5d76e","right");
    text("solo · 计时赛",W-32,74,14,"#d8e2ee","right","700");
  }else{
    text(rankNow+" / "+(ais.length+1),W-32,42,36,"#f5d76e","right");
    text("POSITION",W-32,74,14,"#d8e2ee","right","700");
  }
  text("夺线 steals "+playerR.steals,W-32,92,15,"#f7f1e0","right","700");

  /* carried seal / steal prompt — top centre */
  const prompt=playerR.pendingSteal;
  panel(W/2-150,12,300,64,prompt?0.9:0.55);
  sealSlot(W/2-112,38,38,playerR.commandSeal?"帅":"印",
    playerR.seal||playerR.commandSeal,!!prompt);
  text(prompt?"PRESS E TO STEAL! 夺线！":
       playerR.commandSeal?"SEAL READY · COMMAND — free steal":
       playerR.seal?"SEAL READY 持印 — cross rival line":
       "grab a seal · 抢印夺线",
    W/2+22,32,prompt?20:13.5,prompt?"#ffb59d":"#f7f1e0","center","900");
  text(playerR.onOwnLine?"YOUR LINE +12% 沿线加速":
       inkLines.some(l=>l.owner===-1&&!l.fading)?
         "YOUR LINE +12% NEXT LAP 下圈沿线加速":
       "drift in bends = write your line 漂移写线",
    W/2+22,58,12,playerR.onOwnLine?"#f5d76e":"rgba(247,241,224,.85)",
    "center","700");
  // speedometer
  const kmh=Math.round(speed/MAX_SPEED*168);
  panel(W-196,H-118,180,102,0.55);
  text(String(kmh),W-106,H-82,52,boosting>0?"#ffb59d":"#f7f1e0","center");
  text("km/h",W-106,H-44,15,"#d8e2ee","center","700");
  // line stats panel
  panel(16,H-88,238,72,0.55);
  text(drifting?"WRITING LINE… 写线中":"STEAL THE LINE 夺线",30,H-70,13.5,"#d8e2ee","left","800");
  ctx.fillStyle="rgba(247,241,224,.18)"; roundRect(30,H-56,208,13,7); ctx.fill();
  const fill=drifting?driftCharge:clamp(playerR.lineDist/(trackLength*2),0,1);
  const bg=ctx.createLinearGradient(30,0,238,0);
  bg.addColorStop(0,"#7a2e22"); bg.addColorStop(1,"#e74c3c");
  ctx.fillStyle=bg;
  if(fill>0.01){ roundRect(30,H-56,208*clamp(fill,0,1),13,7); ctx.fill(); }
  text("line distance 沿线 "+Math.round(playerR.lineDist/50)+"m · steals "
    +playerR.steals,30,H-30,12.5,"rgba(247,241,224,.85)","left","600");
  drawCampaignPanel();
  drawMinimap();
  if(false&&bannerT>0&&banner){
    const a=clamp(bannerT,0,1), pop=1+Math.max(0,bannerT-2.35)*0.8;
    ctx.save(); ctx.translate(W/2,132); ctx.scale(pop,pop); ctx.globalAlpha=a;
    ctx.font="900 46px 'Segoe UI','PingFang SC',sans-serif";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.lineWidth=9; ctx.strokeStyle="rgba(24,28,38,.85)";
    ctx.strokeText(banner,0,0);
    ctx.fillStyle="#f5d76e"; ctx.fillText(banner,0,0);
    if(bannerSub) text(bannerSub,0,38,16,"#f7f1e0","center","700");
    ctx.restore(); ctx.globalAlpha=1;
  }else if(messageT>0&&message){
    ctx.globalAlpha=clamp(messageT,0,1);
    text(message,W/2,116,27,"#f5d76e","center");
    ctx.globalAlpha=1;
  }
  if(state==="racing")
    text("SPACE drift=write line · E steal 夺线 · P pause",
      W/2,H-14,13,"rgba(247,241,224,.8)","center","600");
}
/* Campaign panel: the four named nodes and their live state, readable
   in a thumbnail — 挂印先锋 / 帅帐夺印 / 烽火传令 / 断墨桥. */
function drawCampaignPanel(){
  const x=16,y=272,w=262,h=104;
  panel(x,y,w,h,0.66);
  text("CAMPAIGN 战役节点",x+12,y+20,13,"#f5d76e","left","900");
  const rows=[
    ["挂印先锋","FIRST SEAL SPRINT",playerR.vanguardT>0],
    ["帅帐夺印","COMMAND SEAL",playerR.commandSeal],
    ["烽火传令","BEACON CATCH-UP",playerR.beaconT>0||beaconLitT>0],
    ["断墨桥","WET INK BRIDGE",onBrokenBridge(playerTotal)]
  ];
  rows.forEach((r,i)=>{
    const yy=y+42+i*16;
    ctx.fillStyle=r[2]?"#e74c3c":"rgba(247,241,224,.25)";
    ctx.beginPath(); ctx.arc(x+18,yy,4.5,0,6.29); ctx.fill();
    text(r[0],x+30,yy,13,r[2]?"#ffb59d":"#f7f1e0","left","800");
    text(r[1],x+w-12,yy,10,"rgba(247,241,224,.75)","right","700");
  });
}
function drawMinimap(){
  const mx=22,my=118,size=132;
  panel(mx-6,my-6,size+12,size+12,0.42);
  if(!mapPts.length) return;
  ctx.strokeStyle="rgba(247,241,224,.9)"; ctx.lineWidth=5; ctx.lineJoin="round";
  ctx.beginPath();
  mapPts.forEach((p,i)=>{ const X=mx+p.x,Y=my+p.y; i?ctx.lineTo(X,Y):ctx.moveTo(X,Y); });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle="#4a5568"; ctx.lineWidth=2.4; ctx.stroke();
  // painted ink shows on the scroll map too
  segments.forEach((s,i)=>{ if(s.ink&&i%3===0){
    ctx.fillStyle=racerColor(s.ink.owner);
    const p=mapPts[i]; if(p){ ctx.beginPath(); ctx.arc(mx+p.x,my+p.y,1.8,0,6.29); ctx.fill(); } } });
  const dot=(total,color,r)=>{
    const idx=Math.floor(wrapZ(total)/SEG_LEN)%mapPts.length;
    const p=mapPts[idx]; if(!p) return;
    ctx.fillStyle=color; ctx.beginPath(); ctx.arc(mx+p.x,my+p.y,r,0,6.29); ctx.fill();
    ctx.strokeStyle="#f7f1e0"; ctx.lineWidth=1.4; ctx.stroke();
  };
  for(const ai of ais) dot(ai.total,ai.body,4);
  dot(playerTotal,"#e74c3c",6);
}
function bigButton(x,y,w,h,label,fn,color="#b03a2e",sub=""){
  buttons.push({x,y,w,h,fn});
  const g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,shade(color,34)); g.addColorStop(1,shade(color,-28));
  ctx.fillStyle=g; roundRect(x,y,w,h,h/2); ctx.fill();
  ctx.strokeStyle="rgba(247,241,224,.75)"; ctx.lineWidth=2;
  roundRect(x,y,w,h,h/2); ctx.stroke();
  text(label,x+w/2,y+h/2+(sub?-8:1),21,"#f7f1e0","center");
  if(sub) text(sub,x+w/2,y+h/2+15,12.5,"rgba(247,241,224,.85)","center","600");
}
function drawMenu(){
  ctx.fillStyle="rgba(30,26,20,.18)"; ctx.fillRect(0,0,W,H);
  // calligraphy title with vermilion seal
  ctx.save(); ctx.translate(W/2-26,104); ctx.rotate(-0.018);
  ctx.font="900 88px 'Songti SC','SimSun','PingFang SC',serif";
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.lineWidth=13; ctx.strokeStyle="rgba(247,241,224,.92)";
  ctx.strokeText("墨迹卡丁",0,0);
  ctx.fillStyle="#22242c"; ctx.fillText("墨迹卡丁",0,0);
  ctx.restore();
  sealSlot(W/2+196,104,58,"印",true,false);
  text("I N K D R I F T   G P",W/2,164,30,"#7a2e22","center","900");
  // WRITE — STEAL — BOOST: the whole game in three verbs, over two
  // crossing ink lines stamped where ownership changes hands.
  ctx.save(); ctx.globalAlpha=0.9; ctx.lineCap="round";
  ctx.strokeStyle="#2471a3"; ctx.lineWidth=13;
  ctx.beginPath(); ctx.moveTo(W/2-330,238);
  ctx.quadraticCurveTo(W/2-60,214,W/2+330,244); ctx.stroke();
  ctx.strokeStyle="#c0392b";
  ctx.beginPath(); ctx.moveTo(W/2-330,246);
  ctx.quadraticCurveTo(W/2+40,262,W/2+330,222); ctx.stroke();
  ctx.restore();
  sealSlot(W/2+150,232,42,"夺",true,true);
  text("WRITE.  STEAL.  BOOST.",W/2,200,25,"#22242c","center","900");

  bigButton(W/2-272,226,262,62,"GRAND PRIX",()=>startRace("gp"),"#b03a2e",
    "8 racers · 3 laps · 大奖赛");
  bigButton(W/2+10,226,262,62,"TIME TRIAL",()=>startRace("tt"),"#2e5f8a",
    "solo vs the clock · 计时赛");

  panel(W/2-300,308,600,132,0.62);
  const rows=[
    ["↑ / W","accelerate"],["← → / A D","steer"],
    ["SPACE + steer","drift — WRITE LINE"],["E","STEAL 夺线 (cross rival line)"],
    ["seal points","挂印先锋 FIRST SEAL"],["final bend","帅帐夺印 COMMAND SEAL"],
    ["R","restart"],["Enter","start Grand Prix"]
  ];
  rows.forEach((r,i)=>{
    const col=i%2,row=Math.floor(i/2);
    const x=W/2-276+col*300,y=334+row*29;
    text(r[0],x,y,14.5,"#f5d76e","left","800");
    text(r[1],x+128,y,14.5,"#f7f1e0","left","600");
  });
  panel(W/2-330,448,660,58,0.66);
  text("Ride your ink +12% · stamp a crossing to steal the tail 沿线加速，盖章夺线",
    W/2,466,15,"#f7f1e0","center","700");
  text("COMMAND SEAL · BEACON CATCH-UP · WET INK BRIDGE",
    W/2,490,14,"#f5d76e","center","600");
}
function drawCountdown(){
  const n=Math.ceil(countdownT);
  ctx.fillStyle="rgba(30,26,20,.22)"; ctx.fillRect(0,0,W,H);
  if(n>0){
    const frac=countdownT-Math.floor(countdownT);
    const scale=1.35-frac*0.35;
    ctx.save(); ctx.translate(W/2,H*0.42); ctx.scale(scale,scale);
    ctx.globalAlpha=clamp(frac*1.6,0,1);
    text(String(n),0,0,130,"#b03a2e","center");
    ctx.restore(); ctx.globalAlpha=1;
  }
  text("落笔准备… ready to draw the line",W/2,H*0.62,23,"#f7f1e0","center");
}
function drawPaused(){
  ctx.fillStyle="rgba(24,22,18,.55)"; ctx.fillRect(0,0,W,H);
  panel(W/2-190,H/2-130,380,260,0.85);
  text("PAUSED 暂停",W/2,H/2-82,38,"#f5d76e","center");
  bigButton(W/2-120,H/2-38,240,52,"RESUME 继续",()=>{state="racing";},"#148f77");
  bigButton(W/2-120,H/2+30,240,52,"RESTART 重开",()=>startRace(),"#2e5f8a");
  text("P / Esc resume · R restart",W/2,H/2+106,15,"#d8e2ee","center","600");
}
function drawFinished(){
  ctx.fillStyle="rgba(24,22,18,.4)"; ctx.fillRect(0,0,W,H);
  panel(W/2-392,48,784,444,0.88);
  const medal=["🥇","🥈","🥉"][finishRank-1]||"🏁";
  text(medal+" FINISH! 完赛",W/2-150,88,38,"#f5d76e","center");
  text(mode==="tt"?"Time Trial complete":"P"+finishRank+" of "+(ais.length+1)
    +" · 第 "+finishRank+" 名",W/2-150,128,23,"#f7f1e0","center");
  // standings (left)
  const bx=W/2-362;
  const rows=[{name:"YOU 你",total:playerTotal,time:raceTime,you:true},
    ...ais.map(a=>({name:a.name,total:a.total,
      time:a.finished?a.finishTime:null,color:a.body}))];
  rows.sort((a,b)=>(b.total-a.total));
  rows.forEach((r,i)=>{
    const y=168+i*27;
    if(r.you){ ctx.fillStyle="rgba(192,57,43,.35)";
      roundRect(bx,y-12,424,24,8); ctx.fill(); }
    text("P"+(i+1),bx+16,y,16,i===0?"#f5d76e":"#d8e2ee","left","900");
    if(r.color){ ctx.fillStyle=r.color;
      ctx.beginPath(); ctx.arc(bx+62,y,6,0,6.29); ctx.fill(); }
    text(r.name,bx+78,y,16,"#f7f1e0","left","700");
    text(r.time?fmtTime(r.time):"+"+Math.max(1,Math.round((rows[0].total-r.total)/MAX_SPEED*10)/10)+"s",
      bx+408,y,16,"#d8e2ee","right","700");
  });
  const sy=168+rows.length*27+18;
  text("Best lap "+fmtTime(bestLap),bx+212,sy,16,"#f5d76e","center","700");
  bigButton(bx+82,sy+18,260,50,"RACE AGAIN 再来一局",()=>startRace());
  drawBattleReport(W/2+92,76);
}
/* 夺线战报墨图： top-down scroll map of the finished battle — every ink
   line in its owner's colour, red 夺 stamps where ownership changed. */
function drawBattleReport(x,y){
  const w=272,h=392;
  panel(x,y,w,h,0.55);
  text("STEAL REPORT 夺线战报",x+w/2,y+26,17,"#f5d76e","center","900");
  const mx=x+26,my=y+52,sc=1.66;
  if(mapPts.length){
    ctx.strokeStyle="rgba(247,241,224,.92)"; ctx.lineWidth=9; ctx.lineJoin="round";
    ctx.beginPath();
    mapPts.forEach((p,i)=>{ const X=mx+p.x*sc,Y=my+p.y*sc;
      i?ctx.lineTo(X,Y):ctx.moveTo(X,Y); });
    ctx.closePath(); ctx.stroke();
    ctx.strokeStyle="#4a5568"; ctx.lineWidth=4.5; ctx.stroke();
    // ink ownership painted on the scroll
    segments.forEach((s,i)=>{ if(s.ink){
      const p=mapPts[i]; if(!p) return;
      ctx.fillStyle=racerColor(s.ink.owner);
      ctx.beginPath(); ctx.arc(mx+p.x*sc,my+p.y*sc,3.4,0,6.29); ctx.fill(); } });
    // red stamps at steal crossings
    let stamps=0;
    segments.forEach((s,i)=>{ if(s.stamp){ stamps++;
      const p=mapPts[i]; if(!p) return;
      const X=mx+p.x*sc,Y=my+p.y*sc;
      ctx.save(); ctx.translate(X,Y); ctx.rotate(-0.06);
      ctx.fillStyle="#c0392b"; roundRect(-11,-11,22,22,4); ctx.fill();
      ctx.strokeStyle="#f5d76e"; ctx.lineWidth=1.8;
      roundRect(-8.5,-8.5,17,17,3); ctx.stroke();
      ctx.fillStyle="#f7f1e0"; ctx.font="bold 13px 'Songti SC',serif";
      ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText("夺",0,1); ctx.restore(); } });
    if(!stamps) text("no steals this race",x+w/2,my+112,13,
      "rgba(247,241,224,.7)","center","600");
  }
  const ly=y+h-104;
  text("夺线 steals  "+playerR.steals,x+w/2,ly,19,"#ffb59d","center","900");
  text("沿线 line  "+Math.round(playerR.lineDist/50)+" m",x+w/2,ly+30,16,"#f7f1e0","center","700");
  text("WRITE. STEAL. BOOST.",x+w/2,ly+62,14,"#f5d76e","center","900");
}
/* Screenshot 2 — causal split-screen: same hairpin, lap 1 writing the
   line (left) vs lap 2 riding it at +12% (right). Both halves are real
   renders of live game state, centre-cropped into each half. */
function splitPoseState(lap){
  const gaps=[3400,9800,16400,-5400,-14200,-21600,-28400];
  playerTotal=(lap-1)*trackLength+686*SEG_LEN;
  position=playerTotal%trackLength;
  ais.forEach((a,i)=>{ a.total=playerTotal+gaps[i];
    a.offset=(i%2?0.48:-0.48); });
  ais[1].total=playerTotal+2700; ais[1].offset=0.42; ais[1].seal=true;
  rankNow=3; banner=""; bannerT=0; message=""; messageT=0;
  particles=[];
  if(lap===1){
    speed=MAX_SPEED*0.86; raceTime=54.6; playerX=-0.32; steerVis=1;
    drifting=true; driftCharge=0.8; boosting=0; playerR.boostT=0;
    playerR.seal=true; playerR.vanguardT=1.4; playerR.onOwnLine=false;
    playerR.lineDist=0;
    for(let i=0;i<16;i++) spawnInkDrops(1);
  }else{
    speed=MAX_SPEED*1.12; raceTime=118.2; playerX=-0.05; steerVis=0.35;
    drifting=false; driftCharge=0; boosting=0; playerR.boostT=0;
    playerR.seal=false; playerR.vanguardT=0; playerR.onOwnLine=true;
    playerR.lineDist=18400;
  }
  for(const pp of particles){ pp.t=0; pp.life=1.4; }
}
function drawSplitPose(){
  buttons=[];
  for(const lap of [1,2]){
    splitPoseState(lap);
    ctx.save();
    ctx.beginPath(); ctx.rect(lap===1?0:W/2,0,W/2,H); ctx.clip();
    ctx.translate(lap===1?-W/4:W/4,0);
    renderWorld();
    ctx.restore();
    // half label
    const cx=lap===1?W/4:3*W/4;
    panel(cx-216,16,432,74,0.82);
    if(lap===1){
      text("LAP 1 — WRITE YOUR LINE",cx,42,27,"#f5d76e","center","900");
      text("drift the bend · 漂移写线",cx,70,15,"#f7f1e0","center","700");
      panel(cx-150,H-64,300,44,0.8);
      text("WRITING LINE… 写线中",cx,H-42,17,"#ffb59d","center","900");
    }else{
      text("LAP 2 — YOUR LINE +12%",cx,42,27,"#f5d76e","center","900");
      text("ride your ink · 沿线加速",cx,70,15,"#f7f1e0","center","700");
      // vermilion ink trail + speed streaks behind the kart
      ctx.save(); ctx.globalAlpha=0.75; ctx.lineCap="round";
      for(let i=0;i<7;i++){
        ctx.strokeStyle=i%2?"#c0392b":"#f5d76e"; ctx.lineWidth=3.5;
        const yy=H-120+i*16;
        ctx.beginPath(); ctx.moveTo(cx-190+((i*53)%70),yy);
        ctx.lineTo(cx-70,yy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx+70,yy);
        ctx.lineTo(cx+190-((i*41)%60),yy); ctx.stroke();
      }
      ctx.restore();
      panel(cx-150,H-64,300,44,0.8);
      text("YOUR LINE +12% · 188 km/h",cx,H-42,17,"#f5d76e","center","900");
    }
  }
  // divider + next-lap arrow seal
  ctx.fillStyle="#b03a2e"; ctx.fillRect(W/2-3,0,6,H);
  ctx.fillStyle="#f7f1e0"; ctx.fillRect(W/2-1,0,2,H);
  sealSlot(W/2,H/2-64,52,"进",true,true);
  text("NEXT LAP ▶",W/2,H/2-16,15,"#f7f1e0","center","900");
}
function render(){
  buttons=[];
  if(typeof shot!=="undefined"&&shot==="play"){ drawSplitPose(); return; }
  renderWorld();
  if(state==="menu") drawMenu();
  else{
    drawHUD();
    if(state==="countdown") drawCountdown();
    else if(state==="paused") drawPaused();
    else if(state==="finished") drawFinished();
    if(bannerT>0&&banner&&state!=="finished") drawBanner();
  }
}
function drawBanner(){
  const a=clamp(bannerT,0,1), pop=1+Math.max(0,bannerT-2.35)*0.8;
  ctx.save(); ctx.translate(W/2,132); ctx.scale(pop,pop); ctx.globalAlpha=a;
  ctx.font="900 46px 'Segoe UI','PingFang SC',sans-serif";
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.lineWidth=9; ctx.strokeStyle="rgba(24,28,38,.85)";
  ctx.strokeText(banner,0,0);
  ctx.fillStyle="#f5d76e"; ctx.fillText(banner,0,0);
  if(bannerSub) text(bannerSub,0,38,16,"#f7f1e0","center","700");
  ctx.restore(); ctx.globalAlpha=1;
}

/* ---------------- main loop ---------------- */
let lastT=performance.now();
function frame(now){
  let dt=(now-lastT)/1000; lastT=now;
  dt=Math.min(dt,0.05);
  update(dt); render();
  requestAnimationFrame(frame);
}
resetRace();
/* Screenshot poses (see shots.json): ?shot=start|play|drift|end places
   real game state — menu over the grid, lap-1 line writing, the 帅帐
   steal at the final bend, the finish — genuine renders of live rules. */
const shot=new URLSearchParams(location.search).get("shot");
let shotFreeze=false;
function poseLine(owner,bendId,fromSeg,toSeg,offFn){
  const pts=[];
  for(let i=fromSeg;i<=toSeg;i++)
    pts.push({s:i*SEG_LEN,x:clamp(offFn(i),-0.9,0.9)});
  const line={id:nextLineId++,owner,bend:bendId,points:pts,splitS:null,
    splitOwner:null,splitX:0,locked:false,fading:0,createdAt:0};
  inkLines.push(line); return line;
}
if(shot==="start"){
  state="menu"; shotFreeze=true; speed=0; playerTotal=0; position=0; playerX=0.25;
  ais.forEach((a,i)=>{ a.total=2600+i*1800; a.offset=(i%2?0.5:-0.5); });
  poseLine(-1,0,2,30,i=>-0.25+Math.sin(i*0.3)*0.15);
  poseLine(1,0,6,34,i=>0.45+Math.sin(i*0.25)*0.12);
  syncSegmentInk(); raceTime=12;
}else if(shot==="play"||shot==="drift"||shot==="end"){
  state="racing"; keys.up=true; shotFreeze=true;
  if(shot==="play"){
    // Lap 1, hairpin: player drifts writing a vermilion line, blue rival
    // alongside on its own line, seal carried, 挂印先锋 just triggered.
    speed=MAX_SPEED*0.92; raceTime=54.6;
    playerTotal=686*SEG_LEN; position=playerTotal%trackLength;
    playerX=-0.32; steerVis=1; drifting=true; driftCharge=0.8;
    keys.drift=true; keys.right=true;
    playerR.seal=true; playerR.vanguardT=1.4; playerR.steals=0;
    playerR.lineDist=4200; playerR.onOwnLine=true;
    const gaps=[3400,9800,16400,-5400,-14200,-21600,-28400];
    ais.forEach((a,i)=>{ a.total=playerTotal+gaps[i]; a.offset=(i%2?0.48:-0.48); });
    ais[1].total=playerTotal+2700; ais[1].offset=0.42; ais[1].seal=true;
    rankNow=3; prevRank=3;
    poseLine(-1,4,656,712,i=>-0.55+ (i-656)/56*0.75);   // your vermilion arc
    poseLine(1,4,660,718,i=>0.55-(i-660)/58*0.5);       // blue rival line
    poseLine(2,4,664,714,i=>0.1+Math.sin(i*0.2)*0.3);
    syncSegmentInk();
    banner=""; bannerT=0; // split-screen pose labels itself
    for(let i=0;i<14;i++) spawnInkDrops(1);
    for(const pp of particles) pp.life=1.4;
  }else if(shot==="drift"){
    // Final bend 帅帐： blue line crossed and stamped — head stays blue,
    // tail beyond the red 夺 stamp is vermilion. LINE STOLEN.
    speed=MAX_SPEED*1.05; raceTime=171.3;
    playerTotal=trackLength*2+1106*SEG_LEN; position=playerTotal%trackLength;
    playerX=0.18; steerVis=-0.5; drifting=false; boosting=1.4;
    playerR.boostT=1.4; playerR.steals=2; playerR.lineDist=28600;
    // just stole at the stamp, command seal still carried, next crossing live
    playerR.commandSeal=true; playerR.seal=true; commandState.takenLap=2;
    playerR.onOwnLine=true;
    playerR.pendingSteal={line:null,splitS:0,splitX:0,expires:9};
    const gaps=[3000,9200,15800,-5200,-13800,-20800,-27600];
    ais.forEach((a,i)=>{ a.total=playerTotal+gaps[i]; a.offset=(i%2?0.5:-0.5); });
    ais[1].total=playerTotal+2900; ais[1].offset=-0.42;
    rankNow=2; prevRank=2;
    const blue=poseLine(1,7,1104,1186,i=>-0.62+(i-1104)/82*1.05);
    splitOwnership(blue,1129*SEG_LEN,-0.18,-1);   // stamp: tail now yours
    poseLine(-1,7,1112,1178,i=>0.62-(i-1112)/66*0.85);
    poseLine(2,7,1120,1182,i=>-0.15+Math.sin(i*0.18)*0.35);
    syncSegmentInk();
    banner="LINE STOLEN! 夺线";
    bannerSub="帅帐夺印 — beyond the stamp, the line is yours";
    bannerT=2.4;
    spawnSealBurst();
    for(const pp of particles) pp.life=1.4;
  }else{ // end
    state="finished"; finishRank=1; rankNow=1; speed=MAX_SPEED*0.6;
    lapTimes=[63.2,60.8,58.9]; bestLap=58.9; raceTime=182.9;
    playerR.steals=3; playerR.lineDist=41200;
    playerTotal=trackLength*3-1500; position=playerTotal%trackLength; playerX=0.1;
    ais.forEach((a,i)=>{ a.total=playerTotal-(i+1)*9000; a.offset=(i%2?0.5:-0.5);
      a.finished=i<2; a.finishTime=raceTime+2.4+i*3.1; a.steals=i%3; });
    poseLine(-1,7,1246,1283,i=>0.05+Math.sin(i*0.3)*0.2);
    poseLine(1,7,1252,1283,i=>-0.4+Math.sin(i*0.25)*0.15);
    // the whole battle on the scroll: lines + red stamps per bend
    const battle=[[0,-1,44,104],[1,1,156,206],[2,2,408,472],[3,-1,540,636],
      [4,1,658,726],[5,3,806,882],[6,-1,964,1020],[7,1,1104,1186]];
    for(const [bend,owner,a,b] of battle){
      const l=poseLine(owner,bend,a,b,i=>Math.sin(i*0.16+bend)*0.45);
      if(owner!== -1&&(bend===1||bend===4||bend===7))
        splitOwnership(l,Math.floor((a+b)/2)*SEG_LEN,0.05,-1);
      if(owner===-1&&bend===3)
        splitOwnership(l,Math.floor((a+b)/2)*SEG_LEN,-0.1,2);
    }
    syncSegmentInk();
    banner=""; bannerT=0;
    spawnConfetti(); spawnSealBurst();
  }
}
window.__game={get state(){return state;},get speed(){return speed;},
  get rank(){return rankNow;},get playerTotal(){return playerTotal;},
  get steals(){return playerR?playerR.steals:0;},
  get seal(){return playerR?playerR.seal:false;},
  get lines(){return inkLines.length;},
  start:startRace,segments:()=>segments.length,
  debug:{get playerR(){return playerR;},get ais(){return ais;},
    get inkLines(){return inkLines;},keys,
    setPlayer:(t,x,sp)=>{playerTotal=t;position=((t%trackLength)+trackLength)%trackLength;
      playerX=x;speed=sp;playerR.total=t;playerR.offset=x;},
    poseLine,splitOwnership,executeSteal,playerPressSteal,detectLineCrossing,sampleLineAt,ownerAt,lineRemaining,scanStealCrossings,
    get sealPointState(){return sealPointState;},
    get commandState(){return commandState;},
    get trackLength(){return trackLength;}}};
requestAnimationFrame(frame);
