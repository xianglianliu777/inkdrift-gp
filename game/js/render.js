/* render.js — scroll-renderer: rice-paper sky, layered ink mountains,
   mist, the paper road with owner-coloured ink racing lines, seal stamps
   at steal crossings, campaign-node landmarks （帅帐/烽火台/断墨桥）,
   scenery and karts. Line colour + white tick pattern = ownership. */
function project(p,camX,camY,camZ){
  p.camera.x=(p.world.x||0)-camX; p.camera.y=(p.world.y||0)-camY; p.camera.z=(p.world.z||0)-camZ;
  p.screen.scale=CAM_DEPTH/Math.max(1,p.camera.z);
  p.screen.x=Math.round(W/2 + p.screen.scale*p.camera.x*W/2);
  p.screen.y=Math.round(H/2 - p.screen.scale*p.camera.y*H/2);
  p.screen.w=Math.round(p.screen.scale*ROAD_W*W/2);
}
function poly(x1,y1,x2,y2,x3,y3,x4,y4,color){
  ctx.fillStyle=color; ctx.beginPath();
  ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.lineTo(x4,y4);
  ctx.closePath(); ctx.fill();
}
function inkColor(ink){
  return racerColor(ink.owner);
}
function renderSegment(seg){
  const p1=seg.p1.screen,p2=seg.p2.screen, alt=seg.color;
  // paper ground: warm rice-paper with a faint wash banding
  ctx.fillStyle=alt?"#e9dfc8":"#e2d5ba"; ctx.fillRect(0,p2.y,W,p1.y-p2.y);
  // ink-wash rumble edges: alternating ink / vermilion strokes
  const r1=p1.w*0.13, r2=p2.w*0.13;
  const edge=alt?"#f7f1e0":"#b03a2e";
  poly(p1.x-p1.w-r1,p1.y,p1.x-p1.w,p1.y,p2.x-p2.w,p2.y,p2.x-p2.w-r2,p2.y,edge);
  poly(p1.x+p1.w+r1,p1.y,p1.x+p1.w,p1.y,p2.x+p2.w,p2.y,p2.x+p2.w+r2,p2.y,edge);
  // the paper road itself, slightly grey like a washed silk strip
  poly(p1.x-p1.w,p1.y,p1.x+p1.w,p1.y,p2.x+p2.w,p2.y,p2.x-p2.w,p2.y,alt?"#d8d2c2":"#cfc8b4");
  /* Wet Ink Bridge: glossy wet-ink road, no line bonus here */
  if(seg.index>=BROKEN_BRIDGE.from&&seg.index<=BROKEN_BRIDGE.to){
    poly(p1.x-p1.w,p1.y,p1.x+p1.w,p1.y,p2.x+p2.w,p2.y,p2.x-p2.w,p2.y,
      alt?"rgba(34,44,58,.72)":"rgba(26,34,46,.78)");
    if(p1.y-p2.y>3){
      ctx.strokeStyle="rgba(255,255,255,.28)"; ctx.lineWidth=Math.max(1,p1.w*0.02);
      ctx.beginPath(); ctx.moveTo(p1.x-p1.w*0.4,p1.y);
      ctx.lineTo(p2.x-p2.w*0.4,p2.y); ctx.stroke();
    }
  }
  /* Marked-bend guide: faint vermilion edge glow where drifting writes */
  if(bendAtSegment(seg.index)&&p1.y-p2.y>2){
    ctx.fillStyle="rgba(176,58,46,.35)";
    ctx.fillRect(p1.x-p1.w,p1.y-2,p1.w*0.05,3);
    ctx.fillRect(p1.x+p1.w*0.95,p1.y-2,p1.w*0.05,3);
  }
  /* Perspective ruler: vermilion edge ticks every segment, long tick
     every RUMBLE — speed and distance read at thumbnail size. */
  if(p1.y-p2.y>2){
    const long=seg.index%RUMBLE===0, tl=p1.w*(long?0.10:0.05);
    ctx.fillStyle=long?"rgba(176,58,46,.85)":"rgba(176,58,46,.45)";
    ctx.fillRect(p1.x-p1.w-tl,p1.y-1.5,tl,3);
    ctx.fillRect(p1.x+p1.w,p1.y-1.5,tl,3);
  }
  // dry-brush texture streaks (deterministic per segment)
  if(p1.y-p2.y>3){
    ctx.strokeStyle="rgba(90,90,96,.16)"; ctx.lineWidth=Math.max(1,p1.w*0.012);
    for(let k=0;k<3;k++){
      const fx=((seg.index*29+k*47)%89)/89-0.5;
      ctx.beginPath();
      ctx.moveTo(p1.x+fx*1.7*p1.w,p1.y);
      ctx.lineTo(p2.x+fx*1.7*p2.w,p2.y); ctx.stroke();
    }
  }
  if(seg.index===0){ // start line: ink checkerboard
    const n=10;
    for(let i=0;i<n;i++){
      const xa=lerp(p1.x-p1.w,p1.x+p1.w,i/n), xb=lerp(p1.x-p1.w,p1.x+p1.w,(i+1)/n);
      const xc=lerp(p2.x-p2.w,p2.x+p2.w,i/n), xd=lerp(p2.x-p2.w,p2.x+p2.w,(i+1)/n);
      poly(xa,p1.y,xb,p1.y,xd,p2.y,xc,p2.y,(i%2)?"#22242c":"#f7f1e0");
    }
  }else if(alt){ // lane dashes in faded ink
    const lw1=p1.w*0.016, lw2=p2.w*0.016;
    for(let l=1;l<LANES;l++){
      const lx1=p1.x-p1.w+2*p1.w*l/LANES, lx2=p2.x-p2.w+2*p2.w*l/LANES;
      poly(lx1-lw1,p1.y,lx1+lw1,p1.y,lx2+lw2,p2.y,lx2-lw2,p2.y,"rgba(60,64,74,.5)");
    }
  }
  /* THE INK LINE — owner-coloured ribbon with white ownership ticks;
     locked (stolen) lines get a gold centre stripe. */
  if(seg.ink){
    const ink=seg.ink, hw1=p1.w*0.21, hw2=p2.w*0.21;
    const cx1=p1.x+ink.off*p1.w, cx2=p2.x+ink.off*p2.w;
    ctx.globalAlpha=ink.fading?Math.max(0.15,ink.fading)*0.9:0.94;
    poly(cx1-hw1,p1.y,cx1+hw1,p1.y,cx2+hw2,p2.y,cx2-hw2,p2.y,inkColor(ink));
    ctx.globalAlpha=1;
    if(p1.y-p2.y>3){
      // white tick pattern, phase by owner so lines differ beyond colour
      const phase=(ink.owner+1)*2;
      if((seg.index+phase)%4===0){
        ctx.strokeStyle="rgba(247,241,224,.85)";
        ctx.lineWidth=Math.max(1.2,p1.w*0.028);
        ctx.beginPath(); ctx.moveTo(cx1-hw1*0.7,p1.y);
        ctx.lineTo(cx1+hw1*0.7,p1.y); ctx.stroke();
      }
      if(ink.locked){
        ctx.strokeStyle="rgba(245,215,110,.95)";
        ctx.lineWidth=Math.max(1.2,p1.w*0.03);
        ctx.beginPath(); ctx.moveTo(cx1,p1.y); ctx.lineTo(cx2,p2.y); ctx.stroke();
      }
      // owner number on the line, readable up close
      if(p1.w>150&&p1.w<420&&seg.index%11===0){
        ctx.fillStyle="rgba(247,241,224,.95)";
        ctx.font=`900 ${Math.min(22,Math.floor(p1.w*0.07))}px 'Segoe UI',sans-serif`;
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText(ink.owner===-1?"YOU":String(AI_DEFS[ink.owner].num),
          cx1,(p1.y+p2.y)/2);
      }
    }
  }
  /* Seal stamp anchored at a steal crossing — red-gold 夺 with ink burst */
  if(seg.stamp&&p1.w>26){
    const cx=p1.x+seg.stamp.off*p1.w, sz=clamp(p1.w*0.58,14,118);
    ctx.save(); ctx.translate(cx,p1.y-sz*0.18);
    // ink-burst splatter + gold shock ring around the stamp
    ctx.strokeStyle="rgba(245,215,110,.9)"; ctx.lineWidth=Math.max(1.5,sz*0.05);
    ctx.beginPath(); ctx.arc(0,0,sz*0.78,0,6.29); ctx.stroke();
    for(let i=0;i<14;i++){ const a=i/14*6.283, r=sz*(0.72+((i*37)%10)/38);
      ctx.fillStyle=i%3?"rgba(192,57,43,.85)":"rgba(34,36,44,.8)";
      ctx.beginPath(); ctx.arc(Math.cos(a)*r,Math.sin(a)*r*0.72,
        Math.max(1.2,sz*0.045),0,6.29); ctx.fill(); }
    ctx.rotate(-0.05);
    ctx.shadowColor="rgba(255,120,80,.85)"; ctx.shadowBlur=sz*0.22;
    ctx.fillStyle="#c0392b"; roundRect(-sz/2,-sz/2,sz,sz,sz*0.14); ctx.fill();
    ctx.shadowBlur=0;
    ctx.strokeStyle="#f5d76e"; ctx.lineWidth=Math.max(1.6,sz*0.07);
    roundRect(-sz*0.42,-sz*0.42,sz*0.84,sz*0.84,sz*0.08); ctx.stroke();
    ctx.strokeStyle="#f7f1e0"; ctx.lineWidth=Math.max(1.2,sz*0.04);
    roundRect(-sz*0.34,-sz*0.34,sz*0.68,sz*0.68,sz*0.06); ctx.stroke();
    ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(sz*0.58)}px 'Songti SC','SimSun',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("夺",0,1);
    ctx.restore();
  }
  if(seg.fog>0){ ctx.fillStyle=`rgba(243,234,214,${seg.fog*0.55})`;
    ctx.fillRect(0,p2.y,W,p1.y-p2.y); }
}

