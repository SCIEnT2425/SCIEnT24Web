import {useEffect,useRef,useState} from 'react';
import {MessageCircle, X, ArrowUp, ArrowUpRight, ShieldCheck, RotateCcw, Sparkles, Minus} from 'lucide-react';
import './assistant.css';
const root='/api/assistant';
const prompts=['Who are the current cores of SCIEnT?','How many team members are there?','How many subdomains are there in SCIEnT?','What is INVENTIVE?'];
const confidence={high:'High · direct website evidence',moderate:'Moderate · relevant website evidence',navigation:'Page link · live details unverified',insufficient:'Insufficient website evidence'};
export default function Assistant(){
 const [enabled,setEnabled]=useState(false),[open,setOpen]=useState(false),[messages,setMessages]=useState([]),[question,setQuestion]=useState(''),[busy,setBusy]=useState(false),[closed,setClosed]=useState(false);
 const session=useRef(null), active=useRef(null), launcher=useRef(null), input=useRef(null), bottom=useRef(null);
 useEffect(()=>{const controller=new AbortController();fetch(root+'/status',{signal:controller.signal,credentials:'omit',cache:'no-store'}).then(r=>r.ok?r.json():null).then(r=>{if(!controller.signal.aborted)setEnabled(r?.enabled===true);}).catch(()=>{});return()=>{controller.abort();active.current?.abort();};},[]);
 useEffect(()=>{if(open&&!closed&&!busy&&window.matchMedia('(pointer:fine)').matches)input.current?.focus();},[open,closed,busy]);
 useEffect(()=>{if(open)bottom.current?.scrollIntoView({block:'nearest'});},[open,messages,busy]);
 function minimize(){setOpen(false);launcher.current?.focus();}
 function reset(){active.current?.abort();active.current=null;session.current=null;setMessages([]);setQuestion('');setBusy(false);setClosed(false);}
 async function send(value){const text=value.trim();if(!text||text.length>300||active.current||closed)return;const controller=new AbortController();active.current=controller;setBusy(true);setQuestion('');setMessages(m=>[...m,{role:'user',text}].slice(-40));const timeout=setTimeout(()=>controller.abort(),13000);
  try{const response=await fetch(root+'/chat',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text,...(session.current?{session:session.current}:{})}),signal:controller.signal,cache:'no-store'});const data=await response.json();if(active.current!==controller)return;if(data.session)session.current=data.session;if(data.status==='terminated'||data.status==='expired')setClosed(true);setMessages(m=>[...m,{role:'assistant',text:typeof data.answer==='string'?data.answer:'Unable to answer right now.',confidence:data.confidence,status:data.status,sources:Array.isArray(data.sources)?data.sources:[]}].slice(-40));}
  catch{if(active.current===controller)setMessages(m=>[...m,{role:'assistant',text:'The assistant is temporarily unavailable. Please try again or use the Contact page.'}].slice(-40));}
  finally{clearTimeout(timeout);if(active.current===controller){active.current=null;setBusy(false);}}
 }
 if(!enabled)return null;
 return <div className="scient-assistant" onKeyDown={e=>{if(e.key==='Escape'&&open)minimize();}}>
  {open&&<section className="sa-panel" aria-label="SCIEnT website assistant">
   <header className="sa-header"><span className="sa-emblem"><Sparkles size={21}/></span><div className="sa-heading"><strong>SCIEnT Assistant</strong><small><i/> Website knowledge only</small></div><button type="button" className="sa-icon" aria-label="Start new chat" title="Start new chat" onClick={reset}><RotateCcw size={17}/></button><button type="button" className="sa-icon" aria-label="Minimize chat" onClick={minimize}><Minus size={20}/></button></header>
   <div className="sa-scroll" role="log" aria-live="polite" aria-relevant="additions text">
    <div className="sa-welcome"><span className="sa-eyebrow">EXPLORE • INNOVATE • BUILD</span><h2>How can I help?</h2><p>Ask about SCIEnT, its facilities, programs or website pages. My knowledge is limited to approved public website text.</p></div>
    {!messages.length&&<div className="sa-prompts">{prompts.map(p=><button key={p} type="button" onClick={()=>send(p)} disabled={busy}>{p}<ArrowUpRight size={15}/></button>)}</div>}
    {messages.map((m,i)=><div key={i} className={'sa-message sa-'+m.role+(m.status==='terminated'?' sa-warning':'')}><span>{m.text}</span>{m.confidence&&confidence[m.confidence]&&<small className={'sa-confidence sa-confidence-'+m.confidence}><ShieldCheck size={13}/>{confidence[m.confidence]}</small>}{m.sources?.filter(s=>typeof s.path==='string'&&/^\/(?!\/)[a-zA-Z0-9/#-]*$/.test(s.path)).map(s=><a key={s.path+s.title} href={s.path} className="sa-source">{s.title}<ArrowUpRight size={13}/></a>)}</div>)}
    {busy&&<div className="sa-thinking" role="status">Checking public website evidence<span>…</span></div>}<div ref={bottom}/>
   </div>
   <footer className="sa-footer">{closed?<div className="sa-closed"><strong>Session closed</strong><p>You may start a new session. Safety cooldowns still apply.</p><button type="button" onClick={reset}>Start new chat</button></div>:<form onSubmit={e=>{e.preventDefault();send(question);}}><label className="sa-sr" htmlFor="sa-question">Ask a SCIEnT question</label><input id="sa-question" ref={input} value={question} maxLength={300} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about SCIEnT…" autoComplete="off" disabled={busy}/><button type="submit" aria-label="Send question" disabled={busy||!question.trim()}><ArrowUp size={20}/></button></form>}<small>Do not share personal details. Some questions may use a cloud AI service. Verify important details with SCIEnT.</small></footer>
  </section>}
  <button ref={launcher} type="button" className="sa-launch" aria-label={open?'Close assistant':'Open SCIEnT assistant'} aria-expanded={open} onClick={()=>open?minimize():setOpen(true)}>{open?<X size={23}/>:<MessageCircle size={23}/>}<span>{open?'Close':'Ask SCIEnT'}</span></button>
 </div>;
}
