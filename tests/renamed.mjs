/* Classes that got a new name: the old names are gone from the site, and characters saved with one still level up. Needs no database. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
const left=fs.readdirSync(S+'/d').filter(f=>!/^PatchNote/.test(f)&&/runewright|starwright|(?<!hoplite )legionnaire/i.test(fs.readFileSync(S+'/d/'+f,'utf8')));ok('the old names are gone from the text',!left.length,left);
for(const play of['now','next']){const c=await br.newContext();await c.addInitScript(r=>localStorage.setItem('st_play',r),play);
await c.route('**supabase.co/**',r=>r.fulfill({json:/pub_since/.test(r.request().url())?{rows:[]}:/rpc\/me$/.test(r.request().url())?null:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}}));
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(String(e)));await p.goto(U+'#Home');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const H=await import('./js/heroContent.js'),K=await import('./js/heroCalc.js'),S=await import('./js/sheetData.js'),C={...await H.content(),...await H.deep()},out=[];
for(const [was,now] of[['Runewright','Praxist'],['Legionnaire','Armsman'],['Starwright','Starcaller']]){const cl=C.classes.find(x=>x.name===now);if(!cl){out.push([now,'missing']);continue}
 const sub=C.subs.find(x=>x.class_id===cl.id),b={...H.blank(),class:cl.id,level:3,picks:sub?{sub:[sub.id]}:{}},s=H.apply(S.m(),{...b,fresh:true},C),old={...s,classes_list:s.classes_list.map(x=>({...x,name:was}))};
 K.powers(C.classes.map(x=>({name:x.name,power:x.id===cl.id?'warrior':'none'})),[]);const same=JSON.stringify(K.view(old).classes_list)!==undefined;
 const hand={...old,classes_list:old.classes_list.map(({_b,class_id,...x})=>x)};
 for(const [k,o] of[['built',old],['by hand',hand]]){const n=H.apply(o,{...b,level:4},C).classes_list;if(n.length!==1||n[0].name!==now||n[0].level!=='4'||sub&&n[0].subclass!==sub.name)out.push([was,k,n.map(x=>[x.name,x.level,x.subclass])])}
 if(!same||K.nameNow(was)!==now)out.push([was,'not known'])}
return out});ok(play+': characters with the old names level up as the renamed class',!r.length,r);
for(const [id,n] of[['699bbe91b0e39c7ae204a256','Praxist'],['699bbee0027fb93e9f1506d5','Armsman'],['69ab0ebbf8f7d29103bc724d','Starcaller']]){await p.goto(U+'#ClassDetail-'+id);await p.waitForTimeout(1500);const t=await p.evaluate(()=>document.body.innerText);ok(play+': the '+n+' page opens under its name',t.toLowerCase().includes(n.toLowerCase())&&!/runewright|starwright|legionnaire/i.test(t),t.slice(0,300))}
ok(play+': no errors',!er.length,er)}
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
