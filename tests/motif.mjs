/* The Commoner is a motif class with its own exceptions: its page, its tab, one motif class per character, and saved characters stay as they were.
   Needs no database. node tests/motif.mjs [folder for pictures] */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'},dir=process.argv[2];
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
const ID='6a1592c826f2e8ce23640eb6';
await Promise.all(['now','next'].map(async play=>{const c=await br.newContext({viewport:{width:1280,height:1000}});await c.addInitScript(r=>localStorage.setItem('st_play',r),play);
await c.route('**supabase.co/**',r=>r.fulfill({json:/pub_since/.test(r.request().url())?{rows:[]}:/rpc\/me$/.test(r.request().url())?(r.request().headers().authorization||'').endsWith(' T')?{id:'u',email:'u',role:'user',username:'u',full_name:'U'}:null:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}}));
const p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(String(e)));const shot=n=>dir&&p.screenshot({path:`${dir}/${play}-${n}.png`});
await p.goto(U+'#ClassDetail-'+ID);await p.getByText('Motif Class Warning').waitFor();await p.waitForTimeout(500);const t=await p.locator('body').innerText();
ok(play+': the page tells what is special',/special one/.test(t)&&/free level/i.test(t));ok(play+': and still links its archetypes',/View All Subclasses/.test(t));await p.getByText('Motif Class Warning').scrollIntoViewIfNeeded();await shot('page');
await p.goto(U+'#ClassDetail-69c9021aa516993bd2b9f120');await p.getByText('Motif Class Warning').waitFor();ok(play+': the Fire Lord has no archetypes to link',!/View All Subclasses/.test(await p.locator('body').innerText()));
await p.goto(U+'#Classes');await p.locator('button',{hasText:/^Motif/}).first().click();await p.waitForTimeout(800);ok(play+': listed under Motif',/Commoner/.test(await p.locator('main').last().innerText()));await shot('list');
await c.addInitScript(()=>localStorage.setItem('st_session',JSON.stringify({at:'T',rt:'R',ex:Date.now()+3e6,uid:'u'})));await p.goto(U+'#CharacterBuilder');await p.reload();await p.waitForSelector('.hb-list li');await p.waitForTimeout(800);const pick=async n=>{await p.locator('.hb-list button',{has:p.getByText(n,{exact:true})}).first().click();await p.getByText('Choose '+n,{exact:true}).click();await p.waitForTimeout(300)},names=()=>p.locator('.hb-list li button b').allInnerTexts();
await pick('Commoner');ok(play+': the first class can still be changed to any other',(await names()).includes('Fire Lord'));await p.getByText('Add another class').click();await p.waitForTimeout(400);
const l=await names();ok(play+': one motif class per character',l.includes('Fighter')&&!l.includes('Fire Lord')&&!l.includes('Commoner'),l.length);await shot('builder');
const r=await p.evaluate(async([ID,play])=>{const H=await import('./js/heroContent.js'),D=await import('./js/sheetData.js');let C={...await H.content(),...await H.deep()};if(play==='next'){const N=await H.newText();C=H.nextContent(C,N.E,N.library)}
 const old={...C,classes:C.classes.map(x=>x.id===ID?{...x,is_motif:false,motif_rules:''}:x)},id=n=>C.classes.find(x=>x.name===n).id,out=[];
 for(const [lv,more] of [[1],[5],[8],[8,'Ranger'],[8,'Wizard'],[8,'Fire Lord']]){const b={...H.blank(),fresh:true,class:ID,level:lv,more:more?[{k:'m1:',class:id(more),level:3}]:[],heritage:C.heritages[5].id,culture:C.cultures[4].id,background:C.backgrounds[7].id,gear:{how:'pack',pack:0}};b.scores.base={str:15,dex:14,con:13,int:12,wis:10,cha:8};
  for(let k=0;k<4;k++)for(const x of H.choices(b,old)){if(x.kind==='list'&&!(b.picks[x.id]||[]).length)b.picks[x.id]=x.opts.slice(0,x.n).map(o=>o.v);if(x.kind==='raise')b.picks[x.id]=['con','dex']}
  const s=H.apply(D.m(),b,old),z=H.apply(s,{...b,fresh:undefined,done:s.build.done},C),diff=Object.keys(s).filter(k=>k!=='build'&&JSON.stringify(s[k])!==JSON.stringify(z[k]));
  if(diff.length||!s.features_tabs[0].items.length||H.totalOf(b,C)!==(more?10:lv)||s.classes_list[0].level!=lv||!s.classes_list[0].subclass)out.push([lv,more,diff,H.totalOf(b,C),s.classes_list])}
 return out},[ID,play]);ok(play+': characters made before stay the same, archetype and free level included',!r.length,r);ok(play+': no errors',!er.length,er)}));
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
