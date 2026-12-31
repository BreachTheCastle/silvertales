// Friends-only entries: only the owner and approved accounts ever get them, whatever they call.
import {user,owner,seed,q,URLB,watch,done} from './base.mjs';
await seed();await q('truncate app.friends');const O=await owner(),F=await user('fay'),P=await user('pat'),N=await user(null);
let bad=0;const ok=(l,v,w=true)=>{const g=JSON.stringify(v)===JSON.stringify(w);if(!g)bad++;console.log(g?'pass':'FAIL',l,g?'':JSON.stringify(v)?.slice(0,300)+' wanted '+JSON.stringify(w))};
const pg=async c=>{const p=await c.newPage();p.er=watch(p);p.heard='';p.on('response',async r=>{p.heard+=await r.text().catch(()=>'')});await p.goto(URLB);await p.waitForSelector('text=Explore Content');return p};
let [o,f,p,n]=await Promise.all([O,F,P,N].map(pg));const E=(p,f,x)=>p.evaluate(f,x).catch(e=>'ERR '+String(e.message).split('\n')[0].slice(0,160));
const SID='aaaaaaaaaaaaaaaaaaaaaaa1',MID='aaaaaaaaaaaaaaaaaaaaaaa2',W='Zorblatt';
// loaded straight into the database, as the real ones are, and one made on the site by the owner
await q("insert into app.friends(e,id,data) values('Spell',$1,$2)",[SID,JSON.stringify({id:SID,name:W+' Bolt',level:1,description:W+' secret text',school:'Evocation',spell_school:'Evocation',content_type:'Homebrew',created_date:'2026-12-31',updated_date:'2026-12-31'})]);
const mid=await E(o,async w=>(await __stClient.entities.MagicItem.create({name:w+' Ring',description:w+' ring text',friends_only:true})).id,W);
// one that was public and moves out
const pub=await E(o,async()=>{const S=__stClient.entities.Feat,s=(await S.list())[0];const full=await S.get(s.id);await S.update(s.id,{friends_only:true});return {id:s.id,name:full.name}});
const see=async([s,m,x])=>{const C=__stClient.entities,g=async(E,i)=>(await C[E].list()).some(r=>r.id===i),h=async(E,i)=>(await C[E].filter({id:i})).length>0;return[await g('Spell',s),await h('Spell',s),await g('MagicItem',m),await h('MagicItem',m),await g('Feat',x),await h('Feat',x)]};
const ids=[SID,mid,pub.id],all=Array(6).fill(true),none=Array(6).fill(false);
const again=async p=>{p.heard='';await p.goto('about:blank');await p.goto(URLB);await p.waitForSelector('text=Explore Content');await p.waitForTimeout(500)};
const raw=async([s])=>{const t=[];for(const [f,a] of [['friends_list',{p_e:'Spell'}],['friends_list',{p_e:'MagicItem'}],['friends_list',{p_e:'Feat'}],['hidden_list',{p_e:'Spell'}],['pub_since',{p_after:'2020-01-01'}],['rec_list',{p_e:'Spell'}]])t.push(JSON.stringify(await __stDebug.rpc(f,a).catch(e=>e.message)));return /Zorblatt/.test(t.join())};
await Promise.all([f,p,n].map(again));
ok('owner sees them',await E(o,see,ids),all);
for(const [l,x] of [['signed out',n],['unapproved',p],['fay before approval',f]]){ok(l+' sees none',await E(x,see,ids),none);ok(l+' gets none by asking the database',await E(x,raw,ids),false)}
ok('unapproved can\'t approve themselves',String(await E(p,i=>__stDebug.rpc('friend_set',{p_user:i,p_on:true}),P.uid)).includes('Only the site'));
ok('unapproved can\'t save one',String(await E(p,()=>__stDebug.rpc('friends_save',{p_e:'Spell',p_id:'x',p_data:{}}))).includes('Only the site'));
ok('signed out can\'t call them',await E(n,async()=>{const r=[];for(const [f,a] of [['friends_list',{p_e:'Spell'}],['friends_save',{p_e:'Spell',p_id:'x',p_data:{}}],['friend_set',{p_user:'00000000-0000-0000-0000-000000000000',p_on:true}]])r.push(await __stDebug.rpc(f,a).then(()=>false,e=>/permission denied/.test(e.message)));return r}),[true,true,true]);
ok('a public save can\'t carry one',String(await E(o,i=>__stDebug.rpc('pub_save',{p_e:'Spell',p_id:i,p_data:{name:'x',friends_only:true}}),SID)).includes('friends only'));
// the owner picks a friend by username in the Players menu
await o.evaluate(()=>{__stAccount.people()});const dl=o.locator('dialog.__dlg'),un=dl.getByLabel("Friend's username"),ad=dl.locator('button',{hasText:'Add friend'});
await un.fill('nobody_here');await ad.click();ok('unknown username explained',await dl.locator('.__err').innerText(),'Nobody has signed up as "nobody_here" yet. Ask them to create an account first.');
ok('no file button left',await dl.locator('input[type=file]').count(),0);
await un.fill('Fay');await ad.click();await dl.locator('.__row',{hasText:'Sees everything'}).waitFor();ok('only fay is a friend',(await q('select username from app.profiles where friend')).rows.map(r=>r.username),['fay']);await o.screenshot({path:'/tmp/friends-players.png'});
await o.setViewportSize({width:390,height:800});await o.screenshot({path:'/tmp/friends-players-phone.png'});await o.setViewportSize({width:1280,height:800});
await again(f);ok('approved sees them',await E(f,see,ids),all);
ok('approved gets nothing owner-only',await E(f,async()=>[(await __stDebug.rpc('hidden_list',{p_e:'Class'})).length,await __stDebug.rpc('people'),!!(await __stClient.entities.Class.list()).find(c=>c.is_locked)?.features]),[0,null,false]);
ok('approved can\'t edit them',String(await E(f,i=>__stClient.entities.Spell.update(i,{name:'x'}),SID)).includes('Only the site'));
// the real pages: list, entry page, search
for(const [l,x,want] of [['approved',f,true],['unapproved',p,false],['signed out',n,false]]){
 await x.goto(URLB+'#Spells');await x.waitForTimeout(2500);const s=x.locator('main input').first();await s.fill(W).catch(()=>{});await x.waitForTimeout(1200);ok(l+': Spells page',await x.locator('main').innerText().then(t=>t.includes(W+' Bolt')),want);
 await x.goto(URLB+'#SpellDetail-'+SID);await x.waitForTimeout(1800);ok(l+': entry page',await x.locator('body').innerText().then(t=>t.includes(W+' secret text')),want);if(want)await x.screenshot({path:'/tmp/friends-spell.png'});
 await x.goto(URLB+'#Home');await x.waitForTimeout(800);await x.locator('header button:has(svg.lucide-search),nav button:has(svg.lucide-search)').first().click();const i=x.locator('dialog.st-look input');await i.fill(W);await x.waitForTimeout(2500);const box=x.locator('dialog.st-look');ok(l+': site search',(await box.count()?await box.innerText():await x.locator('body').innerText()).includes(W+' '),want);
}
ok('nothing of them ever reached the other two',[/Zorblatt (Bolt|secret|Ring|ring)/.test(p.heard),/Zorblatt (Bolt|secret|Ring|ring)/.test(n.heard)],[false,false]);
// edits by the owner stay friends-only; making one public again works; deleting works
ok('owner edit stays private',await E(o,async i=>{await __stClient.entities.Spell.update(i,{summary:'edited'});const r=await __stDebug.rpc('pub_since',{p_after:'2020-01-01'});return[(await __stClient.entities.Spell.get(i)).summary,JSON.stringify(r).includes('Zorblatt')]},SID),['edited',false]);
ok('made public again',await E(o,async i=>{await __stClient.entities.Feat.update(i,{friends_only:false});return(await __stDebug.rpc('friends_list',{p_e:'Feat'})).length},pub.id),0);
ok('deleted',await E(o,async i=>{await __stClient.entities.MagicItem.delete(i);return(await __stDebug.rpc('friends_list',{p_e:'MagicItem'})).length},mid),0);
// the real books, loaded into the database the way they are on the live site
if(process.env.BOOK){const fs=await import('fs');const l=JSON.parse(fs.readFileSync(process.env.BOOK));for(const x of l){await q("insert into app.entries(e,id,data,gone) values($1,$2,null,true) on conflict(e,id) do update set data=null,gone=true",[x.e,x.data.id]);await q('insert into app.friends(e,id,data) values($1,$2,$3) on conflict(e,id) do update set data=excluded.data',[x.e,x.data.id,JSON.stringify(x.data)])}
 const rows=(await q('select id,data from app.friends')).rows,m=new Map(rows.map(r=>[r.id,r.data]));const J=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x);ok('every entry stored word for word',l.filter(x=>{const{friends_only,...d}=m.get(x.data.id)||{};return J(d)!==J(x.data)}).length,0);
 await Promise.all([f,p].map(again));const all=l.map(x=>[x.e,x.data.id]);const cnt=async a=>{let n=0;for(const E of new Set(a.map(x=>x[0]))){const s=new Set((await __stClient.entities[E].list()).map(r=>r.id));n+=a.filter(x=>x[0]===E&&s.has(x[1])).length}return n};ok('friend sees every one',await E(f,cnt,all),l.length);ok('unapproved sees not one',await E(p,cnt,all),0);
 for(const i of [0,Math.floor(l.length/2),l.length-1,l.findIndex(x=>x.e==='MagicItem'),...['Class','Culture','Monster','ExplorationChallenge'].map(E=>l.findIndex(x=>x.e===E))]){if(i<0)continue;const x=l[i];await f.goto(URLB+'#'+x.e+'Detail-'+x.data.id);await f.waitForTimeout(1800);ok('friend opens a '+x.e+' page',(await f.locator('body').innerText()).toLowerCase().includes(x.data.name.toLowerCase()))}}
await o.evaluate(()=>{document.querySelectorAll('dialog').forEach(d=>d.close());__stAccount.people()});await dl.locator('button',{hasText:/^Remove$/}).click();await dl.getByText('No friends added yet.').waitFor();await again(f);ok('removed friend sees none',(await E(f,see,ids)).slice(0,4),none.slice(0,4));
const er=[...new Set([...o.er,...f.er,...p.er,...n.er])].filter(x=>!/not signed in|ERR 4|^40\d|NaN/i.test(x));if(er.length)console.log('console:',er.slice(0,6));
console.log(bad?bad+' FAILED':'all passed');await done();
