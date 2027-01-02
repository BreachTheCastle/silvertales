/* Links opened in a new tab (middle click, Ctrl click, right click) must reach their page, not a 404. Needs no database. */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const u=new URL(r.url,'http://x').pathname,f=S+u.replace(/^\/silvertales/,'').replace(/\/$/,'/index.html');if(!u.startsWith('/silvertales/')||!fs.existsSync(f)){w.writeHead(404);return w.end('404')}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/silvertales/',br=await chromium.launch();let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x).slice(0,600)));if(!v)bad++};
const c=await br.newContext({viewport:{width:1500,height:900}});await c.route('**supabase.co/**',r=>{const u=r.request().url();r.fulfill({json:/rpc\/me$/.test(u)?null:/pub_since/.test(u)?{rows:[],now:'2030-01-01T00:00:00Z'}:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}})});
const p=await c.newPage();const open=async h=>{await p.goto('about:blank');await p.goto(U+h);await p.waitForSelector('#root a[href]');await p.waitForTimeout(1200)};
async function tab(n,l,o){const was=p.url(),href=await l.getAttribute('href'),w=c.waitForEvent('page',{timeout:8000}).catch(()=>null);await l.click(o);const q=await w;if(!q){ok(n+' opens a tab',false,href);return}
 await q.waitForSelector('#root a[href]',{timeout:15000}).catch(()=>{});await q.waitForTimeout(300);const want=new URL(href,'http://x').pathname.slice(1)||'Home',h=new URL(q.url()).hash;
 ok(n+' '+href+' arrives',q.url().startsWith(U)&&(h||'#Home').startsWith('#'+want)&&await q.locator('#root a[href]').count()>0,q.url());ok(n+' leaves this page alone',p.url()===was&&await l.getAttribute('href')===href,[was,p.url()]);await q.close()}
await open('#Home');
const all=await p.$$eval('#root a[href^="/"]',a=>[...new Set(a.filter(x=>x.offsetParent).map(x=>x.getAttribute('href')))]);ok('links on the front page',all.length>5,all);
for(const h of all)await tab('middle click',p.locator(`#root a[href="${h}"]:visible`).first(),{button:'middle'});
const k=p.locator('#root a[href="/Classes"]:visible').first();await tab('Ctrl click',k,{modifiers:['Control']});
const seen=await k.evaluate(a=>{a.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));return a.href});ok('right click has the real address',seen===U+'#Classes',seen);await p.waitForTimeout(50);
await k.click();await p.waitForTimeout(800);ok('a plain click stays in this tab',p.url()===U+'#Classes'&&c.pages().length===1,p.url());
await open('#Home');await p.locator('header button:has-text("More")').click();await p.waitForTimeout(300);const more=p.locator('header nav .absolute a[href^="/"]');ok('the More menu has links',await more.count()>5,await more.count());
for(let i=0;i<await more.count();i++)await tab('More menu, middle click',more.nth(i),{button:'middle'});
for(const L of ['Classes','Spells','Heritages','Rules']){await open('#'+L);const a=p.locator('#root a[href*="Detail?id="]:visible').first();if(!await a.count()){ok(L+' has entries',false);continue}await tab('middle click',a,{button:'middle'});await tab('Ctrl click',a,{modifiers:['Control']})}
console.log(bad?bad+' failed':'all passed');await br.close();srv.close();process.exit(bad?1:0);
