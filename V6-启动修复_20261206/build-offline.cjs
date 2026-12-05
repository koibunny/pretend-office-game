'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'../V6-可玩游戏_20261205'),out=path.join(__dirname,'V6-离线试玩.html'),sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex'),read=p=>fs.readFileSync(path.join(source,p),'utf8').replace(/^\uFEFF/,'');
const art=JSON.parse(read('data/art.json'));
const files=[...new Set([...art.animation.images.map(s=>s.file),'assets/base/office-scene-ready.png',art.animation.props.foodBowl.file,...art.atlas.images.flatMap(s=>s.frames.map(f=>f.slice))])].sort();
const embedded=Object.fromEntries(files.map(file=>{assert(file.startsWith('assets/')&&file.endsWith('.png'));return[file,'data:image/png;base64,'+fs.readFileSync(path.join(source,file)).toString('base64')];}));
let app=read('app.js');
assert(app.startsWith("(()=>{'use strict';"),'App wrapper changed: review the offline builder.');
assert(app.includes('im.src=file;'),'Image loader changed: review the offline builder.');
assert(app.includes('${f.slice}'),'Image markup changed: review the offline builder.');
app=app.replace("(()=>{'use strict';","(()=>{'use strict';\nconst assetUrl=file=>{const result=window.V6EmbeddedAssets[file];if(!result)throw Error('离线包缺少素材：'+file);return result;};")
 .replaceAll('${f.slice}','${assetUrl(f.slice)}')
 .replaceAll('src="assets/base/office-scene-ready.png"','src="${assetUrl(\'assets/base/office-scene-ready.png\')}"')
 .replace('im.src=file;','im.src=assetUrl(file);');
const inlineScript=text=>'<script>'+text.replace(/<\/script/gi,'<\\/script')+'</script>';
let html=read('index.html');
html=html.replace('<title>假装上班有限公司 · V6 可玩版</title>','<title>假装上班有限公司 · V6 离线试玩</title>');
html=html.replace('<link rel="stylesheet" href="style.css">','<meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; img-src data:; object-src \'none\'; frame-src \'none\'"><style>'+read('style.css')+'</style>');
const scriptFiles=['data/config.js','data/art.js','runtime.js','events-runtime.js','engine.js','app.js'];
html=html.replace('<script src="data/config.js"></script>',inlineScript('window.V6EmbeddedAssets='+JSON.stringify(embedded)+';')+'<script src="data/config.js"></script>');
for(const file of scriptFiles){const tag='<script src="'+file+'"></script>';assert(html.includes(tag),'Missing script '+file);html=html.replace(tag,inlineScript(file==='app.js'?app:read(file)));}
assert(!/<script\b[^>]*\bsrc=/i.test(html));
assert(!/<link\b[^>]*\brel="stylesheet"/i.test(html));
fs.writeFileSync(out,html);
const result={builtAt:'2026-12-06',file:out,bytes:fs.statSync(out).size,sha256:sha(fs.readFileSync(out)),embeddedImages:files.length,sourceUnchanged:true,sources:scriptFiles.map(file=>({path:file,sha256:sha(fs.readFileSync(path.join(source,file)))}))};
fs.writeFileSync(path.join(__dirname,'checks/build-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({file:out,bytes:result.bytes,embeddedImages:files.length,sha256:result.sha256},null,2));
