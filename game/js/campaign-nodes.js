/* campaign-nodes.js — the circuit as a campaign map. Key nodes carry
   named buffs/debuffs so every lap has objectives beyond the racing line:
     挂印先锋 FIRST SEAL SPRINT  first to grab each seal point each lap: boost
     帅帐夺印 COMMAND SEAL   final-bend command tent: free, longer steal
     烽火传令 BEACON CATCH-UP   beacon tower: trailing karts get catch-up fire
     断墨桥 WET INK BRIDGE wet-ink bridge: no writing, no line bonus,
                              extra slide for everyone */
"use strict";

/* Seal points: floating vermilion seals, one carried at a time,
   refreshed every lap; first grabber each lap earns 挂印先锋. */
const SEAL_POINTS=[
  {seg:92, offset:-0.45,char:"印"},{seg:268,offset:0.4,char:"夺"},
  {seg:444,offset:-0.35,char:"线"},{seg:618,offset:0.45,char:"锋"},
  {seg:852,offset:-0.4,char:"烽"},{seg:1006,offset:0.4,char:"令"}
];
const COMMAND_TENT={seg:1146,offset:0.58};        // final bend, outside
const BEACON={seg:918,offset:-1.55,gap:SEG_LEN*55};
const BROKEN_BRIDGE={from:116,to:152};            // segment range
let sealPointState=[], commandState=null, beaconLitT=0, beaconLap=-1;

function resetCampaignNodes(){
  sealPointState=SEAL_POINTS.map(p=>({...p,takenLap:-1}));
  commandState={...COMMAND_TENT,takenLap:-1};
  beaconLitT=0; beaconLap=-1;
}
function onBrokenBridge(total){
  const idx=Math.floor(wrapZ(total)/SEG_LEN);
  return idx>=BROKEN_BRIDGE.from&&idx<=BROKEN_BRIDGE.to;
}
function crossedSegment(prevTotal,total,segIdx){
  const target=segIdx*SEG_LEN;
  const lapBase=Math.floor(prevTotal/trackLength)*trackLength;
  for(const base of [lapBase,lapBase+trackLength]){
    const at=base+target;
    if(prevTotal<at&&total>=at) return true;
  }
  return false;
}
function leaderTotal(){
  let m=playerTotal;
  for(const a of ais) m=Math.max(m,a.total);
  return m;
}

/* 挂印先锋 + 帅帐夺印 pickup checks for one racer crossing a node. */
function checkNodePickups(racer,prevTotal,total,x){
  const lap=Math.floor(total/trackLength);
  for(const p of sealPointState){
    if(p.takenLap===lap) continue;
    if(crossedSegment(prevTotal,total,p.seg)
       &&Math.abs(x-p.offset)<0.42&&!racer.seal){
      p.takenLap=lap; racer.seal=true;
      racer.vanguardT=1.8; racer.boostT=Math.max(racer.boostT||0,1.8);
      if(racer.id===-1){
        showBanner("FIRST SEAL SPRINT 挂印先锋","seal carried — cross a rival line, press E");
        beep(659,0.2,"triangle",0.09);
        setTimeout(()=>beep(988,0.3,"triangle",0.09),120);
        spawnSealBurst();
      }else if(Math.abs(total-playerTotal)<SEG_LEN*45)
        showMsg(racer.name+" 挂印先锋！ Seal Vanguard");
    }
  }
  const c=commandState;
  if(c&&c.takenLap!==lap&&crossedSegment(prevTotal,total,c.seg)
     &&Math.abs(x-c.offset)<0.5){
    c.takenLap=lap; racer.commandSeal=true;
    if(racer.id===-1){
      showBanner("COMMAND SEAL 帅帐夺印","next steal is free — and hits harder");
      beep(523,0.25,"triangle",0.1);
      setTimeout(()=>beep(1046,0.4,"triangle",0.1),150);
      spawnSealBurst(); shake=Math.max(shake,3);
    }else if(Math.abs(total-playerTotal)<SEG_LEN*45)
      showMsg(racer.name+" 帅帐夺印！ Command Seal");
  }
  /* 烽火传令： trailing karts light the beacon and catch fire. */
  if(crossedSegment(prevTotal,total,BEACON.seg)
     &&leaderTotal()-total>BEACON.gap){
    racer.beaconT=2.4; racer.boostT=Math.max(racer.boostT||0,2.4);
    beaconLitT=4;
    if(racer.id===-1){
      showBanner("BEACON CATCH-UP 烽火传令","the beacon burns — catch up!");
      beep(740,0.3,"sawtooth",0.06); spawnSparkle();
    }else if(Math.abs(total-playerTotal)<SEG_LEN*45)
      showMsg(racer.name+" 烽火传令！ Beacon Relay");
  }
}
function updateCampaignNodes(dt){
  if(beaconLitT>0) beaconLitT-=dt;
  const tick=r=>{ if(r.vanguardT>0)r.vanguardT-=dt;
                  if(r.beaconT>0)r.beaconT-=dt; };
  tick(playerR); ais.forEach(tick);
}
/* Seal still available to a racer on their current lap? (renderer) */
function sealPointAvailable(p,lap){ return p.takenLap!==lap; }
