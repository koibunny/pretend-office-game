(()=>{'use strict';
const G=window.OfficeGame,A=window.V6Art,R=window.V6AnimRuntime,E=window.V6EventRuntime,AI=window.OfficeAI,$=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),frames=new Map(A.atlas.images.flatMap(s=>s.frames.map(f=>[f.name,f]))),clips=new Map(A.animation.clips.map(c=>[c.id,c])),sheets=new Map(A.animation.images.map(s=>[s.id,s])),images=new Map(),SAVE='pretend-office-v6-play-1';
let engine=new G.Engine(window.V6Config,A),view=null,overlay=null,priorPause=false,selectedPiece=null,weekendSelection=null,ready=false,lastPanel='',lastModal='',lastCtx='',saveError='',sound=false,audioContext=null,lastNotice='',lastWarning=false,lastLogLen=0,lastShiftKey='',drag=null,suppressClick=0,saveAt=0,activeNpcId=null,aiBusy=false,aiTestMsg='',lastChatSeenId='';
const npcChats=new Map(),npcMoodAt=new Map();
const NPC_PROFILES={
 xiaoli:{name:'小李',dept:'main',deptLabel:'综合办公区',role:'资深摸鱼搭子',persona:'热心机灵，爱帮你盯总监动向，说话轻松幽默'},
 zhangjie:{name:'张姐',dept:'main',deptLabel:'综合办公区',role:'行政老员工',persona:'温柔体贴，熟悉公司八卦和下午茶，总劝大家别太拼'},
 laozhou:{name:'老周',dept:'main',deptLabel:'综合办公区',role:'项目组长',persona:'老练沉稳，懂职场生存法则，偶尔主持短会'},
 akai:{name:'阿凯',dept:'main',deptLabel:'综合办公区',role:'运营专员',persona:'敲键盘飞快，表面卷王其实也在刷剧'},
 xiaomei:{name:'小美',dept:'main',deptLabel:'综合办公区',role:'文案策划',persona:'细心爱喝奶茶，擅长吐槽奇葩需求'},
 dapeng:{name:'大鹏',dept:'main',deptLabel:'综合办公区',role:'数据分析',persona:'直爽幽默，整天和表格打交道'},
 linlin:{name:'琳琳',dept:'main',deptLabel:'综合办公区',role:'产品经理',persona:'温和健谈，坐在小摸斜对面，对各部门都很熟'},
 linjie:{name:'财务林姐',dept:'finance',deptLabel:'财务部',role:'财务主管',persona:'精明利落但对小摸不错，熟悉报销与核账'},
 xiaowang:{name:'出纳小王',dept:'finance',deptLabel:'财务部',role:'财务出纳',persona:'说话严谨带点冷幽默，最怕单据对不上'},
 zhaomgr:{name:'赵经理',dept:'meeting_room',deptLabel:'大会议室',role:'部门经理',persona:'爱用互联网黑话开会复盘，但其实挺好说话'},
 aqiang:{name:'技术阿强',dept:'tech',deptLabel:'技术研发部',role:'后端架构师',persona:'极客范儿，喜欢写自动化脚本帮大家偷懒'},
 xiaochen:{name:'前端小陈',dept:'tech',deptLabel:'技术研发部',role:'前端开发',persona:'爱喝黑咖啡，喜欢吐槽改不完的像素细节'},
 xiaowu:{name:'测试小吴',dept:'tech',deptLabel:'技术研发部',role:'测试工程师',persona:'眼神极尖，一眼就能看出页面差异'},
 susu:{name:'设计苏苏',dept:'design',deptLabel:'设计市场部',role:'主视觉设计',persona:'审美在线、性格爽快，擅长灯箱校稿和排版'},
 ajie:{name:'市场阿杰',dept:'design',deptLabel:'设计市场部',role:'市场推广',persona:'社牛话多，消息灵通，满脑子创意点子'}
};
function nearbyNpc(maxDist=98){const w=engine.s.shift;if(!w||w.travel.length)return null;const p=engine.position().position;let best=null,bd=maxDist;for(const[id,prof]of Object.entries(NPC_PROFILES)){const ap=actorPos[id];if(!ap)continue;const d=Math.hypot(p[0]-ap[0],p[1]-ap[1]);if(d<bd){bd=d;best={id,...prof,pos:ap};}}return best;}
const bubbles=new Map(),actorPos={hero:[314,861],boss:[215,318],xiaoli:[556,659],zhangjie:[555,1200],laozhou:[582,957],linjie:[1265,434],aqiang:[1405,764],susu:[1316,1272],cat:[845,1246]},keys=new Set(),joy={vx:0,vy:0},cam={x:0,y:0,w:G.WORLD_W,h:G.WORLD_H,inited:false},vis={moving:false,actKind:null,actAt:0,fx:null,caughtAt:0,lastModal:'',secretFlashAt:0,lastSecret:false,tapMark:null,wasTravel:false,standAt:0,bossAngle:Math.PI/2,bossActive:false,lastBeatAt:0,wasSpotted:false,lastFxAt:-1};
let navPtr=null;
function syncCamera(focusX){const stage=$('stage'),cv=$('world');if(!stage||!cv)return;const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;const landscape=r.width>=r.height*1.08;const w=landscape?G.WORLD_W:Math.max(660,Math.min(G.WORLD_W,Math.round(G.WORLD_H*r.width/r.height))),h=G.WORLD_H;cam.w=w;cam.h=h;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}if(w>=G.WORLD_W-4){cam.x=0;cam.y=0;cam.inited=true;}else{const tx=Math.max(0,Math.min(G.WORLD_W-w,focusX-w/2));cam.x=cam.inited?cam.x+(tx-cam.x)*.18:tx;cam.y=0;cam.inited=true;}}
const toPct=(wx,wy)=>[(wx-cam.x)/cam.w*100,(wy-cam.y)/cam.h*100];
// NPC patrol loops are solved on the same navigation grid, so they never walk through desks or walls.
const NPC_ROUTES=[
 [[556,692],[670,520],[450,520],[460,300],[600,250],[670,520],[556,692]],
 [[555,1250],[365,1185],[555,1185],[555,1000],[695,900],[695,700],[695,900],[555,1000],[555,1250]],
 [[682,938],[695,700],[670,520],[450,520],[450,698],[695,700],[682,938]]
].map(loop=>G.chainPath(loop));
// Fourteen office workstations across Main Wing & East Wing; each includes chair/desk foreground clipping so coworkers sit cleanly inside furniture.
const OFFICE_SEATS={
 tl:{p:[294,659],cutY:654,clip:{round:[269,609,50,45,11]}},
 tr:{p:[556,659],cutY:655,clip:{round:[531,609,50,47,11]}},
 ml:{p:[112,769],cutY:766,clip:{round:[86,718,51,48,11]}},
 bl:{p:[116,955],cutY:952,clip:{round:[91,904,50,48,11]}},
 mr:{p:[571,794],cutY:790,clip:{rects:[[494,754,112,48],[506,735,56,44]]}},
 br:{p:[582,957],cutY:954,clip:{round:[557,906,50,48,11]}},
 // East Wing workstations (Finance, Conference, Tech R&D, Design Studio)
 fin_n:{p:[1265,434],cutY:430,clip:{round:[1240,386,50,44,10]}},
 fin_s:{p:[1265,311],cutY:295,clip:{rects:[[1204,274,132,44],[1238,256,56,38]]}},
 conf_s:{p:[1625,326],cutY:318,clip:{rects:[[1576,296,98,52]]}},
 tech_t:{p:[1405,764],cutY:758,clip:{round:[1380,716,50,44,10]}},
 tech_bl:{p:[1405,930],cutY:924,clip:{round:[1380,882,50,44,10]}},
 tech_br:{p:[1690,930],cutY:924,clip:{round:[1665,882,50,44,10]}},
 des_l:{p:[1322,1274],cutY:1272,clip:{round:[1325,1224,26,54,8]}},
 des_r:{p:[1660,1274],cutY:1272,clip:{round:[1636,1224,26,54,8]}}
};
const DESK_MATES=[
 {id:'akai',seat:'tl',clip:'xiaoli_sit_n',filter:'saturate(.42) brightness(.94) contrast(1.06)',phase:0.4},
 {id:'xiaomei',seat:'ml',clip:'zhangjie_sit_n',filter:'hue-rotate(-26deg) saturate(1.08) brightness(.97)',phase:1.7},
 {id:'dapeng',seat:'bl',clip:'xiaoli_sit_n',filter:'hue-rotate(-20deg) saturate(1.16) brightness(.96)',phase:3.1},
 {id:'linlin',seat:'mr',clip:'zhangjie_sit_s',filter:'hue-rotate(-14deg) saturate(.92) brightness(1.03)',phase:4.5},
 // East Wing coworkers
 {id:'linjie',seat:'fin_n',clip:'zhangjie_sit_n',filter:'hue-rotate(-34deg) saturate(1.05) brightness(.98)',phase:0.9},
 {id:'xiaowang',seat:'fin_s',clip:'xiaoli_sit_s',filter:'saturate(.55) brightness(.96)',phase:2.2},
 {id:'zhaomgr',seat:'conf_s',clip:'laozhou_sit_s',filter:'sepia(.25) brightness(.96)',phase:3.6},
 {id:'aqiang',seat:'tech_t',clip:'xiaoli_sit_n',filter:'saturate(.35) brightness(.88) contrast(1.08)',phase:1.2},
 {id:'xiaochen',seat:'tech_bl',clip:'xiaoli_sit_n',filter:'hue-rotate(14deg) saturate(.88) brightness(.98)',phase:2.8},
 {id:'xiaowu',seat:'tech_br',clip:'zhangjie_sit_n',filter:'saturate(.45) brightness(.95)',phase:4.1},
 {id:'susu',seat:'des_l',clip:'zhangjie_sit_w',filter:'hue-rotate(-18deg) saturate(1.05) brightness(1.01)',phase:1.5},
 {id:'ajie',seat:'des_r',clip:'xiaoli_sit_e',filter:'hue-rotate(-15deg) saturate(1.08) brightness(.96)',phase:3.4}
];
const NPC_DESKS={xiaoli:{seat:'tr',clip:'xiaoli_sit_n',cycle:42000,sitEnd:.62,offset:0,phase:1.1},laozhou:{seat:'br',clip:'laozhou_sit_n',cycle:46000,sitEnd:.60,offset:18000,phase:2.6}};
const time=n=>{n=Math.max(0,Math.ceil(n));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');},dayLabel=d=>['','周一','周二','周三','周四','周五','周六','周日'][d]||'周一',art=(id,cls='icon')=>{const f=frames.get(id);return f?`<img class="art ${cls}" src="${f.slice}" alt="${esc(f.label)}" draggable="false">`:'';},button=(label,action,cls='primary',attrs='')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
function beep(kind='tap'){if(!sound)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const t=audioContext.currentTime;if(kind==='print'){for(let i=0;i<3;i++){const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='square';o.frequency.setValueAtTime(240+i*60,t+i*.11);g.gain.setValueAtTime(.014,t+i*.11);g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.08);o.connect(g);g.connect(audioContext.destination);o.start(t+i*.11);o.stop(t+i*.11+.09);}return;}const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(kind==='warn'?520:kind==='win'?760:450,t);o.frequency.exponentialRampToValueAtTime(kind==='warn'?360:kind==='win'?980:600,t+.1);g.gain.setValueAtTime(.025,t);g.gain.exponentialRampToValueAtTime(.0001,t+.16);o.connect(g);g.connect(audioContext.destination);o.start(t);o.stop(t+.18);}catch{}}
function heartbeat(intensity){if(!sound||intensity<=.35)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const t=audioContext.currentTime,vol=.022+.038*intensity;for(const[off,f0,f1]of[[0,68,42],[.14,56,36]]){const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t+off);o.frequency.exponentialRampToValueAtTime(f1,t+off+.11);g.gain.setValueAtTime(vol,t+off);g.gain.exponentialRampToValueAtTime(.0001,t+off+.13);o.connect(g);g.connect(audioContext.destination);o.start(t+off);o.stop(t+off+.14);}}catch{}}
function save(){try{if(engine.s.phase!=='intro')localStorage.setItem(SAVE,engine.serialize());saveError='';}catch{saveError='浏览器未允许保存，请在暂停菜单导出存档。';}saveAt=engine.s.shift?.t??0;}
let stored=null;try{stored=localStorage.getItem(SAVE);sound=localStorage.getItem(SAVE+'-sound')==='true';if(stored){engine.restore(stored);engine.pause();overlay='resume';}}catch(error){saveError=error.message+' 可导入备份或开始新游戏。';engine=new G.Engine(window.V6Config,A);stored=null;}
lastNotice=engine.s.notice||'';lastLogLen=engine.s.logs.length;
function clearBubbles(){for(const b of bubbles.values())b.el.remove();bubbles.clear();clearScoldBubbles();}
function clearScoldBubbles(){$('bubbles')?.querySelectorAll('.scold-bubble').forEach(el=>el.remove());}
function scoldInfo(){const s=engine.s,m=s.modal;if(overlay||!m||!['caught','teaching'].includes(m.type))return null;const kind=m.kind||'desk';const heroPos=kind==='empty'?[308,756]:kind==='visual'?engine.position().position:[...G.NODES.desk];const bossPos=engine.boss().position,bossOnLeft=bossPos[0]<heroPos[0];let bossLine='“小摸，你刚才在干什么？！”',heroLine='糟、糟了……';if(m.type==='teaching'){bossLine=m.kind?`“${m.reason}！下不为例！”`:'“这次任务超时了，下回抓紧点！”';heroLine='明白，下次一定注意…';}else if(kind==='desk'){bossLine='“好啊小摸，上班还在工位摸鱼？！”';heroLine='我、我刚想切回表格…';}else if(kind==='empty'){bossLine='“小摸！工位人呢？跑哪去了？！”';heroLine='总监我马上回来…';}else if(kind==='visual'){bossLine='“小摸！让我逮个正着，干嘛呢？！”';heroLine='完蛋，躲慢了一步…';}return{type:m.type,kind,heroPos,bossPos,bossOnLeft,bossLine,heroLine,reason:m.reason||m.text,dockTop:(heroPos[1]+bossPos[1])/2>1020};}
function syncScoldBubbles(scold,now){const layer=$('bubbles');if(!layer)return;for(const b of bubbles.values())b.el.remove();bubbles.clear();const key=scold.type+'|'+scold.bossLine+'|'+scold.heroLine;let bEl=layer.querySelector('.scold-boss-bubble'),hEl=layer.querySelector('.scold-hero-bubble');if(!bEl||bEl.dataset.key!==key){clearScoldBubbles();bEl=document.createElement('div');bEl.className='bubble scold-bubble scold-boss-bubble';bEl.dataset.key=key;bEl.innerHTML=`<span class="bubble-who">总监</span><span>${esc(scold.bossLine)}</span>`;layer.append(bEl);hEl=document.createElement('div');hEl.className='bubble scold-bubble scold-hero-bubble';hEl.dataset.key=key;hEl.innerHTML=`<span class="bubble-who">小摸</span><span>${esc(scold.heroLine)}</span>`;layer.append(hEl);}
 const place=(el,p,yOff,prefer,below=false)=>{const[px,py]=toPct(p[0],below?p[1]+yOff:p[1]-yOff),x=Math.max(8,Math.min(92,px)),y=below?Math.max(12,Math.min(90,py)):Math.max(8,Math.min(84,py)),align=x<24?'align-left':x>76?'align-right':prefer;el.classList.remove('align-left','align-center','align-right','bubble-below');el.classList.add(align);if(below)el.classList.add('bubble-below');el.style.left=x+'%';el.style.top=y+'%';};
 place(bEl,scold.bossPos,scold.bossPos[1]<240?20:116,scold.bossOnLeft?'align-right':'align-left',false);
 place(hEl,scold.heroPos,106,scold.bossOnLeft?'align-left':'align-right',false);
 const bR=bEl.getBoundingClientRect(),hR=hEl.getBoundingClientRect();
 if(bR.width&&hR.width&&bR.left<hR.right+6&&bR.right>hR.left-6&&bR.top<hR.bottom+6&&bR.bottom>hR.top-6){
  if(scold.heroPos[1]<1140)place(hEl,scold.heroPos,16,'align-center',true);
  else{const stR=$('stage').getBoundingClientRect(),liftPx=Math.max(0,bR.bottom-hR.top+10);bEl.style.top=Math.max(6,(parseFloat(bEl.style.top)-liftPx/stR.height*100))+'%';}
 }
}
function say(speaker,text,tone='hero',duration=2800){const layer=$('bubbles');if(!layer||!text)return;const existing=bubbles.get(speaker);if(existing)existing.el.remove();const el=document.createElement('div'),who={boss:'总监',cat:'年糕'}[speaker]||NPC_PROFILES[speaker]?.name;el.className='bubble bubble-'+tone+' align-center';el.innerHTML=(who?`<span class="bubble-who">${who}</span>`:'')+`<span>${esc(text)}</span>`;layer.append(el);const entry={speaker,el,until:performance.now()+duration};bubbles.set(speaker,entry);positionBubble(entry,performance.now());}
function positionBubble(entry,now){const pos=actorPos[entry.speaker]||actorPos.hero,yOffset=entry.speaker==='cat'?58:112,[px,py]=toPct(pos[0],pos[1]-yOffset),x=Math.max(8,Math.min(92,px)),y=Math.max(10,Math.min(86,py)),align=x<24?'align-left':x>76?'align-right':'align-center';entry.el.classList.remove('align-left','align-center','align-right');entry.el.classList.add(align);entry.el.style.left=x+'%';entry.el.style.top=y+'%';entry.el.classList.toggle('fading',entry.until-now<380);}
function syncBubbles(now=performance.now()){for(const[speaker,entry]of bubbles){if(now>=entry.until){entry.el.remove();bubbles.delete(speaker);}else positionBubble(entry,now);}$('hero-label').style.opacity=bubbles.has('hero')?'0':'1';}
function routeNotice(){const s=engine.s,w=s.shift,shiftKey=w?s.week+'-'+s.day:'';if(shiftKey!==lastShiftKey){lastShiftKey=shiftKey;clearBubbles();}if(s.logs.length<lastLogLen)lastLogLen=s.logs.length;for(let i=lastLogLen;i<s.logs.length;i++){const lg=s.logs[i];if(lg.type==='visit_pass')say('boss','嗯，表现不错。','boss',2400);else if(lg.type==='visit_fake')say('boss','算了，先回办公室。','boss',2200);}lastLogLen=s.logs.length;if(s.notice!==lastNotice){const n=s.notice;lastNotice=n;if(/准时交付|答对了|打印装订完毕|翻出/.test(n))beep('win');if(!w||s.phase==='intro'||s.modal?.type==='caught'||s.modal?.type==='teaching')return;if(n.includes('财务林姐'))say('linjie',n.replace(/^财务林姐[：:]\s*/,''),'npc',3400);else if(n.includes('技术阿强'))say('aqiang',n.replace(/^技术阿强[：:]\s*/,''),'npc',3400);else if(n.includes('设计苏苏'))say('susu',n.replace(/^设计苏苏[：:]\s*/,''),'npc',3400);else if(n.includes('小李'))say('xiaoli',n.replace(/^小李[：:]\s*/,''),'npc',3400);else if(n.includes('张姐'))say('zhangjie',n.replace(/^张姐[：:]\s*/,''),'npc',3400);else if(n.includes('年糕'))say('cat',n.includes('叫了')?'喵~! 快喂我一口!':n,'cat',2600);else if(n.includes('老板巡楼'))say('laozhou','老板在巡楼，都打起精神！','npc',3200);else if(n.includes('躲进障碍物'))say('hero','呼…躲进掩体盲区了！','hero bubble-good',2200);else if(n.includes('总监朝这边看了'))say('boss','嗯？你在那干嘛呢！','boss bubble-urgent',2400);else if(n.includes('总监出门了'))say('boss','我出去转一圈，都认真点！','boss',3000);else if(/^总监|训话结束/.test(n))say('boss',n,'boss',2800);else if(/准时交付|答对了|刚好赶上|发现一处|领到了|反驳成功|找到了|秘密确认|补交完成|翻出|打印|校对|标出/.test(n))say('hero',n,'hero bubble-good',2900);else if(/不对|还没|无法|不足|已满|已售罄|先到|先抵达|先回|先处理|先完成|冷却|扣|逾期|未到场|离开公务|旧凭证/.test(n))say('hero',n,'hero bubble-warn',2600);else say('hero',n,'hero',2500);}}
function modalOpen(type){if(overlay)return;priorPause=type==='pause'?false:engine.s.paused;engine.pause();overlay=type;view=null;keys.clear();hideJoystick();save();render();}
function modalClose(){overlay=null;engine.s.paused=priorPause;keys.clear();render();save();}
function reset(){try{localStorage.setItem(SAVE+'-backup',engine.serialize());}catch{}const meta=engine.s.meta;engine=new G.Engine(window.V6Config,A);engine.s.meta=meta;overlay=null;view=null;weekendSelection=null;selectedPiece=null;lastPanel=lastModal=lastCtx='';keys.clear();hideJoystick();vis.fx=null;vis.tapMark=null;vis.actKind=null;vis.lastSecret=false;clearBubbles();engine.start();lastNotice=engine.s.notice||'';lastLogLen=engine.s.logs.length;save();render();}
const tintedCache=new Map();
function getTintedFrame(sheetId,idx,im,src,filter){const key=sheetId+'|'+idx+'|'+filter;let c=tintedCache.get(key);if(c)return c;c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.filter=filter;g.drawImage(im,src.x,src.y,src.width,src.height,0,0,src.width,src.height);tintedCache.set(key,c);return c;}
function drawActor(ctx,id,t,p,zoom=1,flipX=false,opts=null){const c=clips.get(id);if(!c)return;const sheet=sheets.get(c.sheet),sample=R.sample(c,t),f=sheet.frames[sample.index],im=images.get(sheet.file);if(!im)return;const src=f.source,scale=c.scale*zoom;ctx.save();ctx.imageSmoothingEnabled=false;if(opts?.cutY){ctx.beginPath();ctx.rect(0,0,G.WORLD_W,opts.cutY);ctx.clip();}if(flipX){ctx.translate(Math.round(p[0]),0);ctx.scale(-1,1);ctx.translate(-Math.round(p[0]),0);}const x=Math.round(p[0]+(src.x-f.pivot.x)*scale),width=Math.round(src.width*scale);const tex=opts?.filter?getTintedFrame(c.sheet,sample.index,im,src,opts.filter):im,sx=opts?.filter?0:src.x,sy=opts?.filter?0:src.y;if(c.bodyScaleY){const cut=c.bodySplitY[sample.slot],factor=c.bodyScaleY[sample.slot],splitY=Math.round(p[1]+(cut-f.pivot.y)*scale*factor),topY=Math.round(p[1]+(cut-f.pivot.y)*scale*factor+(src.y-cut)*scale),bottomY=Math.round(p[1]+(src.y+src.height-f.pivot.y)*scale*factor),cutOff=cut-src.y;ctx.drawImage(tex,sx,sy+cutOff,src.width,src.height-cutOff,x,splitY,width,bottomY-splitY);ctx.drawImage(tex,sx,sy,src.width,cutOff,x,topY,width,splitY-topY);}else ctx.drawImage(tex,sx,sy,src.width,src.height,x,Math.round(p[1]+(src.y-f.pivot.y)*scale),width,Math.round(src.height*scale));ctx.restore();}
function drawSeatOverlay(ctx,scene,seat){if(!seat?.clip)return;ctx.save();ctx.beginPath();if(seat.clip.round){const[x,y,w,h,r]=seat.clip.round;if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);}if(seat.clip.rects)for(const[x,y,w,h]of seat.clip.rects)ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(scene,0,0,G.WORLD_W,G.WORLD_H);ctx.restore();}
// 小摸's chair is on the far (north) side of his desk and the monitor's back faces the camera,
// so every seated pose there must face the viewer. The hero_desk sheet only has back views; remap to front-facing art.
clips.set('desk_front',{...clips.get('cover_s'),id:'desk_front',indices:[9,10,11,10],durationMs:1600,loop:true});
clips.set('xiaoli_sit_n',{...clips.get('xiaoli_walk_n'),id:'xiaoli_sit_n',indices:[7,7,10,7],durationMs:2600,loop:true});
clips.set('zhangjie_sit_n',{...clips.get('zhangjie_walk_n'),id:'zhangjie_sit_n',indices:[7,7,10,7],durationMs:2800,loop:true});
clips.set('laozhou_sit_n',{...clips.get('laozhou_walk_n'),id:'laozhou_sit_n',indices:[7,7,10,7],durationMs:3000,loop:true});
clips.set('zhangjie_sit_s',{...clips.get('zhangjie_comfort'),id:'zhangjie_sit_s',indices:[0,0,0,23,0,0],durationMs:4600,loop:true});
clips.set('xiaoli_sit_s',{...clips.get('xiaoli_lookout_enter'),id:'xiaoli_sit_s',indices:[0,0,0,17,0,0],durationMs:4400,loop:true});
clips.set('laozhou_sit_s',{...clips.get('laozhou_inspect'),id:'laozhou_sit_s',indices:[0,0,20,21,0,0],durationMs:5000,loop:true});
clips.set('zhangjie_sit_w',{...clips.get('zhangjie_walk_w'),id:'zhangjie_sit_w',indices:[13,13,16,13],durationMs:3200,loop:true});
clips.set('xiaoli_sit_e',{...clips.get('xiaoli_walk_e'),id:'xiaoli_sit_e',indices:[19,19,22,19],durationMs:3200,loop:true});
const SLICE_SCALE=.36;
function drawSlice(ctx,name,p){const f=frames.get(name),im=f&&images.get(f.slice);if(!im)return;const w=Math.round(im.width*SLICE_SCALE),h=Math.round(im.height*SLICE_SCALE);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,Math.round(p[0]-w/2),Math.round(p[1]-h),w,h);ctx.restore();}
function frontDesk(pose,now){const w=engine.s.shift,seat=G.NODES.desk;if(Math.hypot(pose.p[0]-seat[0],pose.p[1]-seat[1])>30||(w&&(w.travel.length||vis.moving)&&pose.clip!=='stand'))return pose;const p=pose.p;
 switch(pose.clip){
  case'typing':return{clip:'desk_front',p,ms:pose.ms};
  case'phone':return{clip:'game',p,ms:pose.ms};
  case'movie':{const period=w?.activity==='fast_movie'?700:1600;return{slice:Math.floor(now/period)%3===2?'movie_reaction':'movie_idle',p};}
  case'sleep':return{slice:'sleep',p,bob:Math.round(Math.sin(now/600)*1.5)};
  case'wake':return{slice:'wake',p};
  case'cover':case'movie_close':return{clip:'cover_s',p,ms:pose.ms};
  case'sit':return{slice:'sit_transition',p};
  case'stand':return{slice:'stand_transition',p};
  default:return pose;}}function eventSample(kind,t){const config=A.content.eventAnimations[kind];if(!config)return null;if(config.sequence)return E.sequenceAt(A.animation.eventSequences.find(s=>s.id===config.sequence),t);const c=clips.get(config.clip);return{clip:c.id,time:t%(c.durationMs+600)};}
