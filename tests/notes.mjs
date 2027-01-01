/* Patch notes: the page shows each note's lines, "New" goes away once read and comes back when a note gains lines. Needs no database. node tests/notes.mjs [folder for pictures] */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/#PatchNotes',br=await chromium.launch(),shot=process.argv[2];let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
const N=JSON.parse(fs.readFileSync(S+'/d/PatchNote.0.json')),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};let rows=[];
const c=await br.newContext({viewport:{width:1280,height:1000},deviceScaleFactor:2,timezoneId:'America/Los_Angeles',locale:'en-US'});
await c.route(/^https:/,r=>/supabase\.co/.test(r.request().url())?r.fulfill({json:{rows},headers:cors}):r.abort());
const open=async()=>{const p=await c.newPage();p.er=[];p.on('pageerror',e=>p.er.push(String(e)));await p.goto(U);await p.waitForSelector('main h1');await p.waitForSelector('main .prose li');await p.waitForTimeout(600);return p},news=p=>p.locator('main').getByText('New',{exact:true}).count();
let p=await open();const t=await p.innerText('main'),[y,m,d]=N[0].date.split('-').map(Number);
ok('every line of every note is on the page',await p.locator('main .prose li').count()===N.reduce((n,x)=>n+x.description.split('<li>').length-1,0));
ok('the newest comes first, on its own date west of London too',t.indexOf(N[0].title)<t.indexOf(N.at(-1).title)&&t.includes(`${m}/${d}/${y}`),t.slice(0,200));
ok('all are new on a first visit',await news(p)===N.length,await news(p));ok('no errors',!p.er.length,p.er);
if(shot)await p.screenshot({path:shot+'/notes.png',fullPage:true});
p=await open();ok('and read on the next',await news(p)===0,await news(p));
rows=[{e:'PatchNote',id:N[0].id,t:'2099-01-01T00:00:00Z',x:false,d:{...N[0],updated_date:'2099-01-01T00:00:00Z'}}];p=await open();ok('a note that gains lines is new again',await news(p)===1,await news(p));
await p.setViewportSize({width:375,height:800});await p.waitForTimeout(400);const w=await p.evaluate(()=>document.documentElement.scrollWidth);ok('fits a phone',w<=375,w);if(shot)await p.screenshot({path:shot+'/phone.png'});
await br.close();srv.close();process.exit(bad?1:0);
