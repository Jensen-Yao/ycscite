import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const root=path.resolve('docs/site');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'site.css'),'utf8');
const js=fs.readFileSync(path.join(root,'site.js'),'utf8');
new vm.Script(js,{filename:'site.js'});
assert.match(html,/<html[^>]+lang="zh-CN"/);
assert.match(html,/公开合成文献/);
assert.match(html,/GitHub|github/);
assert.ok(!/__DEMO_|__PS_|TODO|lorem ipsum/i.test(html),'No unpublished placeholders');
const references=[...html.matchAll(/(?:src|href)="([^"]+)"/g),...css.matchAll(/url\("?([^"\)]+)"?\)/g)].map(match=>match[1]);
let files=0;
for(const reference of references){
 if(/^(https?:|data:|#)/.test(reference))continue;
 const file=path.resolve(root,reference.split(/[?#]/)[0]);assert.ok(file.startsWith(root+path.sep),'Local assets stay inside site');assert.ok(fs.statSync(file).isFile(),reference);files++;
}
for(const name of ['annotation','legend','logo','graph'])assert.ok(js.includes(name),'Expected independent layout control '+name);
assert.match(js,/analysis|分析/);assert.match(css,/prefers-reduced-motion/);
const figures=['01-publications','02-keywords','03-clusters','04-timezone','05-timeline','06-landscape','07-bursts','08-authors','09-institutions'];
for(const figure of figures){const bytes=fs.readFileSync(path.join(root,'assets',figure+'.png'));assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(bytes.readUInt32BE(16)>100&&bytes.readUInt32BE(20)>100);}
assert.ok(fs.existsSync(path.join(root,'assets','SOURCES.md')));assert.ok(fs.existsSync(path.join(root,'assets','noto-sans-sc-OFL.txt')));assert.ok(fs.existsSync(path.join(root,'assets','lora-OFL.txt')));
assert.ok(fs.statSync(path.join(root,'assets','noto-sans-sc.woff2')).size<1024*1024,'Public site uses a lightweight character subset');
console.log(JSON.stringify({ok:true,local_asset_references:files,public_charts:figures.length,checks:['JavaScript syntax','relative assets','synthetic-data labelling','independent layout controls','reduced motion','PNG assets','font licences']},null,2));
