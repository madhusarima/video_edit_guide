const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:810}});
for(const f of fs.readdirSync('slides').filter(x=>x.endsWith('.html'))){await p.goto('file://'+path.resolve('slides',f));await p.screenshot({path:'slides/'+f.replace('.html','.png')});}
await b.close()})();
