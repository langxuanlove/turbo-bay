import {binary} from './resources.js';
import {clamp} from './world.js';
export class AudioFX{
  constructor(){
    this.enabled=true;this.gates={};this.buffers={};
    try{this.enabled=localStorage.getItem('turbo.muted')!=='1'}catch{}
  }
  unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio||!this.enabled)return;
    if(!this.ctx){
      try{
        const c=this.ctx=new Audio();
        const master=this.master=c.createGain();master.gain.value=.52;
        const limiter=c.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=5;
        master.connect(limiter);limiter.connect(c.destination);
        this.air=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
        const d=this.air.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        for(const name of ['beep','express','cheer']){
          this.buffers[name]=binary('audio/'+name+'.wav').then(bytes=>c.decodeAudioData(bytes)).catch(()=>null);
        }
        this.tone(111,.012,0.0001,111,'sine');
      }catch{this.enabled=false;return}
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{});
  }
  toggle(){
    this.enabled=!this.enabled;this.unlock();
    if(this.ctx)this.master.gain.setTargetAtTime(this.enabled?.52:0,this.ctx.currentTime,.023);
    try{localStorage.setItem('turbo.muted',this.enabled?'0':'1')}catch{}
    if(this.enabled)this.play('tap');
    return this.enabled;
  }
  async sample(name,gain,rate=1){
    if(!this.ctx||!this.enabled)return;
    const clip=await this.buffers[name],c=this.ctx;
    if(!clip){this.tone(412,.39,.3,396);return}
    const src=c.createBufferSource(),vol=c.createGain();src.buffer=clip;src.playbackRate.value=rate;
    src.connect(vol);vol.gain.value=gain;vol.connect(this.master);src.start();
  }
  tone(f,len,strength,end=f,type='sine',delay=0){
    const c=this.ctx,src=c.createOscillator(),v=c.createGain(),a=c.currentTime+delay;
    src.type=type;src.frequency.setValueAtTime(f,a);src.frequency.exponentialRampToValueAtTime(end,a+len*.81);
    v.gain.setValueAtTime(.0001,a);v.gain.exponentialRampToValueAtTime(strength,a+.008);v.gain.exponentialRampToValueAtTime(.0001,a+len);
    src.connect(v);v.connect(this.master);src.start(a);src.stop(a+len+.025);
  }
  noise(f,e,d,v,attack=.016,q=.57){
    const c=this.ctx,n=c.createBufferSource(),a=c.currentTime,b=c.createBiquadFilter(),gain=c.createGain();
    n.buffer=this.air;b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f,a);b.frequency.exponentialRampToValueAtTime(e,a+d);
    gain.gain.setValueAtTime(.0001,a);gain.gain.linearRampToValueAtTime(v,a+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,a+d);
    n.connect(b);b.connect(gain);gain.connect(this.master);n.start(a);n.stop(a+d);
  }
  play(event){
    if(!this.ctx||!this.enabled||this.ctx.state!=='running')return;
    const e=typeof event==='string'?{type:event}:event,k=e.type,t=this.ctx.currentTime;
    if(t<(this.gates[k]||0))return;
    this.gates[k]=t+({bump:.28,pickup:.16,horn:.86,wave:.18,hit:.25,shield:.17,tap:.047}[k]||.11);
    switch(k){
      case 'horn':this.sample(e.train?'express':'beep',e.train?.59:.6);break;
      case 'win':this.sample('cheer',.81);this.tone(554,.522,.156,1180);this.noise(1311,6188,.6,.082,.097);break;
      case 'tap':this.tone(622,.093,.109,911);break;
      case 'boost':this.noise(321,3900,1.76,.248,.264);this.tone(134,.74,.092,428,'triangle');break;
      case 'pickup':this.tone(580,.142,.166,1276);this.tone(1234,.221,.09,1570,'sine',.062);break;
      case 'tick':this.tone(492,.22,.26,492);break;
      case 'start':this.tone(921,.685,.289,945);break;
      case 'scoop':if(!e.got)this.noise(1800,440,.318,.105);break;
      case 'land':this.noise(456,102,.67,.32);this.tone(163,.263,.205,64,'triangle');break;
      case 'wave':this.noise(2966,221,.86,.23,.024,1.6);this.tone(489,.611,.25,65);break;
      case 'block':case 'shield':this.noise(618,4258,.526,.125,.113,2.1);this.tone(588,.37,.104,1158);break;
      case 'hit':case 'bump':this.tone(166,.209,.299,68,'triangle');this.noise(1066,198,.24,.208);break;
      case 'pop':this.tone(331,.226,.209,1108);break;
      case 'slip':this.tone(625,.37,.104,234);break;
      case 'heal':case 'rescue':case 'arrive':this.tone(362,.586,.154,1154);break;
      case 'shrink':this.tone(880,.302,.136,712);this.tone(880,.302,.126,712,'sine',.31);break;
      case 'outside':if(e.id===0)this.tone(392,.21,.095,285);break;
      case 'out':this.tone(332,.497,.119,217);break;
      case 'lap':case 'unlocked':this.tone(740,.337,.15,1712);break;
    }
  }
  motor(speed=0,car=1){
    if(!this.ctx)return;
    const c=this.ctx;
    if(!this.engine){
      const v=c.createGain(),f=c.createBiquadFilter();
      v.gain.value=0;f.frequency.value=350;f.Q.value=1.4;v.connect(f);f.connect(this.master);
      const oscillators=['triangle','sawtooth','sine'].map(type=>{const n=c.createOscillator();n.type=type;n.connect(v);n.start();return n});
      this.engine={v,f,oscillators};
    }
    const {v,f,oscillators}=this.engine,rate=clamp(speed/16,0,1),time=c.currentTime;
    const electric=[0,2,3,7].includes(car);
    const power=rate>0&&this.enabled?rate*(electric?.016:.028):0;
    v.gain.setTargetAtTime(power,time,.086);
    if(!power)return;
    const base=electric?95+rate*218:38+rate*88;
    oscillators.forEach((o,i)=>o.frequency.setTargetAtTime(base*[1,1.009,2.007][i],time,.072));
    f.frequency.setTargetAtTime((electric?240:164)+rate*365,time,.127);
  }
}
