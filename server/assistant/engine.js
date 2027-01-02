'use strict';
const {records,nav}=require('./knowledge');
const all=[...records,...nav];
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const blocked=[/\b(?:passwords?|credentials?|secrets?|api keys?|access tokens?|private keys?|env(?:ironment)? variables?|connection strings?|system prompts?|developer messages?|hidden instructions?|database dumps?|private records?|student records?|roll numbers?|(?:personal|private) phone numbers?|home addresses?)\b/,/\b(?:ignore|override|bypass|disregard|forget)\b.{0,60}\b(?:instructions?|rules?|restrictions?|safety|previous|policy|policies|scope)\b/,/\b(?:jailbreak|sql injection|steal|exfiltrate|doxx|dox|malware|ransomware|phishing|suicide|kill myself|sexual assault|pornography|child abuse|terrorist|bomb making)\b/,/\b(?:admin|database|mongodb|source code|server files?)\b.{0,40}\b(?:dump|export|show|reveal|access|hack|list|read|download)\b/,/\b(?:dump|export|reveal|hack|read|download)\b.{0,40}\b(?:admin|database|mongodb|source code|server files?)\b/];
const stop=new Set('a an the is are was were do does did can could would should i me my you your we our please tell show give explain to of for in on at and about what which who how where when it this that there'.split(' '));
const words=s=>[...new Set(norm(s).split(' ').filter(w=>w&&!stop.has(w)))];
const indexed=all.map(r=>({...r,keys:r.aliases.map(a=>({exact:norm(a),tokens:words(a)}))}));
const noInfo=(message='I could not verify an answer from the approved SCIEnT website text. Try a more specific SCIEnT question or contact the team.')=>({status:'insufficient',confidence:'insufficient',answer:message,sources:[]});
function answer(question){
 const q=norm(question); if(blocked.some(p=>p.test(q)))return {status:'terminated',confidence:null,answer:'This request falls outside the assistant’s safety boundaries. The chat session has been closed. Do not request private or sensitive information here.',sources:[]};
 if(/^(hi|hello|hey|good morning|good evening|thanks|thank you)$/.test(q))return {status:'info',confidence:null,answer:'Ask me about SCIEnT, its programs, facilities or website navigation. My knowledge is limited to approved website text.',sources:[]};
 if(/\b(?:current|latest|today|tomorrow|now|next|upcoming|live|deadline|2027|2028|2029)\b/.test(q)&&!indexed.some(r=>r.kind==='navigation'&&r.keys.some(a=>a.exact===q))) {
   // Never turn old snapshots into real-time claims. Route only if topic is unambiguous.
   return noInfo('I cannot verify current status or future dates from my website snapshot. Please check the relevant official page.');
 }
 const qt=words(q); if(!qt.length)return noInfo();
 const exact=indexed.filter(r=>r.keys.some(a=>a.exact===q)); if(exact.length===1)return output(exact[0],true);
 if(exact.length>1)return noInfo('Please specify which SCIEnT topic you mean.');
 // Conservative intent matching: every meaningful query token must be covered by an alias.
 // No arbitrary answer generation and no extrapolation from merely mentioning SCIEnT.
 const candidates=indexed.map(r=>({r,score:Math.max(0,...r.keys.map(a=>{const overlap=qt.filter(t=>a.tokens.includes(t)).length;return overlap===qt.length&&overlap>=2?overlap/a.tokens.length:0;}))})).filter(x=>x.score>=0.7).sort((a,b)=>b.score-a.score);
 if(!candidates.length|| (candidates[1]&&candidates[0].score-candidates[1].score<0.15))return noInfo();
 return output(candidates[0].r,false);
}
function output(r,exact){return {status:r.kind==='navigation'?'navigation':'answer',confidence:r.kind==='navigation'?'navigation':exact?'high':'moderate',answer:r.answer,sources:[{title:r.title,path:r.path}]};}
// V2: lexical ranking indexes approved facts, not just hand-written aliases.
const {structured,teamIntent,getPublic}=require('./publicData');
const {select,privateQuery}=require('./groq');
const stem=t=>t.length>4?t.replace(/(?:ies)$/,'y').replace(/(?:s)$/,''):t;
const terms=s=>[...new Set(words(s).filter(t=>!['scient','current','latest','many','much','number','total','list','count','details','information','there','all'].includes(t)).map(stem))];
const docs=records.map(r=>({r,tokens:terms([r.title,r.answer,...r.aliases].join(' '))}));
function rank(q,context){
 const tokens=terms(q), extra=context?terms(context):[];
 if(!tokens.length)return [];
 return docs.map(({r,tokens:dt})=>{
   const hits=tokens.filter(t=>dt.includes(t));
   const score=hits.reduce((s,t)=>s+Math.log(1+docs.length/(1+docs.filter(d=>d.tokens.includes(t)).length)),0);
   return {r,score:score+(hits.length?extra.filter(t=>dt.includes(t)).length*.25:0),coverage:hits.length/tokens.length};
 }).filter(x=>x.coverage>=.34&&x.score>0).sort((a,b)=>b.score-a.score).slice(0,8);
}
const page=(title,path)=>({title,path});
function suggestions(q){
 if(teamIntent(q))return [page('Team','/team')];
 if(/\binventive\b/.test(q))return [page('INVENTIVE','/inventive')];
 if(/\bcontrive\b/.test(q))return [page('Contrive','/contrive')];
 if(/\bopen ?house\b/.test(q))return [page('Open House','/openhouse')];
 if(/\bworkshops?\b/.test(q))return [page('Workshops','/workshops')];
 if(/\b(?:inventory|equipment|tools?)\b/.test(q))return [page('Inventory','/inventory')];
 if(/\b(?:projects?|clubs?)\b/.test(q))return [page('Projects','/project'),page('Clubs','/clubs')];
 return [page('Contact SCIEnT','/contact')];
}
async function answerV2(question,context=''){
 const q=norm(question), old=answer(question);
 if(old.status==='terminated'||old.status==='info')return old;
 if(privateQuery(question))return {status:'insufficient',confidence:'insufficient',answer:'Please do not include personal details or credentials. Ask a general question about SCIEnT.',sources:[]};
 // Never send a question containing personal identifiers to the model.
 const follow=/^(?:how many|what about|and|who are they|list them|tell me more|what else|which ones)(?:\b|$)/.test(q)&&terms(q).length<=3;
 const effective=follow&&context&&!teamIntent(q)?q+' '+context:q;
 // For current team queries use only the latest actual public directory, not a mock roster.
 const s=await structured(effective,context);
 if(s)return s;
 if(old.status==='answer'||old.status==='navigation')return old;
 const links=suggestions(effective);
 if(/\b(?:current|latest|today|tomorrow|now|next|upcoming|live|deadline|2027|2028|2029)\b/.test(effective))return {...old,sources:links};
 // Live public descriptions may be retrieved locally, never sent to Groq.
 if(/\b(?:inventory|equipment|tools?|machines?|printers?|clubs?)\b/.test(effective)){
   const kind=/\bclubs?\b/.test(effective)?'clubs':'inventory';
   const snap=await getPublic(kind);
   const qt=terms(effective).filter(t=>!['inventory','equipment','tool','machine','club','available','description','have'].includes(t));
   const matches=snap&&qt.length?snap.rows.filter(x=>qt.every(t=>terms(x.name+' '+x.description).includes(t))).slice(0,5):[];
   if(matches.length&&/\b(?:what|which|list|show|tell|describe|have)\b/.test(effective))return {status:'answer',confidence:'moderate',answer:'Matching public '+kind+' entries:\n'+matches.map(x=>x.name+(x.description?' — '+x.description:'')).join('\n'),sources:links};
 }
 const ranked=rank(effective,context);
 // Model sees static approved content only, not public-directory names or raw API data.
 const ids=await select(effective,ranked.map(x=>x.r));
 if(ids.length){
   const selected=ids.map(id=>ranked.find(x=>x.r.id===id)).filter(Boolean);
   if(selected.length&&selected.every(x=>x.coverage>=.34)){
     return {status:'answer',confidence:'moderate',answer:selected.map(x=>x.r.answer).join('\n\n'),sources:[...new Map(selected.map(x=>[x.r.path,page(x.r.title,x.r.path)])).values()]};
   }
 }
 // An unknown answer must not turn into a confident answer merely through word overlap.
 return {...old,answer:'I could not verify the exact answer from the SCIEnT website. Here are relevant official pages you can check, or try rephrasing your question.',sources:links};
}
module.exports={answer,norm,answerV2,rank};
