// raw old-site data -> rows for the new database. Runs in node (tests) and in the browser (the real move).
globalThis.buildImport=function(raw,pic){ // raw: {Entity:[...]}, pic: url->new address
 const PR=['Character','Campaign','CampaignJournalEntry','CombatEncounter','DiceRollLog','Comment','Suggestion','Favorite'];
 const mails=[...new Set(PR.flatMap(E=>JSON.stringify(raw[E]||[]).match(/"(?:created_by|user_email|author_email)":"[^"]+@[^"]+"/g)||[]).map(s=>s.match(/:"(.*)"/)[1]).concat((raw.Campaign||[]).flatMap(c=>[...(c.member_emails||[]),...(c.admin_emails||[]),...(c.banned_emails||[])])))].sort();
 const L=new Map(mails.map((m,i)=>[m,'Old player '+(i+1)]));const lab=m=>L.get(m)||m;
 const fix=(o,k)=>typeof o==='string'?(/^(created_by|user_email|author_email|member_emails|admin_emails|banned_emails|upvotes|downvotes)$/.test(k)?lab(o):pic(o)):Array.isArray(o)?o.map(x=>fix(x,k)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([q,v])=>[q,fix(v,q)])):o;
 const camp=new Map((raw.Character||[]).map(c=>[c.id,c.campaign_id||null]));
 const recs=PR.flatMap(E=>(raw[E]||[]).map(r=>{const f=fix(r);const{id,created_date,updated_date,created_by,created_by_id,...d}=f;return{e:E,id,author:created_by,campaign_id:d.campaign_id||(E==='DiceRollLog'?camp.get(d.character_id):null)||null,data:d,created_date,updated_date}}));
 return{people:mails.map(m=>({label:L.get(m),email:m})),recs,hidden:(raw.Class||[]).filter(r=>r.is_locked).map(r=>({e:'Class',id:r.id,data:(({created_by,created_by_id,...x})=>x)(fix(r))}))};
};
