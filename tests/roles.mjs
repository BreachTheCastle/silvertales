import {user,owner,seed,q,URLB,watch,done} from './base.mjs';
const X=await seed();const O=await owner(),A=await user('alice'),B=await user('bob'),N=await user(null);
const pg=async c=>{const p=await c.newPage();p.er=watch(p);await p.goto(URLB);await p.waitForSelector('text=Explore Content');await p.waitForTimeout(800);return p};
const [o,a,b,n]=await Promise.all([O,A,B,N].map(pg));const E=(p,f,x)=>p.evaluate(f,x).catch(e=>'ERR '+String(e.message).split('\n')[0].slice(0,120));
let bad=0;const ok=(l,v,w)=>{const g=JSON.stringify(v)===JSON.stringify(w);if(!g)bad++;console.log(g?'pass':'FAIL',l,g?'':JSON.stringify(v)+' wanted '+JSON.stringify(w))};
const cnt=async()=>{const o={};for(const k of ['Character','Campaign','CampaignJournalEntry','CombatEncounter','DiceRollLog','Suggestion','Comment','Favorite'])o[k]=(await __stClient.entities[k].list()).length;const v=(await __stClient.entities.Class.list()).find(c=>c.name==='Fighter');o.v=!!v.features;return o};
// no class ships hidden, so the owner hides one here
const vid='699b34edf8c1542b118f2528';await E(o,i=>__stClient.entities.Class.update(i,{is_locked:true}),vid);for(const p of [a,b,n]){await p.reload();await p.waitForTimeout(800)}
const pub=X.recs.filter(r=>r.e==='Character'&&r.data.visibility==='public').length;
ok('owner sees all',await E(o,cnt),{Character:74,Campaign:2,CampaignJournalEntry:2,CombatEncounter:2,DiceRollLog:265,Suggestion:1,Comment:2,Favorite:2,v:true});
ok('player sees',await E(a,cnt),{Character:pub,Campaign:2,CampaignJournalEntry:0,CombatEncounter:0,DiceRollLog:0,Suggestion:1,Comment:2,Favorite:0,v:false});
ok('signed out sees',await E(n,cnt),{Character:pub,Campaign:0,CampaignJournalEntry:0,CombatEncounter:0,DiceRollLog:0,Suggestion:1,Comment:2,Favorite:0,v:false});
ok('no emails reach a player',await E(a,async()=>/@\w+\.\w/.test(JSON.stringify([await __stClient.entities.Campaign.list(),await __stClient.entities.Suggestion.list(),await __stClient.entities.Comment.list(),(await __stClient.entities.Character.list()).map(({sheet_data,portrait_image,...x})=>x)]))),false);
const link=X.recs.find(r=>r.e==='Character'&&r.data.visibility==='link_only').id,priv=X.recs.find(r=>r.e==='Character'&&r.data.visibility==='private').id;
const g=async i=>(await __stClient.entities.Character.filter({id:i})).length;ok('link-only by link',await E(n,g,link),1);ok('private by link',await E(a,g,priv),0);ok('private signed out',await E(n,g,priv),0);
ok('player edits spell',String(await E(a,async()=>{const s=(await __stClient.entities.Spell.list())[0];await __stClient.entities.Spell.update(s.id,{name:'x'})})).includes('Only the site'),true);
ok('player raw owner call',String(await E(a,()=>__stDebug.rpc('pub_save',{p_e:'Spell',p_id:'x',p_data:{}}))).includes('Only the site'),true);
ok('player raw hidden',await E(a,()=>__stDebug.rpc('hidden_list',{p_e:'Class'})),[]);ok('player people list',await E(a,()=>__stDebug.rpc('people')),null);
ok('signed-out raw save',String(await E(n,()=>__stDebug.rpc('rec_create',{p_e:'Character',p_id:'a'.repeat(24),p_data:{}}))).includes('permission denied'),true);
for(const f of ['signup_ok','is_owner_id','user_by_name'])ok('player can\'t call '+f,String(await E(a,f=>__stDebug.rpc(f,f==='signup_ok'?{p_ip:'x'}:f==='is_owner_id'?{p_id:'00000000-0000-0000-0000-000000000000'}:{p_name:'razz'}),f)).includes('permission denied'),true);
// owner edits
ok('owner edit',await E(o,async()=>{const S=__stClient.entities.Spell,s=(await S.list())[0];window.sid=s.id;await S.update(s.id,{summary:'NEW TEXT'});return (await S.filter({id:s.id}))[0].summary}),'NEW TEXT');
const sid=await E(o,()=>sid);await n.reload();await n.waitForTimeout(800);ok('visitor sees edit',await E(n,async i=>(await __stClient.entities.Spell.list()).find(x=>x.id===i).summary,sid),'NEW TEXT');
ok('unlock then lock',await E(o,async i=>{const C=__stClient.entities.Class;await C.update(i,{is_locked:false});const m=await __stDebug.rpc('pub_since',{p_after:'2026-01-01'});const u=!!m.rows.find(r=>r.id===i).d.features;await C.update(i,{is_locked:true});const k=await __stDebug.rpc('pub_since',{p_after:'2026-01-01'});return[u,!!k.rows.find(r=>r.id===i).d.features,!!(await C.get(i)).features]},vid),[true,false,true]);
ok('versions kept to 15',await E(o,async i=>{for(let k=0;k<17;k++)await __stClient.entities.VersionHistory.create({entity_id:i,entity_type:'Spell',snapshot:{k}});const v=await __stClient.entities.VersionHistory.filter({entity_id:i});return[v.length,v[0].snapshot.k]},sid),[15,16]);
// campaign between players
const cid=await E(a,async()=>{const c=await __stClient.entities.Campaign.create({name:'Alice game',member_emails:[],admin_emails:[],dm_user_id:'x'});return c.id});
const bc=await E(b,async()=>(await __stClient.entities.Character.create({name:'Bob hero',visibility:'private',sheet_data:{hp_current:'5'}})).id);
ok('dm can\'t see bob yet',await E(a,g,bc),0);
await b.goto(URLB+'#CampaignHome-'+cid);await b.reload();await b.waitForTimeout(1800);await b.screenshot({path:'/tmp/work/join.png'});
ok('bob update before join',String(await E(b,i=>__stClient.entities.Campaign.update(i,{name:'hacked'}),cid)).includes('Join this'),true);
await E(b,async([c,h])=>{await __stClient.entities.Character.update(h,{campaign_id:c,campaign_name:'Alice game'});await __stClient.entities.Campaign.update(c,{member_emails:['bob']})},[cid,bc]);
ok('joined',await E(a,async i=>(await __stClient.entities.Campaign.get(i)).member_emails,cid),['bob']);ok('dm sees bob\'s hero',await E(a,g,bc),1);
ok('member can\'t rename',await E(b,async i=>(await __stClient.entities.Campaign.update(i,{name:'hacked',party_loot:[{name:'Gem'}]})),cid).then(r=>[r.name,r.party_loot[0].name]),['Alice game','Gem']);
ok('dm gives hp',await E(a,async i=>{const r=await __stClient.entities.Character.update(i,{name:'Stolen',sheet_data:{hp_current:'9'}});return[r.name,r.sheet_data.hp_current]},bc),['Bob hero','9']);
await a.goto(URLB+'#CampaignHome-'+cid);await a.reload();await a.waitForTimeout(8000);
await E(b,i=>__stClient.entities.DiceRollLog.create({character_id:i,character_name:'Bob hero',notation:'1d20',rolls:[17],total:17,label:'Stealth check',timestamp:new Date().toISOString()}),bc);await E(a,i=>__stClient.entities.DiceRollLog.create({campaign_id:i,character_name:'DM',notation:'1d20',rolls:[1],total:1,label:'secret',timestamp:new Date().toISOString(),is_hidden:true}),cid);
await a.waitForTimeout(8000);ok('dm sees roll live',(await a.innerText('body')).toLowerCase().includes('stealth check'),true);await a.screenshot({path:'/tmp/work/dm.png'});
ok('hidden roll stays hidden',await E(b,async i=>(await __stClient.entities.DiceRollLog.filter({campaign_id:i})).map(x=>x.label),cid),[]);
ok('hidden roll raw',(await E(b,i=>__stDebug.rpc('rec_list',{p_e:'DiceRollLog',p_q:{campaign_id:i}}),cid)).map(r=>r.label),['Stealth check']);
ok('bob can\'t delete campaign',String(await E(b,i=>__stClient.entities.Campaign.delete(i),cid)).includes('can\'t delete'),true);
// votes
const S=X.recs.find(r=>r.e==='Suggestion');ok('votes',await E(a,async i=>{const r=await __stClient.entities.Suggestion.update(i,{upvotes:['alice','fake1','fake2'],downvotes:[],title:'hack'});return[r.upvotes.length,r.upvotes.includes('fake1'),r.title==='hack']},S.id),[S.data.upvotes.length+1,false,false]);
const oc=X.recs.find(r=>r.e==='Comment');ok('player can\'t delete an old comment',String(await E(a,i=>__stClient.entities.Comment.delete(i),oc.id)).includes('can\'t delete'),true);ok('player can\'t edit an old comment',await E(a,async i=>(await __stClient.entities.Comment.update(i,{content:'hack'})).content==='hack',oc.id),false);
const pc=X.recs.find(r=>r.e==='Character'&&r.data.visibility==='public').id;ok('player can\'t edit a public character',String(await E(a,i=>__stClient.entities.Character.update(i,{name:'hack'}),pc)).includes('can\'t change'),true);ok('player can\'t delete it',String(await E(a,i=>__stClient.entities.Character.delete(i),pc)).includes('can\'t delete'),true);
// give back old characters
const lab=X.people.map(p=>[p.label,X.recs.filter(r=>r.e==='Character'&&r.author===p.label).length]).sort((x,y)=>y[1]-x[1]).find(p=>p[0]!==X.recs.find(r=>r.e==='Campaign').author);
await E(o,([l,u])=>__stDebug.rpc('people_link',{p_label:l,p_user:u}),[lab[0],B.uid]);ok('bob got old characters',await E(b,async()=>(await __stClient.entities.Character.filter({created_by:'bob'})).length),lab[1]+1);
ok('names escaped safely',await E(a,async()=>(await __stClient.entities.Campaign.list()).filter(c=>c.member_emails?.includes('bob')).length>0),true);
await E(a,i=>__stClient.entities.Campaign.delete(i),cid);ok('hero survives campaign deletion',await E(b,async i=>{const c=await __stClient.entities.Character.get(i);return[c.name,c.campaign_id]},bc),['Bob hero',null]);
// sign up through the page
await n.goto(URLB+'#Characters');await n.reload();await n.waitForTimeout(1500);await n.screenshot({path:'/tmp/work/anonchars.png'});
await E(n,()=>__stClient.auth.redirectToLogin());await n.click('.__sw');await n.screenshot({path:'/tmp/work/signup.png'});await n.fill('.__auth input >> nth=0','NewPlayer');await n.fill('.__auth input >> nth=1','goodpass99');await n.click('.__auth .ok');await n.waitForTimeout(1500);ok('signed up',await E(n,async()=>(await __stClient.auth.me()).email),'newplayer');ok('header shows name',(await n.innerText('header, nav')).includes('newplayer'),true);
await E(o,()=>__stAccount.people());await o.waitForTimeout(700);await o.screenshot({path:'/tmp/work/people.png'});
for(const [k,p] of Object.entries({o,a,b,n}))console.log(k,'page errors',[...new Set(p.er)].slice(0,6));console.log('BAD',bad);await done();
