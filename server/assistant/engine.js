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
module.exports={answer,norm};
