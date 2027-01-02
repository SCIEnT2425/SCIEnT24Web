'use strict';
// Only the exact public GET endpoints used by the website. No arbitrary URLs,
// credentials, cookies, MongoDB driver, admin endpoints or raw response logging.
const TTL=10*60*1000, MAX_BYTES=2*1024*1024;
const domains=['DevOps','Creatives','Corporate Communications','Project Management'];
const cache=new Map(), pending=new Map(), retry=new Map();
const paths={team:'/api/team/all',inventory:'/api/inventory',clubs:'/api/clubs'};
const clean=(v,max=160)=>typeof v==='string'?v.replace(/<[^>]*>/g,' ').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max):'';
const safe=(v,max)=>{const s=clean(v,max);return /@|https?:|(?:\d[\s-]*){9,}|(?:api[_ -]?key|password|credential|secret|bearer|private key|mongodb|system prompt)/i.test(s)?'':s;};
const roles=new Set(['Core','Technical Executive','Facility Executive','Project Operations Executive','External Affairs Executive','Internal Affairs Executive','Manager','Deputy Manager','Senior Manager','Project Manager']);
const yearOK=y=>/^\d{2}-\d{2}$/.test(y)&&Number(y.slice(3))===(Number(y.slice(0,2))+1)%100;
function project(kind,data){
 const list=kind==='team'?data?.data:data;
 if(!Array.isArray(list)||!list.length||list.length>5000)throw Error('Public list unavailable');
 if(kind==='team'){
  const result=list.filter(m=>m&&yearOK(m.year)&&roles.has(m.role)).map(m=>({name:safe(m.name,100),role:m.role,year:m.year,subteam:m.subteam==='Cores'?'Core':m.subteam==='Corporate Communication'?'Corporate Communications':domains.includes(m.subteam)||m.subteam==='Core'?m.subteam:''})).filter(m=>m.name);
  if(!result.length)throw Error('No public student roster');
  return result;
 }
 return list.filter(x=>x&&typeof x==='object').map(x=>({name:safe(x.name,120),category:safe(x.category,80),description:safe(x.description,600)})).filter(x=>x.name);
}
async function readBounded(response){
 if(!response.ok||!response.body)throw Error('Unavailable');
 const reader=response.body.getReader(), chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();throw Error('Response too large');}chunks.push(Buffer.from(value));}}
 finally{reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function getPublic(kind){
 if(process.env.SCIENT_PUBLIC_DATA_ENABLED!=='true'||!Object.hasOwn(paths,kind))return null;
 const now=Date.now(), old=cache.get(kind);
 if(old&&now-old.at<TTL)return old;
 if(pending.has(kind))return pending.get(kind);
 if((retry.get(kind)||0)>now)return null;
 const port=Number(process.env.PORT||6000);if(!Number.isInteger(port)||port<1||port>65535)return null;
 const p=(async()=>{try{const res=await fetch('http://127.0.0.1:'+port+paths[kind],{redirect:'error',signal:AbortSignal.timeout(3500),headers:{Accept:'application/json'}});const rows=project(kind,await readBounded(res));if(!rows.length)throw Error('Empty');const snapshot={rows,at:Date.now()};cache.set(kind,snapshot);return snapshot;}catch{retry.set(kind,Date.now()+60000);return null;}finally{pending.delete(kind);}})();
 pending.set(kind,p);return p;
}
const source=(title,path)=>[{title,path}];
function result(answer,title,path,confidence='high'){return {status:'answer',confidence,answer,sources:source(title,path)};}
function missing(title,path){return {status:'insufficient',confidence:'insufficient',answer:'The public '+title.toLowerCase()+' details could not be verified right now. Please check the official page. I will not guess.',sources:source(title,path)};}
function teamIntent(q){return /\b(?:team|members?|cores?|roster|executives?|managers?|subdomains?|subteams?|domains?|departments?|devops|creatives|corporate communications|project management)\b/.test(q);}
function teamResult(q,snapshot){
 if(/\b(?:subdomains?|subteams?|domains?)\b/.test(q)&&!/\b(?:members?|projects?|inventory|research)\b/.test(q))return result('SCIEnT has four student domains: '+domains.join(', ')+'. Core is a separate leadership group, not a fifth domain.','Team','/team');
 if(!snapshot)return missing('Team','/team');
 const requested=q.match(/\b(?:20)?(\d{2})\s+(?:20)?(\d{2})\b/);
 const years=[...new Set(snapshot.rows.map(m=>m.year))].sort();
 const year=requested?requested[1]+'-'+requested[2]:years.at(-1);
 if(!years.includes(year))return missing('Team','/team');
 let rows=snapshot.rows.filter(m=>m.year===year);
 const core=m=>m.subteam==='Core'||m.role==='Core'||(!m.subteam&&m.role.endsWith('Executive'));
 const coreOnly=/\b(?:cores?|executives?|leadership)\b/.test(q);
 if(coreOnly)rows=rows.filter(core);
 const domain=domains.find(d=>q.includes(d.toLowerCase()));
 if(domain)rows=rows.filter(m=>m.subteam===domain);
 if(/\bsenior managers?\b/.test(q))rows=rows.filter(m=>m.role==='Senior Manager');
 else if(/\bdeputy managers?\b/.test(q))rows=rows.filter(m=>m.role==='Deputy Manager');
 else if(/\bmanagers?\b/.test(q))rows=rows.filter(m=>['Manager','Project Manager'].includes(m.role));
 rows=[...new Map(rows.map(m=>[m.name.toLowerCase(),m])).values()];
 if(!rows.length)return missing('Team','/team');
 const label=coreOnly?'core members':domain?domain+' student members':'student members';
 const stamp=' (latest published roster for '+year+', retrieved '+new Date(snapshot.at).toISOString().slice(0,10)+' UTC; excludes faculty and facility staff).';
 if(/\b(?:how many|count|number|total)\b/.test(q))return result('The public Team page lists '+rows.length+' distinct '+label+stamp,'Team','/team');
 if(/\b(?:who|list|names?|show|identify)\b/.test(q)){const limit=30;return result('The public Team page lists '+rows.length+' '+label+stamp+'\n'+rows.slice(0,limit).map(m=>m.name+' — '+m.role).join('\n')+(rows.length>limit?'\nSee the full roster on the Team page.':''),'Team','/team');}
 return null;
}
async function structured(q,context){
 if(/\b(?:subdomains?|subteams?|domains?)\b/.test(q)&&!/\b(?:members?|projects?|inventory|research)\b/.test(q)&&(/\bscient\b/.test(q)||context==='team'||/\bhow many\b/.test(q)))return teamResult(q,null);
 if(teamIntent(q)&&(/\b(?:who|how many|count|number|total|list|names?|show|identify)\b/.test(q)))return teamResult(q,await getPublic('team'));
 if(/\b(?:inventory|equipment|tools|machines?|printers?)\b/.test(q)&&/\b(?:how many|count|number|total|list|show)\b/.test(q)){
  const data=await getPublic('inventory');if(!data)return missing('Inventory','/inventory');
  if(/\b(?:available now|free|booked|stock|quantity)\b/.test(q))return missing('Inventory','/inventory');
  if(!/^(?:(?:how many|count|number of|total|list|show|what are) )?(?:the |all )?(?:scient )?(?:inventory(?: items)?|equipment(?: items)?|tools|machines)(?: are there| at scient| in scient)?$/.test(q))return null;
  const rows=[...new Map(data.rows.map(x=>[x.name.toLowerCase(),x])).values()];
  return result('The public Inventory page lists '+rows.length+' distinct equipment names (not physical unit counts or availability). Retrieved '+new Date(data.at).toISOString().slice(0,10)+' UTC.'+(/\b(?:list|show)\b/.test(q)?'\n'+rows.slice(0,30).map(x=>x.name).join('\n'):''),'Inventory','/inventory');
 }
 if(/\bclubs\b/.test(q)&&/\b(?:how many|count|number|total|list|show)\b/.test(q)){
  const data=await getPublic('clubs');if(!data)return missing('Clubs','/clubs');
  const names=[...new Set(data.rows.map(x=>x.name))];return result('The public Clubs page lists '+names.length+' clubs: '+names.join(', ')+'.','Clubs','/clubs');
 }
 return null;
}
module.exports={structured,project,teamResult,teamIntent,getPublic,domains};
