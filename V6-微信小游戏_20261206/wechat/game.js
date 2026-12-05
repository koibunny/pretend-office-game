'use strict';
if(!Array.prototype.at)Object.defineProperty(Array.prototype,'at',{value:function(n){n=Math.trunc(n)||0;return this[n<0?this.length+n:n];}});
if(!Array.prototype.flatMap)Object.defineProperty(Array.prototype,'flatMap',{value:function(fn,ctx){return[].concat(...this.map(fn,ctx));}});
const {createGame}=require('./src/mobile');
GameGlobal.OfficeMobile=createGame(wx);
