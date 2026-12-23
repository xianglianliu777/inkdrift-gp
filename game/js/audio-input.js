/* audio-input.js — synthesized WebAudio sound + keyboard/mouse/touch input. */
/* ---------------- 音效（WebAudio 合成，无素材） ---------------- */
let AC=null, engineOsc=null, engineGain=null, muted=false;
function initAudio(){
  if(AC || muted) return;
  try{
    AC = new (window.AudioContext||window.webkitAudioContext)();
    engineOsc = AC.createOscillator(); engineOsc.type="sawtooth";
    const f = AC.createBiquadFilter(); f.type="lowpass"; f.frequency.value=520;
    engineGain = AC.createGain(); engineGain.gain.value=0;
    engineOsc.connect(f); f.connect(engineGain); engineGain.connect(AC.destination);
    engineOsc.start();
  }catch(e){ AC=null; }
}
function beep(freq,dur,type="square",vol=0.06){
  if(!AC||muted) return;
  const o=AC.createOscillator(), g=AC.createGain();
  o.type=type; o.frequency.value=freq;
  g.gain.setValueAtTime(vol,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+dur);
  o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime+dur);
}

/* ---------------- 输入 ---------------- */
const KEYMAP = {ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",
  ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",Space:"drift",KeyE:"use",KeyF:"use"};
addEventListener("keydown",e=>{
  if(KEYMAP[e.code]){ keys[KEYMAP[e.code]]=true; e.preventDefault(); }
  if(e.code==="Enter"){ if(state==="menu") startRace("gp"); else if(state==="finished") startRace(); }
  if(e.code==="Digit1"&&state==="menu") startRace("gp");
  if(e.code==="Digit2"&&state==="menu") startRace("tt");
  if(e.code==="KeyP"||e.code==="Escape"){
    if(state==="racing") state="paused";
    else if(state==="paused") state="racing";
  }
  if(e.code==="KeyR" && state!=="menu") startRace();
  if(e.code==="KeyM"){ muted=!muted; if(engineGain) engineGain.gain.value=0; }
  // E: stamp the crossing — Steal the Line (buffered ±0.25s)
  if((e.code==="KeyE"||e.code==="KeyF") && !e.repeat && state==="racing")
    playerPressSteal();
});
addEventListener("keyup",e=>{ if(KEYMAP[e.code]){ keys[KEYMAP[e.code]]=false; e.preventDefault(); } });

let buttons=[], mouseHeld=false;
function pointerPos(e){
  const r=canvas.getBoundingClientRect();
  return {x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height};
}
function mouseSteer(mx){ // 按住鼠标：左/右半屏转向并加速，中部只加速
  keys.left = mx<W*0.42; keys.right = mx>W*0.58; keys.up=true;
}
canvas.addEventListener("pointerdown",e=>{
  const {x:mx,y:my}=pointerPos(e);
  for(const b of buttons) if(mx>=b.x&&mx<=b.x+b.w&&my>=b.y&&my<=b.y+b.h){ b.fn(); return; }
  if(state==="racing"){ mouseHeld=true; mouseSteer(mx); }
});
canvas.addEventListener("pointermove",e=>{
  if(mouseHeld&&state==="racing") mouseSteer(pointerPos(e).x);
});
addEventListener("pointerup",()=>{
  if(mouseHeld){ mouseHeld=false; keys.left=keys.right=keys.up=false; }
});