/* ---------------- sky: paper, vermilion sun, ink mountains, mist -------- */
function drawSky(){
  const g=ctx.createLinearGradient(0,0,0,H*0.66);
  g.addColorStop(0,"#f3ead6"); g.addColorStop(0.55,"#f0dfC0".toLowerCase());
  g.addColorStop(0.85,"#ecc9a3"); g.addColorStop(1,"#e8b98d");
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // paper fibre speckle
  ctx.fillStyle="rgba(160,130,90,.10)";
  for(let i=0;i<70;i++){ const x=(i*137)%W,y=(i*89)%Math.floor(H*0.6);
    ctx.fillRect(x,y,2,1); }
  // vermilion sun disc, like a seal stamped on the scroll
  const sunX=W*0.76-((skyOff*20)%(W*1.3)), sunY=H*0.21;
  ctx.fillStyle="rgba(192,57,43,.16)";
  ctx.beginPath(); ctx.arc(sunX,sunY,74,0,6.29); ctx.fill();
  ctx.fillStyle="#c0392b";
  ctx.beginPath(); ctx.arc(sunX,sunY,46,0,6.29); ctx.fill();
  ctx.fillStyle="rgba(247,241,224,.85)";
  ctx.font="bold 30px 'Songti SC','SimSun',serif"; ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText("墨",sunX,sunY+2);
  // distant birds, three brush strokes each
  ctx.strokeStyle="rgba(44,52,64,.75)"; ctx.lineWidth=2; ctx.lineCap="round";
  for(let i=0;i<5;i++){
    const bx=((i*263-skyOff*30)%(W+200)+(W+200))%(W+200)-100, by=54+(i*37)%86;
    const flap=Math.sin(raceTime*6+i)*3;
    ctx.beginPath();
    ctx.moveTo(bx-11,by+flap); ctx.quadraticCurveTo(bx-4,by-4,bx,by);
    ctx.quadraticCurveTo(bx+4,by-4,bx+11,by+flap); ctx.stroke();
  }
  drawInkMountains(H*0.54,"rgba(96,110,128,.45)",hillOff*7,86,0.5);
  mistBand(H*0.50);
  drawInkMountains(H*0.58,"rgba(62,78,92,.62)",hillOff*15,64,0.9);
  mistBand(H*0.56);
  drawInkMountains(H*0.62,"rgba(38,52,64,.85)",hillOff*26,44,1.5);
}
function mistBand(y){
  const g=ctx.createLinearGradient(0,y-16,0,y+20);
  g.addColorStop(0,"rgba(247,241,224,0)"); g.addColorStop(0.5,"rgba(247,241,224,.55)");
  g.addColorStop(1,"rgba(247,241,224,0)");
  ctx.fillStyle=g; ctx.fillRect(0,y-16,W,36);
}
function drawInkMountains(base,color,off,amp,seedMul){
  ctx.fillStyle=color; ctx.beginPath(); ctx.moveTo(0,base);
  const pts=[];
  for(let x=0;x<=W;x+=14){
    const t=(x+off)*0.008*seedMul;
    const y=base-Math.abs(Math.sin(t)*amp+Math.sin(t*2.7)*amp*0.4+Math.sin(t*6.1)*amp*0.12)-6;
    pts.push([x,y]); ctx.lineTo(x,y);
  }
  ctx.lineTo(W,base); ctx.closePath(); ctx.fill();
  // dry-brush ridge strokes
  ctx.strokeStyle="rgba(247,241,224,.28)"; ctx.lineWidth=1.4;
  ctx.beginPath();
  pts.forEach(([x,y],i)=>{ if(i%3===0){ ctx.moveTo(x,y+3); ctx.lineTo(x+9,y+13); } });
  ctx.stroke();
}

/* ---------------- roadside scenery (all vector, ink style) -------------- */
function shadow(x,y,w){ ctx.fillStyle="rgba(60,50,30,.25)";
  ctx.beginPath(); ctx.ellipse(x,y,w*0.5,w*0.09,0,0,6.29); ctx.fill(); }