function heroPose(t,now){const w=engine.s.shift;if(!w)return{clip:'typing',p:G.NODES.desk,ms:0};const pos=engine.position(),task=engine.main();if(w.travel.length||vis.moving){if(vis.standAt&&now-vis.standAt<240&&!w.freePos&&w.origin==='desk')return{clip:'stand',p:pos.position,ms:(now-vis.standAt)*2};const dir=pos.direction||'s';return{clip:task?.picked?(dir==='s'?'carry':'carry_'+dir):'walk_'+dir,p:pos.position,ms:t};}if(engine.s.modal?.type==='caught'||engine.s.modal?.type==='teaching')return{clip:'caught',p:pos.position,ms:now-vis.caughtAt};if(w.sitting>0)return{clip:'sit',p:pos.position,ms:(.5-w.sitting)*1000};if(w.recover>0&&w.transition)return{clip:w.transition.clip,p:pos.position,ms:(w.t-w.transition.at)*1000};if(vis.fx&&now-vis.fx.at<vis.fx.dur)return{clip:vis.fx.clip,p:pos.position,ms:now-vis.fx.at};if(w.activity){if(w.activity==='feed'&&now-vis.actAt<600)return{clip:'feed_enter',p:pos.position,ms:now-vis.actAt};const clip=({fast_movie:'movie',phone:'phone',movie:'movie',sleep:'sleep',call:'call',game:'game',smoke:'smoke',feed:'feed'})[w.activity]||'typing';return{clip,p:pos.position,ms:w.activity==='fast_movie'?t*1.6:t};}if(w.node==='desk'&&!w.freePos)return{clip:'typing',p:pos.position,ms:t};const dir=pos.direction||'s';if(task?.picked)return{clip:dir==='s'?'carry':'carry_'+dir,p:pos.position,ms:140};return{clip:'walk_'+dir,p:pos.position,ms:140};}
function drawCoverBrackets(ctx,r,color,lw=3,len=14){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.lineCap='round';const[x1,y1,x2,y2]=r;ctx.beginPath();ctx.moveTo(x1,y1+len);ctx.lineTo(x1,y1);ctx.lineTo(x1+len,y1);ctx.moveTo(x2-len,y1);ctx.lineTo(x2,y1);ctx.lineTo(x2,y1+len);ctx.moveTo(x1,y2-len);ctx.lineTo(x1,y2);ctx.lineTo(x1+len,y2);ctx.moveTo(x2-len,y2);ctx.lineTo(x2,y2);ctx.lineTo(x2,y2-len);ctx.stroke();ctx.restore();}
function drawBossVision(ctx,bv,heroPos,now){const vig=$('tension-vignette');
 if(!bv.active){vis.bossActive=false;vis.wasSpotted=false;if(vig){vig.style.opacity='0';vig.classList.remove('spotted');}return;}
 if(!vis.bossActive){vis.bossAngle=bv.angle;vis.bossActive=true;}else{let d=(bv.angle-vis.bossAngle)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;vis.bossAngle+=d*.22;}
 const spotted=bv.exposed||bv.detect>0,sway=spotted||bv.state==='reprimand'?0:Math.sin(now/680)*(bv.state==='checking'?.2:.09),ang=vis.bossAngle+sway;
 const poly=G.visionPolygon(bv.origin,ang,bv.range,bv.halfAngle);
 const[ox,oy]=bv.origin;
 ctx.save();
 ctx.beginPath();ctx.moveTo(poly[0][0],poly[0][1]);for(let i=1;i<poly.length;i++)ctx.lineTo(poly[i][0],poly[i][1]);ctx.closePath();
 const grad=ctx.createRadialGradient(ox,oy,10,ox,oy,bv.range);
 if(spotted){const p=.58+.12*Math.sin(now/105);grad.addColorStop(0,`rgba(232,28,24,${p.toFixed(2)})`);grad.addColorStop(.62,'rgba(218,30,22,.32)');grad.addColorStop(1,'rgba(190,18,16,.10)');}
 else if(bv.state==='returning'){grad.addColorStop(0,'rgba(232,126,42,.30)');grad.addColorStop(.65,'rgba(225,112,34,.15)');grad.addColorStop(1,'rgba(215,96,28,.04)');}
 else{const p=.46+.08*Math.sin(now/240);grad.addColorStop(0,`rgba(238,88,36,${p.toFixed(2)})`);grad.addColorStop(.62,'rgba(235,116,32,.25)');grad.addColorStop(1,'rgba(220,76,28,.07)');}
 ctx.fillStyle=grad;ctx.fill();
 ctx.lineWidth=spotted?3.8:2.6;ctx.strokeStyle=spotted?'rgba(255,46,34,.95)':bv.state==='returning'?'rgba(236,138,52,.52)':'rgba(242,92,38,.86)';ctx.stroke();
 // Clipped radar range rings + moving scan wave inside the visibility polygon
 ctx.clip();
 ctx.strokeStyle=spotted?'rgba(255,210,200,.36)':'rgba(255,236,190,.28)';ctx.lineWidth=1.8;ctx.setLineDash([7,7]);
 for(const rad of[95,185,270]){ctx.beginPath();ctx.arc(ox,oy,rad,ang-bv.halfAngle-.1,ang+bv.halfAngle+.1);ctx.stroke();}
 ctx.setLineDash([]);
 const pulseR=((now*0.16)%bv.range);
 ctx.strokeStyle=spotted?'rgba(255,140,125,.55)':'rgba(255,220,140,.40)';ctx.lineWidth=3;ctx.beginPath();ctx.arc(ox,oy,pulseR,ang-bv.halfAngle,ang+bv.halfAngle);ctx.stroke();
 const sweepOff=Math.sin(now/520)*(bv.halfAngle*.74),sAng=ang+sweepOff;
 ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,bv.range,sAng-.13,sAng+.13);ctx.closePath();
 ctx.fillStyle=spotted?'rgba(255,150,135,.26)':'rgba(255,232,170,.20)';ctx.fill();
 ctx.restore();
 // Highlight usable nearby cover obstacles when hero is away from desk
 if(!engine.safe()){for(const r of G.COVER_RECTS){const cx=(r[0]+r[2])/2,cy=(r[1]+r[3])/2;if(Math.hypot(cx-heroPos[0],cy-heroPos[1])<220)drawCoverBrackets(ctx,r,'rgba(98,218,186,.45)',2.5,12);}}
 if(bv.blocked){if(bv.coverRect){const r=bv.coverRect;ctx.save();ctx.fillStyle='rgba(78,224,186,.16)';ctx.strokeStyle='rgba(82,232,192,.92)';ctx.lineWidth=3;ctx.fillRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);ctx.strokeRect(r[0],r[1],r[2]-r[0],r[3]-r[1]);ctx.restore();}
  ctx.save();ctx.strokeStyle='rgba(92,232,194,.85)';ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(heroPos[0],heroPos[1]-3,27,11,0,0,Math.PI*2);ctx.stroke();ctx.restore();}
 if(vig){vig.style.opacity=Math.min(1,bv.tension*1.05).toFixed(2);vig.classList.toggle('spotted',spotted);}
 if(spotted&&!vis.wasSpotted)beep('warn');vis.wasSpotted=spotted;
 if(engine.playable()&&bv.tension>.35){const gap=Math.max(410,960-bv.tension*540);if(now-vis.lastBeatAt>=gap){vis.lastBeatAt=now;heartbeat(bv.tension);}}
}
function drawDetectionOverlay(ctx,bv,heroPos,now){if(!bv.active||bv.detect<=0)return;
 const[ox,oy]=bv.origin;
 ctx.save();ctx.strokeStyle='rgba(255,68,54,.82)';ctx.lineWidth=3;ctx.setLineDash([8,8]);ctx.lineDashOffset=-(now/24)%16;ctx.beginPath();ctx.moveTo(ox,oy-54);ctx.lineTo(heroPos[0],heroPos[1]-48);ctx.stroke();ctx.restore();
 const gx=ox,gy=oy-118,r=21;
 ctx.save();ctx.fillStyle='rgba(36,12,10,.82)';ctx.beginPath();ctx.arc(gx,gy,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=5;ctx.beginPath();ctx.arc(gx,gy,r-3,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#ff4838';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.arc(gx,gy,r-3,-Math.PI/2,-Math.PI/2+Math.PI*2*bv.detect);ctx.stroke();
 ctx.fillStyle='#fff6eb';ctx.font='900 24px Microsoft YaHei,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',gx,gy+1);ctx.restore();
}
function drawScoldSpotlight(ctx,scold,now){const mx=(scold.heroPos[0]+scold.bossPos[0])/2,my=(scold.heroPos[1]+scold.bossPos[1])/2-38,pulse=1+Math.sin(now/180)*.035;
 ctx.save();const grad=ctx.createRadialGradient(mx,my,82*pulse,mx,my,420);grad.addColorStop(0,'rgba(255,232,198,0)');grad.addColorStop(.52,'rgba(32,14,12,.22)');grad.addColorStop(1,'rgba(16,10,12,.58)');ctx.fillStyle=grad;ctx.fillRect(0,0,G.WORLD_W,G.WORLD_H);
 // Ground emphasis rings under Boss (angry crimson) and 小摸 (nervous amber).
 const[bx,by]=scold.bossPos,[hx,hy]=scold.heroPos;
 ctx.strokeStyle='rgba(232,56,40,.72)';ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(bx,by-3,30+Math.sin(now/140)*2,12,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='rgba(248,202,92,.65)';ctx.lineWidth=2.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.ellipse(hx,hy-3,26,10,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
 ctx.restore();
}
function drawScoldFX(ctx,scold,now){const[bx,by]=scold.bossPos,[hx,hy]=scold.heroPos,dir=scold.bossOnLeft?1:-1;
 // 1. Pulsing comic anger vein mark (💢) near Boss's temple.
 const ax=bx+dir*26,ay=by-92,s=.92+Math.sin(now/105)*.14;
 ctx.save();ctx.translate(ax,ay);ctx.scale(s,s);ctx.strokeStyle='#fff4ea';ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';
 const vein=()=>{for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.beginPath();ctx.moveTo(sx*10,sy*2.5);ctx.lineTo(sx*3,sy*3);ctx.lineTo(sx*2.5,sy*10);ctx.stroke();}};
 vein();ctx.strokeStyle='#e02e24';ctx.lineWidth=3.2;vein();ctx.restore();
 // 2. Shouting impact bursts between Boss and 小摸 synced to reprimand mouth frames.
 const phase=(now-vis.caughtAt)%1300;
 if(phase>240&&phase<1040){const sx=bx+dir*32,sy=by-64,wob=Math.sin(now/55)*3;
  ctx.save();ctx.strokeStyle='#d83224';ctx.lineWidth=3.5;ctx.lineCap='round';
  for(const[a,len]of[[-.34,15],[0,19],[.34,15]]){const ca=Math.cos(a)*dir,sa=Math.sin(a);ctx.beginPath();ctx.moveTo(sx+ca*8,sy+sa*8+wob*.2);ctx.lineTo(sx+ca*(8+len),sy+sa*(8+len)+wob*.4);ctx.stroke();}
  ctx.restore();}
 // 3. Sliding blue comic sweat drop (💧) by 小摸's temple.
 const dropT=((now/720)%1),dx=hx-dir*24,dy=hy-84+dropT*16,alpha=dropT<.15?dropT/.15:dropT>.8?(1-dropT)/.2:1;
 ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#5cc8ff';ctx.strokeStyle='#1b4c73';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(dx,dy-9);ctx.quadraticCurveTo(dx+7,dy+1,dx,dy+7);ctx.quadraticCurveTo(dx-7,dy+1,dx,dy-9);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#ffffffcc';ctx.beginPath();ctx.arc(dx-1.8,dy,1.6,0,Math.PI*2);ctx.fill();ctx.restore();
}
function activeTaskStations(){const w=engine.s.shift,t=engine.main()||w?.tasks.find(q=>q.status==='late');if(!w||!t||t.late)return[];const out=[];
 if(t.kind==='fetch'){
  if(t.picked!==t.target){for(const id of['shelf_a','shelf_b','shelf_c'])if(!(t.searched||[]).includes(id))out.push({st:G.STATIONS.find(x=>x.id===id),tag:id==='shelf_a'?'A柜':id==='shelf_b'?'B柜':'C柜',priority:true});}
  else if(!t.printed)out.push({st:G.STATIONS.find(x=>x.id==='copier'),tag:'打印装订 +10☺',priority:true});
 }else if(t.kind==='math'){
  if(!t.deptHelped){out.push({st:G.STATIONS.find(x=>x.id==='finance_desk'),tag:'财务核账 -6题',priority:true});out.push({st:G.STATIONS.find(x=>x.id==='tech_server'),tag:'脚本速算 -5题',priority:false});}
 }else if(t.kind==='difference'){
  if(!t.printed)out.push({st:G.STATIONS.find(x=>x.id==='copier'),tag:'打印校对稿',priority:true});
  if(!t.deptHelped)out.push({st:G.STATIONS.find(x=>x.id==='design_light'),tag:'灯箱校稿',priority:true});
 }else if(t.kind==='puzzle'){
  if(!t.printed)out.push({st:G.STATIONS.find(x=>x.id==='copier'),tag:'打原图 +提示',priority:false});
  if(!t.deptHelped){out.push({st:G.STATIONS.find(x=>x.id==='tech_server'),tag:'脚本归位 2块',priority:true});out.push({st:G.STATIONS.find(x=>x.id==='design_light'),tag:'样稿排版 2块',priority:true});}
 }
 return out.filter(x=>x.st);}
function drawAmbientEastFX(ctx,now){
 // Subtle twinkling server rack status LEDs in R&D Dept.
 ctx.save();
 for(let r=0;r<2;r++){const bx=1636+r*82;for(let row=0;row<5;row++){const by=596+row*18,on=Math.sin(now/240+r*2.1+row*1.4)>.1;ctx.fillStyle=on?(row%2?'#4ef2c2':'#57b8ff'):'#1d4a44';ctx.fillRect(bx,by,5,3);ctx.fillRect(bx+10,by,4,3);}}
 // Soft warm pulse on Design Studio illuminated lightbox tables.
 const glow=.10+Math.sin(now/900)*.04;ctx.fillStyle=`rgba(190,238,255,${glow.toFixed(3)})`;ctx.fillRect(1456,1055,108,56);ctx.fillRect(1460,1184,98,108);
 ctx.restore();
}
function drawStations(ctx,now){const items=activeTaskStations();if(!items.length)return;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 for(const{st,tag,priority}of items){
  const[mx,my]=st.marker,bob=Math.sin(now/260+mx*.02)*4,ring=18+Math.sin(now/220)*3.5;
  // Ground pulsing target ring at interaction stand point
  ctx.strokeStyle=priority?'rgba(244,174,52,.82)':'rgba(98,196,174,.72)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(st.pos[0],st.pos[1]-2,ring,ring*.42,0,0,Math.PI*2);ctx.stroke();
  // Floating pill badge above physical object
  const py=my+bob-16;
  ctx.font='800 16px Microsoft YaHei,sans-serif';const label=st.icon+' '+tag,tw=ctx.measureText(label).width+20;
  ctx.fillStyle=priority?'rgba(255,248,220,.95)':'rgba(238,252,248,.93)';ctx.strokeStyle=priority?'#d28326':'#2c7868';ctx.lineWidth=2.5;
  ctx.beginPath();if(ctx.roundRect)ctx.roundRect(mx-tw/2,py-14,tw,28,14);else ctx.rect(mx-tw/2,py-14,tw,28);ctx.fill();ctx.stroke();
  ctx.fillStyle=priority?'#6a3908':'#1d4f44';ctx.fillText(label,mx,py+1);
 }
 ctx.restore();
}
function drawStationFX(ctx,w,now){const fx=w?.stationFx,printing=w?.activity==='print_slack'||(fx?.kind==='print'&&w.t-fx.at<fx.dur);
 if(fx&&fx.at!==vis.lastFxAt){vis.lastFxAt=fx.at;if(fx.kind==='print')beep('print');}
 if(printing){
  // Glowing scanner sweep across the photocopier + animated ejected paper sheets!
  const sweep=((now%900)/900),sx=812+sweep*92;
  ctx.save();
  ctx.fillStyle='rgba(84,242,188,.55)';ctx.fillRect(sx,414,8,44);
  ctx.fillStyle='rgba(120,255,212,.22)';ctx.fillRect(810,414,96,44);
  for(let i=0;i<3;i++){const u=((now/520+i/3)%1),px=818-u*42,py=436-Math.sin(u*Math.PI)*24+u*10;ctx.save();ctx.globalAlpha=1-u*.75;ctx.translate(px,py);ctx.rotate(-u*.45);ctx.fillStyle='#fffef8';ctx.strokeStyle='#2c3e50';ctx.lineWidth=1.8;ctx.fillRect(-9,-6,18,12);ctx.strokeRect(-9,-6,18,12);ctx.fillStyle='#7f9bb2';ctx.fillRect(-6,-3,10,2);ctx.fillRect(-6,1,12,2);ctx.restore();}
  ctx.restore();
 }
 if(!fx||w.t-fx.at>=fx.dur)return;
 const p=Math.min(1,(w.t-fx.at)/fx.dur),[mx,my]=fx.pos;
 ctx.save();
 if(fx.kind==='search'){
  for(let i=0;i<2;i++){const u=Math.min(1,p*1.4-i*.25);if(u<=0)continue;const fy=my-10-u*28,fxX=mx+(i?14:-14);ctx.globalAlpha=1-u*.6;ctx.fillStyle=i?'#e06a4a':'#4b84c8';ctx.strokeStyle='#223044';ctx.lineWidth=2;ctx.fillRect(fxX-9,fy-11,18,22);ctx.strokeRect(fxX-9,fy-11,18,22);}
 }else if(fx.kind!=='print'){
  const fy=my-18-p*32;ctx.globalAlpha=1-p*.5;ctx.fillStyle='#2c9b6b';ctx.font='900 26px Microsoft YaHei,sans-serif';ctx.textAlign='center';ctx.fillText('✓',mx,fy);
 }
 // Crisp progress bar above station
 ctx.globalAlpha=1;const bw=76,bh=9,bx=mx-bw/2,by=my-46;
 ctx.fillStyle='rgba(20,38,32,.78)';ctx.fillRect(bx-2,by-2,bw+4,bh+4);
 ctx.fillStyle='#f6d464';ctx.fillRect(bx,by,bw*p,bh);
 ctx.restore();
}
function syncRoomLabels(){document.querySelectorAll('#room-labels .room-label').forEach(el=>{const wx=Number(el.dataset.wx),wy=Number(el.dataset.wy);if(!Number.isFinite(wx))return;const[px,py]=toPct(wx,wy);el.hidden=px<-2||px>102;el.style.left=px+'%';el.style.top=py+'%';});}
function paint(){if(!ready)return;const ctx=$('world').getContext('2d'),s=engine.s,w=s.shift,t=(w?.t??0)*1000,now=performance.now(),scene=images.get('assets/base/office-scene-ready.png');
 if((s.modal?.type==='caught'||s.modal?.type==='teaching')&&vis.lastModal!==s.modal.type)vis.caughtAt=now;vis.lastModal=s.modal?.type||'';
 const scold=scoldInfo();
 let hero=frontDesk(heroPose(t,now),now);const boss=engine.boss(),bv=engine.bossVision(),task=engine.main(),seen=!!(task?.seenSecret||s.secret);
 syncCamera(scold?(scold.heroPos[0]+scold.bossPos[0])/2:hero.p[0]);
 ctx.imageSmoothingEnabled=false;
 const shakeMs=scold?now-vis.caughtAt:999,shake=shakeMs<280?(1-shakeMs/280)*5:0;
 ctx.save();ctx.translate(-Math.round(cam.x),-Math.round(cam.y));
 if(shake>.2)ctx.translate(Math.round(Math.sin(now/24)*shake),Math.round(Math.cos(now/31)*shake*.6));
 ctx.drawImage(scene,0,0,G.WORLD_W,G.WORLD_H);
 drawAmbientEastFX(ctx,now);
 if((w?.activity||null)!==vis.actKind){if(vis.actKind&&!w?.activity&&!w?.travel?.length&&!vis.moving){const endMap={call:['hangup',400,null],smoke:['stub',800,null],game:['lock',400,null],feed:['feed_exit',600,'cat_end']}[vis.actKind];if(endMap)vis.fx={clip:endMap[0],at:now,dur:endMap[1],cat:endMap[2]};}vis.actKind=w?.activity||null;vis.actAt=now;}
 if(vis.fx&&now-vis.fx.at>=vis.fx.dur)vis.fx=null;
 if(w?.travel?.length&&w.origin==='desk'&&!vis.wasTravel)vis.standAt=now;vis.wasTravel=!!w?.travel?.length;
 if(w?.travel.length&&!scold){ctx.save();ctx.strokeStyle='#f8f4bea0';ctx.lineWidth=8;ctx.setLineDash([9,12]);ctx.lineCap='round';ctx.beginPath();const p=engine.position().position;ctx.moveTo(...p);for(let i=0;i<w.travel.length;i++){const seg=w.travel[i],pts=i===0?engine.partialPoints(seg,seg.end==='a'):(seg.end==='a'?[...seg.points].reverse():seg.points);for(const q of pts)ctx.lineTo(...q);}ctx.stroke();ctx.restore();}
 else if(!vis.moving)vis.tapMark=null;
 if(vis.tapMark&&w?.travel?.length&&!scold&&now-vis.tapMark.at<2500){ctx.save();const pulse=14+Math.sin(now/140)*3;ctx.strokeStyle='#28594cc0';ctx.lineWidth=4;ctx.beginPath();ctx.arc(vis.tapMark.x,vis.tapMark.y,pulse,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#faf5de90';ctx.beginPath();ctx.arc(vis.tapMark.x,vis.tapMark.y,6,0,Math.PI*2);ctx.fill();ctx.restore();}
 if(scold){const shiv=now-vis.caughtAt<900?Math.sin(now/36)*2.1:Math.sin(now/130)*.6;hero={clip:'caught',p:[scold.heroPos[0]+shiv,scold.heroPos[1]],ms:now-vis.caughtAt};const vig=$('tension-vignette');if(vig){vig.style.opacity='.48';vig.classList.remove('spotted');}}
 else drawBossVision(ctx,bv,hero.p,now);
 if(seen&&!vis.lastSecret&&s.day===4&&boss.state==='office')vis.secretFlashAt=now;vis.lastSecret=seen;
 actorPos.hero=scold?scold.heroPos:hero.p;actorPos.boss=scold?scold.bossPos:boss.position;actorPos.cat=[845,1246];
 let bossClip='boss_walk_'+boss.direction,bossMs=t;
 if(boss.state==='office'){if(vis.secretFlashAt&&now-vis.secretFlashAt<1000){bossClip='boss_caught';bossMs=now-vis.secretFlashAt;}else bossClip='boss_game';}
 else if(boss.state==='reprimand'){bossClip='boss_reprimand';bossMs=(now-vis.caughtAt)%1300;}
 else if(boss.state==='checking'){bossClip='boss_walk_w';bossMs=140;}
 let catClip='cat_idle',catMs=t;
 if(w?.event?.kind==='cat_meow'){catClip='cat_meow';catMs=now%1000;}
 else if(w?.activity==='feed'){if(now-vis.actAt<600){catClip='cat_begin';catMs=now-vis.actAt;}else catClip='cat_eat';}
 else if(vis.fx?.cat==='cat_end'){catClip='cat_end';catMs=now-vis.fx.at;}
 else if((t%18000)>=16500){catClip='cat_stretch';catMs=(t%18000)-16500;}
 const bgActors=[{id:catClip,p:actorPos.cat,t:catMs}],fgActors=[{id:hero.clip,slice:hero.slice,bob:hero.bob,p:hero.p,t:hero.ms,kind:'hero'},{id:bossClip,p:scold?scold.bossPos:boss.position,t:bossMs,flipX:!!scold?.bossOnLeft,kind:'boss'}];
 const bossP=scold?scold.bossPos:boss.position;
 const typeBob=(seatP,phase)=>{const alert=boss.state!=='office'&&Math.hypot(bossP[0]-seatP[0],bossP[1]-seatP[1])<195;const spd=alert?125:230,amp=alert?1.35:0.85;return Math.round(Math.sin(now/spd+phase)*amp);};
 for(const m of DESK_MATES){const seat=OFFICE_SEATS[m.seat];actorPos[m.id]=seat.p;bgActors.push({id:m.clip,p:[seat.p[0],seat.p[1]+typeBob(seat.p,m.phase)],sortY:seat.p[1],t:now+m.phase*1000,filter:m.filter,seat});}
 const npcRoutes=NPC_ROUTES;
 for(const[i,id]of['xiaoli','zhangjie','laozhou'].entries()){
  const kind=s.modal?.type==='event'?s.modal.kind:w?.event?.kind,actor={lookout:'xiaoli',coworker_task:'xiaoli',afternoon_tea:'zhangjie',comfort:'zhangjie',meeting:'laozhou',owner_inspection:'laozhou'}[kind];
  const deskDef=NPC_DESKS[id];
  if(actor===id){const sample=eventSample(kind,t);if(sample){const pos=[458,720+i*45];actorPos[id]=pos;bgActors.push({id:sample.clip,p:pos,t:sample.time});continue;}}
  if(deskDef){
   const u=((t+deskDef.offset)%deskDef.cycle)/deskDef.cycle;
   if(u<deskDef.sitEnd){const seat=OFFICE_SEATS[deskDef.seat];actorPos[id]=seat.p;bgActors.push({id:deskDef.clip,p:[seat.p[0],seat.p[1]+typeBob(seat.p,deskDef.phase)],sortY:seat.p[1],t:now+deskDef.phase*1000,seat});continue;}
   const motion=R.along(npcRoutes[i],(u-deskDef.sitEnd)/(1-deskDef.sitEnd));actorPos[id]=motion.position;bgActors.push({id:id+'_walk_'+motion.direction,p:motion.position,t});continue;
  }
  const motion=R.along(npcRoutes[i],((t+i*6000)%36000)/36000);actorPos[id]=motion.position;bgActors.push({id:id+'_walk_'+motion.direction,p:motion.position,t});
 }
 const drawList=list=>{for(const actor of list.sort((a,b)=>(a.sortY??a.p[1])-(b.sortY??b.p[1]))){if(!actor.seat){ctx.save();ctx.fillStyle='#173d3520';ctx.beginPath();ctx.ellipse(actor.p[0],actor.p[1]-4,20,7,0,0,Math.PI*2);ctx.fill();ctx.restore();}if(actor.slice)drawSlice(ctx,actor.slice,[actor.p[0],actor.p[1]+(actor.bob||0)]);else drawActor(ctx,actor.id,actor.t,actor.p,1,!!actor.flipX,actor.seat||actor.filter?{filter:actor.filter,cutY:actor.seat?.cutY}:null);if(actor.seat)drawSeatOverlay(ctx,scene,actor.seat);}};
 const bowl=images.get(A.animation.props.foodBowl.file);
 if(scold){drawList(bgActors);ctx.drawImage(bowl,862,1223,28,28*bowl.height/bowl.width);drawScoldSpotlight(ctx,scold,now);drawList(fgActors);}
 else{drawList([...bgActors,...fgActors]);ctx.drawImage(bowl,862,1223,28,28*bowl.height/bowl.width);}
 if(hero.p[0]>204&&hero.p[0]<430&&hero.p[1]>828&&hero.p[1]<960){ctx.save();ctx.beginPath();ctx.rect(206,842,220,91);if(hero.p[0]<274)ctx.rect(206,834,64,70);ctx.clip();ctx.drawImage(scene,0,0,G.WORLD_W,G.WORLD_H);ctx.restore();}
 if(boss.position[1]<365&&boss.position[0]>100&&boss.position[0]<315){ctx.save();ctx.beginPath();ctx.rect(104,348,206,70);ctx.clip();ctx.drawImage(scene,0,0,G.WORLD_W,G.WORLD_H);ctx.restore();}
 if(!scold){drawStations(ctx,now);drawStationFX(ctx,w,now);}
 if(scold)drawScoldFX(ctx,scold,now);else drawDetectionOverlay(ctx,bv,hero.p,now);
 if(!scold&&w?.activity&&w.prompt){ctx.save();ctx.fillStyle='#fff0aa';ctx.font='bold 35px Microsoft YaHei';ctx.textAlign='center';ctx.fillText('!',hero.p[0],hero.p[1]-106);ctx.restore();}
 ctx.restore();
 syncRoomLabels();
 const hiddenCover=!scold&&bv.blocked&&!engine.safe(),actTxt=w?.activity?({phone:'摸鱼',movie:'电影',fast_movie:'快进',sleep:'眯会',call:'电话',game:'蹲坑打游戏',smoke:'透气',feed:'喂猫',print_slack:'假装打印',finance_chat:'财务唠嗑',pretend_meet:'假装复盘',tech_script:'蹭写脚本',design_browse:'翻画册'})[w.activity]:'';
 $('hero-label').classList.toggle('stealth-hidden',hiddenCover);
 const[hxPct,hyPct]=toPct(hero.p[0],hero.p[1]-106);
 $('hero-label').style.left=hxPct+'%';$('hero-label').style.top=hyPct+'%';$('hero-label').textContent=hiddenCover?(actTxt?'🛡 隐蔽 · '+actTxt:'🛡 隐蔽中'):(actTxt?'小摸 · '+actTxt:'小摸');
 if(scold){$('hero-label').style.opacity='0';syncScoldBubbles(scold,now);}else{clearScoldBubbles();syncBubbles(now);}
 const portrait=$('event-portrait');if(portrait){const kind=s.modal?.kind||w?.event?.kind,sample=eventSample(kind,(now%120000));if(sample){const pc=portrait.getContext('2d');pc.clearRect(0,0,240,280);drawActor(pc,sample.clip,sample.time,[120,245],1.85);}}
}
function hud(title){return`<div class="panel-hud row"><b>${title}</b><div class="row"><span class="live-left panel-timer"></span><button data-action="close-panel" class="icon-button" aria-label="收起窗口">×</button></div></div>`;}
function taskPanel(t){const s=engine.s,w=s.shift;if(!t)return'';const late=t.status==='late',name=G.TITLES[t.kind];let body='';const header=hud((late?'补交 · ':'')+name)+`<div class="row" style="margin-bottom:8px"><span class="tag">${late?'进度保留 · +8心情':'按时 +15心情'}</span><span class="live-left" data-deadline="${t.deadline}">${late?'不计薪':time(t.deadline-w.t)}</span></div>`;
 if(t.kind==='math'){const q=t.equations[t.answers];body=`<div class="row"><span class="tag">${t.answers} / 20</span></div>${!late&&!t.deptHelped?`<div class="task-scene-bar"><button data-station="finance_desk">🧮 去财务部核账 (-6题)</button><button data-station="tech_server">💻 去技术部跑脚本 (-5题)</button></div>`:''}<div class="question">${q.a} ${q.op} ${q.b} = ?</div><output class="answer" aria-live="polite">${t.input||'?'}</output><div class="keypad">${[1,2,3,4,5,6,7,8,9,'clear',0,'confirm'].map(k=>`<button data-digit="${k}" class="${k==='confirm'?'primary':''}">${k==='clear'?'清空':k==='confirm'?'确认':k}</button>`).join('')}</div>`;}
 if(t.kind==='puzzle'){const f=frames.get(t.picture);body=`<img class="art puzzle-reference" src="${f.slice}" alt="拼图参考图"><div class="puzzle" style="--n:${t.n}">${t.tiles.map((tile,i)=>`<button data-piece="${i}" class="${t.locked[i]?'locked':''} ${selectedPiece===i||t.hint?.from===i?'selected':''} ${t.hint?.to===i?'hint-to':''}" style="background-image:url('${f.slice}');background-position:${tile%t.n/(t.n-1)*100}% ${Math.floor(tile/t.n)/(t.n-1)*100}%" aria-label="拼图位置${i+1}${t.locked[i]?'，已锁定':''}" aria-disabled="${t.locked[i]}"></button>`).join('')}</div><div class="row"><span class="tag">${t.locked.filter(Boolean).length} / ${t.tiles.length}</span>${button('提示 '+(t.hints??0),'hint','secondary',!t.hints?'disabled':'')}</div>${!late&&(!t.deptHelped||!t.printed)?`<div class="task-scene-bar">${!t.deptHelped?`<button data-station="tech_server">💻 技术部脚本归位</button><button data-station="design_light">🎨 设计部样稿排版</button>`:''}${!t.printed?`<button data-station="copier">🖨 打印原图 (+1提示)</button>`:''}</div>`:''}`;}
 if(t.kind==='difference'){body=`<div class="row" style="margin-bottom:6px"><span class="tag">已找 ${t.found.length} / ${t.level.changedSlots.length}</span></div>${!late&&(!t.printed||!t.deptHelped)?`<div class="task-scene-bar">${!t.printed?`<button data-station="copier">🖨 打印校对稿 (标1处)</button>`:''}${!t.deptHelped?`<button data-station="design_light">🎨 设计部灯箱校稿</button>`:''}</div>`:''}${[t.level.a,t.level.b].map(list=>`<div class="difference-board">${list.map((id,i)=>`<button data-difference="${i}" class="${t.found.includes(i)?'found':''}" aria-label="差异物件${i+1}">${art(id,'')}</button>`).join('')}</div>`).join('')}`;}
 if(t.kind==='fetch'){if(late)body=`<div class="card row">${art(t.target,'target-art')}<div><h3>电子领物</h3><span class="tag">${t.electronic} / 2</span></div></div>${button(t.electronic?'核对提交':'登记领物','electronic','primary wide')}`;else{const room=w.node===t.room&&!w.travel.length;body=`<div class="card row">${art(t.target,'target-art')}<div><h3>目标：${esc(frames.get(t.target).label)}</h3><span class="tag">${t.picked?'已拿：'+esc(frames.get(t.picked).label)+(t.printed?' · 已打印装订':''):'可去资料室直接翻找档案柜'}</span></div></div>${t.picked===t.target&&!t.printed?`<div class="task-scene-bar"><button data-station="copier">🖨 去打印间复印装订 (+10☺/-5疑)</button></div>`:''}${room?`<div class="fetch-grid">${['folder_blue','folder_red','binder_blue_one','binder_blue_two','envelope_closed','usb_blue','paper_clipped','binder_green','stapler_teal'].map(id=>`<button data-pick="${id}" class="${t.picked===id?'picked':''}">${art(id,'')}<small>${esc(frames.get(id).label)}</small></button>`).join('')}</div>${button('带回工位','return','primary wide')}`:`<button class="primary wide" data-go="files">前往资料室 · ${time(engine.route('files').duration)}</button>`}`;}}
 return header+body;
}
function bagPanel(){const s=engine.s;if(s.day>5)return hud('周末背包已封存');return hud('背包 & 补给')+`<div class="row"><span class="tag">背包 ${s.inventory.length}/6</span><span class="tag">☺ ${Math.floor(s.mood)}</span></div><div class="inventory">${s.inventory.map(item=>`<button data-use="${item.id}">${art(G.ITEMS[item.id][1])}${G.ITEMS[item.id][0]}<small style="display:block;margin-top:2px">${['mask','headset','leverage'].includes(item.id)?(item.readyAt<=s.shift.t?'生效中':'2s后生效'):'点击使用'}</small></button>`).join('')||'<p class="sub">背包空空的</p>'}</div>${Object.entries(G.ITEMS).map(([id,item])=>{const reason=engine.buyReason(id);return`<article class="shop-item">${art(item[1])}<div><h3>${item[0]}</h3><p>${item[2]}</p><button data-buy="${id}" ${reason?'disabled':''}>${reason||engine.price(id)+' 心情'}</button></div></article>`;}).join('')}`;}
function aiStatusChip(){const live=AI?.isLive?.();return`<button data-action="ai-config" class="ai-pill" aria-label="DeepSeek 对话配置">${live?'🟢 DeepSeek':'⚙ 配置 DeepSeek'}</button>`;}
function chatPanel(){const w=engine.s.shift,c=engine.ensureChat(),t=engine.main(),msgs=c?.messages||[];
 const quick=t?[
  `收到总监！我正在加紧处理「${G.TITLES[t.kind]}」，保证按时交付。`,
  t.kind==='fetch'?'明白，我现在就去资料室翻柜找件并打印装订！':'正在推进中，马上核对完同步您！',
  '哦，知道了'
 ]:['收到总监，正在工位整理前期材料，随时待命！','好的马上处理','嗯'];
 return`<div class="panel-hud row"><b>💬 总监私聊 · 工作消息</b><div class="row">${aiStatusChip()}<button data-action="close-panel" class="icon-button" aria-label="收起窗口">×</button></div></div>`
 +`<div class="row"><span class="tag">${c?.awaiting?(c.nags>0?`⚠ 总监已催问 ${c.nags} 次`:'⏳ 等待回复总监'):'✅ 暂无待回复消息'}</span>${t?`<button class="ai-pill" data-action="open-chat-task">📝 处理当前任务</button>`:''}</div>`
 +`<div class="chat-thread" id="chat-thread">${msgs.map(m=>`<div class="chat-msg from-${m.from} ${m.urgent?'urgent':''}"><span class="chat-who">${m.from==='boss'?'总监':'小摸'}</span>${esc(m.text)}</div>`).join('')||'<p class="empty-state">暂无消息，任务派发后总监会在这里同步并催进度。</p>'}</div>`
 +`<div class="chat-quick">${quick.map(q=>`<button data-chat-quick="${esc(q)}" ${aiBusy?'disabled':''}>${esc(q.length>18?q.slice(0,18)+'…':q)}</button>`).join('')}</div>`
 +`<div class="chat-form"><input id="chat-input" type="text" maxlength="100" placeholder="${aiBusy?'总监正在输入…':'输入回复给总监（敷衍会被连环追问）'}" ${aiBusy?'disabled':''}><button data-action="send-chat" class="primary" ${aiBusy?'disabled':''}>${aiBusy?'…':'发送'}</button></div>`;
}
function npcPanel(){const prof=NPC_PROFILES[activeNpcId];if(!prof)return'';const msgs=npcChats.get(activeNpcId)||[];
 const topics=['总监现在在哪？安全吗？','手头任务怎么搞最快？','好累啊，摸会鱼聊两句'];
 return`<div class="panel-hud row"><b>💬 ${esc(prof.name)} · ${esc(prof.deptLabel)}</b><div class="row">${aiStatusChip()}<button data-action="close-panel" class="icon-button" aria-label="收起窗口">×</button></div></div>`
 +`<div class="row"><span class="tag">${esc(prof.role)}</span><span class="tag">${esc(prof.persona.slice(0,16))}</span></div>`
 +`<div class="chat-thread" id="npc-thread">${msgs.map(m=>`<div class="chat-msg from-${m.from==='hero'?'hero':'npc'}"><span class="chat-who">${m.from==='hero'?'小摸':esc(prof.name)}</span>${esc(m.text)}</div>`).join('')||`<div class="chat-msg from-npc"><span class="chat-who">${esc(prof.name)}</span>嗨小摸，找我有什么事？</div>`}</div>`
 +`<div class="chat-quick">${topics.map(q=>`<button data-npc-quick="${esc(q)}" ${aiBusy?'disabled':''}>${esc(q)}</button>`).join('')}</div>`
 +`<div class="chat-form"><input id="npc-input" type="text" maxlength="100" placeholder="${aiBusy?prof.name+'正在回复…':'和'+prof.name+'自由聊点什么…'}" ${aiBusy?'disabled':''}><button data-action="send-npc" class="primary" ${aiBusy?'disabled':''}>${aiBusy?'…':'发送'}</button></div>`;
}
function aiSettingsModal(){const c=AI?.getConfig?.()||{enabled:false,apiKey:'',baseUrl:'https://api.deepseek.com',model:'deepseek-chat'};
 return button('×','close-modal','modal-close','aria-label="关闭配置"')+`<h2>🤖 DeepSeek 对话接口</h2><p>按 DeepSeek 官方 API（<code>POST /chat/completions</code> + JSON Output）接入，用于自由解释借口、NPC 自由对话及总监消息追问。未填 Key 时自动使用本地智能模拟。</p><div class="ai-form"><label class="ai-toggle"><span>启用 DeepSeek 实时对话</span><input id="ai-enabled" type="checkbox" ${c.enabled?'checked':''}></label><label>API Key（也可在服务端设置 DEEPSEEK_API_KEY）<input id="ai-key" type="password" placeholder="sk-..." value="${esc(c.apiKey)}"></label><label>Base URL<input id="ai-base" type="url" value="${esc(c.baseUrl)}"></label><label>模型（官方文档推荐 deepseek-chat）<select id="ai-model"><option value="deepseek-chat" ${c.model==='deepseek-chat'?'selected':''}>deepseek-chat（快速对话 / JSON模式）</option><option value="deepseek-reasoner" ${c.model==='deepseek-reasoner'?'selected':''}>deepseek-reasoner（深度思考）</option></select></label></div><p class="toast-small">${esc(aiTestMsg||'官方接口文档：https://api-docs.deepseek.com')}</p><div class="action-row">${button('测试连通性','ai-test','secondary')}${button('保存配置','ai-save','primary')}</div>`;
}
async function submitWorkChat(text){const clean=String(text||'').trim();if(!clean||aiBusy||!engine.playable())return;
 const w=engine.s.shift,c=engine.ensureChat(),t=engine.main();
 aiBusy=true;lastPanel='';render();
 const lastBoss=[...(c.messages||[])].reverse().find(m=>m.from==='boss')?.text||'';
 const prog=t?(t.kind==='math'?t.answers+'/20':t.kind==='puzzle'?t.locked.filter(Boolean).length+'/'+t.tiles.length:t.kind==='difference'?t.found.length+'/'+t.level.changedSlots.length:(t.picked?'已取件':'待取件')):'无';
 const verdict=AI?await AI.replyWorkChat({suspicion:w.suspicion,taskTitle:t?G.TITLES[t.kind]:'',taskProgress:prog,pendingPrompt:lastBoss,playerText:clean,nags:c.nags,history:c.messages}):null;
 aiBusy=false;
 if(engine.s.shift){engine.replyChat(clean,verdict);if(verdict?.reply)say('boss',verdict.reply,verdict.quality==='good'?'boss':'boss bubble-urgent',3200);}
 lastPanel='';save();render();const th=$('chat-thread');if(th)th.scrollTop=th.scrollHeight;
}
async function submitNpcChat(text){const clean=String(text||'').trim(),prof=NPC_PROFILES[activeNpcId];if(!clean||!prof||aiBusy||!engine.playable())return;
 const list=npcChats.get(activeNpcId)||[];list.push({from:'hero',text:clean});if(list.length>24)list.splice(0,list.length-24);npcChats.set(activeNpcId,list);
 say('hero',clean,'hero',2400);aiBusy=true;lastPanel='';render();
 const w=engine.s.shift,t=engine.main(),boss=engine.boss(),hour=w?Math.min(17*60,9*60+Math.min(w.t,w.duration)/w.duration*480):540;
 const clock=Math.floor(hour/60).toString().padStart(2,'0')+':'+Math.floor(hour%60).toString().padStart(2,'0');
 const res=AI?await AI.talkNpc({npcId:activeNpcId,npcName:prof.name,dept:prof.dept,deptLabel:prof.deptLabel,role:prof.role,persona:prof.persona,playerText:clean,history:list,gameContext:{bossState:boss.state,taskTitle:t?G.TITLES[t.kind]:'空闲',clock}}):{reply:'加油小摸，注意看总监位置！',moodDelta:2};
 aiBusy=false;
 list.push({from:'npc',text:res.reply});if(list.length>24)list.splice(0,list.length-24);
 say(activeNpcId,res.reply,'npc',3600);
 const lastGain=npcMoodAt.get(activeNpcId)??-999;
 if(w&&res.moodDelta>0&&w.t-lastGain>=25){npcMoodAt.set(activeNpcId,w.t);engine.addMood(res.moodDelta,'npc_chat');}
 lastPanel='';save();render();const th=$('npc-thread');if(th)th.scrollTop=th.scrollHeight;
}
async function submitCustomExcuse(text){const clean=String(text||'').trim(),m=engine.s.modal;if(!clean||aiBusy||m?.type!=='caught')return;
 aiBusy=true;vis.fx={clip:'explain',at:performance.now(),dur:900,cat:null};lastModal='';render();
 const res=AI?await AI.judgeExcuse({place:m.place,node:m.node,catchKind:m.kind,taskTitle:m.taskKind?G.TITLES[m.taskKind]:'',suspicion:engine.s.shift?.suspicion||0,excuseText:clean}):null;
 aiBusy=false;
 if(engine.s.modal?.type==='caught'){engine.resolveExcuse(clean,res||{});}
 lastModal='';save();render();
}
function activityName(kind){return({phone:'玩手机',movie:'看电影',fast_movie:'快进电影',sleep:'打瞌睡',call:'打电话',game:'打游戏',smoke:'透口气',feed:'喂年糕',print_slack:'假装打印',finance_chat:'财务唠嗑',pretend_meet:'假装复盘',tech_script:'蹭写脚本',design_browse:'翻画册'})[kind]||'工作中';}
function contextHTML(){const s=engine.s,w=s.shift;if(!w||!engine.playable()||['bag','chat','npc'].includes(view)||(s.taskOpen&&engine.current()))return'';const pending=w.tasks.filter(t=>t.status==='late'),near=engine.nearbyStation(),nearNpc=nearbyNpc(),t=engine.main();let html='';
 if(w.activity){html+=`<span class="hud-rate-pill">${activityName(w.activity)} +${engine.rate().toFixed(1)}/s · ×${w.quality.toFixed(1)}</span>`;if(w.prompt)html+=button('✨ 互动!','interact','urgent-action');if(w.activity==='movie')html+=button('⏩ 快进 ×1.2','fast-movie','secondary');}
 else if(!w.travel.length&&w.sitting<=1e-7&&w.recover<=1e-7){
  if(near){const activeSt=activeTaskStations().find(x=>x.st.id===near.id);if(activeSt)html+=`<button class="station-action" data-station="${near.id}">${near.icon} ${activeSt.tag} [E]</button>`;else html+=`<button class="station-action" data-station="${near.id}">${near.icon} ${near.id==='copier'?'打印材料':near.label} [E]</button>`;}
  if(nearNpc)html+=`<button data-talk="${nearNpc.id}">💬 和${esc(nearNpc.name)}聊两句</button>`;
  if(w.node==='desk')html+=[['movie','🎬 看电影'],['phone','📱 玩手机'],['sleep','💤 眯一会']].map(([id,label])=>`<button data-activity="${id}">${label}</button>`).join('');
  else if(['corridor','bathroom','balcony','garden','printer','finance','meeting_room','tech','design'].includes(w.node)){const kind={corridor:'call',bathroom:'game',balcony:'smoke',garden:'feed',printer:'print_slack',finance:'finance_chat',meeting_room:'pretend_meet',tech:'tech_script',design:'design_browse'}[w.node],label={call:'📞 打电话',game:'🎮 打游戏',smoke:'🌬 透口气',feed:'🐱 喂年糕',print_slack:'🖨 假装打印',finance_chat:'☕ 财务唠嗑',pretend_meet:'📊 假装复盘',tech_script:'💻 蹭写脚本',design_browse:'🎨 翻画册'}[kind];html+=button(label,'activity-'+kind,'primary');}
  else if(t&&!t.late){const top=activeTaskStations()[0];if(top)html+=`<button class="station-action" data-station="${top.st.id}">${top.st.icon} ${top.tag}</button>`;}
  if(cam.w<G.WORLD_W-40){const inEast=engine.position().position[0]>=1000;html+=`<button data-go="${inEast?'desk':'east'}">${inEast?'⬅ 回主办公区':'➡ 逛东翼部门'}</button>`;}
 }
 if(!engine.main()&&pending.length)html+=pending.slice(0,2).map(t=>`<button data-backlog="${t.id}">📌 补交·${G.TITLES[t.kind]}</button>`).join('');return html;}
const eventMeta={
 lookout:{who:'小李',tone:'',quote:'总监好像准备出来转了，我先帮你瞄着门口！',chip:'下一条未锁定巡视提前5秒提醒',decline:'先不用',accept:'谢了小李'},
 afternoon_tea:{who:'张姐',tone:'',quote:'休息区刚到下午茶，给你留了一杯，快去拿！',chip:'30秒内到休息区 +15心情 · 放弃 +5心情/-3怀疑',decline:'放弃 (+5☺)',accept:'去休息区'},
 meeting:{who:'老周',tone:'',quote:'大家手头停一下，25秒后同事区开个短会，别缺席。',chip:'同事区坐满15秒 · 怀疑-5 · 缺席-1♥',accept:'去同事区'},
 video_check:{who:'老周',tone:'speech-urgent',quote:'客户突然连线查岗！快把工作画面切出来！',chip:'连续3次切屏(每次2秒) · 成功+20☺/-10疑',accept:'马上切屏'},
 owner_inspection:{who:'老周',tone:'speech-boss',quote:'大老板下来巡楼了，大伙机灵点，预警可能会变短！',chip:'30秒内预警缩短3秒',accept:'知道了'},
 coworker_task:{who:'小李',tone:'',quote:'这5笔急账能顺手帮我核一下吗？请你喝咖啡！',chip:'立得 +25心情 · 额外5道核对',decline:'这次不了',accept:'搭把手'},
 comfort:{who:'张姐',tone:'',quote:'脸色不太好呀，慢慢来，先把状态缓一缓。',chip:'恢复 1 颗心（本周限一次）',decline:'我还能撑',accept:'谢谢张姐 (+1♥)'}
};
function eventModal(m){const e=eventMeta[m.kind];return`<div class="dialogue-row"><div class="dialogue-portrait"><canvas class="event-portrait" id="event-portrait" width="240" height="280" aria-label="配角事件动画"></canvas></div><div class="speech-box ${e.tone}"><span class="speaker-tag">${e.who}</span><p class="speech-quote">“${e.quote}”</p><div class="chips"><span class="chip">${e.chip}</span></div></div></div><div class="action-row">${e.decline?button(e.decline,'event-decline','secondary'):''}${button(e.accept,'event-accept','primary')}</div>`;}
function statsLines(p){return`<div class="report-lines">${[['准时交付',p.stats.onTime+' / 17'],['摸鱼心情',Math.floor(p.stats.fished)],['被抓次数',p.stats.caught+' 次'],['登记加班',p.stats.records+' 条'],['周五工资','¥'+p.balance],['周五生命',p.hearts+' / 5'],['摸鱼积分','+'+p.points]].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;}
function reportModal(dead=false){const s=engine.s,p=s.friday;if(!p)return`<h2>值班结束</h2><p>${esc(s.deathReason)}</p>`+button('查看封存周报','report','primary wide');return`<h2>${dead?esc(s.deathReason):'本周考核'}</h2>`+art(G.ENDINGS[p.ending][1],'vignette')+`<h2 style="text-align:center">${G.ENDINGS[p.ending][0]}</h2><div class="rank">${p.rank}</div>`+statsLines(p)+(dead?button('重新开始','new','primary wide'):button('去过周末 →','weekend','primary wide'))+button('导出记录','export-logs','thin-action wide');}
const weekends=[['work','weekend_overtime','自愿加班','180秒值班，最多¥72'],['home','weekend_home','在家休息','+1♥，随机网购账单'],['walk','weekend_park','早餐与公园','¥20 · +1♥'],['cinema','weekend_movie','电影与晚餐','¥60 · +2♥'],['trip','weekend_trip','近郊一日游','¥120 · +3♥']];
function weekendModal(){const s=engine.s,choice=weekends.find(x=>x[0]===weekendSelection),out=engine.c.weekend.outings.find(x=>x.id===weekendSelection),gain=weekendSelection==='work'?0:Math.min(out?.heart_gain??1,5-s.hearts);return`<h2>${dayLabel(s.weekendDay)}安排</h2><div class="stats-inline"><span>工资 ¥${s.balance}</span><span>生命 ${s.hearts}/5</span></div>`+weekends.map(([id,img,title,desc])=>`<button class="weekend-option ${weekendSelection===id?'selected':''}" data-weekend="${id}">${art(img,'')}<span><b>${title}</b><small>${desc}</small></span></button>`).join('')+(choice?`<div class="soft">${weekendSelection==='work'?'进入180秒值班，生命归零将结束本周。':`恢复 ${gain} 心${out?' · 花费 ¥'+out.yuan:''}`}</div>`:'')+button('确认行程','confirm-weekend','primary big-action',!choice||out&&s.balance<out.yuan?'disabled':'');}
function dayEndModal(){const s=engine.s,w=s.shift,r=s.history.filter(r=>r.type==='workday'||r.type==='weekend_work').at(-1);return`<h2>${w.weekend?'值班结束':dayLabel(s.day)+'下班'}</h2>`+art(w.weekend?'weekend_overtime':'weekly_report','vignette')+`<div class="report-lines">${[['准时交付',r.onTime+' / '+r.total],['逾期 / 抓包',r.timeouts+' / '+r.caught],['本班工资','¥'+r.gross+' − ¥'+r.fees+' = ¥'+r.net],['结余','¥'+r.balance],['生命','+'+r.recovered+' → '+r.hearts+' 心']].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`+button(s.day<5?'挑选技能 →':s.day===5?'查看周报 →':'回到周末 →','next-day','primary big-action');}
function receiptModal(){const s=engine.s,r=s.history.filter(r=>r.type==='weekend').at(-1),w=weekends.find(x=>x[0]===r.id),outcome={skip:'未下单',parcel:'买了个小包裹',cart:'清空了购物车',all:'花光了余额'}[r.outcome];return`<h2>${dayLabel(r.day)}回执</h2>`+art(w[1],'vignette')+`<div class="receipt-lines">${[['行程',w[2]],...(outcome?[['网购',outcome]]:[]),['支出','¥'+r.cost],['生命',r.before+' → '+r.after],['结余','¥'+r.balance]].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`+button(r.day===6?'周日安排 →':'完成周末 →','next-weekend','primary big-action');}
function helpModal(){return button('×','close-modal','modal-close','aria-label="关闭手册"')+`<h2>玩法速览</h2><ol class="help-list"><li>WASD / 方向键、拖动摇杆或点击地图走动；回工位坐好才算安全。</li><li>总监巡视会扫出扇形视野：躲到办公桌、绿植、柜子或卫生间隔板后可挡住视线！</li><li>工位或房间摸鱼攒心情，出现「互动」或按 E 立即提速；R 键快速返岗。</li><li>心情在背包买道具，工资留到周末花或续周。</li></ol><p class="soft">键盘：WASD/方向键走动 · E互动 · R返岗 · 数字键答题 · Esc收起 · Space暂停</p>`+button('知道了','close-modal','primary wide');}
function journalModal(){const s=engine.s;return button('×','close-modal','modal-close','aria-label="关闭记录"')+`<h2>上班记录 · 第${s.week}周</h2><div class="stats-inline"><span>积分 ${s.meta}</span></div><div class="journal">${[...s.history].reverse().slice(0,50).map(r=>`<article><time>W${r.week} ${dayLabel(r.day)}${r.t!=null?' '+time(r.t):''}</time><br>${r.type==='reprimand'?`${esc(r.reason)} · ${r.choice==='rebut'?(r.success?'反驳成功':'反驳失败'):'沉默听训'} · -¥${r.fee}`:r.type==='weekend'?`${weekends.find(x=>x[0]===r.id)[2]} · -¥${r.cost} · +${r.gain}♥`:`${r.type==='weekend_work'?'周末值班':'工作日'} · 准时${r.onTime}/${r.total} · 净得¥${r.net}`}</article>`).join('')||'<p class="empty-state">暂无记录</p>'}</div>`+button('导出记录','export-logs','secondary wide');}
function modalHTML(){const s=engine.s,m=s.modal;if(overlay==='resume')return`<h2>欢迎回来</h2><div class="stats-inline"><span>W${s.week} ${dayLabel(s.day)}</span><span>♥ ${s.hearts}/5</span><span>¥${s.balance+(s.shift&&!s.shift.settled?s.shift.today-s.shift.deducted:0)}</span></div>`+button('继续上班','resume-saved','primary big-action')+button('重新开始','ask-reset','secondary big-action')+button('导入存档','import','thin-action wide');
 if(overlay==='help')return helpModal();if(overlay==='journal')return journalModal();if(overlay==='ai')return aiSettingsModal();if(overlay==='reset')return`<h2>重新开始本周？</h2><p>当前进度会先自动备份。</p><div class="action-row">${button('返回','close-modal','secondary')}${button('确认重开','reset','danger-button')}</div>`;
 if(overlay==='pause')return`<h2>已暂停</h2>`+button('继续上班','close-modal','primary big-action')+button('🤖 DeepSeek 对话配置','ai-from-pause','secondary big-action')+button('导出存档','export-save','secondary big-action')+button('导入存档','import','secondary big-action')+button(sound?'音效：开':'音效：关','toggle-sound','secondary big-action')+button('玩法速览','help-from-pause','secondary big-action')+button('重新开始','ask-reset','thin-action wide')+`<p class="toast-small">${esc(saveError||'')}</p>`;
 if(s.phase==='intro')return`<img class="title-art" src="assets/base/office-scene-ready.png" alt="办公室"><h2>假装上班有限公司</h2><div class="stats-inline"><span>5天试用期</span><span>全屏摸鱼</span><span>带薪过周末</span></div>`+button(ready?'打卡上班 →':'准备中…','start','primary big-action',ready?'':'disabled')+button('玩法速览','help','thin-action wide')+`<p class="toast-small">${esc(saveError||'')}</p>`;
 if(m?.type==='assignment'){const t=s.shift.tasks.find(t=>t.id===m.task);return`<div class="dialogue-row"><div class="dialogue-portrait">${art(t.kind==='fetch'?t.target:'weekly_report','portrait')}</div><div class="speech-box speech-boss"><span class="speaker-tag">总监</span><p class="speech-quote">“小摸，把「${G.TITLES[t.kind]}」处理一下。”</p><div class="chips"><span class="chip">⏱ ${t.limit}s</span>${s.shift.fatigue?'<span class="chip warn">疲惫 ×0.95</span>':''}<span class="chip">☺ ${Math.floor(s.mood)}</span>${s.coffee?'<span class="chip">☕ +15s</span>':''}</div></div></div><div class="action-row">${button('接下任务','accept-task')}${s.inventory.some(i=>i.id==='coffee')?'<button data-use="coffee" '+(s.coffee?'disabled':'')+'>用咖啡 +15s</button>':`<button data-assignment-buy="coffee" ${engine.buyReason('coffee')?'disabled':''}>${engine.price('coffee')}☺ 买咖啡</button>`}</div>`;}
 if(m?.type==='teaching')return`<div class="scold-meta"><span class="chip warn">⚠ ${esc(m.reason||'首次提醒')}</span><span class="chip">周一免扣心/免扣薪</span></div><p class="scold-note">${esc(m.text)}</p>${button('记住了','dismiss','primary wide')}`;
 if(m?.type==='caught'){const fee=Math.min(30,s.shift.today-s.shift.deducted),excuses=G.excusesFor(m.node,m.kind,m.taskKind);
  return`<div class="scold-meta"><span class="chip warn">📍 ${esc(m.place||'办公区')} · ${esc(m.reason)}</span><span class="chip">♥ ${s.hearts}/5</span></div>`
   +`<div class="scold-excuses">${excuses.map((ex,idx)=>`<button data-excuse-idx="${idx}" ${aiBusy?'disabled':''}><span>💬 ${esc(ex.text)}</span><small>${esc(ex.tag)} ${Math.round(ex.chance*100)}%</small></button>`).join('')}</div>`
   +`<div class="scold-custom"><input id="scold-custom-input" type="text" maxlength="80" placeholder="${aiBusy?'总监正在评判你的解释…':'或自己编个贴合「'+(m.place||'当前场地')+'」的解释…'}" ${aiBusy?'disabled':''}><button data-action="custom-excuse" class="primary" ${aiBusy?'disabled':''}>${aiBusy?'评判中':'自定义解释'}</button></div>`
   +`<div class="scold-actions">${button('沉默听训 · -¥'+fee+' / -1♥','silent','secondary',aiBusy?'disabled':'')}${button('硬刚反驳 · 15%保薪 +1♥','rebut','primary',aiBusy?'disabled':'')}</div>`;}
 if(m?.type==='event')return eventModal(m);
 if(s.phase==='day_end')return dayEndModal();
 if(s.phase==='skills')return`<h2>挑一个技能</h2><div class="stats-inline"><span>三选一</span><span>本周最多4个</span></div>`+s.selection.map(id=>{const c=G.SKILLS.find(x=>x[0]===id);return`<button class="skill-card" data-skill="${id}">${art(c[3])}<span><span class="eyebrow rarity-${c[2]}">${({common:'普通',rare:'稀有',epic:'史诗'})[c[2]]}</span><b>${c[1]}</b><small>${c[4]}</small></span></button>`;}).join('');
 if(s.phase==='report')return reportModal();if(s.phase==='dead')return reportModal(true);if(s.phase==='weekend')return weekendModal();if(s.phase==='weekend_receipt')return receiptModal();
 if(s.phase==='weekend_done')return`<h2>周末结束了</h2>`+art('weekend_home','vignette')+`<div class="stats-inline"><span>♥ ${s.hearts}/5</span><span>☺ ${Math.floor(s.mood)}</span><span>¥${s.balance}</span></div>`+button('进入下一周 →','continue-week','primary big-action')+button('先到这里','finish-week','secondary big-action')+button('导出记录','export-logs','thin-action wide');return'';
}
function text(id,value){const e=$(id);if(e&&e.textContent!==String(value))e.textContent=value;}
function updateLive(){const s=engine.s,w=s.shift,available=s.balance+(w&&!w.settled?w.today-w.deducted:0),d=s.phase==='weekend'?s.weekendDay:s.day;text('calendar','W'+s.week+' '+dayLabel(d));text('mood',Math.floor(s.mood));$('mood-fill').style.width=Math.min(100,s.mood/s.moodCap*100)+'%';text('salary',available);text('bag-count',s.inventory.length);text('sound',sound?'♫':'♪');$('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');text('pause',s.paused?'▶':'Ⅱ');
 const heartHTML=Array.from({length:5},(_,i)=>`<span class="${i<s.hearts?'':'empty'}">♥</span>`).join('');if($('hearts').innerHTML!==heartHTML)$('hearts').innerHTML=heartHTML;
 const hour=w?Math.min(17*60,9*60+Math.min(w.t,w.duration)/w.duration*480):540;text('office-time',Math.floor(hour/60).toString().padStart(2,'0')+':'+Math.floor(hour%60).toString().padStart(2,'0'));text('shift-left',s.phase==='overtime'?'+'+time(w.t-w.duration):time((w?.duration??300)-(w?.t??0)));$('day-fill').style.width=Math.min(100,(w?.t??0)/(w?.duration??300)*100)+'%';
 const sus=Math.round(w?.suspicion??0);$('suspicion').hidden=!sus;if(sus)text('suspicion','疑 '+sus);$('official').hidden=!w||!engine.official();
 const warn=engine.warning(),spotV=w?.visits.find(v=>v.visualAt!==null&&!v.checked&&w.t-v.visualAt<2),visual=!!spotV;$('warning').hidden=!warn&&!visual;$('warning').className='hud-alert'+((warn&&warn.left<engine.returnBudget()+2)||visual?' danger':'');text('warning-title',visual?'总监看见你了！快躲掩体':warn?(warn.label==='加班监督'?(warn.extra?'加班监督：总监正走出办公室':'加班监督：总监快到工位了'):warn.extra?'小李：总监准备出门':warn.label):'');text('warning-time',visual?Math.max(0,2-(w.t-spotV.visualAt)).toFixed(1)+'s':warn?time(warn.left):'');
 if(warn&&!lastWarning)beep('warn');lastWarning=!!warn;
 const ev=w?.event,evEl=$('event-hud');if(ev){const evTitles={afternoon_tea:'☕ 下午茶',meeting:ev.phase==='seated'?'👥 开会中':'👥 临时开会',video_check:'📹 客户查岗',cat_meow:'🐱 年糕叫了！'},evBtn={afternoon_tea:'领取',video_check:'切屏 '+(ev.step+1)+'/3',cat_meow:'喂一口'}[ev.kind],evKey=ev.kind+'|'+(ev.phase||'')+'|'+(ev.step||0);evEl.hidden=false;if(evEl.dataset.key!==evKey){evEl.dataset.key=evKey;evEl.innerHTML=`<div><b>${evTitles[ev.kind]||'事件'}</b><span class="live-left" data-eventtime="${ev.kind==='meeting'&&ev.phase==='notice'?ev.start:ev.end}"></span></div>${evBtn?button(evBtn,'event-action','urgent-action'):''}`;}}else{evEl.hidden=true;evEl.dataset.key='';}
 const chat=w?.chat,unread=chat?.unread||0,badge=$('chat-badge');if(badge){badge.hidden=!unread||view==='chat';if(unread)badge.textContent=unread>9?'9+':String(unread);}
 const chatAlert=$('chat-alert'),latestBoss=chat?.messages?.slice().reverse().find(m=>m.from==='boss');
 if(latestBoss&&latestBoss.id!==lastChatSeenId){lastChatSeenId=latestBoss.id;if(latestBoss.urgent){beep('warn');say('boss',latestBoss.text,'boss bubble-urgent',3200);}}
 if(chatAlert){const showAlert=engine.playable()&&unread>0&&view!=='chat'&&!!latestBoss;chatAlert.hidden=!showAlert;if(showAlert){chatAlert.className='hud-chat-toast'+(latestBoss.urgent||chat.nags>0?' urgent':'');const key=latestBoss.id+'|'+unread;if(chatAlert.dataset.key!==key){chatAlert.dataset.key=key;chatAlert.innerHTML=`<div>💬 <b>总监</b>：${esc(latestBoss.text)}</div>${button('回复','chat','primary')}`;}}else chatAlert.dataset.key='';}
 $('save-toast').hidden=!saveError;if(saveError)text('save-toast',saveError);
 const active=engine.current(),pending=w?w.tasks.filter(t=>t.status==='late'):[],nextTask=w?.tasks.find(t=>t.status==='waiting');
 if(active&&['active','late'].includes(active.status)){const short={puzzle:'拼图',math:'核对账目',difference:'找不同',fetch:'取资料'}[active.kind]||'任务';text('task-btn-label',(active.status==='late'?'📌 ':'📝 ')+short);text('task-btn-time',active.status==='late'?'补交':time(active.deadline-w.t));$('task-btn').classList.toggle('primary',!s.taskOpen&&active.status==='active');}else if(pending.length){text('task-btn-label','📌 补交('+pending.length+')');text('task-btn-time','');$('task-btn').classList.remove('primary');}else{text('task-btn-label','📝 任务');text('task-btn-time',nextTask&&w?time(nextTask.at-w.t):'');$('task-btn').classList.remove('primary');}
 text('return',engine.atDesk()?'↩ 恢复工作':'↩ 回工位 '+engine.returnBudget().toFixed(1)+'s');$('return').disabled=!ready||!engine.playable();$('sprint').hidden=!engine.has('dash')||!!w?.usedSprint||!['work','overtime'].includes(s.phase);$('sprint').disabled=!engine.playable();
 const activeNode=w?.travel.length?w.target:w?.node;document.querySelectorAll('#room-labels button.room-label').forEach(b=>b.classList.toggle('active-room',b.dataset.go===activeNode));
 document.querySelectorAll('[data-deadline]').forEach(el=>el.textContent='剩余 '+time(Number(el.dataset.deadline)-(w?.t??0)));document.querySelectorAll('[data-eventtime]').forEach(el=>el.textContent=time(Number(el.dataset.eventtime)-(w?.t??0)));
 routeNotice();
}
function render(){const s=engine.s,w=s.shift,t=engine.current(),blocked=!!overlay||!!s.modal||!['work','overtime'].includes(s.phase);if(blocked)view=null;const useTask=s.taskOpen&&t&&['active','late'].includes(t.status),drawerOpen=!blocked&&(['bag','chat','npc'].includes(view)||!!useTask),chatLen=w?.chat?.messages?.length||0,npcLen=(npcChats.get(activeNpcId)||[]).length,panelKey=drawerOpen?JSON.stringify([view,activeNpcId,aiBusy,chatLen,w?.chat?.awaiting,w?.chat?.nags,npcLen,AI?.isLive?.(),s.phase,s.taskOpen,t?.id,t?.answers,t?.input,t?.tiles,t?.found,t?.picked,t?.printed,t?.deptHelped,t?.electronic,t?.hints,t?.hint,selectedPiece,w?.node,!!w?.travel.length,w?.recover>0,w?.sitting>0,w?.activity,w?.quality,s.inventory,w?.stock,Math.floor(s.mood),s.secret]):'';
 // Keep the working DOM while timers tick, so drags, focus, typed drafts and scroll remain stable.
 if(drawerOpen){$('panel').hidden=false;if(panelKey!==lastPanel&&!drag){const activeIn=$('panel').querySelector('input:focus'),draft=activeIn?{id:activeIn.id,val:activeIn.value}:null,oldScroll=$('panel').scrollTop;$('panel').innerHTML=view==='bag'?bagPanel():view==='chat'?chatPanel():view==='npc'?npcPanel():taskPanel(t);if(view==='chat'||view==='npc'){const th=$('panel').querySelector('.chat-thread');if(th)th.scrollTop=th.scrollHeight;}else if(lastPanel)$('panel').scrollTop=oldScroll;else $('panel').scrollTop=0;if(draft){const inp=$(draft.id);if(inp){inp.value=draft.val;inp.focus();}}lastPanel=panelKey;}}else{$('panel').hidden=true;lastPanel='';}
 const ctx=contextHTML();if(ctx!==lastCtx){$('hud-context').innerHTML=ctx;lastCtx=ctx;}
 const html=modalHTML(),modalChanged=html!==lastModal,scold=scoldInfo();$('veil').classList.toggle('veil-scold',!!scold);$('veil').classList.toggle('veil-scold-top',!!scold?.dockTop);$('modal').classList.toggle('scold-bar',!!scold);$('modal').classList.toggle('dialogue-modal',['assignment','event'].includes(s.modal?.type)&&!overlay);document.body.classList.toggle('scolding',!!scold);if(modalChanged){const focusIn=$('modal').querySelector('input:focus'),draft=focusIn?{id:focusIn.id,val:focusIn.value}:null;$('modal').innerHTML=html;lastModal=html;$('veil').hidden=!html;if(html){const heading=$('modal').querySelector('h2');if(heading)heading.id='modal-title';if(draft&&$(draft.id)){$(draft.id).value=draft.val;$(draft.id).focus();}else{const focus=$('modal').querySelector('button:not(:disabled)');focus?.focus({preventScroll:true});}}}updateLive();}
function download(data,name){const url=URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function action(name){const s=engine.s;if(!ready&&name!=='help')return;switch(name){case'start':engine.start();break;case'accept-task':engine.confirmTask();break;case'dismiss':engine.dismiss();break;case'silent':engine.resolveCatch('silent');break;case'rebut':vis.fx={clip:'explain',at:performance.now(),dur:650,cat:null};engine.resolveCatch('rebut');break;case'custom-excuse':submitCustomExcuse($('scold-custom-input')?.value||'');return;case'return':engine.returnDesk();break;case'task':if(engine.playable()){view=null;if(s.taskOpen)s.taskOpen=false;else engine.openTask();}break;case'open-chat-task':if(engine.playable()){view=null;const t=engine.main();if(t?.kind==='fetch'&&!t.late)engine.move('files');else engine.openTask();}break;case'chat':if(engine.playable()){view=view==='chat'?null:'chat';engine.s.taskOpen=false;if(view==='chat')engine.markChatRead();}break;case'send-chat':submitWorkChat($('chat-input')?.value||'');return;case'send-npc':submitNpcChat($('npc-input')?.value||'');return;case'ai-config':modalOpen('ai');return;case'ai-from-pause':aiTestMsg='';overlay='ai';break;case'ai-save':if(AI){AI.setConfig({enabled:Boolean($('ai-enabled')?.checked),apiKey:$('ai-key')?.value||'',baseUrl:$('ai-base')?.value||'https://api.deepseek.com',model:$('ai-model')?.value||'deepseek-chat'});aiTestMsg='✅ 配置已保存！';}modalClose();return;case'ai-test':if(AI){AI.setConfig({enabled:Boolean($('ai-enabled')?.checked),apiKey:$('ai-key')?.value||'',baseUrl:$('ai-base')?.value||'https://api.deepseek.com',model:$('ai-model')?.value||'deepseek-chat'});aiTestMsg='⏳ 正在连接 DeepSeek…';lastModal='';render();AI.testConnection().then(r=>{aiTestMsg=r.ok?`✅ ${r.msg} (${r.model}, ${r.latencyMs}ms)`:`❌ ${r.error}`;lastModal='';render();});}return;case'bag':if(engine.playable()){view=view==='bag'?null:'bag';engine.s.taskOpen=false;}break;case'close-panel':view=null;s.taskOpen=false;selectedPiece=null;break;case'interact':engine.interact();break;case'hint':engine.hint();break;case'fast-movie':engine.startActivity('fast_movie');break;case'electronic':engine.pickItem('electronic');break;case'event-accept':engine.chooseEvent(true);break;case'event-decline':engine.chooseEvent(false);break;case'event-action':engine.eventAction();break;case'next-day':weekendSelection=null;engine.nextDay();break;case'weekend':engine.enterWeekend();break;case'confirm-weekend':engine.chooseWeekend(weekendSelection,'w'+s.week+'d'+s.weekendDay);weekendSelection=null;break;case'next-weekend':engine.nextWeekend();weekendSelection=null;break;case'continue-week':engine.continueWeek();break;case'finish-week':modalOpen('pause');break;case'report':s.phase='report';break;case'new':case'ask-reset':priorPause=false;engine.pause();overlay='reset';break;case'reset':reset();return;case'help':modalOpen('help');break;case'help-from-pause':overlay='help';break;case'toggle-sound':sound=!sound;try{localStorage.setItem(SAVE+'-sound',String(sound));}catch{}beep();break;case'journal':modalOpen('journal');break;case'close-modal':modalClose();return;case'resume-saved':overlay=null;s.paused=false;break;case'export-save':download(engine.serialize(),'V6-上班存档-'+s.week+'周-'+dayLabel(s.day)+'.json');break;case'export-logs':download(JSON.stringify({version:G.VERSION,seed:s.seed,friday:s.friday,archives:s.archives,history:s.history,events:s.logs},null,2),'V6-游玩记录-'+s.seed+'.json');break;case'import':$('import-file').click();break;default:if(name.startsWith('activity-'))engine.startActivity(name.slice(9));}save();render();}
function hideJoystick(){navPtr=null;joy.vx=0;joy.vy=0;$('joystick').hidden=true;}
function smartInteract(){if(!engine.playable())return;const w=engine.s.shift;if(w.prompt){engine.interact();return;}if(w.event&&w.event.kind!=='meeting'){engine.eventAction();return;}const near=engine.nearbyStation();if(near){engine.interactStation(near.id);return;}if(!w.travel.length&&!w.activity&&['corridor','bathroom','balcony','garden','printer','finance','meeting_room','tech','design'].includes(w.node)){engine.startActivity({corridor:'call',bathroom:'game',balcony:'smoke',garden:'feed',printer:'print_slack',finance:'finance_chat',meeting_room:'pretend_meet',tech:'tech_script',design:'design_browse'}[w.node]);return;}if(w.node==='files'&&!w.travel.length&&engine.main()?.kind==='fetch'){view=null;engine.openTask();return;}if(w.node==='desk'&&w.freePos)engine.settleDesk();}
document.addEventListener('click',event=>{const b=event.target.closest('button');if(!b||b.disabled)return;if(b.closest('#veil')===null&&!$('veil').hidden)return;beep();if(b.dataset.action)action(b.dataset.action);else if(b.dataset.excuseIdx!==undefined){const m=engine.s.modal;if(m?.type==='caught'){const ex=G.excusesFor(m.node,m.kind,m.taskKind)[Number(b.dataset.excuseIdx)];if(ex){vis.fx={clip:'explain',at:performance.now(),dur:700,cat:null};engine.resolveExcuse(ex.text,{chance:ex.chance});}}}else if(b.dataset.chatQuick){submitWorkChat(b.dataset.chatQuick);return;}else if(b.dataset.npcQuick){submitNpcChat(b.dataset.npcQuick);return;}else if(b.dataset.talk){if(engine.playable()){activeNpcId=b.dataset.talk;view='npc';engine.s.taskOpen=false;}}else if(b.dataset.station){if(engine.playable()){view=null;engine.s.taskOpen=false;vis.tapMark=null;engine.goStation(b.dataset.station);}}else if(b.dataset.go){if(engine.playable()){view=null;vis.tapMark=null;engine.move(b.dataset.go);}}else if(b.dataset.activity)engine.startActivity(b.dataset.activity);else if(b.dataset.digit){if(b.dataset.digit==='confirm')engine.submitMath();else engine.digit(b.dataset.digit);}else if(b.dataset.backlog){view=null;engine.openTask(b.dataset.backlog);}else if(b.dataset.buy)engine.buy(b.dataset.buy);else if(b.dataset.assignmentBuy){if(engine.buy(b.dataset.assignmentBuy))engine.use(b.dataset.assignmentBuy);}else if(b.dataset.use)engine.use(b.dataset.use);else if(b.dataset.skill)engine.pickSkill(b.dataset.skill);else if(b.dataset.weekend)weekendSelection=b.dataset.weekend;else if(b.dataset.pick)engine.pickItem(b.dataset.pick);else if(b.dataset.difference!==undefined)engine.difference(Number(b.dataset.difference));else if(b.dataset.piece!==undefined){if(performance.now()<suppressClick)return;const i=Number(b.dataset.piece);if(engine.current()?.locked[i])return;if(selectedPiece===null)selectedPiece=i;else{engine.swapPuzzle(selectedPiece,i);selectedPiece=null;}}save();render();});
$('world').addEventListener('pointerdown',event=>{if(!$('veil').hidden)return;if(view||engine.s.taskOpen){view=null;engine.s.taskOpen=false;selectedPiece=null;render();return;}if(!engine.playable()||event.button>0)return;navPtr={id:event.pointerId,sx:event.clientX,sy:event.clientY,dragged:false};});
document.addEventListener('pointerdown',event=>{const b=event.target.closest('[data-piece]');if(!b||engine.current()?.locked[Number(b.dataset.piece)])return;drag={index:Number(b.dataset.piece),x:event.clientX,y:event.clientY,moved:false};});
document.addEventListener('pointermove',event=>{if(drag&&Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>7){drag.moved=true;event.preventDefault();}if(navPtr&&event.pointerId===navPtr.id){const dx=event.clientX-navPtr.sx,dy=event.clientY-navPtr.sy,dist=Math.hypot(dx,dy);if(dist>14||navPtr.dragged){navPtr.dragged=true;event.preventDefault();const rect=$('stage').getBoundingClientRect(),cx=navPtr.sx-rect.left,cy=navPtr.sy-rect.top,maxR=42,k=dist>maxR?maxR/dist:1,kx=dx*k,ky=dy*k;$('joystick').hidden=false;$('joystick').style.left=cx+'px';$('joystick').style.top=cy+'px';$('joy-knob').style.transform=`translate(${kx}px,${ky}px)`;joy.vx=kx/maxR;joy.vy=ky/maxR;vis.tapMark=null;}}},{passive:false});
document.addEventListener('pointerup',event=>{if(drag){const end=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-piece]'),moved=drag.moved,index=drag.index;drag=null;if(moved){suppressClick=performance.now()+100;if(end)engine.swapPuzzle(index,Number(end.dataset.piece));selectedPiece=null;save();render();}}if(navPtr&&event.pointerId===navPtr.id){const wasDragged=navPtr.dragged;hideJoystick();if(!wasDragged&&engine.playable()){const rect=$('world').getBoundingClientRect(),cx=cam.x+(event.clientX-rect.left)/rect.width*cam.w,cy=cam.y+(event.clientY-rect.top)/rect.height*cam.h;const hitSt=G.STATIONS.find(st=>Math.hypot(cx-st.marker[0],cy-st.marker[1])<46||Math.hypot(cx-st.pos[0],cy-st.pos[1])<38);const hitNpc=!hitSt&&Object.keys(NPC_PROFILES).find(id=>actorPos[id]&&Math.hypot(cx-actorPos[id][0],cy-(actorPos[id][1]-42))<38);if(hitNpc){activeNpcId=hitNpc;view='npc';engine.s.taskOpen=false;vis.tapMark=null;}else if(hitSt?engine.goStation(hitSt.id):engine.walkToPoint(cx,cy)){const w=engine.s.shift;vis.tapMark=w.travel.length?{x:w.travel.at(-1).points.at(-1)[0],y:w.travel.at(-1).points.at(-1)[1],at:performance.now()}:null;}}else if(wasDragged){engine.settleDesk();}save();render();}});
document.addEventListener('pointercancel',event=>{drag=null;if(navPtr&&event.pointerId===navPtr.id){hideJoystick();engine.settleDesk();}});
$('return').onclick=()=>action('return');$('sprint').onclick=()=>{engine.sprint();save();render();};$('pause').onclick=()=>{if(!overlay&&!engine.s.modal)modalOpen('pause');else if(overlay==='pause')modalClose();};$('sound').onclick=()=>{sound=!sound;try{localStorage.setItem(SAVE+'-sound',String(sound));}catch{}beep();updateLive();};
document.addEventListener('keydown',event=>{const inField=/INPUT|TEXTAREA|SELECT/.test(event.target?.tagName||'');if(inField){if(event.key==='Enter'){if(event.target.id==='scold-custom-input'){event.preventDefault();submitCustomExcuse(event.target.value);}else if(event.target.id==='chat-input'){event.preventDefault();submitWorkChat(event.target.value);}else if(event.target.id==='npc-input'){event.preventDefault();submitNpcChat(event.target.value);}}else if(event.key==='Escape'){event.target.blur();}return;}if(!$('veil').hidden){if(event.key==='Tab'){const list=[...$('modal').querySelectorAll('button:not(:disabled),input,select,a[href]')];if(!list.length)return;const first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){last.focus();event.preventDefault();}else if(!event.shiftKey&&document.activeElement===last){first.focus();event.preventDefault();}}if(event.key==='Escape'&&overlay&&overlay!=='resume'&&overlay!=='reset')modalClose();return;}if(event.key==='Escape'){event.preventDefault();if(engine.s.taskOpen||view){engine.s.taskOpen=false;view=null;render();}else modalOpen('pause');return;}if(event.code==='Space'){event.preventDefault();modalOpen('pause');return;}const t=engine.current();if(t?.kind==='math'&&engine.s.taskOpen){if(/^\d$/.test(event.key)){event.preventDefault();engine.digit(event.key);save();render();}else if(event.key==='Enter'){event.preventDefault();engine.submitMath();save();render();}else if(event.key==='Backspace'){event.preventDefault();engine.digit('back');save();render();}return;}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.code)){event.preventDefault();keys.add(event.code);return;}if(event.code==='KeyR'){event.preventDefault();action('return');return;}if(event.code==='KeyE'){event.preventDefault();smartInteract();save();render();return;}});
document.addEventListener('keyup',event=>{if(keys.delete(event.code)&&!keys.size&&!joy.vx&&!joy.vy&&vis.moving){vis.moving=false;if(engine.settleDesk()){save();render();}}});
window.addEventListener('blur',()=>{keys.clear();hideJoystick();if(vis.moving){vis.moving=false;engine.settleDesk();}});
$('import-file').onchange=async event=>{const file=event.target.files[0];if(!file)return;try{if(file.size>5e6)throw Error('存档文件过大。');const candidate=new G.Engine(window.V6Config,A);candidate.restore(await file.text());engine=candidate;engine.pause();overlay='resume';view=null;saveError='';keys.clear();hideJoystick();clearBubbles();lastNotice=engine.s.notice||'';lastLogLen=engine.s.logs.length;save();render();}catch(error){saveError='无法导入：'+error.message;updateLive();}event.target.value='';};
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();hideJoystick();if(!engine.s.modal)engine.pause();if(!overlay&&!engine.s.modal&&['work','overtime'].includes(engine.s.phase)){priorPause=false;overlay='pause';}save();render();}});window.addEventListener('pagehide',()=>{engine.pause();save();});
async function boot(){try{await Promise.all([...new Set([...A.animation.images.map(s=>s.file),'assets/base/office-scene-ready.png',A.animation.props.foodBowl.file,...[...frames.values()].map(f=>f.slice)])].map(file=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images.set(file,im);resolve();};im.onerror=()=>reject(Error('素材未能加载：'+file));im.src=file;})));ready=true;$('loading').hidden=true;for(const[label,id,wx,wy]of[['总监室',null,210,175],['资料室','files',840,185],['打印间','printer',865,480],['走廊','corridor',690,700],['洗手台',null,810,650],['卫生间','bathroom',930,722],['阳台','balcony',870,848],['花园','garden',800,1072],['休息区','shop',230,1058],['我的工位','desk',315,952],['财务部','finance',1330,188],['大会议室','meeting_room',1630,188],['技术研发部','tech',1490,565],['设计市场部','design',1490,1005]]){const el=document.createElement(id?'button':'span');el.className='room-label';el.textContent=label;el.dataset.wx=wx;el.dataset.wy=wy;if(id){el.innerHTML='<span>'+label+'</span>';el.dataset.go=id;el.setAttribute('aria-label','前往'+label);}$('room-labels').append(el);}syncCamera(314);syncRoomLabels();AI?.checkServerStatus?.();document.documentElement.dataset.ready='true';render();let last=performance.now(),acc=0,lastUI=0;function tick(now){const dt=Math.min(.25,(now-last)/1000);last=now;if(engine.playable()){let vx=joy.vx+(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),vy=joy.vy+(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);if(Math.hypot(vx,vy)>.08){engine.nudge(vx,vy,dt);vis.moving=true;vis.tapMark=null;}else if(vis.moving){vis.moving=false;engine.settleDesk();}acc+=dt;while(acc>=.05){engine.advance(.05);acc-=.05;if(!engine.playable()){acc=0;keys.clear();hideJoystick();save();break;}}}else{acc=0;vis.moving=false;}if(now-lastUI>100){render();lastUI=now;if(engine.s.shift&&engine.s.shift.t-saveAt>=5)save();}paint();requestAnimationFrame(tick);}requestAnimationFrame(tick);}catch(error){$('loading').textContent=error.message;saveError=error.message;document.documentElement.dataset.ready='failed';render();}}
window.OfficePlay={get engine(){return engine;},render,paint,save,get ready(){return ready;},get images(){return images;}};render();boot();
})();
