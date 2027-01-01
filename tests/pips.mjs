/* Pips, Flaws, Convictions and Favors: old experience keeps its share of a level, the sheet fills and saves them, the builder offers them, a campaign hands them out.
   Needs no database: characters live in this file. node tests/pips.mjs [folder for pictures] */
import {createRequire} from 'module';const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
import http from 'http';import fs from 'fs';import path from 'path';
const S=path.resolve(import.meta.dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp'};
const srv=http.createServer((r,w)=>{const f=S+new URL(r.url,'http://x').pathname.replace(/\/$/,'/index.html');if(!fs.existsSync(f)){w.writeHead(404);return w.end()}w.writeHead(200,{'content-type':T[path.extname(f).slice(1)]||'text/plain'});w.end(fs.readFileSync(f))});await new Promise(r=>srv.listen(0,r));
const U='http://127.0.0.1:'+srv.address().port+'/',br=await chromium.launch(),shot=process.argv[2];let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));if(!v)bad++};
const own={created_by:'x',created_by_id:'u',visibility:'private'},ch=(id,l,d,o={})=>({id,name:'Test '+id,level:l,...own,...o,sheet_data:{classes_list:[{name:'Fighter',level:String(l),hit_die:'d10'}],hp_max:'20',hp_current:'20',...d}});
const DB={Character:{a:ch('a',3,{experience:'1,800',bg_connection:'<p>The captain</p>'}),b:ch('b',1,{},{campaign_id:'c'})},Campaign:{c:{id:'c',name:'Test',dm_user_id:'u',...own,member_emails:[],admin_emails:[]}}};
const c=await br.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:2}),cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
await c.route(/^https:/,r=>{const u=r.request().url(),f=(/rpc\/(\w+)/.exec(u)||[])[1];if(!/supabase\.co/.test(u))return r.abort();if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});const b=r.request().postDataJSON()||{},E=DB[b.p_e]||{};let o=[];
 if(f==='me')o={id:'u',role:'user',username:'x',email:'x',full_name:'x'};else if(f==='pub_since')o={rows:[]};else if(f==='rec_list')o=Object.values(E).filter(x=>Object.entries(b.p_q||{}).every(([k,v])=>x[k]===v));else if(f==='rec_update')o=E[b.p_id]=Object.assign({},E[b.p_id],b.p_patch);else if(f==='rec_create')o=(DB[b.p_e]=E)[b.p_id]={id:b.p_id,...own,...b.p_data};r.fulfill({json:o,headers:cors})});
await c.addInitScript(()=>localStorage.setItem('st_session',JSON.stringify({at:'T',rt:'R',ex:Date.now()+3e6,uid:'u'})));
const open=async(h,sel)=>{const p=await c.newPage();p.er=[];p.on('pageerror',e=>p.er.push(String(e)));await p.goto(U+h);await p.waitForSelector(sel,{timeout:25000});await p.waitForTimeout(700);return p};

