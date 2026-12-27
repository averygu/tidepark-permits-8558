const fs=require('node:fs'),path=require('node:path');
const source=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
let result=source('src/page.html');
for(const [key,txt]of Object.entries({MODEL:JSON.stringify(JSON.parse(source('input/parks.json'))).replaceAll('<','\\u003c'),PARK:JSON.stringify(require('./src/park.cjs')()),CORE:source('src/permit.js'),APP:source('src/desk.js'),CSS:source('src/park.css')})){
 if(!result.includes('/*'+key+'*/')||/<\/(?:script|style)\s*>/i.test(txt))throw Error(key);
 result=result.replace('/*'+key+'*/',()=>txt)
}
fs.writeFileSync(path.resolve(__dirname,'Tidepark.html'),result);
