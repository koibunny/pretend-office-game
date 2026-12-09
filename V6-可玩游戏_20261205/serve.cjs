const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
function readJson(req){return new Promise((resolve,reject)=>{let raw='';req.on('data',c=>{raw+=c;if(raw.length>262144){reject(Error('Body too large'));req.destroy();}});req.on('end',()=>{try{resolve(raw?JSON.parse(raw):{});}catch(e){reject(e);}});req.on('error',reject);});}
function sendJson(res,code,obj){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));}
function createServer(){return http.createServer(async(req,res)=>{let url;try{url=new URL(req.url,'http://localhost');}catch{res.writeHead(400);res.end();return;}
 if(url.pathname==='/api/deepseek/status'&&req.method==='GET'){return sendJson(res,200,{ok:true,hasServerKey:Boolean(process.env.DEEPSEEK_API_KEY),defaultBaseUrl:process.env.DEEPSEEK_BASE_URL||'https://api.deepseek.com',defaultModel:process.env.DEEPSEEK_MODEL||'deepseek-chat'});}
 if(url.pathname==='/api/deepseek/chat'&&req.method==='POST'){
  try{
   const body=await readJson(req);
   const apiKey=(body.apiKey||process.env.DEEPSEEK_API_KEY||'').trim();
   if(!apiKey)return sendJson(res,400,{error:'未配置 DeepSeek API Key（可在游戏内 AI 设置填写或设置环境变量 DEEPSEEK_API_KEY）'});
   const base=(body.baseUrl||process.env.DEEPSEEK_BASE_URL||'https://api.deepseek.com').replace(/\/+$/,'');
   const endpoint=base.endsWith('/chat/completions')?base:base+'/chat/completions';
   const payload={model:body.model||'deepseek-chat',messages:Array.isArray(body.messages)?body.messages:[],stream:false};
   if(typeof body.temperature==='number'&&payload.model!=='deepseek-reasoner')payload.temperature=body.temperature;
   if(typeof body.max_tokens==='number')payload.max_tokens=body.max_tokens;
   if(body.response_format&&payload.model!=='deepseek-reasoner')payload.response_format=body.response_format;
   const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),18000);
   const upstream=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+apiKey},body:JSON.stringify(payload),signal:ac.signal}).finally(()=>clearTimeout(timer));
   const text=await upstream.text();
   res.writeHead(upstream.status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
   res.end(text);return;
  }catch(err){return sendJson(res,502,{error:err?.name==='AbortError'?'DeepSeek 请求超时':String(err?.message||err)});}
 }
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(file,(err,bytes)=>{if(err){res.writeHead(404);res.end('Not found');return;}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(bytes);});
});}
if(require.main===module)createServer().listen(Number(process.env.OFFICE_PORT)||4180,'127.0.0.1',()=>console.log('游戏已启动：http://127.0.0.1:'+(Number(process.env.OFFICE_PORT)||4180)));
module.exports={createServer};