function drawPine(x,y,scale,s){
  const h=scale*1500*s*(H/2), w=h*0.56; if(h<3||y>H+80) return;
  shadow(x,y,w*0.7);
  ctx.strokeStyle="#4a3728"; ctx.lineWidth=Math.max(1,w*0.07); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+w*0.08,y-h*0.4,x-w*0.05,y-h*0.62); ctx.stroke();
  ctx.fillStyle="rgba(38,64,52,.92)";
  for(const [fx,fy,fr] of [[-0.3,0.66,0.34],[0.28,0.78,0.3],[0,0.94,0.36],[-0.12,0.8,0.3]]){
    ctx.beginPath(); ctx.ellipse(x+fx*w,y-fy*h,fr*w,fr*w*0.42,-0.15,0,6.29); ctx.fill();
  }
  ctx.fillStyle="rgba(247,241,224,.18)";
  ctx.beginPath(); ctx.ellipse(x,y-h*0.97,w*0.2,w*0.07,-0.15,0,6.29); ctx.fill();
}
function drawWillow(x,y,scale,s){
  const h=scale*1350*s*(H/2), w=h*0.62; if(h<3||y>H+80) return;
  shadow(x,y,w*0.7);
  ctx.strokeStyle="#5a4632"; ctx.lineWidth=Math.max(1,w*0.09); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+w*0.1,y-h*0.45,x,y-h*0.7); ctx.stroke();
  ctx.strokeStyle="rgba(84,122,74,.85)"; ctx.lineWidth=Math.max(1,w*0.035);
  for(let i=-4;i<=4;i++){
    ctx.beginPath(); ctx.moveTo(x+i*w*0.05,y-h*0.72);
    ctx.quadraticCurveTo(x+i*w*0.16,y-h*0.5,x+i*w*0.13,y-h*0.24-Math.abs(i)*h*0.012);
    ctx.stroke();
  }
  ctx.fillStyle="rgba(96,138,82,.5)";
  ctx.beginPath(); ctx.ellipse(x,y-h*0.76,w*0.42,w*0.2,0,0,6.29); ctx.fill();
}
function drawBamboo(x,y,scale,s){
  const h=scale*1250*s*(H/2); if(h<3||y>H+80) return;
  for(let i=-2;i<=2;i++){
    const bx=x+i*h*0.055, bh=h*(0.82+((i+2)%3)*0.1);
    ctx.strokeStyle=i%2?"#3f6b4f":"#527a58"; ctx.lineWidth=Math.max(1,h*0.022);
    ctx.beginPath(); ctx.moveTo(bx,y); ctx.lineTo(bx+i*h*0.02,y-bh); ctx.stroke();
    ctx.strokeStyle="rgba(38,64,52,.8)"; ctx.lineWidth=Math.max(1,h*0.012);
    for(let k=1;k<5;k++){ const yy=y-bh*k/5;
      ctx.beginPath(); ctx.moveTo(bx-h*0.02,yy); ctx.lineTo(bx+h*0.02,yy); ctx.stroke(); }
    ctx.fillStyle="rgba(63,107,79,.85)";
    for(let k=0;k<3;k++){ const yy=y-bh*(0.72+k*0.12);
      ctx.beginPath(); ctx.ellipse(bx+(k%2?1:-1)*h*0.06,yy,h*0.055,h*0.016,(k%2?0.6:-0.6),0,6.29); ctx.fill(); }
  }
}
function drawRock(x,y,scale,s){
  const w=scale*700*s*(W/2), h=w*0.6; if(w<3) return;
  shadow(x,y,w);
  ctx.fillStyle="#7d8791"; ctx.beginPath();
  ctx.moveTo(x-w/2,y); ctx.lineTo(x-w*0.3,y-h); ctx.lineTo(x+w*0.12,y-h*0.88);
  ctx.lineTo(x+w/2,y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle="rgba(38,52,64,.55)"; ctx.lineWidth=Math.max(1,w*0.02);
  ctx.beginPath(); ctx.moveTo(x-w*0.3,y-h); ctx.lineTo(x-w*0.05,y-h*0.3);
  ctx.lineTo(x+w*0.12,y-h*0.88); ctx.stroke();
  ctx.fillStyle="rgba(247,241,224,.35)"; ctx.beginPath();
  ctx.moveTo(x-w*0.3,y-h); ctx.lineTo(x+w*0.12,y-h*0.88); ctx.lineTo(x-w*0.05,y-h*0.3);
  ctx.closePath(); ctx.fill();
}
function drawHouse(x,y,scale,s,c){
  const w=scale*1050*s*(W/2), h=w*0.62; if(w<4) return;
  shadow(x,y,w*1.1);
  ctx.fillStyle=c; ctx.fillRect(x-w/2,y-h*0.62,w,h*0.62);
  ctx.fillStyle="#3c4653"; ctx.beginPath();           // tiled hip roof, upturned eaves
  ctx.moveTo(x-w*0.66,y-h*0.6); ctx.quadraticCurveTo(x,y-h*1.12,x+w*0.66,y-h*0.6);
  ctx.quadraticCurveTo(x,y-h*0.78,x-w*0.66,y-h*0.6); ctx.fill();
  ctx.fillStyle="#2c3540"; ctx.fillRect(x-w*0.1,y-h*0.42,w*0.2,h*0.42);
  ctx.fillStyle="rgba(255,196,86,.9)";
  ctx.fillRect(x-w*0.36,y-h*0.46,w*0.15,h*0.2); ctx.fillRect(x+w*0.21,y-h*0.46,w*0.15,h*0.2);
}
function drawInkstone(x,y,scale){
  const w=scale*330*(W/2), h=w*0.42; if(w<3) return;
  shadow(x,y,w);
  ctx.fillStyle="#2b2f38"; roundRect(x-w/2,y-h,w,h,w*0.14); ctx.fill();
  ctx.fillStyle="rgba(247,241,224,.75)";
  ctx.font=`bold ${Math.max(6,Math.floor(h*0.55))}px 'Songti SC',serif`;
  ctx.textAlign="center"; ctx.textBaseline="middle";
  if(w>26) ctx.fillText("墨",x,y-h/2);
}
function drawLantern(x,y,scale){
  const h=scale*950*(H/2); if(h<4) return;
  ctx.strokeStyle="#4a3728"; ctx.lineWidth=Math.max(1,h*0.035);
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-h); ctx.lineTo(x+h*0.22,y-h); ctx.stroke();
  const lx=x+h*0.22, ly=y-h*0.82, r=h*0.13;
  const g=ctx.createRadialGradient(lx,ly,1,lx,ly,r*2.1);
  g.addColorStop(0,"rgba(255,170,80,.55)"); g.addColorStop(1,"rgba(255,140,60,0)");
  ctx.fillStyle=g; ctx.beginPath(); ctx.arc(lx,ly,r*2.1,0,6.29); ctx.fill();
  ctx.fillStyle="#c0392b"; ctx.beginPath(); ctx.ellipse(lx,ly,r,r*1.18,0,0,6.29); ctx.fill();
  ctx.strokeStyle="rgba(120,30,20,.8)"; ctx.lineWidth=1;
  for(const f of [-0.55,0,0.55]){ ctx.beginPath();
    ctx.ellipse(lx,ly,Math.abs(f)*r+0.5,r*1.18,0,0,6.29); ctx.stroke(); }
  ctx.fillStyle="#f5d76e"; ctx.fillRect(lx-1,ly+r*1.18,2,r*0.7);
}
function drawBanner(x,y,scale,txt){
  const h=scale*1150*(H/2), w=h*0.3; if(h<4) return;
  ctx.strokeStyle="#4a3728"; ctx.lineWidth=Math.max(1,h*0.03);
  ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x,y-h); ctx.stroke();
  const wave=Math.sin(raceTime*3+x*0.05)*w*0.08;
  ctx.fillStyle="#b03a2e"; ctx.beginPath();
  ctx.moveTo(x,y-h); ctx.lineTo(x+w+wave,y-h*0.97);
  ctx.lineTo(x+w-wave,y-h*0.55); ctx.lineTo(x,y-h*0.52); ctx.closePath(); ctx.fill();
  if(w>16){ ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(w*0.62)}px 'Songti SC','SimSun',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(txt,x+w/2,y-h*0.76); }
}
function drawDistanceMarker(x,y,scale,num){
  const h=scale*820*(H/2), w=h*0.34; if(h<4) return;
  shadow(x,y,w*1.4);
  ctx.fillStyle="#b03a2e";                               // vermilion post 朱砂桩
  roundRect(x-w/2,y-h,w,h,w*0.18); ctx.fill();
  ctx.fillStyle="#f7f1e0"; ctx.fillRect(x-w/2,y-h,w,h*0.30);
  ctx.fillStyle="#22242c"; ctx.fillRect(x-w/2,y-h*0.62,w,h*0.09);
  if(w>13){ ctx.fillStyle="#b03a2e";
    ctx.font=`900 ${Math.floor(w*0.72)}px 'Segoe UI',sans-serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(String(num),x,y-h*0.85); }
}
function drawSign(x,y,scale,txt){
  const h=scale*900*(H/2), w=h*1.9; if(h<4) return;
  ctx.fillStyle="#5a4632"; ctx.fillRect(x-2,y-h*0.55,4,h*0.55);
  ctx.fillStyle="#f7f1e0"; roundRect(x-w/2,y-h,w,h*0.52,Math.max(2,h*0.05)); ctx.fill();
  ctx.strokeStyle="#2c3540"; ctx.lineWidth=Math.max(1,h*0.035);
  roundRect(x-w/2+2,y-h+2,w-4,h*0.52-4,Math.max(2,h*0.04)); ctx.stroke();
  if(w>40){ ctx.fillStyle="#2c3540";
    ctx.font=`bold ${Math.floor(h*0.26)}px 'Songti SC','PingFang SC',sans-serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(txt,x,y-h*0.74); }
}
function drawPagoda(x,y,scale,s){
  const h=scale*2600*s*(H/2), w=h*0.42; if(h<6) return;
  shadow(x,y,w*1.2);
  const tiers=5;
  for(let i=0;i<tiers;i++){
    const tw=w*(1-i*0.14), ty=y-h*(i/tiers), th=h/tiers;
    ctx.fillStyle=i%2?"#e8dcc3":"#f0e4cb";
    ctx.fillRect(x-tw*0.32,ty-th*0.78,tw*0.64,th*0.78);
    ctx.fillStyle="#37424e"; ctx.beginPath();
    ctx.moveTo(x-tw/2,ty-th*0.72);
    ctx.quadraticCurveTo(x,ty-th*1.25,x+tw/2,ty-th*0.72);
    ctx.quadraticCurveTo(x,ty-th*0.92,x-tw/2,ty-th*0.72); ctx.fill();
    ctx.fillStyle="rgba(255,196,86,.95)";
    ctx.fillRect(x-tw*0.07,ty-th*0.58,tw*0.14,th*0.3);
  }
  ctx.strokeStyle="#b03a2e"; ctx.lineWidth=Math.max(1.5,h*0.012);
  ctx.beginPath(); ctx.moveTo(x,y-h); ctx.lineTo(x,y-h*1.09); ctx.stroke();
  ctx.fillStyle="#b03a2e"; ctx.beginPath(); ctx.arc(x,y-h*1.1,h*0.02,0,6.29); ctx.fill();
}
function drawPavilion(x,y,scale,s){
  const w=scale*1500*s*(W/2), h=w*0.78; if(w<6) return;
  shadow(x,y,w*1.15);
  ctx.fillStyle="#8d99a6"; ctx.beginPath();           // rocky plinth
  ctx.moveTo(x-w*0.55,y); ctx.lineTo(x-w*0.34,y-h*0.3); ctx.lineTo(x+w*0.34,y-h*0.3);
  ctx.lineTo(x+w*0.55,y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle="#7a2e22"; ctx.lineWidth=Math.max(1.5,w*0.045);
  for(const fx of [-0.3,-0.1,0.1,0.3]){
    ctx.beginPath(); ctx.moveTo(x+fx*w,y-h*0.3); ctx.lineTo(x+fx*w,y-h*0.72); ctx.stroke(); }
  ctx.fillStyle="#37424e"; ctx.beginPath();           // double-eaved roof
  ctx.moveTo(x-w*0.58,y-h*0.7); ctx.quadraticCurveTo(x,y-h*1.18,x+w*0.58,y-h*0.7);
  ctx.quadraticCurveTo(x,y-h*0.9,x-w*0.58,y-h*0.7); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x-w*0.34,y-h*0.94); ctx.quadraticCurveTo(x,y-h*1.3,x+w*0.34,y-h*0.94);
  ctx.quadraticCurveTo(x,y-h*1.08,x-w*0.34,y-h*0.94); ctx.fill();
  ctx.fillStyle="#c0392b"; ctx.fillRect(x-w*0.09,y-h*0.68,w*0.18,h*0.16);
}
function drawBridge(x,y,scale,s){
  const w=scale*2200*s*(W/2), h=w*0.34; if(w<8) return;
  ctx.strokeStyle="#6e7b88"; ctx.lineWidth=Math.max(2,h*0.16);
  ctx.beginPath(); ctx.arc(x,y+h*0.5,w*0.5,Math.PI*1.08,Math.PI*1.92); ctx.stroke();
  ctx.strokeStyle="rgba(62,78,92,.8)"; ctx.lineWidth=Math.max(1,h*0.05);
  for(let i=-4;i<=4;i++){ const bx=x+i*w*0.11, by=y-h*0.32+Math.abs(i)*h*0.045;
    ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(bx,by-h*0.16); ctx.stroke(); }
}
function drawGrandstand(x,y,scale,s){
  const w=scale*1900*s*(W/2), h=w*0.5; if(w<8) return;
  shadow(x,y,w*1.1);
  ctx.fillStyle="#d9c9a8"; ctx.fillRect(x-w/2,y-h*0.72,w,h*0.72);
  for(let r=0;r<4;r++) for(let c=0;c<14;c++){          // crowd dots
    ctx.fillStyle=["#c0392b","#2e5f8a","#d4ac0d","#148f77","#f7f1e0"][(r*14+c)%5];
    ctx.beginPath();
    ctx.arc(x-w/2+w*(c+0.5)/14,y-h*0.66+r*h*0.15,Math.max(1,w*0.016),0,6.29); ctx.fill();
  }
  ctx.fillStyle="#37424e"; ctx.beginPath();
  ctx.moveTo(x-w*0.58,y-h*0.72); ctx.quadraticCurveTo(x,y-h*1.12,x+w*0.58,y-h*0.72);
  ctx.quadraticCurveTo(x,y-h*0.9,x-w*0.58,y-h*0.72); ctx.fill();
  ctx.fillStyle="#b03a2e"; ctx.fillRect(x-w*0.3,y-h*0.86,w*0.6,h*0.13);
  if(w>70){ ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(h*0.1)}px 'Songti SC',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("墨 迹 大 奖 赛",x,y-h*0.795); }
}
function drawArch(seg){
  const p=seg.p1.screen, scale=p.scale;
  const w=scale*ROAD_W*W/2*2.5, h=scale*2400*(H/2);
  if(h<8||p.y>H+40) return;
  const x=p.x, y=p.y;
  ctx.fillStyle="#7a2e22";
  ctx.fillRect(x-w/2,y-h,w*0.045,h); ctx.fillRect(x+w/2-w*0.045,y-h,w*0.045,h);
  ctx.fillStyle="#37424e"; ctx.beginPath();
  ctx.moveTo(x-w*0.58,y-h*0.94); ctx.quadraticCurveTo(x,y-h*1.22,x+w*0.58,y-h*0.94);
  ctx.lineTo(x+w*0.58,y-h*0.86); ctx.quadraticCurveTo(x,y-h*1.1,x-w*0.58,y-h*0.86);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle="#b03a2e"; roundRect(x-w*0.3,y-h*0.88,w*0.6,h*0.17,4); ctx.fill();
  if(w>90){ ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(h*0.11)}px 'Songti SC','SimSun',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("墨 迹 卡 丁 · INKDRIFT GP",x,y-h*0.795); }
  for(const fx of [-0.38,0.38]) drawLantern(x+fx*w,y-h*0.62,scale*0.8);
}

