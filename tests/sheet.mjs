// The sheet saves by itself, never undoes another person's change, writes nothing just from being looked at, and the new rules leave today's numbers alone.
import {user,seed,URLB,watch,done,q} from './base.mjs';
await seed();const c=await user('pat');let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)};
const p0=await c.newPage();await p0.goto(URLB);await p0.waitForTimeout(1500);
const cid=await p0.evaluate(async()=>(await __stClient.entities.Character.create({name:'Pat hero',visibility:'private',level:3,sheet_data:{hp_current:'5',notes_x:'keep me',weapons:[{name:'Rapier',attack_attr:'Finesse',auto_hit:true,auto_dmg:true,proficient:true,damage:'1d8',properties:[]}],dex_score:'16',str_score:'10'}})).id);
const db=async()=>(await q('select data d,updated_date u from app.records where id=$1',[cid])).rows[0];
const open=async()=>{const p=await c.newPage();await p.goto(URLB+'#CharacterSheet-'+cid);await p.waitForSelector('.hs-tabs');await p.waitForTimeout(500);return p};
const wait=async f=>{for(let i=0;i<25;i++){const d=await db();if(f(d.d))return d;await new Promise(r=>setTimeout(r,200))}return db()};
const p=await open(),er=watch(p),u0=(await db()).u,first=(await db()).d.sheet_data,p2=await open(),e2=watch(p2);
const hit=async(pg,n,w)=>{await pg.fill('.hs-hit input',String(n));await pg.locator('.hs-hit .'+w).click()};
await p.waitForTimeout(1500);ok('looking writes nothing',(await db()).u===u0);
await hit(p,3,'bad');let d=await wait(x=>x.sheet_data.hp_current==='2');ok('damage saves by itself',d.d.sheet_data.hp_current==='2',d.d.sheet_data.hp_current);ok('unknown fields kept',d.d.sheet_data.notes_x==='keep me');
ok('nothing typed is lost',Object.keys(first).every(k=>k in d.d.sheet_data));
await p2.locator('.hs-insp').click();d=await wait(x=>x.sheet_data.inspiration&&String(x.sheet_data.inspiration)!=='0');ok('a second open copy keeps the first change',d.d.sheet_data.hp_current==='2'&&!!d.d.sheet_data.inspiration,JSON.stringify([d.d.sheet_data.hp_current,d.d.sheet_data.inspiration]));
ok('finesse uses dexterity',d.d.sheet_data.weapons[0].damage_bonus==='+3',d.d.sheet_data.weapons[0].damage_bonus);
const old=(await db()).d.sheet_data;const n=await c.newPage();await n.addInitScript(()=>{try{localStorage.setItem('st_rules','next')}catch{}});const e3=watch(n);await n.goto(URLB+'#CharacterSheet-'+cid);await n.waitForSelector('.hs-ap');await hit(n,1,'ok');d=await wait(x=>x.sheet_data.hp_current==='3');
const moved=Object.keys(d.d.sheet_data).filter(k=>JSON.stringify(old[k])!==JSON.stringify(d.d.sheet_data[k]));ok('new rules change only what was touched',moved.every(k=>k==='hp_current'||k==='next'),moved.join());
await n.locator('.hs-tools .hs-btn').first().click();await n.waitForSelector('.hs-seg');await n.locator('.hs-seg button').last().click();await n.locator('.hs-pf .main').click();await n.waitForTimeout(2500);const a=(await db()).d.sheet_data;ok("a rest under the new rules leaves today's spell slots and saves",Object.keys(a).every(k=>['next','hp_current','classes_list','fatigue','strife'].includes(k)||JSON.stringify(old[k])===JSON.stringify(a[k])),Object.keys(a).filter(k=>JSON.stringify(old[k])!==JSON.stringify(a[k])).map(k=>k+' '+JSON.stringify(old[k])+' > '+JSON.stringify(a[k])).join('; ').slice(0,900));
console.log(er,e2,e3);console.log(bad?bad+' FAILED':'all passed');await done();
