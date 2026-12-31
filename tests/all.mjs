// every seeded character opens in the new sheet, all tabs, nothing written, no errors (prints counts only)
import {user,owner,seed,URLB,watch,done,q} from './base.mjs';
const part=+process.env.PART||0,of=+process.env.OF||1;
await seed();const c=await owner();
const rows=(await q("select id,data from app.records where e='Character' order by id")).rows;const mine=rows.filter((_,i)=>i%of===part);
const snap=async()=>JSON.stringify((await q("select id,data from app.records where e='Character' order by id")).rows);const before=await snap();
const p=await c.newPage();const er=watch(p);let bad=0,n=0;const w=setTimeout(()=>{console.log('slow, reached',n);},60000);
for(const r of mine){n++;const k=er.length;await p.goto(URLB+'#CharacterSheet-'+r.id);await p.reload();try{await p.waitForSelector('.hs-tabs',{timeout:8000});const t=await p.locator('.hs-tabs button').count();for(let i=0;i<t;i++){await p.locator('.hs-tabs button').nth(i).click();await p.waitForTimeout(40)}}catch(e){bad++;console.log('no sheet',r.id,(await p.locator('main').innerText().catch(()=>'')).slice(0,80))}
if(er.length>k){bad++;console.log('errors',r.id,er.slice(k,k+2))}}
await p.waitForTimeout(1500);clearTimeout(w);console.log('checked',n,'bad',bad,'unchanged',before===await snap());await done();
