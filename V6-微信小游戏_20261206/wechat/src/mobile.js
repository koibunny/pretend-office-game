'use strict';
const G=require('../shared/engine'),config=require('../shared/config'),art=require('../shared/art'),map=require('../shared/asset-map'),{Assets}=require('./assets'),{Session,KEY}=require('./session'),{UI}=require('./ui');
require('./panels')(UI);
function createGame(host){
 const app={host,canvas:host.createCanvas(),engine:new G.Engine(config,art),art,ready:false};app.assets=new Assets(host,map);app.session=new Session(app.engine,host);const restored=app.session.load();app.ui=new UI(app);if(restored)app.ui.overlay='resume';
 const initialClips=['typing','walk_s','boss_game','boss_walk_s','cat_idle','xiaoli_walk_s','zhangjie_walk_s','laozhou_walk_s'];const critical=['assets/base/office-scene-ready.png',art.animation.props.foodBowl.file,...initialClips.map(id=>{const c=art.animation.clips.find(c=>c.id===id);return art.animation.images.find(s=>s.id===c.sheet).file;})];
 app.boot=()=>Promise.all([...new Set(critical)].map(file=>app.assets.load(file))).then(()=>{app.ready=true;app.ui.ready=true;app.ui.draw();}).catch(()=>{app.assets.error='有一份素材未能加载，请点击重试。';app.ui.draw();});app.retry=()=>{app.assets.retry();app.boot();};
 app.reset=()=>{try{host.setStorageSync(KEY+'-backup',app.engine.serialize());}catch{}const meta=app.engine.s.meta;app.engine=new G.Engine(config,art);app.engine.s.meta=meta;app.session.engine=app.engine;app.ui.engine=app.engine;app.ui.overlay=null;app.ui.view=null;app.ui.scroll=0;app.ui.selected=null;app.ui.weekendChoice=null;app.session.resetAccepted();app.session.act(e=>e.start());app.ui.draw();};
 const point=event=>{const p=event.changedTouches?.[0]||event.touches?.[0];return p?{x:p.clientX??p.pageX??p.x,y:p.clientY??p.pageY??p.y}:null;};
 host.onTouchStart(event=>{const p=point(event);if(p)app.ui.pointerDown(p.x,p.y);});host.onTouchMove(event=>{const p=point(event);if(p)app.ui.pointerMove(p.x,p.y);});host.onTouchEnd(event=>{const p=point(event);if(p)app.ui.pointerUp(p.x,p.y);});host.onTouchCancel(()=>app.ui.pointerCancel());
 host.onHide(()=>{app.ui.pointerCancel();app.session.hide();});host.onShow(()=>{app.session.show();if(app.ready&&['work','overtime'].includes(app.engine.s.phase)){app.ui.overlay='resume';app.ui.scroll=0;}app.ui.draw();});if(host.onWindowResize)host.onWindowResize(()=>{app.ui.resize();app.ui.draw();});if(host.onMemoryWarning)host.onMemoryWarning(()=>app.assets.evict(true));
 let lastPaint=0;function frame(){const now=Date.now();if(app.session.foreground){if(app.ready)app.session.frame(now);if(now-lastPaint>=30||app.ui.touch){app.ui.draw();lastPaint=now;}}requestAnimationFrame(frame);}app.boot();requestAnimationFrame(frame);return app;
}
module.exports={createGame};
