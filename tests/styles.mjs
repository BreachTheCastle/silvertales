/* Everyone who gets a Fighting Style can pick one in the builder, from the list their own text names, and never the same one twice. Needs no database. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++},lists={};
await Promise.all(['now','next'].map(async play=>{const c=await br.newContext();await c.addInitScript(r=>localStorage.setItem('st_play',r),play);
await c.route('**supabase.co/**',r=>r.fulfill({json:/pub_since/.test(r.request().url())?{rows:[]}:/rpc\/me$/.test(r.request().url())?null:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}}));
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(String(e)));await p.goto(U+'#Home');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const H=await import('./js/heroContent.js'),S=await import('./js/sheetData.js');let C={...await H.content(),...await H.deep()};if(localStorage.st_play==='next'){const N=await H.newText();C=H.nextContent(C,N.E)}
const plain=x=>String(x||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),res={lists:{},none:[],put:[],twice:[],better:[]},cls=n=>C.classes.find(c=>c.name===n);
const gives=/fighting style must be|fighting styles?(<[^>]*>)? (from|as per) the fighter class|options in the Fighter class|additional option from the Fighting Style|Fighting Style from this list|additional fighting style from|one more Fighting Style|dueling(,| or)[^.]* fighting style|two (additional )?fighting styles|Gunslinger fighting styles you don.t know/i;
const look=(name,cl,sub,f)=>{const b={...H.blank(),fresh:true,class:cl.id,level:H.fullCap(cl)};if(sub)b.picks.sub=[sub.id];const t=plain(f.name),x=H.choices(b,C).find(x=>x.style&&x.t===t&&x.group===name);if(!x){res.none.push([name,t]);return}
 res.lists[name+': '+t]=[x.n,x.opts.map(o=>o.v).sort()];const v=x.opts.slice(0,x.n).map(o=>o.v);b.picks[x.id]=v;const on=H.apply(S.m(),b,C).features_tabs.flatMap(t=>t.items||[]);if(!v.every(n=>on.some(i=>i.name===n&&plain(i.description).length>20)))res.put.push([name,t,v]);
 for(const y of H.choices(b,C).filter(y=>y.style&&y.id!==x.id))if(y.opts.some(o=>v.includes(o.v)))res.twice.push([name,y.group,y.t])};
for(const cl of C.classes)for(const f of cl.features)if(/^fighting style$/i.test(plain(f.name))||gives.test(plain(f.description)))look(cl.name,cl,null,f);
for(const s of C.subs)for(const f of s.features)if(gives.test(plain(f.description))&&C.classes.some(c=>c.id===s.class_id))look(s.name,C.classes.find(c=>c.id===s.class_id),s,f);
const g=cls('Gunslinger').features.find(f=>f.name==='Fighting Style').choices.map(x=>x.name).sort(),m=C.subs.find(s=>s.name==='Maverick').features.find(f=>f.name==='Improved Style').choices.map(x=>x.name).sort();res.better=[g,m];
const have=n=>n.replace(/ .$/,'');res.fighter=cls('Fighter').features.find(f=>f.name==='Fighting Style').choices.map(x=>x.name);return res});lists[play]=r.lists;
if(process.env.SHOW)for(const k in r.lists)console.log(play,k,r.lists[k][0],'of',r.lists[k][1].length,r.lists[k][1].length<40?r.lists[k][1].join(', '):'');
ok(play+': everyone who gets a style can pick it ('+Object.keys(r.lists).length+' features)',Object.keys(r.lists).length>=14&&!r.none.length,r.none);ok(play+': the pick lands on the sheet',!r.put.length,r.put);ok(play+': no style is offered twice',!r.twice.length,r.twice);ok(play+': a Maverick improves every Gunslinger style',r.better[0].join()===r.better[1].join(),r.better);ok(play+': no errors',!er.length,er)}));
const a=lists.now,b=lists.next,d=Object.keys({...a,...b}).filter(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));ok('both texts give the same styles',!d.length,d.map(k=>[k,a[k],b[k]]));
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
