// Characters with more than one class: a Commoner going on into every class, and pairs of casters. Built twice, then the second class is taken off again.
import {user,seed,URLB,watch,done} from './base.mjs';
await seed();const c=await user('pat');const p=await c.newPage();const er=watch(p);await p.goto(URLB+'#CharacterBuilder');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const H=await import('./js/heroContent.js'),S=await import('./js/sheetData.js');const C={...await H.content(),...await H.deep()},out=[],bad=[],id=n=>C.classes.find(c=>c.name===n).id;
const fill=b=>{for(let k=0;k<4;k++)for(const x of H.choices(b,C)){if(x.kind==='list'&&!(b.picks[x.id]||[]).length)b.picks[x.id]=x.opts.slice(0,x.n).map(o=>o.v);if(x.kind==='raise')b.picks[x.id]=['con','dex'];if(x.kind==='text'&&!b.picks[x.id])b.picks[x.id]=['Test '+x.id];}};
const make=(a,la,z,lz)=>{const b={...H.blank(),fresh:true,class:id(a),level:la,heritage:C.heritages[5].id,culture:C.cultures[4].id,background:C.backgrounds[7].id,gear:{how:'pack',pack:0},more:[{k:'m1:',class:id(z),level:lz}]};b.scores.base={str:15,dex:14,con:13,int:12,wis:10,cha:8};fill(b);const s=H.apply(S.m(),b,C);return[b,s]};
const line=s=>[s.classes_list.map(x=>x.name+x.level+(x.subclass?'/'+x.subclass:'')).join('+'),'lv',s.total_level,'pb',s.proficiency_bonus,'hp',s.hp_max,'slots',Object.values(s.spell_slots||{}).map(x=>x.max||0).join(''),'pts',s.spell_points_max||0,'src',(s.spellcasting_sources||[]).map(x=>x.name+':'+x.ability+':'+x.save_dc+':'+(x.points_max||Object.values(x.slots||{}).map(y=>y.max).join(''))).join(),'man',s.man_list.length,'deg',s.man_degree,'sp',s.spell_list.length,'pw',(s.psionic_powers||[]).length,'res',(s.custom_resources||[]).map(x=>x.name+x.max).join(),'|',s.prof_armor,'|',s.prof_weapons,'|',s.skills.filter(k=>k.proficient).length].join(' ');
const test=(a,la,z,lz,f)=>{let b,s;try{[b,s]=make(a,la,z,lz)}catch(e){bad.push(a+z+' '+e.stack.slice(0,300));return}const s2=H.apply(s,{...b,fresh:undefined,done:s.build.done},C);for(const k in s)if(k!=='build'&&JSON.stringify(s[k])!==JSON.stringify(s2[k]))bad.push(a+'+'+z+' second build changes '+k+' '+JSON.stringify(s[k]).slice(0,160)+' > '+JSON.stringify(s2[k]).slice(0,160));
 const tabs=s.features_tabs;if(tabs.length!==2||!tabs[1].items.length)bad.push(a+'+'+z+' tabs '+tabs.map(t=>t.title+t.items.length));const open=H.choices(b,C).filter(x=>x.kind!=='text'&&H.left(b,x)>0).map(x=>x.id);if(open.length)bad.push(a+'+'+z+' still open '+open);
 const one=H.apply(s,{...b,fresh:undefined,more:[],done:s.build.done},C);if(one.classes_list.length!==1||one.features_tabs.length!==1||(one.spellcasting_sources||[]).length)bad.push(a+'+'+z+' not taken off cleanly '+one.classes_list.length+one.features_tabs.length);
 if(f){const x=f(s);if(x!==true)bad.push(a+'+'+z+' '+x+' '+line(s))}out.push(line(s));return s};
