(function(root){'use strict';
function sequenceAt(sequence,time){const duration=sequence.parts.reduce((n,p)=>n+p.durationMs,0);let t=((time%duration)+duration)%duration;for(const p of sequence.parts){if(t<p.durationMs)return{clip:p.clip,time:t,phase:p.clip.endsWith('_enter')?'进入':p.clip.endsWith('_hold')?'保持':'收手',duration};t-=p.durationMs;}return{clip:sequence.parts[0].clip,time:0,phase:'进入',duration};}
function showcaseAt(sequence,time){const primary=sequence.parts.reduce((n,p)=>n+p.durationMs,0),duration=primary+1200;let t=((time%duration)+duration)%duration;if(t<primary)return sequenceAt(sequence,t);t-=primary;if(t<200)return{clip:sequence.parts.at(-1).clip,time:sequence.parts.at(-1).durationMs,phase:'站姿',duration};t-=200;if(t<800)return{clip:sequence.secondary,time:t,phase:'独立事件',duration};return{clip:sequence.secondary,time:800,phase:'站姿',duration};}

// DeepSeek Official API Compatible Dialogue Bridge (https://api-docs.deepseek.com)
// Supports OpenAI-compatible POST /chat/completions with JSON Output (response_format: { type: 'json_object' }),
// local server proxy (/api/deepseek/chat), direct CORS fetch, and intelligent offline persona fallback.
const AI_KEY='pretend-office-v6-deepseek';
const DEFAULT_AI={enabled:false,apiKey:'',baseUrl:'https://api.deepseek.com',model:'deepseek-chat',useProxy:true};
let serverHasKey=false;
function getConfig(){
 try{const raw=root.localStorage?.getItem(AI_KEY);return{...DEFAULT_AI,...(raw?JSON.parse(raw):{})};}
 catch{return{...DEFAULT_AI};}
}
function setConfig(patch){
 const next={...getConfig(),...patch};
 next.baseUrl=(next.baseUrl||DEFAULT_AI.baseUrl).trim().replace(/\/+$/,'');
 next.apiKey=(next.apiKey||'').trim();
 next.model=(next.model||DEFAULT_AI.model).trim();
 try{root.localStorage?.setItem(AI_KEY,JSON.stringify(next));}catch{}
 return next;
}
async function checkServerStatus(){
 if(typeof fetch!=='function'||typeof location!=='object'||location.protocol==='file:')return{hasServerKey:false};
 try{const r=await fetch('/api/deepseek/status');if(!r.ok)return{hasServerKey:false};const d=await r.json();serverHasKey=Boolean(d.hasServerKey);return d;}
 catch{return{hasServerKey:false};}
}
function isLive(){const c=getConfig();return Boolean(c.enabled&&(c.apiKey||serverHasKey));}
function parseJsonSafe(text){
 if(!text||!String(text).trim())return null; // Handles DeepSeek JSON-mode empty whitespace edge case
 const clean=String(text).trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 try{return JSON.parse(clean);}catch{
  const m=clean.match(/\{[\s\S]*\}/);if(m){try{return JSON.parse(m[0]);}catch{}}
  return null;
 }
}
async function chatCompletions({messages,temperature=1.0,max_tokens=260,json=true}){
 const c=getConfig();
 if(!c.enabled||(!c.apiKey&&!serverHasKey)||typeof fetch!=='function')return null;
 const payload={model:c.model||'deepseek-chat',messages,stream:false,max_tokens};
 if(payload.model!=='deepseek-reasoner'){
  payload.temperature=temperature;
  if(json)payload.response_format={type:'json_object'};
 }
 const useLocalProxy=c.useProxy&&typeof location==='object'&&/^https?:/.test(location.protocol);
 const ac=typeof AbortController==='function'?new AbortController():null;
 const timer=ac?setTimeout(()=>ac.abort(),16000):null;
 try{
  const res=useLocalProxy
   ?await fetch('/api/deepseek/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,apiKey:c.apiKey,baseUrl:c.baseUrl}),signal:ac?.signal})
   :await fetch(c.baseUrl+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.apiKey},body:JSON.stringify(payload),signal:ac?.signal});
  if(!res.ok)return null;
  const data=await res.json();
  const content=data?.choices?.[0]?.message?.content;
  if(!content||!content.trim())return null;
  return json?parseJsonSafe(content):{content:content.trim()};
 }catch{return null;}
 finally{if(timer)clearTimeout(timer);}
}
async function testConnection(){
 const t0=Date.now(),c=getConfig();
 if(!c.apiKey&&!serverHasKey)return{ok:false,error:'请先填写 DeepSeek API Key（或启动前设置 DEEPSEEK_API_KEY）'};
 const prev=c.enabled;if(!prev)setConfig({enabled:true});
 const r=await chatCompletions({
  messages:[
   {role:'system',content:'Reply ONLY in valid json format. Example json: {"ok":true,"msg":"连接成功"}'},
   {role:'user',content:'ping'}
  ],temperature:0,max_tokens:40,json:true
 });
 if(!prev)setConfig({enabled:false});
 if(r)return{ok:true,model:c.model,latencyMs:Date.now()-t0,msg:r.msg||'DeepSeek 接口连接正常'};
 return{ok:false,error:'连接失败，请检查 API Key、模型名或网络'};
}

// Local intelligent fallback evaluators so gameplay is always snappy even without an API key.
const PLACE_KEYS={
 files:/资料|档案|文件|底单|目录|柜|合同|单据|取件|整理/,
 printer:/打印|复印|卡纸|装订|纸|墨盒|校对|原图|材料/,
 finance:/财务|林姐|小王|报销|发票|账|流水|核算|明细|对账|工资/,
 meeting_room:/会议|投影|白板|复盘|纪要|ppt|演示|调试|开会/i,
 tech:/技术|研发|阿强|小陈|小吴|电脑|断网|网络|报错|脚本|服务器|接口|bug|卡死/i,
 design:/设计|市场|苏苏|阿杰|海报|排版|灯箱|色卡|样稿|字号|物料|ppt/i,
 bathroom:/肚子|拉|厕所|洗手|洗脸|提神|闹肚子|憋不住|卫生间|水/,
 balcony:/信号|客户|电话|电话会议|透气|缺氧|喘口气|联系/,
 garden:/客户|安静|电话|年糕|猫|快递|外卖|下楼/,
 shop:/咖啡|提神|喝水|茶|下午茶|精神|同事/,
 desk:/竞品|案例|报错|查资料|卡死|表格|工作|回复|客户|核对/,
 corridor:/部门|对需求|资料室|倒水|回工位|刚出来|汇报|同事|材料/
};
function localJudgeExcuse(ctx){
 const txt=String(ctx.excuseText||'').trim(),node=ctx.catchKind==='desk'?'desk':(ctx.node||'corridor'),place=ctx.place||'办公区';
 if(txt.length<3||/摸鱼|偷懒|玩游戏|刷手机|睡觉|摆烂|不想干|关你|滚|随便|没干嘛/.test(txt)){
  return{verdict:'fail',reply:`总监：在${place}还敢说「${txt.slice(0,12)}」？！扣钱扣心没商量！`,source:'local'};
 }
 const rx=PLACE_KEYS[node]||PLACE_KEYS.corridor;
 const fitsPlace=rx.test(txt),fitsWork=/工作|任务|项目|客户|汇报|核对|材料|进度|开会|文档|表格|加班|KPI/i.test(txt);
 const score=(fitsPlace?2:0)+(fitsWork?1.5:0)+(txt.length>=10?1:0)-(ctx.suspicion>=55?1:0);
 if(score>=3)return{verdict:'pass',reply:`总监：嗯…在${place}确实可能遇到这事，这次姑且信你，快回工位！`,source:'local'};
 if(score>=1.5)return{verdict:'warn',reply:`总监：听着有点勉强啊…下不为例，我盯着你呢，赶紧回工位！`,source:'local'};
 return{verdict:'fail',reply:`总监：在${place}编这种理由糊弄谁呢？当我没在公司干过？！`,source:'local'};
}
function localTalkNpc(ctx){
 const txt=String(ctx.playerText||''),g=ctx.gameContext||{};
 if(/总监|老板|领导|巡视|在哪|过来/.test(txt)){
  const bossTip=g.bossState==='office'?'总监这会儿还在办公室里偷偷玩掌机呢，暂时安全！':'嘘！总监已经在外面转悠了，快注意他那个红色视野扇形！';
  return{reply:bossTip,moodDelta:3,source:'local'};
 }
 if(/任务|忙|帮|怎么|资料|打印|账|拼图|差异/.test(txt)){
  const tips={
   finance:'有核账任务直接点我旁边「财务核账台」，我帮你顺手核掉6道！',
   tech:'拼图或算账卡壳了就点「技术部服务器」，阿强给你跑个脚本秒解决！',
   design:'找不同或者拼图就来「设计灯箱台」透光一照，瞬间清清楚楚！',
   meeting_room:'大会议室白板能帮着对账和找差异，空着的时候也能假装复盘！',
   main:'取资料记得去资料室翻A/B/C柜，顺路到打印间装订还能多赚心情呢！'
  };
  return{reply:tips[ctx.dept]||tips.main,moodDelta:3,source:'local'};
 }
 if(/摸鱼|累|困|咖啡|奶茶|下班|工资/.test(txt)){
  const lines={
   xiaoli:'哈哈小声点，我也刚切完屏！实在撑不住去休息区或花园喘口气。',
   zhangjie:'慢慢来别硬扛，累了去休息区喝杯茶，心情够了买杯奶茶回回血。',
   laozhou:'上班嘛，节奏最重要，该冲任务冲任务，该躲视野躲视野。',
   linjie:'月底快到了大家都不容易，只要按时交单，工资一分少不了你的！',
   aqiang:'我刚写完一个自动假装敲代码脚本，回头分享你哈哈！',
   susu:'懂你！刚改完第8版海报，咱俩一起眼神放空5秒钟…'
  };
  return{reply:lines[ctx.npcId]||`${ctx.npcName}压低声音：别提了，我也盼着五点下班呢，加油撑住！`,moodDelta:4,source:'local'};
 }
 const defaults={
  xiaoli:'小摸找我啥事？我帮你在北走廊瞄着总监动静呢！',
  zhangjie:'小摸辛苦啦，有事随时喊张姐，别把自个儿累着。',
  laozhou:'小摸，手头任务进度咋样？有问题可以去东翼几个部门联动一下。',
  linjie:'欢迎来财务部串门！有账目单子随时找我核对。',
  aqiang:'哟小摸！刚部署完新版本，需要脚本帮忙直接说。',
  susu:'小摸来设计部找灵感呀？刚打出来的样稿都在灯箱上呢。'
 };
 return{reply:defaults[ctx.npcId]||`${ctx.npcName}冲你点点头：小摸，有啥需要配合的尽管开口！`,moodDelta:2,source:'local'};
}
function localReplyWorkChat(ctx){
 const txt=String(ctx.playerText||'').trim();
 if(txt.length<=3||/^(哦|嗯|好|行|知道了|收到|ok|1|6|？|\?)+$/i.test(txt)||/摸鱼|偷懒|玩|睡|不想干|关你|等会|待会|烦/.test(txt)){
  return{quality:'poor',needFollowUp:true,reply:`你回个「${txt.slice(0,8)}」什么意思？！具体进度做到哪一步了，立刻说清楚！`,susDelta:6,moodDelta:0,source:'local'};
 }
 const detailed=/收到|明白|好的总监|马上|正在|核对|资料|打印|财务|技术|设计|按时|交付|处理|工位|推进|完成|进度|排查/.test(txt);
 if(detailed&&txt.length>=7){
  return{quality:'good',needFollowUp:false,reply:'嗯，条理挺清楚，抓紧按时提交，别掉链子。',susDelta:-4,moodDelta:4,source:'local'};
 }
 return{quality:'ok',needFollowUp:true,reply:'说得太笼统了！具体做到哪一步、预计几点能交？再回我一句！',susDelta:2,moodDelta:0,source:'local'};
}

async function judgeExcuse(ctx){
 if(isLive()){
  const sys=`你是像素风职场潜行游戏《假装上班有限公司》里的严厉总监。玩家「小摸」在「${ctx.place}」被你当场抓包（原因：${ctx.catchKind==='desk'?'工位摸鱼':'离岗/巡视撞见'}，当前任务：${ctx.taskTitle||'无'}，当前怀疑度：${ctx.suspicion||0}/100）。请根据玩家提交的借口是否贴合所在场地「${ctx.place}」与职场逻辑进行裁决，必须严格输出 json 格式。EXAMPLE JSON OUTPUT: {"verdict":"pass","reply":"总监15到35字口语化中文回复"}。verdict 只能是 pass（合理放过）、warn（牵强警告）或 fail（拆穿处罚）。`;
  const r=await chatCompletions({messages:[{role:'system',content:sys},{role:'user',content:`小摸解释说：${ctx.excuseText}`}],temperature:1.0,max_tokens:200,json:true});
  if(r&&['pass','warn','fail'].includes(r.verdict)&&r.reply)return{verdict:r.verdict,reply:'总监：'+String(r.reply).replace(/^总监[：:]\s*/,''),source:'deepseek'};
 }
 return localJudgeExcuse(ctx);
}
async function talkNpc(ctx){
 if(isLive()){
  const g=ctx.gameContext||{};
  const sys=`你是职场潜行游戏《假装上班有限公司》中的同事「${ctx.npcName}」（部门：${ctx.deptLabel}，身份：${ctx.role}，性格：${ctx.persona}）。当前游戏状态：总监状态=${g.bossState||'office'}，小摸当前任务=${g.taskTitle||'空闲'}，时间=${g.clock||'09:00'}。请用自然接地气的中文同事口吻回复小摸（20-50字），必须严格输出 json 格式。EXAMPLE JSON OUTPUT: {"reply":"同事口语回复","moodDelta":3}。moodDelta 为 0 到 5 的整数。`;
  const hist=(ctx.history||[]).slice(-4).map(m=>({role:m.from==='hero'?'user':'assistant',content:m.text}));
  const r=await chatCompletions({messages:[{role:'system',content:sys},...hist,{role:'user',content:ctx.playerText}],temperature:1.3,max_tokens:220,json:true});
  if(r&&r.reply)return{reply:String(r.reply).trim(),moodDelta:Math.max(0,Math.min(5,Number(r.moodDelta)||2)),source:'deepseek'};
 }
 return localTalkNpc(ctx);
}
async function replyWorkChat(ctx){
 if(isLive()){
  const sys=`你是职场游戏《假装上班有限公司》里在办公软件上催员工的总监。你刚给小摸发了消息：「${ctx.pendingPrompt||'汇报进度'}」（已追问${ctx.nags||0}次，当前任务：${ctx.taskTitle||'无'}，进度：${ctx.taskProgress||'进行中'}，怀疑度：${ctx.suspicion||0}/100）。请评价小摸的聊天回复：如果态度诚恳且说明了具体进展则 quality="good", needFollowUp=false；如果敷衍、字数过少、顶嘴或暴露摸鱼则 quality="poor", needFollowUp=true 并严厉追问；如果太笼统则 quality="ok", needFollowUp=true 继续追问细节。必须严格输出 json 格式。EXAMPLE JSON OUTPUT: {"quality":"good","needFollowUp":false,"reply":"总监15到40字办公聊天回复","susDelta":-4,"moodDelta":4}`;
  const hist=(ctx.history||[]).slice(-4).map(m=>({role:m.from==='hero'?'user':'assistant',content:m.text}));
  const r=await chatCompletions({messages:[{role:'system',content:sys},...hist,{role:'user',content:ctx.playerText}],temperature:1.0,max_tokens:220,json:true});
  if(r&&['good','ok','poor'].includes(r.quality)&&r.reply){
   return{quality:r.quality,needFollowUp:Boolean(r.needFollowUp),reply:String(r.reply).trim(),susDelta:Math.max(-8,Math.min(10,Number(r.susDelta)||0)),moodDelta:Math.max(0,Math.min(6,Number(r.moodDelta)||0)),source:'deepseek'};
  }
 }
 return localReplyWorkChat(ctx);
}

const ai={DOCS_URL:'https://api-docs.deepseek.com/zh-cn/api/create-chat-completion',getConfig,setConfig,isLive,checkServerStatus,chatCompletions,testConnection,judgeExcuse,talkNpc,replyWorkChat};
const api={sequenceAt,showcaseAt};
if(typeof module==='object'&&module.exports){module.exports={...api,OfficeAI:ai};}
else{root.V6EventRuntime=api;root.OfficeAI=ai;}
})(typeof window==='object'?window:globalThis);