/* 帅帐 command tent: canvas tent, 帅 banner, gold finial */
function drawCommandTent(x,y,scale){
  const w=scale*2100*(W/2), h=w*0.72; if(w<8) return;
  shadow(x,y,w*1.15);
  ctx.fillStyle="#e8dcc3"; ctx.beginPath();
  ctx.moveTo(x-w/2,y); ctx.lineTo(x,y-h); ctx.lineTo(x+w/2,y); ctx.closePath(); ctx.fill();
  ctx.fillStyle="rgba(122,46,34,.85)"; ctx.beginPath();
  ctx.moveTo(x-w*0.18,y); ctx.lineTo(x,y-h*0.62); ctx.lineTo(x+w*0.18,y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle="#7a2e22"; ctx.lineWidth=Math.max(1.5,w*0.02);
  ctx.beginPath(); ctx.moveTo(x-w/2,y); ctx.lineTo(x,y-h); ctx.lineTo(x+w/2,y); ctx.stroke();
  ctx.strokeStyle="#4a3728"; ctx.lineWidth=Math.max(1.5,w*0.025);
  ctx.beginPath(); ctx.moveTo(x,y-h); ctx.lineTo(x,y-h*1.42); ctx.stroke();
  const wave=Math.sin(raceTime*3.4)*w*0.03;
  ctx.fillStyle="#b03a2e"; ctx.beginPath();
  ctx.moveTo(x,y-h*1.42); ctx.lineTo(x+w*0.52+wave,y-h*1.34);
  ctx.lineTo(x+w*0.52-wave,y-h*1.02); ctx.lineTo(x,y-h*1.08);
  ctx.closePath(); ctx.fill();
  if(w>34){ ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(w*0.2)}px 'Songti SC','SimSun',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("帅",x+w*0.26,y-h*1.22); }
  ctx.fillStyle="#d4ac0d"; ctx.beginPath();
  ctx.arc(x,y-h*1.45,Math.max(2,w*0.035),0,6.29); ctx.fill();
}
/* 烽火台 beacon tower: stone tower, fire basket, lit when relay fires */
function drawBeaconTower(x,y,scale){
  const w=scale*1300*(W/2), h=w*1.25; if(w<7) return;
  shadow(x,y,w*1.1);
  ctx.fillStyle="#8d99a6"; ctx.beginPath();
  ctx.moveTo(x-w/2,y); ctx.lineTo(x-w*0.32,y-h*0.78);
  ctx.lineTo(x+w*0.32,y-h*0.78); ctx.lineTo(x+w/2,y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle="rgba(56,68,80,.6)"; ctx.lineWidth=Math.max(1,w*0.02);
  for(let i=1;i<4;i++){ const yy=y-h*0.78*i/4;
    ctx.beginPath(); ctx.moveTo(x-w*0.46+i*w*0.03,yy);
    ctx.lineTo(x+w*0.46-i*w*0.03,yy); ctx.stroke(); }
  ctx.fillStyle="#5a4632"; ctx.fillRect(x-w*0.4,y-h*0.88,w*0.8,h*0.1);
  if(beaconLitT>0){
    const fl=h*(0.34+Math.sin(raceTime*11)*0.05);
    const g=ctx.createRadialGradient(x,y-h*0.95,2,x,y-h*0.95,w*0.85);
    g.addColorStop(0,"rgba(255,190,80,.85)"); g.addColorStop(1,"rgba(255,90,30,0)");
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y-h*0.95,w*0.85,0,6.29); ctx.fill();
    ctx.fillStyle="#e67e22"; ctx.beginPath();
    ctx.moveTo(x-w*0.2,y-h*0.88); ctx.quadraticCurveTo(x,y-h*0.88-fl,x+w*0.2,y-h*0.88);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle="rgba(70,70,78,.5)";
    for(let i=0;i<3;i++){ ctx.beginPath();
      ctx.arc(x+Math.sin(raceTime*2+i)*w*0.08,y-h*(1.25+i*0.22),
        w*(0.13+i*0.06),0,6.29); ctx.fill(); }
  }else{
    ctx.fillStyle="#3c4653"; ctx.beginPath();
    ctx.moveTo(x-w*0.24,y-h*0.88); ctx.lineTo(x,y-h*1.04);
    ctx.lineTo(x+w*0.24,y-h*0.88); ctx.closePath(); ctx.fill();
  }
  if(w>40){ ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(w*0.17)}px 'Songti SC',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText("烽",x,y-h*0.45); }
}

/* ---------------- pickups ---------------------------------------------- */
function drawInkDrop(x,y,scale,spin){
  const r=scale*230*(W/2); if(r<1.5) return;
  const bob=Math.sin(raceTime*3+spin)*r*0.14;
  ctx.save(); ctx.translate(x,y-r*1.2+bob);
  ctx.fillStyle="rgba(28,30,38,.92)"; ctx.beginPath();
  ctx.moveTo(0,-r*1.25);
  ctx.bezierCurveTo(r*0.85,-r*0.15,r*0.7,r*0.85,0,r*0.9);
  ctx.bezierCurveTo(-r*0.7,r*0.85,-r*0.85,-r*0.15,0,-r*1.25); ctx.fill();
  ctx.fillStyle="rgba(247,241,224,.85)";
  ctx.beginPath(); ctx.ellipse(-r*0.28,r*0.18,r*0.16,r*0.3,-0.4,0,6.29); ctx.fill();
  ctx.restore();
}
function drawSeal(x,y,scale,seal){
  const s=scale*560*(W/2); if(s<3) return;
  const bob=Math.sin(raceTime*2.6+seal.offset*7)*s*0.1;
  ctx.save(); ctx.translate(x,y-s*1.15+bob); ctx.rotate(Math.sin(raceTime*1.8)*0.06);
  ctx.shadowColor="rgba(192,57,43,.65)"; ctx.shadowBlur=s*0.35;
  ctx.fillStyle="#c0392b"; roundRect(-s/2,-s/2,s,s,s*0.14); ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle="#f7f1e0"; ctx.lineWidth=Math.max(1.5,s*0.055);
  roundRect(-s*0.4,-s*0.4,s*0.8,s*0.8,s*0.08); ctx.stroke();
  ctx.fillStyle="#f7f1e0";
  ctx.font=`bold ${Math.floor(s*0.58)}px 'Songti SC','SimSun',serif`;
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(seal.char,0,s*0.03);
  ctx.restore();
}

/* ---------------- xia-ke racer: swordsman driver, real kart racer -------
   Silhouette: a 侠客 driver — topknot with streaming headband ribbons,
   cross-collar 劲装 with belt and bracers, a sword slung diagonally
   across the back (hilt over one shoulder, red tassel flying), cape and
   robe panels fluttering with speed — gripping the wheel of a genuine
   low-slung kart racer: nose cone, front wing, sidepods, rear wing,
   four exposed wide slicks, exhausts spitting flame. Paint carries ink
   brush-stroke decals and a calligraphy glyph, but the machine is a
   race car. No brush shaft, no horse, no barrel. */
