'use strict';
const express=require('express');
const {randomBytes,createHmac}=require('node:crypto');
const {answerV2}=require('./engine');
const router=express.Router();
const TTL=20*60*1000, MAX_SESSIONS=3000, MAX_IPS=4000, LIMIT=30, WINDOW=60*1000;
const sessions=new Map(), clients=new Map(), salt=randomBytes(32);
const keyFor=req=>createHmac('sha256',salt).update(req.ip||req.socket.remoteAddress||'unknown').digest('hex');
function sweep(now){for(const [k,v] of sessions)if(v.expires<=now)sessions.delete(k);for(const [k,v] of clients)if(v.until<=now&&v.blockedUntil<=now)clients.delete(k);}
const cleanup=setInterval(()=>sweep(Date.now()),60*1000);cleanup.unref();
const fail=(res,status,message,extra={})=>res.status(status).json({status:'error',answer:message,sources:[],confidence:null,...extra});
router.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');if(process.env.SCIENT_ASSISTANT_ENABLED!=='true')return fail(res,503,'The website assistant is not enabled.');if(req.get('Sec-Fetch-Site')==='cross-site')return fail(res,403,'Cross-site requests are not allowed.');next();});
router.get('/status',(req,res)=>res.json({enabled:true}));
router.post('/chat',(req,res,next)=>{
 const now=Date.now(), key=keyFor(req);let client=clients.get(key);
 if(!client){if(clients.size>=MAX_IPS){sweep(now);if(clients.size>=MAX_IPS)return fail(res,503,'Assistant busy. Try again later.');}client={count:0,until:now+WINDOW,blockedUntil:0};clients.set(key,client);}
 if(client.blockedUntil>now)return fail(res,429,'This chat is temporarily closed after a safety warning.',{status:'terminated',retryAfter:Math.ceil((client.blockedUntil-now)/1000)});
 if(client.until<=now){client.count=0;client.until=now+WINDOW;}
 if(++client.count>LIMIT){res.set('Retry-After',String(Math.ceil((client.until-now)/1000)));return fail(res,429,'Too many questions. Try again in a minute.');}
 if(!req.is('application/json'))return fail(res,415,'JSON requests only.');
 req.assistantClient=client;req.assistantKey=key;next();
},express.json({limit:'2kb',strict:true}),async (req,res,next)=>{
 try{
 const {question,session}=req.body||{};
 if(typeof question!=='string'||!question.trim()||question.length>300||Object.keys(req.body||{}).some(k=>!['question','session'].includes(k))|| (session!==undefined&&(typeof session!=='string'||!/^[a-f0-9]{48}$/.test(session))))return fail(res,400,'Enter a question of 1–300 characters.');
 const now=Date.now();let id=session, state=id&&sessions.get(id);
 if(state&&(state.expires<=now||state.client!==req.assistantKey))state=null;
 if(session&&!state)return fail(res,409,'Your chat expired. Start a new session.',{status:'expired'});
 if(!state){if(sessions.size>=MAX_SESSIONS){sweep(now);if(sessions.size>=MAX_SESSIONS)return fail(res,503,'Assistant busy. Try again later.');}id=randomBytes(24).toString('hex');state={client:req.assistantKey,expires:now+TTL,closed:false,busy:false,context:''};sessions.set(id,state);}
 if(state.closed)return fail(res,403,'This chat session has been closed.',{status:'terminated'});
 if(state.busy)return fail(res,409,'Please finish the current question first.');
 state.busy=true;let result;
 try{result=await answerV2(question,state.context);}finally{state.busy=false;}
 state.expires=Date.now()+TTL;
 if(result.status==='terminated'){state.closed=true;req.assistantClient.blockedUntil=Date.now()+60*1000;}
 // Retain a safe topic label only, not the original conversation or personal data.
 if(result.status==='answer'||result.status==='navigation'){
  const path=result.sources?.[0]?.path;
  const topics={'/team':'team','/inventive':'inventive','/contrive':'contrive','/openhouse':'open house','/workshops':'workshops','/inventory':'inventory','/clubs':'clubs','/project':'projects'};
  state.context=topics[path]||'';
 }
 return res.json({session:id,...result});
 }catch(err){return next(err);}
});
router.use((err,req,res,next)=>{if(res.headersSent)return next(err);return fail(res,err.type==='entity.too.large'?413:400,'Invalid or oversized request.');});
module.exports=router;
