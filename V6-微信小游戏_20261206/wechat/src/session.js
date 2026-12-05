'use strict';
const KEY='pretend-office-wechat-v6-1';
class Session {
 constructor(engine,host){this.engine=engine;this.host=host;this.foreground=true;this.last=null;this.accumulator=0;this.savedStamp='';this.error='';this.saveLocked=false;}
 load(){try{const data=this.host.getStorageSync(KEY);if(data){this.engine.restore(typeof data==='string'?data:JSON.stringify(data));this.engine.pause();this.last=null;return true;}}catch(e){this.error='存档读取失败，请先备份后再重开。';this.saveLocked=true;}return false;}
 save(){if(this.saveLocked)return false;try{this.host.setStorageSync(KEY,this.engine.serialize());const s=this.engine.s;this.savedStamp=s.week+'/'+s.day+'/'+Math.floor((s.shift?.t??0)/5);this.error='';return true;}catch(e){this.error='进度未能保存，请复制存档备份。';return false;}}
 frame(now){if(!Number.isFinite(now))return;if(this.last===null){this.last=now;return;}const dt=Math.max(0,Math.min(.25,(now-this.last)/1000));this.last=now;if(!this.foreground||!this.engine.playable()){this.accumulator=0;return;}this.accumulator+=dt;while(this.accumulator>=.05&&this.engine.playable()){this.engine.advance(.05);this.accumulator-=.05;}const s=this.engine.s,stamp=s.week+'/'+s.day+'/'+Math.floor((s.shift?.t??0)/5);if(stamp!==this.savedStamp||!this.engine.playable())this.save();}
 hide(){this.foreground=false;this.last=null;this.accumulator=0;this.engine.pause();this.save();}
 show(){this.foreground=true;this.last=null;this.accumulator=0;}
 resume(){this.engine.resume();this.last=null;this.accumulator=0;this.save();}
 act(fn){if(!this.foreground)return false;const result=fn(this.engine);this.save();return result;}
 resetAccepted(){this.saveLocked=false;this.error='';this.save();}
}
module.exports={Session,KEY};
