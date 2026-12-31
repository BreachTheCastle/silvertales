// A sheet saves by itself, never undoes another person's change, and the small fixes hold.
import {user,owner,seed,URLB,watch,done,q} from './base.mjs';
await seed();const c=await user('pat');let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'ok   ':'FAIL ')+n,x)};
const p0=await c.newPage();await p0.goto(URLB);await p0.waitForTimeout(1500);
const cid=await p0.evaluate(async()=>(await __stClient.entities.Character.create({name:'Pat hero',visibility:'private',level:3,sheet_data:{hp_current:'5',notes_x:'keep me',weapons:[{name:'Rapier',attack_attr:'Finesse',auto_hit:true,auto_dmg:true,proficient:true,damage:'1d8',properties:[]}],dex_score:'16',str_score:'10'}})).id);
const db=async()=>(await q('select data d,updated_date u from app.records where id=$1',[cid])).rows[0];
const p=await c.newPage();const er=watch(p);await p.goto(URLB+'#CharacterSheet-'+cid);await p.waitForTimeout(3500);
const before=(await db()).u;
await p.evaluate(()=>{});const p2=await c.newPage();await p2.goto(URLB+'#CharacterSheet-'+cid);await p2.waitForTimeout(3000);
const box=(pg,l)=>pg.locator('.sheet-container label, .sheet-container div').filter({hasText:new RegExp('^'+l+'$')}).last().locator('input').first();
await p.locator('div:has(> span:text-is("Character Name")) input').fill('Zanzibar');await p.waitForTimeout(3000);
let d=await db();ok('typing a name saves by itself',d.d.name==='Zanzibar',d.d.name);ok('unknown fields kept',d.d.sheet_data.notes_x==='keep me');
await p2.locator('div:has(> span:text-is("Experience")) input').fill('900');await p2.waitForTimeout(3000);d=await db();
ok('a second open copy keeps the first change',d.d.name==='Zanzibar'&&d.d.sheet_data.experience==='900',JSON.stringify([d.d.name,d.d.sheet_data.experience]));
ok('finesse uses dexterity',d.d.sheet_data.weapons[0].damage_bonus==='+3',d.d.sheet_data.weapons[0].damage_bonus);
const u1=d.u;await p.reload();await p.waitForTimeout(3000);await p.evaluate(()=>{__vwin.location.href='/Characters'});await p.waitForTimeout(2500);ok('looking and leaving writes nothing',(await db()).u===u1);
await p2.click('text=+ HEAL');await p2.fill('dialog.__dlg input','4');await p2.click('dialog.__dlg .ok');await p2.waitForTimeout(2500);ok('healing with no maximum adds',(await db()).d.sheet_data.hp_current==='9',(await db()).d.sheet_data.hp_current);
console.log(er);console.log(bad?bad+' FAILED':'all passed');await done();
