'use strict';
const fs=require('node:fs'),path=require('node:path');
const id=process.argv[2];if(!/^wx[a-f0-9]{16}$/i.test(id||'')){console.error('用法：node tools/set-appid.cjs wx开头的真实小游戏AppID（不需要AppSecret）');process.exitCode=1;}else{const file=path.resolve(__dirname,'../wechat/project.config.json'),config=JSON.parse(fs.readFileSync(file,'utf8'));config.appid=id;fs.writeFileSync(file,JSON.stringify(config,null,2)+'\n');console.log('已配置小游戏 AppID。请用该游戏管理员/开发者账号登录微信开发者工具，导入 wechat 目录并生成预览。');}
