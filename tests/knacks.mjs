/* Every class shows its knack pools, the builder offers them, and every class can take a feat in place of ability scores. Needs no database. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
await Promise.all(['now','next'].map(async play=>{const c=await br.newContext();await c.addInitScript(r=>localStorage.setItem('st_play',r),play);
await c.route('**supabase.co/**',r=>r.fulfill({json:/pub_since/.test(r.request().url())?{rows:[]}:/rpc\/me$/.test(r.request().url())?null:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}}));
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(String(e)));await p.goto(U+'#Home');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const H=await import('./js/heroContent.js'),S=await import('./js/sheetData.js');let C={...await H.content(),...await H.deep()};if(localStorage.st_play==='next'){const N=await H.newText();C=H.nextContent(C,N.E,N.library)}
const plain=x=>String(x||'').replace(/<[^>]*>/g,' '),res={pools:[],gone:[],asi:[],feat:[],put:[],twelve:[],n:0},W=C.knacks.filter(k=>k.knack_type==='wanderer').length,all=C.knacks.length;
for(const cl of C.classes.filter(c=>!c.is_prestige)){res.n++;const ids=(cl.martial_knacks_ids||[]).length;if(ids!==W&&ids!==all)res.gone.push([cl.name,ids]);
 if(!/\bfeat\b/.test(plain((cl.features.find(f=>/ability score (imp|inc)/i.test(f.name))||{}).description)))res.feat.push(cl.name);
 const cap=H.fullCap(cl),b={...H.blank(),fresh:true,class:cl.id,level:cap},ch=H.choices(b,C),k=ch.filter(x=>x.opts&&x.opts.some(o=>o.g==='Wanderer Knacks'));
 if(ch.filter(x=>x.kind==='raise').length!==(cap>8?5:2))res.asi.push([cl.name,ch.filter(x=>x.kind==='raise').length]);
 if(localStorage.st_play==='next'&&cap>=12){const F=cl.features.filter(f=>(f.levels||[]).includes(12)&&!/ability score/i.test(f.name));const s=H.apply(S.m(),{...H.blank(),fresh:true,class:cl.id,level:12},C),on=s.features_tabs.flatMap(t=>t.items||[]).map(i=>i.name);res.twelve.push([cl.name,F.length,F.filter(f=>!on.some(n=>n.startsWith(f.name.replace(/ (?:[◆↺]+|\(no AP\))$/,'')))).map(f=>f.name)])}
 const pool=k.length===1?k[0].opts.filter(o=>/^(Martial|Wanderer) Knacks$/.test(o.g)).length:0,dup=k[0]&&new Set(k[0].opts.map(o=>o.v)).size!==k[0].opts.length;
 if(k.length!==1||pool<ids-1||dup||!k[0].opts.some(o=>o.first))res.pools.push([cl.name,k.map(x=>[x.t,x.n,x.opts.length]),pool,ids,dup]);
 else{b.picks[k[0].id]=['Dungeon Sense'];const s=H.apply(S.m(),b,C);if(!s.features_tabs.flatMap(t=>t.items||[]).some(i=>i.name==='Dungeon Sense'&&plain(i.description).length>40))res.put.push(cl.name)}}
return res});
ok(play+': all '+r.n+' classes have a whole pool ticked',r.n>40&&!r.gone.length,r.gone);ok(play+': the builder offers the pools once, beside the class\'s own knacks',!r.pools.length,r.pools);ok(play+': a shared knack lands on the sheet',!r.put.length,r.put);ok(play+': ability scores or a feat at every level that gives it',!r.asi.length,r.asi);ok(play+': the class page says you can take a feat',!r.feat.length,r.feat);if(play==='next'){const t=r.twelve.filter(x=>!x[1]),m=r.twelve.filter(x=>x[2].length);console.log('only an ability score at 12th:',JSON.stringify(t.map(x=>x[0])));ok('next: 12th-level features land on the sheet',!m.length,m)}ok(play+': no errors',!er.length,er)}));
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
