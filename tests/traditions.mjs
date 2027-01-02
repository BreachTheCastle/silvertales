/* Each class's list of combat traditions and "Available to" on each tradition's page name each other, in both texts. Needs no database. */
import fs from 'fs';import path from 'path';
const D=path.resolve(import.meta.dirname,'../d'),J=f=>JSON.parse(fs.readFileSync(D+'/'+f)),all=E=>fs.readdirSync(D).filter(f=>new RegExp('^'+E+'\\.\\d+\\.json$').test(f)).flatMap(J);
const plain=s=>String(s||'').replace(/<[^>]*>/g,''),T=all('Tradition'),C=all('Class').filter(c=>!c.is_prestige),N=J('next-Class.json');let bad=0;const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v?'':' '+JSON.stringify(x)));if(!v)bad++};
const ANY=/(traditions? of your choice|martial tradition of your choosing|proficient with any two|Choose one combat tradition)/;
const takes=fs=>{const t=(fs||[]).filter(f=>/^(Combat Maneuvers|Artful Maneuvers|Warcaster's Edge|Single Minded Focus|Martial Traditions|Sanguine Knot)$/.test(f.name.trim())).map(f=>plain(f.description)).join(' ');return T.filter(x=>ANY.test(t)||t.includes(x.name)).map(x=>x.name)};
const diff=C.map(c=>{const a=takes(c.features),b=takes((N[c.id]||{}).features||c.features),p=T.filter(t=>plain(t.available_to_classes).split('.')[0].split(/, | and /).includes(c.name)).map(t=>t.name);return [c.name,a,b,p]});
const not=(a,b)=>[...a.filter(x=>!b.includes(x)),...b.filter(x=>!a.includes(x))];
ok('both texts of a class list the same traditions',diff.every(d=>!not(d[1],d[2]).length),diff.filter(d=>not(d[1],d[2]).length).map(d=>[d[0],not(d[1],d[2])]));
ok('tradition pages name exactly the classes that list them',diff.every(d=>!not(d[1],d[3]).length),diff.filter(d=>not(d[1],d[3]).length).map(d=>[d[0],not(d[1],d[3])]));
ok('every tradition is on a class\'s own list',T.every(t=>diff.some(d=>d[1].includes(t.name)&&d[1].length<T.length)),T.filter(t=>!diff.some(d=>d[1].includes(t.name)&&d[1].length<T.length)).map(t=>t.name));
ok('none is left to the Narrator',!T.some(t=>/narrator/i.test(t.available_to_classes)),0);
console.log(bad?bad+' failed':'All good');process.exit(bad?1:0);
