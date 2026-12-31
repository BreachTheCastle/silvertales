// The version, the update notice, and that Refresh never loses work without asking.
process.env.VER='1.5';
import {user,owner,seed,URLB,done,q} from './base.mjs';import fs from 'fs';
await seed();const f=JSON.parse(fs.readFileSync('/tmp/data/full.json'));const own=await owner(),anon=await user(null,{width:390,height:800}),pat=await user('pat');
let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)};
const setup=async(c,n)=>{await c.route(/version\.json/,r=>r.fulfill({json:{n:c.live||n,js:['main.js','theme.css']}}))};
for(const c of [own,anon,pat])await setup(c,'1.9');
const open=async(c,r)=>{const p=await c.newPage();await p.goto(URLB+'#'+r);await p.waitForSelector('#st-update',{timeout:20000});await p.evaluate(()=>{window.__old=1});return p};
const reloaded=async p=>{for(let i=0;i<60;i++){await p.waitForTimeout(200);if(await p.evaluate(()=>!window.__old).catch(()=>false))return true}return false};
const id=E=>f[E].filter(r=>!r.is_locked)[3].id;
await Promise.all([
(async()=>{const p=await open(anon,'Home');ok('version shows on a phone',await p.locator('#st-ver').innerText()==='v1.5');await p.screenshot({path:'/tmp/v-phone.png'});ok('fits the phone',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.click('#st-update .no');ok('Later hides it',!await p.locator('#st-update').count());const p2=await open(anon,'Feats');await p2.fill('main input','fire').catch(()=>{});anon.live='1.5';await p2.click('#st-update .go');ok('a search box does not hold up a refresh',await reloaded(p2));await p2.waitForTimeout(6000);ok('no notice on the newest version',!await p2.locator('#st-update').count())})(),
(async()=>{const p=await pat.newPage();await p.goto(URLB);await p.waitForTimeout(1500);const cid=await p.evaluate(async()=>(await __stClient.entities.Character.create({name:'Pat hero',visibility:'private',level:3,sheet_data:{}})).id);await p.close();
 const s=await open(pat,'CharacterSheet-'+cid);await s.waitForTimeout(2500);await s.screenshot({path:'/tmp/v-sheet.png'});const i=s.locator('main input[type=text]:visible,main input:not([type]):visible').first();await i.fill('Zanzibar');await s.click('#st-update .go');const r=await reloaded(s);const d=(await q('select data::text t from app.records where id=$1',[cid])).rows[0].t;ok('a sheet saves itself, then refreshes',r&&d.includes('Zanzibar'));
 const s2=await open(pat,'CharacterSheet-'+cid);await s2.waitForTimeout(2000);await s2.locator('main input[type=text]:visible,main input:not([type]):visible').first().fill('Lost?');await pat.route(/rec_update/,r=>r.abort());await s2.click('#st-update .go');await s2.waitForTimeout(3000);ok('a failed save stops the refresh',await s2.evaluate(()=>!!window.__old),await s2.locator('#__toasts').innerText().catch(()=>''))})(),
...['FeatEdit-'+id('Feat'),'ClassEdit-'+id('Class')].map(async r=>{const p=await open(own,r);await p.waitForTimeout(3000);const i=p.locator('main input[type=text]:visible,main input:not([type]):visible').first();await i.fill('My new name');await p.waitForTimeout(300);await p.click('#st-update .go');await p.waitForSelector('dialog.__dlg');if(r[0]==='F')await p.screenshot({path:'/tmp/v-edit.png'});await p.click('dialog.__dlg button:not(.ok)');await p.waitForTimeout(500);ok(r.split('-')[0]+' asks first and Cancel keeps the text',await i.inputValue()==='My new name'&&await p.evaluate(()=>!!window.__old));
 p.on('dialog',d=>d.accept());await p.click('#st-update .go');await p.click('dialog.__dlg .ok');ok(r.split('-')[0]+' refreshes after OK',await reloaded(p))})
]).catch(e=>{bad++;console.log('CRASH',e.message.slice(0,500))});
console.log(bad?bad+' FAILED':'all passed');await done();