const is=(n,g,w)=>String(g)===String(w)||n+' is '+g+', not '+w,all=(...a)=>a.find(x=>x!==true)||true,sl=s=>Object.values(s.spell_slots).map(x=>x.max||0).join('');
for(const k of C.classes)if(k.name!=='Commoner'&&!k.is_prestige)test('Commoner',8,k.name,2);
test('Commoner',8,'Wizard',13,s=>all(is('proficiency',s.proficiency_bonus,'+6'),is('hit dice',s.classes_list.map(x=>x.hit_dice_max).join(),'8,13')));
test('Herald',2,'Cleric',5,s=>is('slots',sl(s),'433000000'));
test('Fighter',3,'Herald',10,s=>is('degree',s.man_degree,4));
test('Psion',4,'Psyknight',4);test('Warlock',3,'Wizard',3,s=>is('sources',s.spellcasting_sources.length,1));test('Bard',3,'Warlock',2);test('Fighter',5,'Wizard',3);
// what one class teaches another
const R=(await import('./js/rules.js')).RULES,xa=s=>s.features_tabs.flatMap(t=>t.items).map(x=>x.title||x.name).filter(x=>/^(extra|third) attack/i.test(x)).join();
test('Fighter',5,'Wizard',5,s=>all(is('slots, one third from the archetype',sl(s),'433100000'),is('best spell',Math.max(...s.spell_list.map(x=>+x.level)),4)));
test('Fighter',3,'Wizard',3,s=>/^extra attack/i.test(xa(s))||'no Extra Attack: '+xa(s));test('Fighter',2,'Wizard',4,s=>!xa(s)||'Extra Attack too early');
test('Fighter',6,'Berserker',5,s=>/third attack/i.test(xa(s))||'no third attack: '+xa(s));test('Rogue',6,'Fighter',5,s=>!/third attack/i.test(xa(s))||'third attack too early');
{const sn=s=>s.features_tabs.flatMap(t=>t.items).some(x=>/^sneak attack with/i.test(x.title||x.name));test('Fighter',4,'Rogue',4,s=>sn(s)||'no Sneak Attack line');test('Rogue',5,'Wizard',3,s=>!sn(s)||'Sneak Attack line without Extra Attack')}
{const[b]=make('Fighter',3,'Wizard',5),n=H.choices(b,C).filter(x=>/asi\d+$/.test(x.id)).map(x=>x.id);if(n.length!==2)bad.push('ability increases '+n)}
{const[b]=make('Fighter',10,'Wizard',10);if(!H.choices(b,C).some(x=>x.id==='last'))bad.push('no Many Callings at 20th')}
// every casting class finds multiclass spells beside every other class
for(const k of C.classes.filter(c=>C.spells.some(s=>(s.schools||[]).includes('Multiclass')&&H.spellsFor([s],c).length)&&!c.is_prestige))for(const z of C.classes)if(z!==k&&!z.is_prestige&&k.name!=='Commoner'){const[b]=[{...H.blank(),class:k.id,level:3,more:[{k:'m1:',class:z.id,level:3}]}],x=H.choices(b,C).find(x=>x.id==='mcs');if(!x||x.opts.length<4)bad.push(k.name+'+'+z.name+' has '+(x?x.opts.length:0)+' multiclass spells')}
// the group's cap
R.cap=10;{const c=n=>H.classCap(C.classes.find(k=>k.name===n),C);if(c('Fighter')!==10||c('Commoner')!==8)bad.push('cap '+c('Fighter')+' '+c('Commoner'))}delete R.cap;
return{out,bad,join:C.classes.filter(k=>!k.is_prestige).map(k=>{const j=H.joining(k);return k.name+': '+[j.need.join('/'),j.armor,j.weapons,j.tools,j.skills.fixed,j.skills.groups.map(g=>g.n+'of'+g.from.length)].join(' ; ')})}});
if(process.env.V)console.log(r.join.join('\n')+'\n'+r.out.join('\n'));console.log(r.bad.length?r.bad.length+' FAILED\n'+r.bad.slice(0,15).join('\n'):r.out.length+' characters, all passed');console.log(er);await done();
