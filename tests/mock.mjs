import http from 'http';import pg from 'pg';import fs from 'fs';import crypto from 'crypto';import './importer.js';
const pool=new pg.Pool({host:'/tmp/pg',port:5544,user:'postgres',database:process.env.TDB||'t2',max:8});export const q=(s,a)=>pool.query(s,a);
export const users=async()=>(await q('select id,email from auth.users')).rows;
const J=(r,s,b)=>{r.writeHead(s,{'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'});r.end(b===undefined?'':JSON.stringify(b))};
const pics=new Map();
export const mock=http.createServer(async(r,w)=>{if(r.method==='OPTIONS')return J(w,200);const u=new URL(r.url,'http://x');const bs=[];for await(const c of r)bs.push(c);const raw=Buffer.concat(bs);let b={};try{b=JSON.parse(raw)}catch{}
 const tok=(r.headers.authorization||'').slice(7),uid=tok.startsWith('T-')?tok.slice(2):null;const p=u.pathname;
 try{
 if(p==='/auth/v1/token'){let x;if(u.searchParams.get('grant_type')==='password')x=(await q('select id from auth.users where email=$1 and pw=$2',[b.email,b.password])).rows[0];else x=(await q('select id from auth.users where id=$1',[(b.refresh_token||'').slice(2)])).rows[0];
  return x?J(w,200,{access_token:'T-'+x.id,refresh_token:'R-'+x.id,expires_in:3600,user:{id:x.id}}):J(w,400,{code:'invalid_credentials',message:'Invalid login credentials'})}
 if(p==='/auth/v1/logout')return J(w,204);
 if(p==='/auth/v1/user'){await q('update auth.users set pw=$2 where id=$1',[uid,b.password]);return J(w,200,{})}
 if(p==='/functions/v1/account'){if(b.do==='signup'){try{const c=await pool.connect();try{await c.query('begin');const i=(await c.query('insert into auth.users(email,pw,raw_app_meta_data) values($1,$2,$3) returning id',[b.username+'@players.silvertales.app',b.password,{}])).rows[0].id;/* like Supabase: the metadata comes second */await c.query('update auth.users set raw_app_meta_data=$2 where id=$1',[i,{username:b.username}]);await c.query('commit')}catch(e){await c.query('rollback');throw e}finally{c.release()}}catch(e){return J(w,400,{message:'That username is taken.'})}return J(w,200,{ok:true})}return J(w,200,{ok:true})}
 if(p.startsWith('/storage/v1/object/public/')){const x=pics.get(p.slice(26));w.writeHead(x?200:404,{'content-type':'image/webp','access-control-allow-origin':'*'});return w.end(x)}
 if(p.startsWith('/storage/v1/object/')){pics.set(p.slice(19),raw);return J(w,200,{})}
 const m=/^\/rest\/v1\/rpc\/(\w+)$/.exec(p);if(m){const c=await pool.connect();try{await c.query('begin');await c.query(`select set_config('request.jwt.claim.sub',$1,true)`,[uid||'']);await c.query('set local role '+(uid?'authenticated':'anon'));const k=Object.keys(b);
  const x=await c.query(`select public.${m[1]}(${k.map((n,i)=>`${n.replace(/\W/g,'')} => $${i+1}`).join(',')}) as r`,k.map(n=>b[n]!==null&&typeof b[n]==='object'?JSON.stringify(b[n]):b[n]));await c.query('commit');return J(w,200,x.rows[0].r===undefined?null:x.rows[0].r)}catch(e){await c.query('rollback');return J(w,400,{message:e.message,code:e.code})}finally{c.release()}}
 J(w,404,{message:'no '+p})}catch(e){J(w,500,{message:String(e)})}});
await new Promise(r=>mock.listen(0,r));export const API='http://127.0.0.1:'+mock.address().port;
export async function seed(){const f=JSON.parse(fs.readFileSync('/tmp/data/full.json'));const X=buildImport(f,s=>s);
 await q('truncate app.records,app.hidden,app.entries,app.old_people,app.signups;');await q('delete from auth.users');
 for(const p of X.people)await q('insert into app.old_people(label,email) values($1,$2)',[p.label,p.email]);
 for(const r of X.recs)await q('insert into app.records values($1,$2,null,$3,$4,$5,0,$6,$7)',[r.e,r.id,r.author,r.campaign_id,JSON.stringify(r.data),r.created_date,r.updated_date]);
 for(const h of X.hidden)await q('insert into app.hidden(e,id,data) values($1,$2,$3)',[h.e,h.id,JSON.stringify(h.data)]);return X}