function kartWheel(cx,cy,ww,hh,detail,inkSeed,body){
  // wide slick tyre, cylindrical shading
  const g=ctx.createLinearGradient(cx-ww/2,0,cx+ww/2,0);
  g.addColorStop(0,"#0d0b09"); g.addColorStop(0.3,"#37312a");
  g.addColorStop(0.52,"#4d453a"); g.addColorStop(0.78,"#241f19");
  g.addColorStop(1,"#0b0908");
  ctx.fillStyle=g;
  roundRect(cx-ww/2,cy-hh,ww,hh,ww*0.34); ctx.fill();
  ctx.strokeStyle="rgba(10,8,6,.95)"; ctx.lineWidth=Math.max(1,ww*0.05); ctx.stroke();
  // shoulder highlight
  ctx.strokeStyle="rgba(247,241,224,.30)"; ctx.lineWidth=Math.max(1,ww*0.07);
  ctx.lineCap="round"; ctx.beginPath();
  ctx.moveTo(cx-ww*0.31,cy-hh*0.9);
  ctx.quadraticCurveTo(cx-ww*0.42,cy-hh*0.5,cx-ww*0.31,cy-hh*0.12); ctx.stroke();
  if(detail>0){ // chevron tread grooves
    ctx.strokeStyle="rgba(0,0,0,.55)"; ctx.lineWidth=Math.max(1,ww*0.045);
    const rows=detail>1?5:3;
    for(let k=0;k<rows;k++){
      const ty=cy-hh*(0.14+0.72*k/Math.max(1,rows-1));
      ctx.beginPath();
      ctx.moveTo(cx-ww*0.36,ty-hh*0.045);
      ctx.lineTo(cx,ty+hh*0.02);
      ctx.lineTo(cx+ww*0.36,ty-hh*0.045); ctx.stroke();
    }
  }
  // alloy rim: dark well, metallic ring, five spokes, coloured hub
  const hy=cy-hh*0.38, hr=ww*0.36;
  ctx.fillStyle="#191512"; ctx.beginPath(); ctx.arc(cx,hy,hr,0,6.29); ctx.fill();
  const rg=ctx.createRadialGradient(cx-hr*0.35,hy-hr*0.35,hr*0.1,cx,hy,hr);
  rg.addColorStop(0,"#e8e2d2"); rg.addColorStop(0.55,"#a89c84"); rg.addColorStop(1,"#5e5646");
  ctx.strokeStyle=rg; ctx.lineWidth=Math.max(1.2,ww*0.09);
  ctx.beginPath(); ctx.arc(cx,hy,hr*0.88,0,6.29); ctx.stroke();
  ctx.strokeStyle="#cabd9f"; ctx.lineWidth=Math.max(1.2,ww*0.085); ctx.lineCap="round";
  const spokes=detail>0?5:4;
  for(let s=0;s<spokes;s++){
    const a=s/spokes*6.283+inkSeed;
    ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*hr*0.2,hy+Math.sin(a)*hr*0.2);
    ctx.lineTo(cx+Math.cos(a)*hr*0.82,hy+Math.sin(a)*hr*0.82); ctx.stroke();
  }
  ctx.fillStyle=body; ctx.beginPath(); ctx.arc(cx,hy,hr*0.3,0,6.29); ctx.fill();
  ctx.strokeStyle="rgba(20,14,8,.85)"; ctx.lineWidth=Math.max(1,ww*0.04); ctx.stroke();
  ctx.fillStyle="rgba(255,250,235,.85)";
  ctx.beginPath(); ctx.arc(cx-hr*0.1,hy-hr*0.12,hr*0.09,0,6.29); ctx.fill();
  if(detail>0){ // ink splatter kicked onto the rubber
    ctx.fillStyle="rgba(14,14,20,.85)";
    for(let k=0;k<3;k++){
      const fx=cx+Math.sin(inkSeed*7+k*2.4)*ww*0.32;
      const fy=cy-hh*(0.08+((inkSeed+k*0.37)%0.5));
      ctx.beginPath(); ctx.arc(fx,fy,ww*0.045,0,6.29); ctx.fill();
    }
  }
}
function drawKart(x,y,w,body,helmet,steer,bounce,flame,num,spin,opts){
  opts=opts||{};
  const drift=clamp(opts.drift||0,-1,1);
  const glyph=opts.glyph||"墨";
  const suit=opts.suit||shade(body,-40);       // 劲装 deep tone / cape lining
  const trim=helmet||"#f7ead0";                // collar / headband accent
  const detail=w>118?2:(w>44?1:0);
  const u=w/100;
  const bob=Math.sin(raceTime*22+x)*bounce;
  const lean=steer*2.6+drift*3.4;
  const sway=steer*3.4*u+drift*2.2*u;          // driver follows the bend
  const flut=Math.sin(raceTime*9+x*0.03);      // cloth flutter phase
  const ink="rgba(28,20,12,.7)";
  ctx.save(); ctx.translate(x,y+bob);
  // --- ground shadow + tyre contact patches
  ctx.fillStyle="rgba(46,38,24,.30)";
  ctx.beginPath(); ctx.ellipse(drift*4*u,2.8*u,58*u,8.8*u,0,0,6.29); ctx.fill();
  for(const tx of [-40,40]){
    ctx.fillStyle="rgba(10,10,14,.5)";
    ctx.beginPath(); ctx.ellipse(tx*u,1.2*u,13*u,3.4*u,0,0,6.29); ctx.fill();
  }
  // drift: tyre smoke + ink spray flung sideways
  if(Math.abs(drift)>0.15&&detail>0){
    for(let k=0;k<9;k++){
      const ph=(raceTime*2.8+k/9)%1;
      const sx=(-drift*(16+ph*46)+(k%2?30:-30))*u;
      const sy=(-3-ph*16)*u, sr=(2.5+ph*7)*u;
      ctx.fillStyle=`rgba(238,232,216,${0.5*(1-ph)})`;
      ctx.beginPath(); ctx.arc(sx,sy,sr*1.5,0,6.29); ctx.fill();
      ctx.fillStyle=`rgba(24,24,34,${0.55*(1-ph)})`;
      ctx.beginPath(); ctx.arc(sx+drift*6*u,sy+2*u,sr*0.7,0,6.29); ctx.fill();
    }
  }
  ctx.transform(1,0,-drift*0.14,1,0,0);
  ctx.rotate((lean*0.011)+(spin?Math.sin(raceTime*26)*0.5:0));

  /* ===== the race car ===== */
  const paint=ctx.createLinearGradient(-34*u,0,34*u,0);
  paint.addColorStop(0,shade(body,-52)); paint.addColorStop(0.3,shade(body,26));
  paint.addColorStop(0.52,shade(body,52)); paint.addColorStop(0.76,shade(body,-6));
  paint.addColorStop(1,shade(body,-58));
  const fSteer=steer*3*u;
  // front wing: wide low plane far ahead, endplates up
  ctx.fillStyle=shade(body,-34); ctx.beginPath();
  ctx.moveTo(-37*u+fSteer*0.4,-31*u); ctx.lineTo(37*u+fSteer*0.4,-31*u);
  ctx.lineTo(34*u+fSteer*0.4,-26.5*u); ctx.lineTo(-34*u+fSteer*0.4,-26.5*u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.1*u); ctx.stroke();
  ctx.fillStyle="rgba(247,241,224,.9)";   // wing top stripe
  ctx.fillRect(-37*u+fSteer*0.4,-31*u,74*u,1.6*u);
  for(const side of [-1,1]){               // endplates
    ctx.fillStyle=shade(body,-18); ctx.beginPath();
    ctx.moveTo(side*37*u+fSteer*0.4,-36*u); ctx.lineTo(side*37*u+fSteer*0.4,-26.5*u);
    ctx.lineTo(side*33.5*u+fSteer*0.4,-26.5*u); ctx.lineTo(side*33.5*u+fSteer*0.4,-34*u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // front wheels (smaller, steer with input)
  kartWheel(-34*u+fSteer,-11*u,13.5*u,22*u,detail,1.3,body);
  kartWheel( 34*u+fSteer,-11*u,13.5*u,22*u,detail,2.9,body);
  // suspension arms to the chassis
  ctx.strokeStyle="#2c2620"; ctx.lineWidth=Math.max(1.2,2*u); ctx.lineCap="round";
  for(const side of [-1,1]){
    ctx.beginPath(); ctx.moveTo(side*30*u+fSteer,-19*u);
    ctx.lineTo(side*13*u,-24*u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side*30*u+fSteer,-15*u);
    ctx.lineTo(side*14*u,-17*u); ctx.stroke();
  }
  // nose cone tapering forward between the front wheels
  const noseG=ctx.createLinearGradient(-13*u,0,13*u,0);
  noseG.addColorStop(0,shade(body,-40)); noseG.addColorStop(0.5,shade(body,44));
  noseG.addColorStop(1,shade(body,-46));
  ctx.fillStyle=noseG; ctx.beginPath();
  ctx.moveTo(-5.5*u,-47*u);
  ctx.quadraticCurveTo(0,-50*u,5.5*u,-47*u);
  ctx.quadraticCurveTo(12*u,-38*u,13.5*u,-27*u);
  ctx.lineTo(12*u,-19*u); ctx.lineTo(-12*u,-19*u); ctx.lineTo(-13.5*u,-27*u);
  ctx.quadraticCurveTo(-12*u,-38*u,-5.5*u,-47*u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.2*u); ctx.stroke();
  // cream centre stripe + ink brush sweep down the nose
  ctx.fillStyle="rgba(247,241,224,.92)"; ctx.beginPath();
  ctx.moveTo(-2.2*u,-48*u); ctx.lineTo(2.2*u,-48*u);
  ctx.lineTo(3.6*u,-20*u); ctx.lineTo(-3.6*u,-20*u); ctx.closePath(); ctx.fill();
  if(detail>0){
    ctx.fillStyle="rgba(22,20,26,.8)"; ctx.beginPath();
    ctx.moveTo(-11*u,-30*u);
    ctx.quadraticCurveTo(-4*u,-36*u,2*u,-33*u);
    ctx.quadraticCurveTo(-3*u,-29*u,-9*u,-26.5*u);
    ctx.closePath(); ctx.fill();
  }
  // rear wheels: big exposed slicks anchoring the silhouette
  kartWheel(-40*u,0,21*u,37*u,detail,0.7,body);
  kartWheel( 40*u,0,21*u,37*u,detail,4.1,body);
  // sidepods flanking the cockpit, ink-stroke livery
  for(const side of [-1,1]){
    const podG=ctx.createLinearGradient(side*14*u,0,side*35*u,0);
    podG.addColorStop(0,shade(body,30)); podG.addColorStop(1,shade(body,-48));
    ctx.fillStyle=podG; ctx.beginPath();
    ctx.moveTo(side*13*u,-27*u);
    ctx.quadraticCurveTo(side*30*u,-29*u,side*34.5*u,-21*u);
    ctx.lineTo(side*33*u,-11*u);
    ctx.quadraticCurveTo(side*22*u,-8.5*u,side*14*u,-11*u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.2*u); ctx.stroke();
    // pod top highlight
    ctx.strokeStyle="rgba(255,250,235,.55)"; ctx.lineWidth=Math.max(1,1.6*u);
    ctx.beginPath(); ctx.moveTo(side*15*u,-26.4*u);
    ctx.quadraticCurveTo(side*29*u,-28*u,side*33.5*u,-21.5*u); ctx.stroke();
    if(detail>0){
      // black ink brush slash + glyph on the pod flank
      ctx.fillStyle="rgba(20,18,24,.85)"; ctx.beginPath();
      ctx.moveTo(side*16*u,-15*u);
      ctx.quadraticCurveTo(side*25*u,-20*u,side*32.5*u,-18.5*u);
      ctx.quadraticCurveTo(side*25*u,-14.5*u,side*17*u,-12.5*u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle="rgba(247,241,224,.95)";
      ctx.font=`bold ${Math.floor(8*u)}px 'Songti SC','SimSun',serif`;
      ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(glyph,side*24*u,-21.5*u);
      // cooling slats
      ctx.strokeStyle="rgba(0,0,0,.4)"; ctx.lineWidth=Math.max(1,1*u);
      for(let k=0;k<3;k++){
        ctx.beginPath();
        ctx.moveTo(side*(17+k*4.5)*u,-24.5*u);
        ctx.lineTo(side*(17+k*4.5)*u,-21*u); ctx.stroke();
      }
    }
  }
  // floor + rear diffuser with fins
  ctx.fillStyle="#221d18"; ctx.beginPath();
  ctx.moveTo(-17*u,-13*u); ctx.lineTo(17*u,-13*u);
  ctx.lineTo(19*u,-4*u); ctx.lineTo(-19*u,-4*u); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
  if(detail>0){
    ctx.strokeStyle="rgba(200,190,165,.5)"; ctx.lineWidth=Math.max(1,1.1*u);
    for(const fx of [-12,-6,0,6,12]){
      ctx.beginPath(); ctx.moveTo(fx*u,-12.4*u);
      ctx.lineTo(fx*1.12*u,-4.8*u); ctx.stroke();
    }
  }
  // engine block + airbox behind the seat
  ctx.fillStyle="#3a342c"; ctx.beginPath();
  roundRect(-11*u,-30*u,22*u,13*u,2.5*u); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.1*u); ctx.stroke();
  if(detail>0){
    ctx.strokeStyle="rgba(0,0,0,.5)"; ctx.lineWidth=Math.max(1,1*u);
    for(let k=0;k<3;k++){
      ctx.beginPath(); ctx.moveTo(-9*u,(-26.5+k*3.4)*u);
      ctx.lineTo(9*u,(-26.5+k*3.4)*u); ctx.stroke();
    }
  }
  // twin exhausts, flame on boost
  for(const side of [-1,1]){
    const exG=ctx.createLinearGradient(side*4*u,0,side*10*u,0);
    exG.addColorStop(0,"#8d8474"); exG.addColorStop(0.5,"#d8d0ba"); exG.addColorStop(1,"#57503f");
    ctx.fillStyle=exG; ctx.beginPath();
    roundRect(side*7*u-3*u,-19*u,6*u,8*u,2*u); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
    ctx.fillStyle="#120e0a"; ctx.beginPath();
    ctx.ellipse(side*7*u,-11.5*u,2.3*u,1.5*u,0,0,6.29); ctx.fill();
  }
  if(flame){
    for(const side of [-1,1]){
      const fl=(15+Math.random()*10)*u;
      const fg=ctx.createLinearGradient(0,-11*u,0,-11*u+fl);
      fg.addColorStop(0,"rgba(170,228,255,.95)");
      fg.addColorStop(0.35,"rgba(255,176,44,.95)");
      fg.addColorStop(1,"rgba(255,70,20,0)");
      ctx.fillStyle=fg; ctx.beginPath();
      ctx.moveTo(side*7*u-3.4*u,-11*u); ctx.lineTo(side*7*u+3.4*u,-11*u);
      ctx.lineTo(side*7*u-drift*4*u,-11*u+fl); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle="rgba(255,190,80,.9)";
    for(let k=0;k<5;k++){
      ctx.beginPath();
      ctx.arc((Math.random()-0.5)*26*u,(2+Math.random()*10)*u,1.4*u,0,6.29); ctx.fill();
    }
  }
  // rear wing on twin pylons, glyph endplates
  ctx.strokeStyle="#2c2620"; ctx.lineWidth=Math.max(1.6,3*u); ctx.lineCap="round";
  for(const side of [-1,1]){
    ctx.beginPath(); ctx.moveTo(side*9*u,-26*u);
    ctx.lineTo(side*11*u,-40*u); ctx.stroke();
  }
  const wingG=ctx.createLinearGradient(0,-46*u,0,-38*u);
  wingG.addColorStop(0,shade(body,40)); wingG.addColorStop(1,shade(body,-30));
  ctx.fillStyle=wingG; ctx.beginPath();
  ctx.moveTo(-43*u,-44*u); ctx.lineTo(43*u,-44*u);
  ctx.lineTo(41*u,-38.5*u); ctx.lineTo(-41*u,-38.5*u); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.2*u); ctx.stroke();
  ctx.fillStyle="rgba(247,241,224,.92)";
  ctx.fillRect(-43*u,-44*u,86*u,1.7*u);
  for(const side of [-1,1]){               // endplates
    ctx.fillStyle=shade(body,-16); ctx.beginPath();
    ctx.moveTo(side*43*u,-48*u); ctx.lineTo(side*43*u,-37*u);
    ctx.lineTo(side*39*u,-37*u); ctx.lineTo(side*39*u,-46.5*u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if(detail>0){
      ctx.fillStyle="#f7f1e0";
      ctx.font=`bold ${Math.floor(6.5*u)}px 'Songti SC','SimSun',serif`;
      ctx.textAlign="center"; ctx.textBaseline="middle";
      ctx.fillText(glyph,side*41*u,-42.5*u);
    }
  }
  // number roundel on the rear wing centre
  ctx.fillStyle="#f7f1e0"; ctx.beginPath(); ctx.arc(0,-23.5*u,6.2*u,0,6.29); ctx.fill();
  ctx.strokeStyle=shade(body,-24); ctx.lineWidth=Math.max(1.2,1.8*u); ctx.stroke();
  ctx.fillStyle="#23262e";
  ctx.font=`900 ${Math.floor(9.5*u)}px 'Segoe UI',sans-serif`;
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(String(num||1),0,-23.2*u);
  // seat back + headrest wings behind the driver
  ctx.fillStyle="#262019"; ctx.beginPath();
  ctx.moveTo(-15*u+sway*0.4,-34*u);
  ctx.quadraticCurveTo(-17*u+sway*0.6,-52*u,-13*u+sway*0.8,-63*u);
  ctx.lineTo(13*u+sway*0.8,-63*u);
  ctx.quadraticCurveTo(17*u+sway*0.6,-52*u,15*u+sway*0.4,-34*u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.1*u); ctx.stroke();
  ctx.strokeStyle=body; ctx.lineWidth=Math.max(1.4,2.2*u); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-13*u+sway*0.8,-62*u);
  ctx.lineTo(13*u+sway*0.8,-62*u); ctx.stroke();

  /* ===== the xia-ke driver ===== */
  // cape streaming astern, widest cloth element, hem fluttering
  for(const side of [-1,1]){
    const wv=flut*3*u*side, wv2=Math.sin(raceTime*9-1.2+x*0.03)*5*u;
    const capeG=ctx.createLinearGradient(0,-64*u,side*36*u,-30*u);
    capeG.addColorStop(0,shade(body,-34)); capeG.addColorStop(1,shade(body,-74));
    ctx.fillStyle=capeG; ctx.beginPath();
    ctx.moveTo(side*6*u+sway,-63*u);
    ctx.quadraticCurveTo(side*20*u+sway*0.6,-56*u+wv,side*29*u-steer*6*u,-38*u+wv2);
    ctx.quadraticCurveTo(side*25*u,-31.5*u+wv2*0.7,side*20*u+sway*0.4,-33*u+wv);
    ctx.quadraticCurveTo(side*16*u+sway*0.5,-44*u,side*11*u+sway*0.7,-52*u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.1*u); ctx.stroke();
    // cape lining flash along the hem
    ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1.2,1.8*u); ctx.lineCap="round";
    ctx.beginPath();
    ctx.moveTo(side*29*u-steer*6*u,-38*u+wv2);
    ctx.quadraticCurveTo(side*25*u,-31.5*u+wv2*0.7,side*20*u+sway*0.4,-33*u+wv);
    ctx.stroke();
  }
  // robe skirt panels （衣袂） flaring at the waist
  for(const side of [-1,1]){
    const wv=Math.sin(raceTime*10+side*2+x*0.03)*2.6*u;
    ctx.fillStyle=shade(suit,18); ctx.beginPath();
    ctx.moveTo(side*9*u+sway*0.6,-42*u);
    ctx.quadraticCurveTo(side*20*u+sway*0.4,-38*u+wv,side*23*u+sway*0.3,-29*u+wv);
    ctx.quadraticCurveTo(side*15*u+sway*0.4,-28*u,side*10*u+sway*0.5,-33*u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
  }
  // torso: cross-collar 劲装， broad shoulders tapering to the belt
  const torG=ctx.createLinearGradient(0,-66*u,0,-38*u);
  torG.addColorStop(0,shade(body,34)); torG.addColorStop(0.55,body);
  torG.addColorStop(1,shade(body,-40));
  ctx.fillStyle=torG; ctx.beginPath();
  ctx.moveTo(-16.5*u+sway,-62*u);
  ctx.quadraticCurveTo(-17.5*u+sway*0.8,-50*u,-12.5*u+sway*0.6,-40*u);
  ctx.lineTo(12.5*u+sway*0.6,-40*u);
  ctx.quadraticCurveTo(17.5*u+sway*0.8,-50*u,16.5*u+sway,-62*u);
  ctx.quadraticCurveTo(0,-66.5*u,-16.5*u+sway,-62*u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.3*u); ctx.stroke();
  // shoulder pads
  for(const side of [-1,1]){
    ctx.fillStyle=shade(body,-22); ctx.beginPath();
    ctx.ellipse(side*15.5*u+sway,-60*u,5.5*u,4*u,side*0.4,0,6.29); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
    ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1,1.4*u);
    ctx.beginPath(); ctx.ellipse(side*15.5*u+sway,-60.6*u,5*u,3.4*u,side*0.4,Math.PI*1.1,Math.PI*1.9); ctx.stroke();
  }
  // back glyph roundel
  ctx.fillStyle="rgba(247,241,224,.96)"; ctx.beginPath();
  ctx.arc(sway*0.85,-54*u,7.4*u,0,6.29); ctx.fill();
  ctx.strokeStyle=shade(body,-26); ctx.lineWidth=Math.max(1.2,1.7*u); ctx.stroke();
  ctx.fillStyle=shade(body,-14);
  ctx.font=`bold ${Math.floor(11*u)}px 'Songti SC','SimSun',serif`;
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(glyph,sway*0.85,-53.7*u);
  // sword slung diagonally across the back: scabbard, hilt, tassel
  const swTopX=14.5*u+sway, swTopY=-70*u, swBotX=-16*u+sway*0.5, swBotY=-37*u;
  ctx.strokeStyle="#1d2129"; ctx.lineWidth=6.6*u; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(swTopX,swTopY); ctx.lineTo(swBotX,swBotY); ctx.stroke();
  ctx.strokeStyle="rgba(216,208,186,.75)"; ctx.lineWidth=Math.max(1,1.3*u);
  ctx.beginPath(); ctx.moveTo(swTopX-1.6*u,swTopY+1*u);
  ctx.lineTo(swBotX-1.6*u,swBotY-1*u); ctx.stroke();
  // gold scabbard fittings
  ctx.fillStyle="#c9a227";
  for(const t of [0.16,0.55,0.92]){
    const fx=swTopX+(swBotX-swTopX)*t, fy=swTopY+(swBotY-swTopY)*t;
    ctx.beginPath(); ctx.arc(fx,fy,2.9*u,0,6.29); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.8*u); ctx.stroke();
  }
  // guard + wrapped grip + pommel above the right shoulder
  const gAng=Math.atan2(swBotY-swTopY,swBotX-swTopX);
  ctx.save(); ctx.translate(swTopX,swTopY); ctx.rotate(gAng+Math.PI/2);
  ctx.fillStyle="#c9a227"; ctx.beginPath();
  ctx.ellipse(0,0,5.6*u,2*u,0,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.9*u); ctx.stroke();
  ctx.fillStyle="#3a2a1c"; roundRect(-2.2*u,-11*u,4.4*u,11*u,1.6*u); ctx.fill(); ctx.stroke();
  ctx.strokeStyle="rgba(216,208,186,.8)"; ctx.lineWidth=Math.max(1,1.1*u);
  for(let k=0;k<4;k++){
    ctx.beginPath(); ctx.moveTo(-2.2*u,(-9.5+k*2.6)*u);
    ctx.lineTo(2.2*u,(-8.2+k*2.6)*u); ctx.stroke();
  }
  ctx.fillStyle="#c9a227"; ctx.beginPath(); ctx.arc(0,-12.4*u,2.8*u,0,6.29); ctx.fill(); ctx.stroke();
  ctx.restore();
  // red sword tassel （剑穗） streaming from the pommel
  const pomX=swTopX-Math.cos(gAng)*12.4*u, pomY=swTopY-Math.sin(gAng)*12.4*u;
  const tw1=Math.sin(raceTime*8+x*0.03)*4*u, tw2=Math.sin(raceTime*8-1.3+x*0.03)*7*u;
  ctx.strokeStyle="#c0392b"; ctx.lineWidth=Math.max(1.4,2.4*u); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(pomX,pomY);
  ctx.quadraticCurveTo(pomX+9*u,pomY+3*u+tw1,pomX+17*u-steer*5*u,pomY+8*u+tw2);
  ctx.stroke();
  ctx.fillStyle="#c0392b"; ctx.beginPath();
  ctx.ellipse(pomX+18.5*u-steer*5*u,pomY+9.5*u+tw2,2.6*u,4.4*u,0.5,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.8*u); ctx.stroke();
  // belt with back buckle and hanging sash ends
  ctx.fillStyle="#2e2118"; ctx.beginPath();
  ctx.moveTo(-12.4*u+sway*0.6,-44*u); ctx.lineTo(12.4*u+sway*0.6,-44*u);
  ctx.lineTo(11.8*u+sway*0.6,-39.6*u); ctx.lineTo(-11.8*u+sway*0.6,-39.6*u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
  ctx.fillStyle="#c9a227"; roundRect(sway*0.6-3.4*u,-43.6*u,6.8*u,3.6*u,1*u); ctx.fill(); ctx.stroke();
  ctx.fillStyle="#2e2118"; ctx.beginPath(); ctx.arc(sway*0.6,-41.8*u,1.5*u,0,6.29); ctx.fill();
  for(const side of [-1,1]){
    const sw2=Math.sin(raceTime*7+side+x*0.03)*2*u;
    ctx.fillStyle=body; ctx.beginPath();
    ctx.moveTo(side*4*u+sway*0.6,-40*u); ctx.lineTo(side*8*u+sway*0.6,-40*u);
    ctx.lineTo(side*9*u+sway*0.5+sw2,-32*u); ctx.lineTo(side*5*u+sway*0.5+sw2,-32*u);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // cross-collar V + collar band
  ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1.6,3*u); ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-7*u+sway,-64*u); ctx.lineTo(sway,-57.5*u);
  ctx.lineTo(7*u+sway,-64*u); ctx.stroke();
  ctx.strokeStyle=shade(body,-30); ctx.lineWidth=Math.max(1,1.4*u);
  ctx.beginPath(); ctx.moveTo(-7*u+sway,-62.6*u); ctx.lineTo(sway,-56.4*u);
  ctx.lineTo(7*u+sway,-62.6*u); ctx.stroke();
  // arms: sleeves to bracers （护腕）, gloved hands on the wheel
  const wheelX=steer*4*u+sway*0.5, wheelY=-45*u;
  for(const side of [-1,1]){
    const shX=side*15*u+sway, shY=-59*u;
    const elX=side*20.5*u+sway*0.7, elY=-50*u;
    const handX=wheelX+side*13*u, handY=wheelY+0.5*u;
    ctx.strokeStyle=shade(body,-8); ctx.lineWidth=7*u; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(shX,shY);
    ctx.quadraticCurveTo(elX,elY,handX,handY); ctx.stroke();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u);
    ctx.beginPath(); ctx.moveTo(shX,shY+3.4*u);
    ctx.quadraticCurveTo(elX,elY+3.4*u,handX,handY+3*u); ctx.stroke();
    // bracer bands on the forearm
    const bx=elX+(handX-elX)*0.55, by=elY+(handY-elY)*0.55;
    ctx.strokeStyle="#2e2118"; ctx.lineWidth=6.4*u;
    ctx.beginPath(); ctx.moveTo(bx-side*2.6*u,by-1.6*u);
    ctx.lineTo(bx+side*1.2*u,by+1.8*u); ctx.stroke();
    ctx.strokeStyle="#c9a227"; ctx.lineWidth=Math.max(1,1.4*u);
    ctx.beginPath(); ctx.moveTo(bx-side*2.6*u,by-2.6*u);
    ctx.lineTo(bx+side*1.2*u,by+0.8*u); ctx.stroke();
    // glove
    ctx.fillStyle="#33261a"; ctx.beginPath();
    ctx.ellipse(handX,handY,3.9*u,3.3*u,side*0.4,0,6.29); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.9*u); ctx.stroke();
    if(detail>0){
      ctx.strokeStyle="rgba(247,241,224,.5)"; ctx.lineWidth=Math.max(1,0.9*u);
      ctx.beginPath(); ctx.moveTo(handX-side*2.6*u,handY-1.6*u);
      ctx.lineTo(handX+side*2.4*u,handY-0.8*u); ctx.stroke();
    }
  }
  // steering wheel: rim, spokes, hub glyph, turns with steer
  ctx.save(); ctx.translate(wheelX,wheelY); ctx.rotate(steer*0.42);
  ctx.strokeStyle="#241c14"; ctx.lineWidth=3.8*u;
  ctx.beginPath(); ctx.ellipse(0,0,14.5*u,6.4*u,0,0,6.29); ctx.stroke();
  ctx.strokeStyle=body; ctx.lineWidth=2*u; ctx.lineCap="round";
  ctx.beginPath(); ctx.ellipse(0,-0.4*u,14.5*u,6.4*u,0,Math.PI*1.15,Math.PI*1.85); ctx.stroke();
  ctx.strokeStyle="#4a3a28"; ctx.lineWidth=2.4*u;
  for(const a of [0.25,Math.PI-0.25,Math.PI/2]){
    ctx.beginPath(); ctx.moveTo(0,0);
    ctx.lineTo(Math.cos(a)*13.5*u,Math.sin(a)*5.8*u); ctx.stroke();
  }
  ctx.fillStyle=shade(body,-16); ctx.beginPath(); ctx.arc(0,0,3.6*u,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.9*u); ctx.stroke();
  if(detail>0){
    ctx.fillStyle="#f7f1e0";
    ctx.font=`bold ${Math.floor(5*u)}px 'Songti SC','SimSun',serif`;
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(glyph,0,0.2*u);
  }
  ctx.restore();
  /* ---- head: topknot, headband ribbons, hair ---- */
  const hx=sway*1.1+steer*2*u, hy=-74*u;
  // neck + ears
  ctx.fillStyle="#d9a878"; ctx.fillRect(hx-3.2*u,hy+7*u,6.4*u,5*u);
  for(const side of [-1,1]){
    ctx.fillStyle="#e0ae7e"; ctx.beginPath();
    ctx.ellipse(hx+side*9.6*u,hy+2.5*u,2.2*u,3.2*u,0,0,6.29); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.8*u); ctx.stroke();
  }
  // hair mass (back of head), swept up into the topknot
  const hairG=ctx.createLinearGradient(hx-10*u,0,hx+10*u,0);
  hairG.addColorStop(0,"#17110c"); hairG.addColorStop(0.4,"#3a2c1e");
  hairG.addColorStop(0.62,"#4a3826"); hairG.addColorStop(1,"#120d09");
  ctx.fillStyle=hairG; ctx.beginPath();
  ctx.ellipse(hx,hy,10*u,11*u,0,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1.1*u); ctx.stroke();
  if(detail>0){ // hair strand sheen sweeping to the knot
    ctx.strokeStyle="rgba(216,190,150,.4)"; ctx.lineWidth=Math.max(1,1.1*u);
    ctx.lineCap="round";
    for(const fx of [-6.5,-3.5,3.5,6.5]){
      ctx.beginPath(); ctx.moveTo(hx+fx*u,hy+8.5*u);
      ctx.quadraticCurveTo(hx+fx*1.15*u,hy-2*u,hx+fx*0.3*u,hy-10*u); ctx.stroke();
    }
    ctx.strokeStyle="rgba(255,244,220,.5)";
    ctx.beginPath(); ctx.ellipse(hx,hy-1*u,8.6*u,9.6*u,0,Math.PI*1.15,Math.PI*1.6); ctx.stroke();
  }
  // headband （发带） around the head, knot at the back
  ctx.strokeStyle=body; ctx.lineWidth=4.6*u; ctx.lineCap="round";
  ctx.beginPath(); ctx.ellipse(hx,hy-3.4*u,10.2*u,8.6*u,0,Math.PI*0.02,Math.PI*0.98); ctx.stroke();
  ctx.strokeStyle=trim; ctx.lineWidth=Math.max(1,1.3*u);
  ctx.beginPath(); ctx.ellipse(hx,hy-4.6*u,10.2*u,8.6*u,0,Math.PI*0.08,Math.PI*0.92); ctx.stroke();
  ctx.fillStyle=shade(body,-20); ctx.beginPath();
  ctx.ellipse(hx,hy+4.6*u,3.6*u,2.6*u,0,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.9*u); ctx.stroke();
  // twin headband ribbons streaming in the wind
  for(const side of [-1,1]){
    const wv=Math.sin(raceTime*7.5+side*1.9+x*0.03)*3.6*u;
    const wv2=Math.sin(raceTime*7.5+side*1.9-1.2+x*0.03)*6.5*u;
    const tipX=hx+side*(31+Math.abs(steer)*5)*u-steer*8*u;
    const tipY=hy+(-2+side*steer*4)*u+wv2;
    const rbG=ctx.createLinearGradient(hx,hy,tipX,tipY);
    rbG.addColorStop(0,shade(body,26)); rbG.addColorStop(1,body);
    ctx.fillStyle=rbG; ctx.beginPath();
    ctx.moveTo(hx+side*3*u,hy+3*u);
    ctx.quadraticCurveTo(hx+side*19*u,hy-1*u+wv,tipX,tipY-3*u);
    ctx.lineTo(tipX-side*5.5*u,tipY+0.4*u);
    ctx.lineTo(tipX,tipY+3.8*u);
    ctx.quadraticCurveTo(hx+side*19*u,hy+5.5*u+wv,hx+side*3.5*u,hy+6.5*u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
    ctx.strokeStyle="rgba(247,241,224,.85)"; ctx.lineWidth=Math.max(1,1.2*u);
    ctx.beginPath(); ctx.moveTo(hx+side*5*u,hy+3.4*u);
    ctx.quadraticCurveTo(hx+side*19*u,hy-0.4*u+wv,tipX-side*2*u,tipY-2.4*u); ctx.stroke();
  }
  // topknot （束发） with hairpin
  ctx.fillStyle=hairG; ctx.beginPath();
  ctx.ellipse(hx,hy-12.6*u,5.4*u,4.6*u,0,0,6.29); ctx.fill();
  ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,1*u); ctx.stroke();
  ctx.strokeStyle="rgba(216,190,150,.55)"; ctx.lineWidth=Math.max(1,1.1*u);
  ctx.beginPath(); ctx.ellipse(hx,hy-13.4*u,4.4*u,3.4*u,0,Math.PI*1.1,Math.PI*1.75); ctx.stroke();
  ctx.strokeStyle=body; ctx.lineWidth=2.6*u; ctx.lineCap="round";
  ctx.beginPath(); ctx.ellipse(hx,hy-9.8*u,5.6*u,3*u,0,Math.PI*0.05,Math.PI*0.95); ctx.stroke();
  // hairpin through the knot, jade bead ends
  ctx.strokeStyle="#8d8474"; ctx.lineWidth=Math.max(1.2,1.8*u);
  ctx.beginPath(); ctx.moveTo(hx-8.5*u,hy-14.5*u); ctx.lineTo(hx+8.5*u,hy-11.5*u); ctx.stroke();
  for(const side of [-1,1]){
    ctx.fillStyle="#7fb069"; ctx.beginPath();
    ctx.arc(hx+side*8.8*u,hy+(side<0?-14.7:-11.3)*u,1.9*u,0,6.29); ctx.fill();
    ctx.strokeStyle=ink; ctx.lineWidth=Math.max(1,0.8*u); ctx.stroke();
  }
  ctx.restore();
}
function shade(hex,amt){
  const n=parseInt(hex.slice(1),16);
  let r=(n>>16)+amt,g=((n>>8)&255)+amt,b=(n&255)+amt;
  r=clamp(r,0,255); g=clamp(g,0,255); b=clamp(b,0,255);
  return `rgb(${r},${g},${b})`;
}
function roundRect(x,y,w,h,r){
  if(w<=0||h<=0){ ctx.beginPath(); return; }
  r=clamp(Math.min(r,w/2,h/2),0,Math.min(w,h)/2); ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}

