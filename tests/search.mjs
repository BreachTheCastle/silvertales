/* The search at the top finds everything: every kind of entry, every named part, words from inside the text, typing mistakes,
   and a part opens its entry at the right place. Needs no database. `RULES=now` checks it with classic actions. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import os from 'os';import path from 'path';import {execFileSync} from 'child_process';
const S=path.resolve(import.meta.dirname,'..'),tmp=fs.mkdtempSync(os.tmpdir()+'/find'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'},RULES=process.env.RULES||'next';
fs.cpSync(S+'/d',tmp,{recursive:true});execFileSync('python3',[S+'/tools/lookup.py',tmp]);
const srv=http.createServer((r,w)=>{const u=new URL(r.url,'http://x').pathname,f=u.startsWith('/d/')?tmp+u.slice(2):S+u.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x).slice(0,900)));if(!v)bad++};
const row=JSON.parse(fs.readFileSync(tmp+'/Feat.0.json'))[0],gone=JSON.parse(fs.readFileSync(tmp+'/Feat.0.json'))[1],locked=JSON.parse(fs.readFileSync(tmp+'/Class.0.json'))[0];
/* three edits newer than the files: a feat with a new part, a feat taken away, a class that was locked */
const tune={description:'<p>You hum the quuxly tune.</p>',notes:[{title:'Stripe Count',content:'Always an odd number.'}]},edits=[{e:'Feat',id:row.id,d:{...row,name:'Zebra Whisperer',...tune,nxt:tune}},{e:'Feat',id:gone.id,x:true},{e:'Class',id:locked.id,d:{id:locked.id,name:locked.name,is_locked:true}}];
const c=await br.newContext({viewport:{width:1400,height:900}});
await c.route('**supabase.co/**',r=>{const u=r.request().url();r.fulfill({json:/rpc\/me$/.test(u)?null:/pub_since/.test(u)?({rows:edits,now:'2030-01-01T00:00:00Z'}):[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}})});
const p=await c.newPage();p.on('pageerror',e=>ok('no errors on the page',false,e.message));await p.goto(U+'?rules='+RULES+'#Home');await p.waitForSelector('#root a[href]');await p.waitForTimeout(800);
const ask=async(q,g=p)=>{await g.evaluate(()=>document.querySelector('dialog.st-look')?.close());await g.keyboard.press('/');await g.keyboard.type(q);await g.evaluate(()=>__stFind('x'));await g.waitForTimeout(250);return g.$$eval('#st-lkl>a',a=>a.map(x=>[x.querySelector('b').textContent,x.querySelector('i').textContent,x.getAttribute('href'),x.textContent]))};
const top=async(q,n,l)=>{const a=await ask(q);ok(`"${q}" finds ${n}${l?' in '+l:''} first`,a[0]&&a[0][0]===n&&(!l||a[0][1].includes(l)),a.slice(0,3))};
/* what a new visitor sees: names before the text has arrived */
await p.keyboard.press('/');await p.keyboard.type('heat acclimation');await p.waitForFunction(()=>document.querySelector('#st-lkl b')?.textContent==='Heat Acclimation',null,{timeout:10000}).catch(()=>{});ok('the heat acclimation knack shows up',await p.locator('#st-lkl b').first().textContent({timeout:500}).catch(()=>'')==='Heat Acclimation',await p.evaluate(()=>document.querySelector('dialog.st-look')?.innerText));
await top('heat acclimation','Heat Acclimation','Elementalist');await top('HEAT-aclimation','Heat Acclimation','Elementalist');await top('elementalist heat acclimation','Heat Acclimation','Elementalist');await top('firebal','Fireball');await top('spells','Spells','Page');
await top('zebra whisperer','Zebra Whisperer','Feat');await top('stripe count','Stripe Count','Zebra');await top('quuxly tune','Zebra Whisperer');ok('an entry taken away is gone',!(await ask(gone.name)).some(x=>x[2].includes(gone.id)));ok('a locked class shows nothing',!(await p.evaluate(async i=>(await __stFind()).some(e=>e.id===i&&(e.of||(e.x||'').length>20)),locked.id)))
await p.evaluate(()=>document.querySelector('dialog.st-look')?.close());
if(!process.env.ONLY){/* names and parts of every kind, and words out of the middle of each text */
const r=await p.evaluate(async()=>{const all=await __stFind(),K={},miss=[],slow=[];let n=0;for(const e of all){const k=e.E+(e.of?' part':'');(K[k]||(K[k]=[])).push(e)}
 for(const k in K){const L=K[k],step=Math.max(1,Math.floor(L.length/12));for(let i=0;i<L.length;i+=step){const e=L[i];let t=performance.now();const a=await __stFind(e.n);slow.push(performance.now()-t);n++;if(e.q&&!a.some(x=>x.e===e))miss.push([k,e.n]);
  const w=(e.f||'').split(' ');if(w.length>14){const q=w.slice(7,13).join(' ');n++;if(!(await __stFind(q)).some(x=>x.e.id===e.id))miss.push([k,e.n,q])}}}
 slow.sort((a,b)=>a-b);return{n,miss,kinds:Object.fromEntries(Object.entries(K).map(([k,v])=>[k,v.length])),mid:slow[slow.length>>1],most:slow[slow.length-1]}});
console.log(JSON.stringify(r.kinds),`half of the searches take under ${Math.round(r.mid)} ms, the slowest ${Math.round(r.most)} ms`);ok(`${r.n} searches by name and by text`,!r.miss.length,r.miss.slice(0,12));
/* the page reads an entry just as tools/lookup.py does */
const same=await p.evaluate(async()=>{const L=await(await fetch('d/lookup.json')).json(),X=await(await fetch('d/lookup-text.json')).json(),bad=[];let n=0;const sq=s=>s.replace(/\s/g,'');const at=new Map(L.e.map((e,i)=>[e[2],i])),ps={};L.p.forEach((x,i)=>(ps[x[0]]||(ps[x[0]]=[])).push([x[1],x[2]||'',X.p[i]]));
 for(const k of L.k){const rs=await(await fetch(`d/${k}.0.json`)).json();for(const r of rs){const i=at.get(r.id);if(i===undefined)continue;n++;const[o,a]=__stParts(r);if(sq(o)!==sq(X.e[i])||sq(JSON.stringify(a))!==sq(JSON.stringify(ps[i]||[])))bad.push([k,r.name])}}return{n,bad}});
ok(`${same.n} entries read the same in both`,!same.bad.length,[same.bad.length,...same.bad.slice(0,8)]);
}/* a part opens at its place */
const pick=await p.evaluate(async N=>{const K={};for(const e of await __stFind())if(e.of&&!e.of.q.includes('zebra')){const k=e.E+(e.u?' inside':'');(K[k]||(K[k]=[]))  .push([e.n,e.of.n,e.id,e.u])}return Object.entries(K).flatMap(([k,L])=>Array.from({length:Math.min(N,L.length)},(_,i)=>[k,...L[Math.floor((i+.5)*L.length/Math.min(N,L.length))]]))},+process.env.N||2);
const lost=[],todo=[['Class','Heat Acclimation','Elementalist',await p.evaluate(async()=>(await __stFind('heat acclimation'))[0].e.id),''],...pick].filter(x=>!process.env.KIND||x[0].startsWith(process.env.KIND)),many=todo.length;
await Promise.all([1,2,3,4].map(async()=>{const g=await c.newPage();for(let x;x=todo.shift();){const[k,n,o,id,u]=x;await g.goto('about:blank');await g.goto(U+'#Home');await g.waitForSelector('#root a[href]');
 const t0=Date.now();const a=await ask(`${n} ${o}`,g),i=a.findIndex(x=>x[0]===n&&x[2].endsWith(id));if(i<0){lost.push(['not listed',k,n,o]);continue}await g.locator('#st-lkl>a').nth(i).click();
 const t1=Date.now();const h=await g.waitForSelector('.st-here',{timeout:10000}).catch(()=>null);if(process.env.TIMES)console.log(k,n,'search',t1-t0,'page',Date.now()-t1);if(!h){lost.push(['not reached',k,n,o,u,id]);continue}await g.waitForTimeout(1500);const y=await g.$eval(".st-here",x=>x.getBoundingClientRect().top).catch(()=>-999),_=0;if(y<-5||y>890)lost.push(['off screen',k,n,o,y]);if(n==='Heat Acclimation'&&process.env.SHOT)await g.screenshot({path:process.env.SHOT})}}));
ok(`${many} parts open at their place`,!lost.length,lost);if(process.env.N)console.log(lost.map(x=>x.join(' | ')).join('\n'));
console.log(bad?bad+' failed':'all passed');await br.close();srv.close();fs.rmSync(tmp,{recursive:true});process.exit(bad?1:0);
