import * as C from '../js/heroCalc.js';import {sum,RULES} from '../js/rules.js';import fs from 'fs';
let bad=0;const eq=(n,a,b)=>{a=JSON.stringify(a);b=JSON.stringify(b);if(a!==b){bad++;console.log('FAIL',n,a,b)}};
eq('sum',[sum('8 + prof + max(str, dex)',{prof:3,str:1,dex:4}),sum('floor((score-10)/2)',{score:7}),sum(RULES.prof,{level:20}),sum('2*(1+3)-half(5)')],[15,-2,6,6]);
eq('uses',[C.usesOf('You can use this feature a number of times equal to your proficiency bonus. You regain all uses when you finish a long rest.'),C.usesOf('Once you use this feature, you cannot do so again until you finish a short or long rest.'),C.usesOf('x')],[{max_f:'prof',reset_on:'long'},{max_f:'1',reset_on:'short'},null]);
eq('when',[C.when('As a bonus action you may'),C.when('you can use your reaction to'),C.when('take an action to'),C.when('1 action'),C.when('You are tough')],['bonus','reaction','action','action','']);
eq('hurt',C.hurt({hp_current:'10',hp_temp:'4'},7),{hp_current:'7',hp_temp:''});
eq('dice',C.parseDice('2d6+1d4 - 3'),{dice:[{n:2,sides:6,neg:false},{n:1,sides:4,neg:false}],plus:-3});
eq('hp',C.settled({hp_max_auto:true,auto_calculate_modifiers:true,con_score:'14',classes_list:[{name:'Fighter',level:3,hit_die:'d10'}]}).hp_max,'28');
const d=JSON.parse(fs.readFileSync('/tmp/data/full.json')).Character;const diff={};for(const c of d){const p=C.settle(c.sheet_data);for(const k in p)diff[k]=(diff[k]||0)+1;const r=C.rest(C.settled(c.sheet_data),'long',{haven:true});C.rest(c.sheet_data,'short')}
console.log('fields that would settle on real sheets',diff);console.log(bad?bad+' FAILED':'calc all passed')