/* ---------------- world render ------------------------------------------ */
function renderWorld(){
  drawSky();
  const baseSeg=findSegment(position);
  const basePct=(position%SEG_LEN)/SEG_LEN;
  const playerSeg=findSegment(position+playerZ);
  const playerPct=((position+playerZ)%SEG_LEN)/SEG_LEN;
  const playerY=lerp(playerSeg.p1.world.y,playerSeg.p2.world.y,playerPct);
  let maxy=H, x=0, dx=-(baseSeg.curve*basePct);
  const shX=(Math.random()-0.5)*shake, shY=(Math.random()-0.5)*shake;
  ctx.save(); ctx.translate(shX,shY);
  for(let n=0;n<DRAW_DIST;n++){
    const seg=segments[(baseSeg.index+n)%segments.length];
    seg.looped=seg.index<baseSeg.index;
    seg.fog=1-Math.exp(-Math.pow(n/DRAW_DIST,2)*FOG_DENSITY);
    seg.clip=maxy;
    const camZ=position-(seg.looped?trackLength:0);
    project(seg.p1,playerX*ROAD_W-x,playerY+CAM_H,camZ);
    project(seg.p2,playerX*ROAD_W-x-dx,playerY+CAM_H,camZ);
    x+=dx; dx+=seg.curve;
    if(seg.p1.camera.z<=CAM_DEPTH||seg.p2.screen.y>=seg.p1.screen.y||seg.p2.screen.y>=maxy) continue;
    renderSegment(seg);
    maxy=seg.p1.screen.y;
  }
  const drawSprite=(spr,sx,sy,scale)=>{
    switch(spr.type){
      case "pine": drawPine(sx,sy,scale,spr.s); break;
      case "willow": drawWillow(sx,sy,scale,spr.s); break;
      case "bamboo": drawBamboo(sx,sy,scale,spr.s); break;
      case "rock": drawRock(sx,sy,scale,spr.s); break;
      case "house": drawHouse(sx,sy,scale,spr.s,spr.c); break;
      case "inkstone": drawInkstone(sx,sy,scale); break;
      case "lantern": drawLantern(sx,sy,scale); break;
      case "banner": drawBanner(sx,sy,scale,spr.txt); break;
      case "marker": drawDistanceMarker(sx,sy,scale,spr.num); break;
      case "sign": drawSign(sx,sy,scale,spr.txt); break;
      case "pagoda": drawPagoda(sx,sy,scale,spr.s); break;
      case "pavilion": drawPavilion(sx,sy,scale,spr.s); break;
      case "bridge": drawBridge(sx,sy,scale,spr.s); break;
      case "grandstand": drawGrandstand(sx,sy,scale,spr.s); break;
      case "commandtent": drawCommandTent(sx,sy,scale); break;
      case "beacon": drawBeaconTower(sx,sy,scale); break;
    }
  };
  for(let n=DRAW_DIST-1;n>0;n--){
    const seg=segments[(baseSeg.index+n)%segments.length];
    if(!seg.p1.screen.scale) continue;
    for(const spr of seg.sprites){
      const scale=seg.p1.screen.scale;
      const sx=seg.p1.screen.x+scale*spr.offset*ROAD_W*W/2;
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,seg.clip); ctx.clip();
      if(spr.type==="arch") drawArch(seg); else drawSprite(spr,sx,seg.p1.screen.y,scale);
      ctx.restore();
    }
    { // floating seal points + command seal (per-lap availability)
      const lap=Math.floor(playerTotal/trackLength);
      const scale=seg.p1.screen.scale;
      for(const sp of sealPointState){
        if(sp.seg!==seg.index||!sealPointAvailable(sp,lap)) continue;
        const sx=seg.p1.screen.x+scale*sp.offset*ROAD_W*W/2;
        ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,seg.clip); ctx.clip();
        drawSeal(sx,seg.p1.screen.y,scale,sp);
        ctx.restore();
      }
      if(commandState&&commandState.seg===seg.index
         &&commandState.takenLap!==lap){
        const sx=seg.p1.screen.x+scale*commandState.offset*ROAD_W*W/2;
        ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,seg.clip); ctx.clip();
        drawSeal(sx,seg.p1.screen.y,scale*1.5,{offset:commandState.offset,char:"帅"});
        ctx.restore();
      }
    }
    for(const ai of ais){
      const aiSegIdx=Math.floor(wrapZ(ai.total)/SEG_LEN);
      if(aiSegIdx!==seg.index) continue;
      const pct=(wrapZ(ai.total)%SEG_LEN)/SEG_LEN;
      const scale=lerp(seg.p1.screen.scale,seg.p2.screen.scale,pct);
      const sx=lerp(seg.p1.screen.x,seg.p2.screen.x,pct)+scale*ai.offset*ROAD_W*W/2;
      const sy=lerp(seg.p1.screen.y,seg.p2.screen.y,pct);
      const w=scale*980*W/2;
      if(w<4||w>420) continue;
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,seg.clip+2); ctx.clip();
      drawKart(sx,sy,w,ai.body,ai.helmet,Math.sin(raceTime*2+ai.wob)*0.4,
        w*0.006,ai.boostT>0,ai.num,false,
        {drift:ai.drifting>0?(ai.offset>0?-0.8:0.8):0,glyph:ai.glyph,suit:ai.suit});
      ctx.restore();
      if((ai.seal||ai.commandSeal)&&w>26){ // carried seal floats astern
        const sz=clamp(w*0.22,9,30);
        ctx.save(); ctx.translate(sx+w*0.34,sy-w*0.62+Math.sin(raceTime*4)*3);
        ctx.fillStyle=ai.commandSeal?"#8e44ad":"#c0392b";
        roundRect(-sz/2,-sz/2,sz,sz,sz*0.16); ctx.fill();
        ctx.fillStyle="#f7f1e0";
        ctx.font=`bold ${Math.floor(sz*0.6)}px 'Songti SC',serif`;
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillText(ai.commandSeal?"帅":"印",0,1); ctx.restore();
      }
      if(w>52){
        ctx.font=`bold ${clamp(w*0.105,10,15)}px 'Segoe UI','PingFang SC',sans-serif`;
        ctx.textAlign="center";
        ctx.fillStyle="rgba(20,24,32,.6)";
        const tw=ctx.measureText(ai.name).width+12;
        roundRect(sx-tw/2,sy-w*0.99,tw,18,9); ctx.fill();
        ctx.fillStyle="#f7f1e0"; ctx.textBaseline="middle";
        ctx.fillText(ai.name,sx,sy-w*0.99+9.5);
      }
    }
  }
  ctx.restore();

  // speed lines, ink-streak style
  const sp=speed/MAX_SPEED;
  if(sp>0.7&&state==="racing"){
    ctx.strokeStyle=`rgba(44,52,64,${(sp-0.7)*1.2})`; ctx.lineWidth=2; ctx.lineCap="round";
    for(let i=0;i<16;i++){
      const ang=(i/16)*6.283+(raceTime*0.7)%0.4;
      const r1=300+((i*67+raceTime*950)%190), r2=r1+50+sp*70;
      ctx.beginPath();
      ctx.moveTo(W/2+Math.cos(ang)*r1,H*0.52+Math.sin(ang)*r1*0.62);
      ctx.lineTo(W/2+Math.cos(ang)*r2,H*0.52+Math.sin(ang)*r2*0.62);
      ctx.stroke();
    }
  }
  const bounce=speed>100?2.2:0.6;
  const px=W/2+steerVis*14+(drifting?steerVis*24:0);
  drawKart(px,H-10,276,"#d63a1c","#f7ead0",steerVis,bounce,
    boosting>0,1,false,
    {drift:drifting?steerVis:0,glyph:"墨",suit:"#8e2a1c"});
  // carried seal floats over the 侠客 — SEAL READY reads at a glance
  if((playerR.seal||playerR.commandSeal)&&state==="racing"){
    const sz=46, sx=px+118, sy=H-238+Math.sin(raceTime*4)*4;
    ctx.save(); ctx.translate(sx,sy); ctx.rotate(-0.05);
    ctx.shadowColor="rgba(255,120,80,.9)"; ctx.shadowBlur=16;
    ctx.fillStyle=playerR.commandSeal?"#8e44ad":"#c0392b";
    roundRect(-sz/2,-sz/2,sz,sz,8); ctx.fill(); ctx.shadowBlur=0;
    ctx.strokeStyle="#f5d76e"; ctx.lineWidth=3;
    roundRect(-sz*0.4,-sz*0.4,sz*0.8,sz*0.8,6); ctx.stroke();
    ctx.fillStyle="#f7f1e0";
    ctx.font="bold 27px 'Songti SC','SimSun',serif";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(playerR.commandSeal?"帅":"印",0,1);
    ctx.restore();
  }
  drawParticles();
}
