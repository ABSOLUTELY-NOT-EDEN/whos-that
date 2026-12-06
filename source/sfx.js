// ===== Sound effects: made on the fly with Web Audio, so there are no sound files to download =====
let ACX=null;
const muted=()=>!!ls('whos-that:mute'),
 ac=()=>{if(muted())return null;try{ACX||=new(window.AudioContext||window.webkitAudioContext)();if(ACX.state=='suspended')ACX.resume()}catch{return null}return ACX},
 // one note: frequency, start (s from now), length, wave, volume
 tone=(f,t=0,d=.18,w='triangle',v=.16,to)=>{const a=ac();if(!a)return;const s=a.currentTime+t,o=a.createOscillator(),g=a.createGain();
  o.type=w;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);
  g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+.012);g.gain.exponentialRampToValueAtTime(.0008,s+d);
  o.connect(g).connect(a.destination);o.start(s);o.stop(s+d+.05)},
 // filtered noise sweeping upwards: the "whoosh" of climbing
 whoosh=(t=0,d=.6,v=.12)=>{const a=ac();if(!a)return;const s=a.currentTime+t,n=a.createBuffer(1,a.sampleRate*d,a.sampleRate),x=n.getChannelData(0);
  for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;
  const b=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();b.buffer=n;f.type='bandpass';f.Q.value=1.4;
  f.frequency.setValueAtTime(300,s);f.frequency.exponentialRampToValueAtTime(3200,s+d);
  g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(v,s+d*.35);g.gain.exponentialRampToValueAtTime(.0008,s+d);
  b.connect(f).connect(g).connect(a.destination);b.start(s);b.stop(s+d)},
 N=k=>440*2**((k-69)/12); // MIDI note number to frequency
const SFX={
 // Going up: a whoosh, longer and brighter the more you climbed
 climb(gain){if(gain<=0)return;const d=Math.min(1.3,.45+gain/120);whoosh(0,d,.1);tone(N(60),0,d,'sine',.06,N(60)*(1.6+Math.min(gain,100)/60))},
 // A new level: bright two-chord chime
 level(){[72,76,79,84].forEach((k,i)=>tone(N(k),i*.07,.5,'triangle',.11));tone(N(96),.3,.6,'sine',.05)},
 // Each rarity has its own sound, bigger the rarer the pick
 tier(name){({
  Rookie:()=>tone(N(72),0,.22,'sine',.18),
  Skilled:()=>{tone(N(72),0,.16);tone(N(76),.1,.26)},
  Pro:()=>[72,76,79].forEach((k,i)=>tone(N(k),i*.09,i==2?.4:.2,'square',.07)),
  Veteran:()=>{[72,76,79,84].forEach((k,i)=>tone(N(k),i*.08,i==3?.6:.22,'sawtooth',.06));tone(N(88),.36,.6,'sine',.08)},
  God:()=>{[60,64,67,72,76,79,84].forEach((k,i)=>tone(N(k),i*.06,.25,'square',.06));[72,76,79,84].forEach(k=>tone(N(k),.46,1.4,'sawtooth',.045));
   for(let i=0;i<8;i++)tone(N(96+(i*5)%12),.5+i*.07,.3,'sine',.05);whoosh(.4,1.2,.08)}
 }[name]||(()=>tone(N(72),0,.22,'sine',.18)))()},
 // No points: a soft low "bonk"
 miss(){tone(N(52),0,.32,'sine',.16,N(45))},
 toggle(){ls('whos-that:mute',muted()?0:1);if(!muted())tone(N(76),0,.15,'sine',.15)}
};
