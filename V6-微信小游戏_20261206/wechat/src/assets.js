'use strict';
class Assets {
 constructor(host,map){this.host=host;this.map=map;this.images=new Map();this.pending=new Map();this.failed=new Set();this.packs=new Map();this.error='';this.done=0;this.started=0;this.maxBytes=64*1024*1024;this.useId=0;}
 loadPack(name){if(!name)return Promise.resolve();if(this.packs.has(name))return this.packs.get(name);const promise=new Promise((resolve,reject)=>this.host.loadSubpackage({name,success:resolve,fail:reject}));this.packs.set(name,promise);promise.catch(()=>this.packs.delete(name));return promise;}
 load(file){if(this.images.has(file)){this.images.get(file).used=Date.now();return Promise.resolve(this.images.get(file).image);}if(this.pending.has(file))return this.pending.get(file);const meta=this.map[file];if(!meta)return Promise.reject(Error('Missing art '+file));this.started++;const promise=this.loadPack(meta.pack).then(()=>new Promise((resolve,reject)=>{const image=this.host.createImage();image.onload=()=>{this.images.set(file,{image,used:Date.now(),bytes:meta.width*meta.height*4});this.done++;this.pending.delete(file);this.evict();resolve(image);};image.onerror=()=>{this.pending.delete(file);this.error='有一份素材未能加载，请点击重试。';reject(Error('Image load failed '+file));};image.src=meta.file;}));this.pending.set(file,promise);promise.catch(()=>{this.pending.delete(file);this.error='有一份素材未能加载，请点击重试。';});return promise;}
 get(file){const item=this.images.get(file);if(item){item.used=Date.now();return item.image;}if(!this.failed.has(file))this.load(file).catch(()=>this.failed.add(file));return null;}
 evict(force=false){let total=[...this.images.values()].reduce((n,v)=>n+v.bytes,0);const now=Date.now();for(const[file,item]of[...this.images].sort((a,b)=>a[1].used-b[1].used)){if(total<=(force?32*1024*1024:this.maxBytes))break;if(file==='assets/base/office-scene-ready.png'||now-item.used<(force?400:2500))continue;this.images.delete(file);total-=item.bytes;}}
 retry(){this.error='';this.failed.clear();}
}
module.exports={Assets};
