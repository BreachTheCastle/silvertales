/* Science is a skill like any other: on the sheet, in the builder and explained. Runework is gone: hacking tools do its work. Needs no database. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
await Promise.all(['now','next'].map(async play=>{const c=await br.newContext();await c.addInitScript(r=>localStorage.setItem('st_play',r),play);
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(String(e)));await p.goto(U+'#Home');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const H=await import('./js/heroContent.js'),S=await import('./js/sheetData.js');let C={...await H.content(),...await H.deep()};if(localStorage.st_play==='next'){const N=await H.newText();C=H.nextContent(C,N.E,N.library)}
const s=H.apply(S.m(),{...H.blank(),fresh:true,class:C.classes.find(x=>x.name==='Praxist').id,level:1},C),t=H.apply(S.m(),{...H.blank(),fresh:true,class:C.classes.find(x=>x.name==='Fighter').id,level:1},C),sk=x=>x.skills.find(k=>k.name==='Science');
return{same:S.b.map(k=>k.name).join()===H.SKILLS.join(),praxist:sk(s),fighter:sk(t),tools:(H.choices({...H.blank(),fresh:true,class:C.classes.find(x=>x.name==='Praxist').id,level:1},C).find(x=>x.id==='ctool')||{}).note||'',kit:(H.by(C.gear,'6a3da88c8a632501b767994d')||{}).name}});
ok(play+': the sheet and the builder list the same skills',r.same);ok(play+': a Praxist has Science, a Fighter can still learn it',r.praxist&&r.praxist.proficient&&r.praxist.attr==='INT'&&r.fighter&&!r.fighter.proficient,r);
ok(play+': the builder gives the Praxist hacking tools',/hacking tools/i.test(r.tools)&&!/runework/i.test(r.tools),r.tools);ok(play+': the old kit leads to hacking tools',r.kit==='Hacking Tools',r.kit);
await p.goto(U+'#MundaneEquipmentDetail-6a3da88c8a632501b767994d');await p.waitForSelector('text=set up and repair runic devices',{timeout:20000}).then(()=>ok(play+': an old link opens hacking tools, repairs included',true),()=>ok(play+': an old link opens hacking tools, repairs included',false));
ok(play+': no errors',!er.length,er)}));
const left=fs.readdirSync(S+'/d').filter(f=>/\.json$/.test(f)&&/runework (?:kit|tool|check)|(?:with|in|or|from|and) (?:<strong>)?runework|DC \d+ runework|"Runework[ ,]/i.test(fs.readFileSync(S+'/d/'+f,'utf8')));ok('no rule asks for runework any more',!left.length,left);
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