const p=await open('?rules=next#CharacterSheet-a','.hs-tabs'),on=q=>q.locator('.hs-pipr .hs-pips .on').count(),tab=(q,t)=>q.locator('.hs-tabs button',{hasText:t}).click();
// the same pace: every level, from nothing to full, in both the old table and the older questions
const m=await p.evaluate(async()=>{const P=await import('./js/pips.js'),X=[0,300,900,2700,6500,14000,23000,34000,48000,64000,85000,100000,120000,140000,165000,195000,225000,265000,305000,355000],out=[];for(let l=1;l<20;l++)out.push([l,P.need(l),P.fromXp(X[l],l),l>1?P.fromXp(X[l-1],l):0,P.fromXp(l<3?10:15,l)]);return{out,half:P.fromXp(7.5,5),carry:P.pips({classes_list:[{level:'4'}],pips:{at:2,n:37}}),low:P.pips({classes_list:[{level:'3'}],pips:{at:2,n:5}}),none:P.pips({classes_list:[{level:'3'}]})}});
ok('a level of experience is a level of pips, all the way up',m.out.every(x=>x[1]===(x[0]<3?14:21)&&x[2]===x[1]&&x[3]===0&&x[4]===x[1]),m.out);
ok('half a level stays half a level',m.half===11,m.half);ok('leveling up uses the pips and keeps the rest',m.carry.n===2&&m.carry.at===4&&m.low.n===0&&m.none.n===0,m);
ok('the sheet turns 1,800 XP at 3rd level into 10 of 21, in rows of 7',await on(p)===10&&await p.locator('.hs-pipr .hs-pips').count()===3&&await p.locator('.hs-pipr .hs-pips button').count()===21,await on(p));
await p.waitForTimeout(1500);ok('looking saves nothing',!('pips' in DB.Character.a.sheet_data));
await p.locator('.hs-pipr button',{hasText:'1 pip'}).click();await p.locator('.hs-pipr [aria-label="Pip 12"]').click();await p.waitForTimeout(2200);
ok('pips are saved, experience is left alone',DB.Character.a.sheet_data.pips?.n===12&&DB.Character.a.sheet_data.experience==='1,800',DB.Character.a.sheet_data.pips);
const nr=async()=>(await p.innerText('.hs-pipn')).replace(/\s+/g,' ').trim();ok('the number of pips is on the card',await nr()==='12 / 21 pips',await nr());await p.locator('.hs-pipr [aria-label="One pip less"]').click();ok('and goes down by one',await nr()==='11 / 21 pips');await p.locator('.hs-pipr button',{hasText:'1 pip'}).click();
if(shot)await p.locator('.hs-pipr').screenshot({path:shot+'/pips.png'});
await p.locator('.hs-pipr [aria-label="Pip 21"]').click();ok('the number stays when the rows are full',await nr()==='21 / 21 pips');ok('full rows say so and offer the next level',/Full: level up/.test(await p.innerText('.hs-pipr'))&&await p.locator('.hs-pipr button',{hasText:'Level up'}).count()===1);
await tab(p,'Story');const card=t=>p.locator('.hs-card',{has:p.locator('h3',{hasText:t})});ok('the Connection sits with the other two, and the XP line is gone',/The captain/.test(await card('What drives you').innerText())&&!/Experience|1,800/.test(await p.innerText('.hs')));
await card('What drives you').locator('button[aria-label^="Change"]').click();await p.locator('.hs-panel input').first().fill("I can't walk away from a bet.");await p.locator('.hs-panel .hs-btn.main').click();await p.waitForTimeout(400);
await card('Favors').locator('button',{hasText:'Add'}).click();await p.locator('.hs-panel input').first().fill('The captain');await p.locator('.hs-panel .hs-btn.main').click();await p.waitForTimeout(400);await card('Favors').locator('.hs-star').click();await p.waitForTimeout(2200);
const d=DB.Character.a.sheet_data;ok('a Flaw and a used Favor are saved',d.flaw==="I can't walk away from a bet."&&d.favors?.[0].owed===true&&/You owe them/.test(await card('Favors').innerText()),[d.flaw,d.favors]);
if(shot)await p.screenshot({path:shot+'/drives.png',fullPage:true});
const sw=async o=>{const q=await open('#Home','main');await q.evaluate(o=>localStorage.setItem('st_opt',JSON.stringify(o)),o);await q.close();return open('#CharacterSheet-a','.hs-tabs')};
let q=await sw({drives:false});ok('without Flaws and Favors: 12 pips in rows of 4',await q.locator('.hs-pipr .hs-pips button').count()===12&&await q.locator('.hs-pipr .hs-pips').count()===3);await tab(q,'Story');ok('and their cards are gone',!/What drives you|Favors/.test(await q.innerText('.hs')));
q=await sw({milestones:true});ok('with milestones there are no pips',await q.locator('.hs-pipr').count()===0);await sw({});
// phone
const fits=async k=>{const ph=await c.newPage();await ph.setViewportSize({width:360,height:760});await ph.goto(U+'#CharacterSheet-a');await ph.waitForSelector('.hs-tabs');if(k)await ph.addStyleTag({content:k});await ph.waitForTimeout(900);const w=await ph.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,...[...document.querySelectorAll('.hs *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&e.offsetParent).slice(0,6).map(e=>e.className+' '+Math.round(e.getBoundingClientRect().right))]);if(shot)await ph.screenshot({path:shot+'/phone.png',fullPage:true});await ph.close();return w};const w1=await fits(),w0=await fits('.hs-pipr{display:none}');ok('a phone has room for a row of 7',w1[0]<=Math.max(w0[0],w0[1]),[w1,w0]);
// builder
const b=await open('#CharacterBuilder','.hb-list li'),bl=await b.evaluate(async()=>{const H=await import('./js/heroContent.js'),D=await import('./js/sheetData.js'),C={...await H.content(),...await H.deep()},k=C.classes.find(x=>x.name==='Fighter'),B={...H.blank(),level:1,fresh:true,class:k.id,picks:{nflaw:['F!'],nconv:['C!']}},s=H.apply(D.m(),B,C),go=C=>H.choices(B,C).filter(x=>/^n(flaw|conv)$/.test(x.id)).map(x=>x.opts.length);return{next:go({...C,next:true}),now:go({...C,next:false}),s:[s.flaw,s.conviction]}});
ok('the builder offers ten of each and writes them down',bl.next.join()==='10,10'&&!bl.now.length&&bl.s.join()==='F!,C!',bl);
// campaign
const g=await open('#CampaignHome-c','main');await g.waitForTimeout(1500);await g.getByText('Manage',{exact:true}).first().click();await g.waitForTimeout(600);const aw=g.getByText('Award pips');ok('a campaign awards pips',await aw.count()===1,(await g.innerText('main')).slice(0,600));
if(await aw.count()){const row=aw.locator('xpath=../..');await row.locator('input').fill('2');await row.locator('button').click();await g.waitForTimeout(900);ok('and they reach the sheet',DB.Character.b.sheet_data.pips?.n===2&&!DB.Character.b.sheet_data.experience,DB.Character.b.sheet_data.pips)}
// classic actions keep experience points
const o=await open('?rules=now#CharacterSheet-a','.hs-tabs');ok('classic actions: no pips, and the experience is as it was',await o.locator('.hs-pipr').count()===0);await tab(o,'Story');ok('classic actions: the XP line is there',/1,800/.test(await o.innerText('.hs')));
ok('no errors',![p,q,b,g,o].some(x=>x.er.length),[p,q,b,g,o].flatMap(x=>x.er));
await br.close();srv.close();console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
