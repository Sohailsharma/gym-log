/* Myocardium — UI: rendering, interactions, charts, sheets, timer. */
(function(){
const St=window.FORM_STORE,{S,U}=St,D=window.FORM_DEFAULTS,I=window.FORM_ICONS;
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const view=$('#view');
const fmtDate=(s,o={weekday:'short',day:'numeric',month:'short'})=>St.pd(s).toLocaleDateString(undefined,o);
const mmss=sec=>{sec=Math.max(0,Math.round(sec));return`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`};
const dur=ms=>{const m=Math.round(ms/60000);return m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60} min`};
const r1=n=>Math.round(n*10)/10;
const icon=(ex,size='')=>`<span class="ic ${size} g-${ex.group}">${I.svg(ex.icon)}</span>`;
const GEAR='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const DOTS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
let route='today',trainTab='plan',foodDate=St.ymd(),progRange=84,progEx='',summaryId=null,foodTab='diary',spendMonth=St.ymd().slice(0,7);

/* ---------- feedback ---------- */
let toastT;
function toast(msg,undo){const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${undo?'<button type="button" class="link" id="undo">Undo</button>':''}`;t.hidden=false;
 if(undo)$('#undo').onclick=()=>{t.hidden=true;undo()};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,undo?6000:2600)}
function buzz(p){try{if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate(p||12)}catch{}}
let ac=null;function unlockAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}}
function chime(){if(!S.settings.sound||!ac)return;try{[0,.18,.36].forEach((d,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=[784,988,1175][i];o.connect(g);g.connect(ac.destination);const t=ac.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.25);o.start(t);o.stop(t+.3)})}catch{}}

/* ---------- bottom sheet ---------- */
let lastFocus=null,closeT;
function sheet(title,body,onMount){
 clearTimeout(closeT);lastFocus=document.activeElement;const el=$('#sheet');
 el.innerHTML=`<div class="sh-bg" data-close></div><div class="sh" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="sh-grab" aria-hidden="true"></div><div class="sh-hd"><h2 id="sh-t">${title}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div><div class="sh-body">${body}</div></div>`;
 el.hidden=false;document.body.classList.add('locked');
 const sh=el.querySelector('.sh');requestAnimationFrame(()=>el.classList.add('on'));
 el.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheet);
 if(onMount)onMount(sh);
 const f=sh.querySelector('[autofocus]')||sh.querySelector('.sh-hd button');f&&f.focus({preventScroll:true});
}
function closeSheet(){const el=$('#sheet');if(el.hidden)return;el.classList.remove('on');document.body.classList.remove('locked');clearTimeout(closeT);closeT=setTimeout(()=>{el.hidden=true;el.innerHTML=''},180);if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch{}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();if(e.key==='Tab'){const sh=$('#sheet .sh');if(!sh)return;const f=[...sh.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}}});
function confirmSheet(title,text,action,danger,extra=''){return new Promise(res=>{let done=false;
 sheet(esc(title),`<p class="lede">${text}</p>${extra}<div class="row2"><button type="button" class="btn ghost" data-no>Cancel</button><button type="button" class="btn ${danger?'danger':'pri'}" data-yes>${esc(action)}</button></div>`,sh=>{
  sh.querySelector('[data-no]').onclick=()=>{done=true;closeSheet();res(false)};
  sh.querySelector('[data-yes]').onclick=()=>{if(sh.querySelector('[data-gate]')&&sh.querySelector('[data-gate]').value.trim().toUpperCase()!=='RESET'){sh.querySelector('[data-gate]').focus();return}done=true;closeSheet();res(true)};
  $('#sheet .sh-bg').addEventListener('click',()=>{if(!done)res(false)},{once:true});
 })})}

/* ---------- the 3D view: a separate page in a full-screen panel, so an open workout and its timer carry on underneath ---------- */
const IN3D={'back-squat':'squat','deadlift':'deadlift','curl':'curl','seated-db-press':'shoulder-press','flat-db-press':'flat-press','incline-db-press':'incline-press','db-lateral-raise':'lateral-raise','hammer-curl':'hammer-curl','incline-db-curl':'incline-curl','rdl':'rdl','lat-pulldown':'lat-pulldown','seated-cable-row':'cable-row','chest-supported-row':'chest-row','rear-delt-fly':'rear-delt-fly','triceps-pressdown':'pressdown','overhead-triceps':'overhead-triceps','cable-lateral-raise':'cable-raise','machine-chest-press':'machine-press','leg-press':'leg-press','leg-curl':'leg-curl','hip-thrust':'hip-thrust','standing-calf':'standing-calf','seated-calf':'seated-calf','cable-crunch':'cable-crunch'};
const btn3d=id=>IN3D[id]?`<button type="button" class="btn see3d" data-3d="${esc(id)}">See it in 3D</button>`:'';
async function open3d(id){
 if($('#three'))return;const from=document.activeElement,el=document.createElement('div');el.id='three';
 el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',St.exById(id).name+' in 3D');
 el.innerHTML='<div class="three-hd"><button type="button" class="btn sm ghost" data-back>← Back to Myocardium</button></div><p class="fine three-msg" role="status">Loading the 3D view…</p>';
 const rest=[...document.body.children].filter(n=>!n.inert);document.body.append(el);rest.forEach(n=>n.inert=true);el.querySelector('[data-back]').focus({preventScroll:true});
 const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close()}},msg=e=>{if(e.origin===location.origin&&e.data==='form3d-close')close()};
 function close(){try{el.querySelector('iframe').contentWindow.FORM3D.stop()}catch{}el.remove();rest.forEach(n=>n.inert=false);document.removeEventListener('keydown',key,true);removeEventListener('message',msg);if(from&&from.isConnected)from.focus({preventScroll:true})}
 el.querySelector('[data-back]').onclick=close;document.addEventListener('keydown',key,true);addEventListener('message',msg);
 let ok=false;try{ok=(await Promise.all(['3d/index.html','3d/viewer.js','3d/model/body.glb',`3d/still-${IN3D[id]}.jpg`].map(u=>fetch(u)))).every(r=>r.ok)}catch{}
 if(!el.isConnected)return;
 if(!ok){el.querySelector('.three-msg').textContent='The 3D view needs signal the first time. After that it works offline.';return}
 const f=document.createElement('iframe');f.title=St.exById(id).name+' in 3D';const root=document.documentElement;f.src='3d/index.html?ex='+IN3D[id]+(root.classList.contains('focus')?'&look=wine':root.dataset.theme==='dark'?'&look=dark':'');f.onload=()=>el.querySelector('.three-msg')?.remove();el.append(f);
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-3d]');if(b)open3d(b.dataset['3d'])});

/* ---------- the loaded bar: which plates go on each side ---------- */
const PLATES={kg:{bar:20,set:[25,20,15,10,5,2.5,1.25]},lb:{bar:45,set:[45,35,25,10,5,2.5]}};
const PSIZE=[[120,20],[120,18],[104,16],[86,14],[64,11],[50,8],[40,6]]; // height, thickness by plate rank
const isBar=ex=>/-bar$/.test(ex.kind||'');
function load(kg){ // -> {side:[rank...],text}
 const P=PLATES[U.label()],n=x=>String(x);if(kg==null)return{side:[],text:'Set a weight to see the plates'};
 const total=+U.show(kg);if(total<P.bar)return{side:[],text:`Lighter than a ${P.bar} ${U.label()} bar`};
 let rest=(total-P.bar)/2;const side=[];P.set.forEach((w,i)=>{while(rest>=w-.001&&side.length<16){side.push(i);rest-=w}});
 if(!side.length)return{side,text:rest>.01?`About an empty ${P.bar} ${U.label()} bar`:`Empty ${P.bar} ${U.label()} bar`};
 return{side,text:`${rest>.01?'Closest plates: ':''}${side.map(i=>n(P.set[i])).join(' + ')} on each side`};
}
function barSVG(kg,before){
 const{side,text}=load(kg),W=390,H=128,cy=H/2,stack=side.reduce((a,i)=>a+PSIZE[i][1]+2,0),k=Math.min(1,150/(stack||1)),x0=Math.max(80,stack*k+22);
 let s=`<svg class="bar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(text)}"><rect class="slv" x="0" y="${cy-4}" width="${x0}" height="8" rx="2"/><rect class="slv" x="${W-x0}" y="${cy-4}" width="${x0}" height="8" rx="2"/><rect class="shaft" x="${x0}" y="${cy-2.5}" width="${W-2*x0}" height="5"/>`;
 for(const r of[0,1]){s+=`<rect class="shaft" x="${r?W-x0:x0-6}" y="${cy-10}" width="6" height="20" rx="1.5"/>`;let x=8;
  side.forEach((i,n)=>{const h=PSIZE[i][0],w=PSIZE[i][1]*k;const isNew=before&&before[n]!==i;
   s+=`<rect class="pl p${i} ${isNew?(r?'in-r':'in-l'):''}" x="${r?W-x0+x-2:x0-x+2-w}" y="${cy-h/2}" width="${w}" height="${h}" rx="3.5"/>`;x+=w+2*k})}
 return s+'</svg>';
}

/* ---------- charts (inline SVG, fixed viewBox) ---------- */
function lineChart(pts,{fmt=v=>v,trend=false,goal=null,unit=''}={}){
 const W=340,H=170,pl=36,pr=pts.length>1?48:14,pt=18,pb=24;if(!pts.length)return'';
 const ys=pts.map(p=>p.y).concat(goal!=null?[goal]:[]);let lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo<1){lo-=1;hi+=1}const pad=(hi-lo)*.15;lo-=pad;hi+=pad;
 const t0=pts[0].x,t1=pts[pts.length-1].x,X=t=>pts.length===1?(pl+W-pr)/2:pl+(t-t0)/(t1-t0||1)*(W-pl-pr),Y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
 let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;
 [lo+pad,hi-pad].forEach(v=>{s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end">${esc(fmt(v))}</text>`});
 if(goal!=null)s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(goal)}" y2="${Y(goal)}" class="goal"/>`;
 if(pts.length>1)s+=`<polyline class="ln" points="${pts.map(p=>X(p.x)+','+Y(p.y)).join(' ')}"/>`;
 if(trend&&pts.length>=5){const tr=pts.map((p,i)=>{const w=pts.slice(Math.max(0,i-6),i+1);return{x:p.x,y:w.reduce((a,q)=>a+q.y,0)/w.length}});s+=`<polyline class="tr" points="${tr.map(p=>X(p.x)+','+Y(p.y)).join(' ')}"/>`}
 s+=pts.map((p,i)=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${i===pts.length-1?4.5:3}" class="${i===pts.length-1?'pt last':'pt'}"><title>${esc(p.label||'')}</title></circle>`).join('');
 const L=pts[pts.length-1];s+=`<text x="${X(L.x)+(pts.length>1?9:0)}" y="${Y(L.y)+(pts.length>1?6:-10)}" text-anchor="${pts.length===1?'middle':'start'}" class="lab">${esc(fmt(L.y))}${unit}</text>`;
 const dl=t=>esc(new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'}));
 s+=`<text x="${X(t0)}" y="${H-6}" text-anchor="${pts.length===1?'middle':'start'}">${dl(t0)}</text>`;if(pts.length>1)s+=`<text x="${X(t1)}" y="${H-6}" text-anchor="end">${dl(t1)}</text>`;
 return s+'</svg>'}
function bars(items,{goal=null,max=null,fmt=v=>Math.round(v)}={}){ // items:[{label,v,hl}]
 const mx=max||Math.max(1,goal||0,...items.map(i=>i.v))*1.1;
 return`<div class="bars" style="--n:${items.length}">${goal!=null?`<span class="bgoal" style="bottom:calc(22px + ${goal/mx*100}% * .72)"></span>`:''}${items.map(i=>`<div class="bc ${i.hl?'hl':''} ${goal!=null&&i.v>=goal?'hit':''}"><span class="bv">${i.v?esc(fmt(i.v)):''}</span><i style="height:${Math.max(2,i.v/mx*72)}%"></i><span class="bl">${esc(i.label)}</span></div>`).join('')}</div>`}
// how much is left today; the bar fills with what has been eaten
const leftNum=(v,goal,unit,name,cls,short)=>{const l=Math.round(goal-v),over=l<0;return`<div class="left ${cls}"><strong>${Math.abs(l).toLocaleString()}${unit?`<small>${unit}</small>`:''}</strong><p>${name} ${over?'over':'left'}${short?'':`${over?'':' of'} ${Math.round(goal).toLocaleString()}`}</p><div class="track" aria-hidden="true"><i style="width:${Math.min(100,goal?v/goal*100:0)}%"></i></div></div>`};

/* ---------- week model ---------- */
function weekModel(){
 const a=St.weekStart(),days=[];const done=St.weekSessions(0);
 // letters for planned days follow rotation from next workout, in date order
 const order=S.program.days.map(d=>d.id);let ni=order.indexOf(St.nextDay().id);
 for(let i=0;i<7;i++){const d=new Date(a);d.setDate(a.getDate()+i);const k=St.ymd(d);const s=done.filter(x=>x.date===k);
  const today=k===St.ymd(),past=d<St.pd(St.ymd());let letter=null,state='';
  if(s.length){letter=s.map(x=>x.day).join('');state='done'}
  else if(S.active&&S.active.date===k){letter=S.active.day;state='live'}
  else if(S.plan[k]&&!past){letter=order[ni%order.length];ni++;state='plan'}
  days.push({k,d,today,past,letter,state,l:d.toLocaleDateString(undefined,{weekday:'narrow'})})}
 return{days,count:done.length,target:S.settings.weeklyTarget};
}
const weekStrip=(interactive)=>{const w=weekModel();return`<div class="week" role="list">${w.days.map(x=>`<${interactive?'button type="button" data-a="plan" data-k="'+x.k+'"':'div'} role="listitem" class="wd ${x.state} ${x.today?'today':''}" aria-label="${esc(x.d.toLocaleDateString(undefined,{weekday:'long'}))}${x.state==='done'?', trained':x.state==='plan'?', planned':''}"><span class="wl">${x.l}</span><span class="wx">${x.letter?esc(x.letter):x.past?'·':'+'}</span></${interactive?'button':'div'}>`).join('')}</div>`};

/* ---------- TODAY ---------- */
const planOf=d=>d.slots.map((id,ix)=>St.exById((S.program.subs||{})[d.id+':'+ix]||id));
const nextW=id=>{const p=S.prog[id];if(p&&p.ww!=null)return p.ww;const l=St.lastPerf(id),w=l?St.workSets(l.it):[];return w.length?w[w.length-1].w:null};
const wkHead=(letter,title,sub,cls='')=>`<div class="wk ${cls}"><span class="wk-L" aria-hidden="true">${esc(letter)}</span><div class="sp"><h1>${esc(title)}</h1><p>${sub}</p></div></div>`;
const stats=s=>`<dl class="stats"><div><dt>Working sets</dt><dd>${St.sessionSets(s)}</dd></div><div><dt>Time</dt><dd>${dur(St.sessionDuration(s))}</dd></div><div><dt>Volume</dt><dd>${Math.round(+U.show(St.sessionVolume(s))||0).toLocaleString()}<small>${U.label()}</small></dd></div></dl>`;
let moreEx=false;
function vToday(){
 const today=St.ymd(),nd=St.nextDay(),act=S.active,doneToday=S.sessions.filter(s=>s.date===today),tt=St.dayTotals(today),tg=St.targetsFor(today),w=weekModel();
 const planned=S.plan[today],anyPlan=w.days.some(d=>d.state==='plan');
 let main;
 if(act){const work=act.items.filter(it=>!it.skipped).flatMap(it=>it.sets.filter(s=>s.kind==='work')),dn=work.filter(s=>s.done).length;const c=curSet(),ex=St.exById(c.it.ex);
  main=wkHead(act.day,act.title||'Workout',`${act.pausedAt?'Paused':'In progress'}, ${dn} of ${work.length} sets, <span data-live="elapsed">${mmss(St.sessionDuration(act)/1000)}</span>`)
   +(isBar(ex)&&c.j>=0?barBlock(c.it.sets[c.j].w,ex):'')+`<p class="lede">You're on <b>${esc(ex.name)}</b>.</p><button type="button" class="btn big hot wide" data-a="go-train">Resume workout</button>`}
 else if(doneToday.length){const s=doneToday[0];
  main=wkHead(s.day,'Done for today',esc(s.title||'Workout '+s.day),'done')+stats(s)+`<p class="lede">Next time: <b>${esc(nd.id)}, ${esc(nd.title)}</b></p>`}
 else{const exs=planOf(nd);const est=Math.round(exs.reduce((a,e)=>a+e.sets*((+e.rest||60)+45),0)/300)*5;const rest=anyPlan&&!planned;
  const lead=exs.find(e=>isBar(e)&&nextW(e.id)!=null)||exs.find(isBar);const show=moreEx?exs:exs.slice(0,4);
  main=wkHead(nd.id,nd.title,`${exs.length} exercises, about ${est} min`)+(lead?barBlock(nextW(lead.id),lead):'')
   +`<ul class="plan">${show.map(e=>{const kg=nextW(e.id);return`<li><b>${esc(e.name)}</b><span>${e.sets} × ${e.lo}–${e.hi}</span>${kg!=null?`<em>${U.show(kg)} ${U.label()}</em>`:''}</li>`}).join('')}</ul>${exs.length>4?`<button type="button" class="link quiet" data-a="more-ex" aria-expanded="${moreEx}">${moreEx?'Show fewer':`${exs.length-4} more`}</button>`:''}
   <button type="button" class="btn big hot wide" data-a="start" data-d="${esc(nd.id)}">Start workout ${esc(nd.id)}</button>${rest?`<p class="fine">No workout planned today. ${esc(nd.id)} stays next until you train.</p>`:''}`}
 const last=S.sessions[0];
 const prog=(()=>{const out=[];for(const s of S.sessions.slice(0,6))for(const it of s.items){if(out.find(o=>o.ex===it.ex))continue;const h=St.history(it.ex);if(h.length<2)continue;const a=St.bestOf(h[h.length-1].it),b=St.bestOf(h[0].it);if(a&&b&&b.w!=null&&a.w!=null)out.push({ex:it.ex,from:a.w,to:b.w})}return out.slice(0,3)})();
 return`<header class="hd"><p class="meta">${esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))}</p><button type="button" class="icon-btn" data-a="settings" aria-label="Settings">${GEAR}</button></header>
 ${S.migrated&&!S.migratedSeen?`<div class="note">Your earlier logs came across: ${S.migrated.sessions} workouts and ${S.migrated.entries} food entries. <button type="button" class="link" data-a="mig-ok">OK</button></div>`:''}
 ${St.backupDue()?`<div class="note"><p>${S.settings.lastBackup?'It has been over a month since your last backup.':'Your logs are only on this phone. Save a copy somewhere safe.'}</p><div class="note-a"><button type="button" class="link" data-a="backup">Back up now</button><button type="button" class="link quiet" data-a="backup-later">Later</button></div></div>`:''}
 <button type="button" class="lefts mini" data-a="go-food" aria-label="Open food diary">${leftNum(tt.p,tg.p,'g','protein','prot',1)}${leftNum(tt.kcal,tg.kcal,'','kcal','kcal',1)}</button>
 <div class="cols"><section>${main}</section>
 <div><section class="row-s"><p><b>${w.count} of ${w.target}</b> this week</p><div class="dots" role="list">${w.days.map(x=>`<i role="listitem" class="${x.state} ${x.today?'today':''}" aria-label="${esc(x.d.toLocaleDateString(undefined,{weekday:'long'}))}${x.state==='done'?', trained':x.state==='plan'?', planned':''}">${esc(x.letter?x.letter[0]:'')}</i>`).join('')}</div></section>
 ${todaySupps(today,anyPlan&&!planned)}
 <section class="fuel"><div class="row2 flush"><button type="button" class="btn" data-a="go-food">Add food</button><button type="button" class="btn ghost" data-a="weigh">Log weight</button></div></section>
 ${last&&!doneToday.length||prog.length?`<section class="panel"><div class="ph"><h2>Lately</h2><button type="button" class="link" data-a="go-progress">Progress</button></div>
  ${last&&!doneToday.length?`<div class="li"><div class="sp"><b>${esc(last.day)}, ${esc(last.title||'Workout')}</b><p class="fine">${fmtDate(last.date)}, ${St.sessionSets(last)} sets, ${dur(St.sessionDuration(last))}</p></div></div>`:''}
  ${prog.map(p=>{const ex=St.exById(p.ex);const d=p.to-p.from;return`<div class="li"><div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(p.from)} to ${U.show(p.to)} ${U.label()}</p></div><span class="delta ${d>0?'up':''}">${d>0?'+':d<0?'−':''}${U.show(Math.abs(d))}</span></div>`}).join('')}</section>`:''}
 ${!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone&&!localStorage.getItem('form-install-hide')?`<section class="panel"><div class="ph"><h2>Put Myocardium on your Home Screen</h2><button type="button" class="link" data-a="install-hide">Hide</button></div><p class="fine">In Safari, tap Share, then “Add to Home Screen”. It then opens full screen and works offline.</p></section>`:''}</div></div>`;
}
const barBlock=(kg,ex)=>`<div class="barb">${barSVG(kg)}<p>${kg==null?`${esc(ex.name)}: no weight logged yet`:`${esc(ex.name)}: ${esc(load(kg).text)}`}</p></div>`;

/* ---------- SUPPLEMENTS ---------- */
const n0=n=>r1(n).toLocaleString();
const doseText=x=>`${n0(x.dose)} ${x.unit==='g'?'g':x.dose===1?x.unit:x.unit+'s'}`;
const leftUnit=(x,n)=>x.unit==='g'?(n===1?'dose':'doses'):n===1?x.unit:x.unit+'s';
const tickBtn=(x,date)=>{const on=St.tookOn(x,date)>0;return`<button type="button" class="tick ${on?'on':''}" data-a="supp-tick" data-id="${esc(x.id)}" aria-pressed="${on}" aria-label="${esc(x.name)} taken today">${on?CHECK:''}</button>`};
function runsOut(x){const n=St.suppLeft(x);if(n==null)return null;const pace=St.suppPace(x),wk=pace?n/pace:null;
 const d=wk==null?0:Math.round(wk*7);return{n,low:n===0||wk!=null&&wk<2.01,when:wk==null||n===0?'':d<14?`about ${d||1} day${d>1?'s':''}`:wk<10?`about ${Math.round(wk)} weeks`:`about ${Math.round(wk/4.35)} months`}}
const leftText=x=>{const o=runsOut(x);if(!o)return'';if(!o.n)return'<span class="low">None left</span>';return o.low?`<span class="low">${n0(o.n)} ${leftUnit(x,o.n)} left, running low</span>`:`<b>${n0(o.n)} ${leftUnit(x,o.n)} left</b>${o.when?', '+o.when:''}`};
function tub(x){const n=St.suppLeft(x),f=n==null?0:Math.max(0,Math.min(1,n/(x.stock.full||1))),h=54*f;
 return`<svg class="tub" viewBox="0 0 58 74" aria-hidden="true"><rect x="8" y="2" width="42" height="10" rx="3" class="lid"/><rect x="3" y="14" width="52" height="58" rx="8" class="jar"/><clipPath id="tb-${esc(x.id)}"><rect x="5" y="16" width="48" height="54" rx="6"/></clipPath><rect x="5" y="${70-h}" width="48" height="${h}" style="fill:var(--${esc(x.color||'stone')})" clip-path="url(#tb-${esc(x.id)})"/></svg>`}
function todaySupps(today,rest){const due=S.supps.filter(x=>x.when==='daily'||x.when==='train'&&(!rest||St.tookOn(x,today)));const low=S.supps.filter(x=>x.when==='food'&&(runsOut(x)||{}).low);
 if(!due.length&&!low.length)return'';
 return`<section class="panel"><div class="ph"><h2>Supplements</h2><button type="button" class="link" data-a="go-supps">See all</button></div>${due.map(x=>{const o=runsOut(x);return`<div class="tk"><div class="sp"><b>${esc(x.name)}</b><p class="fine">${doseText(x)}${o&&o.low?`, ${leftText(x)}`:''}</p></div>${tickBtn(x,today)}</div>`}).join('')}${low.map(x=>`<div class="tk"><div class="sp"><b>${esc(x.name)}</b><p class="fine">${leftText(x)}</p></div></div>`).join('')}</section>`}
function vSupps(){
 const today=St.ymd();
 const strip=x=>{const log=S.suppLog.filter(l=>l.s===x.id).map(l=>l.date).sort();if(x.when!=='daily'||!log.length)return'';let yes=0,of=0;const cells=[];
  for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=St.ymd(d),on=log.includes(k),pre=k<log[0];if(!pre&&(i||on)){of++;if(on)yes++}cells.push(`<i class="${on?'y':pre||!i?'n':''}"></i>`)}
  return`<div class="d14" role="img" aria-label="Taken ${yes} of the last ${of} days">${cells.join('')}</div>|Taken ${yes} of the last ${of} day${of===1?'':'s'}. `};
 return`<div class="cols"><section>${S.supps.map(x=>{const t=St.tookOn(x,today),left=leftText(x),food=x.when==='food';
  const plan=food?'':`${doseText(x)} ${x.when==='daily'?'every day':'on training days'}${x.caf?`, ${n0(x.caf)}\u00a0mg caffeine`:''}. `;
  return`<div class="sup">${tub(x)}<div><h2>${esc(x.name)}</h2><p class="fine">${plan}${left}</p></div>${food?`<div class="auto"><b>${n0(t)}</b>${leftUnit(x,t)} today</div>`:tickBtn(x,today)}
  ${(strip(x)||'|').split('|')[0]}<p class="fine wide">${(strip(x)||'|').split('|')[1]}${food?'Counted from your food diary, so you never log it twice. ':''}<button type="button" class="link" data-a="supp-edit" data-id="${esc(x.id)}" aria-label="Edit ${esc(x.name)}">${left?'Edit':'Add what you have'}</button></p></div>`}).join('')||'<p class="lede">No supplements yet.</p>'}</section>
 <section><div class="row2"><button type="button" class="btn" data-a="supp-new">Add supplement</button><button type="button" class="btn ghost" data-a="buy-new">Add purchase</button></div>
 <button type="button" class="btn ghost wide" data-a="ask" data-k="supps">Ask AI what to buy</button>
 <p class="fine pad">Creatine builds up over weeks, so taking it daily matters more than the time of day. Doses here are yours to set. Follow the label.</p></section></div>`}
function suppSheet(x){
 const isNew=!x,food=x&&x.when==='food';x=x||{id:St.uid('s'),name:'',when:'daily',unit:'g',dose:'',color:['lavender','ochre','blue','stone'][S.supps.length%4],stock:null};const left=St.suppLeft(x);let when=x.when,unit=x.unit;
 const seg=(k,opts,v)=>`<div class="seg small" role="radiogroup">${opts.map(([a,l])=>`<button type="button" role="radio" aria-checked="${v===a}" data-${k}="${a}">${l}</button>`).join('')}</div>`;
 sheet(isNew?'Add supplement':esc(x.name),`${food?'<p class="fine">Scoops come off when you log whey in your food diary.</p>':`<label class="lbl" for="sn">Name</label><input id="sn" maxlength="40" value="${esc(x.name)}" ${isNew?'autofocus':''}>
  <p class="lbl">When</p>${seg('when',[['daily','Every day'],['train','Training days']],when)}
  <div class="grid2"><div><label class="lbl" for="sd">Dose</label><input id="sd" inputmode="decimal" value="${x.dose}"></div><div><p class="lbl">Unit</p>${seg('unit',[['g','g'],['scoop','scoop'],['pill','pill']],unit)}</div></div>
  <label class="lbl" for="sc">Caffeine per dose in mg (optional, from the label)</label><input id="sc" inputmode="numeric" value="${x.caf||''}">`}
  <label class="lbl" for="sl">${food?'Scoops':'Doses'} left now</label><input id="sl" inputmode="numeric" value="${left==null?'':r1(left)}" placeholder="Leave empty to skip">
  <p class="fine">${food?'':'One dose is what you take at a time. '}New tubs are added for you when you log a purchase.</p>
  <div class="row2">${isNew||food?'':'<button type="button" class="btn ghost danger-t" data-del>Remove</button>'}<button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   for(const k of ['when','unit'])if(b.dataset[k]){if(k==='when')when=b.dataset[k];else unit=b.dataset[k];sh.querySelectorAll(`[data-${k}]`).forEach(y=>y.setAttribute('aria-checked',y===b))}
   if('ok' in b.dataset){const lv=sh.querySelector('#sl').value.trim(),l=St.num(lv);if(lv&&(l==null||l<0||l>5000)){toast('Check how much is left');return}
    if(!food){const name=sh.querySelector('#sn').value.trim(),d=St.num(sh.querySelector('#sd').value),c=St.num(sh.querySelector('#sc').value);if(!name){toast('Give it a name');return sh.querySelector('#sn').focus()}if(!(d>0)){toast('Enter a dose above zero');return sh.querySelector('#sd').focus()}
     Object.assign(x,{name,dose:d,unit,when,caf:c>0?c:undefined})}
    if(!lv)x.stock=null;else if(left==null||Math.abs(l-r1(left))>.01){const full=x.stock&&x.stock.full;St.setStock(x,l);if(full>l)x.stock.full=full}
    if(isNew)S.supps.push(x);await St.saveSupps();closeSheet();render();toast('Saved')}
   if('del' in b.dataset){if(!await confirmSheet('Remove this supplement?','Its ticks are removed too. Purchases stay.','Remove',true))return;S.supps=S.supps.filter(y=>y.id!==x.id);S.suppLog=S.suppLog.filter(l=>l.s!==x.id);await St.saveSupps();await St.kv('suppLog',S.suppLog);render();toast('Removed')}})})}

/* ---------- SPENDING ---------- */
const money=v=>{const c=Math.round(v*100)/100,s=Math.abs(c).toLocaleString(undefined,Number.isInteger(c)?{}:{minimumFractionDigits:2,maximumFractionDigits:2}),k=S.settings.currency||'$';return`${c<0?'−':''}${k}${k.length>1?'\u00a0':''}${s}`};
const money2=v=>{const k=S.settings.currency||'$';return`${k}${k.length>1?'\u00a0':''}${v.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}`};
const buyName=b=>b.cat==='other'&&b.name?b.name:St.buyKind(b.cat).name;
const buyAmt=b=>{const k=St.buyKind(b.cat);return!b.amt?'':k.amt==='mass'?`, ${n0(b.amt)} ${b.unit||'kg'}`:k.amt==='g'?`, ${n0(b.amt)} g`:`, ${n0(b.amt)}${k.id==='eggs'?'':' '+k.unit}`};
function vSpend(){
 const now=St.ymd().slice(0,7),list=St.monthBuys(spendMonth),sum=list.reduce((a,b)=>a+b.paid,0),bud=S.settings.budget,d=St.pd(spendMonth+'-01');
 const groups=[];for(const b of list){const k=St.buyKind(b.cat);let g=groups.find(x=>x.n===k.group);if(!g)groups.push(g={n:k.group,c:k.color,v:0});g.v+=b.paid}groups.sort((a,b)=>b.v-a.v);
 const pr=St.proteinPrices(),max=Math.max(...pr.map(x=>x.per30));
 const name=d.toLocaleDateString(undefined,d.getFullYear()===new Date().getFullYear()?{month:'long'}:{month:'long',year:'numeric'});
 return`<div class="cols"><section><div class="mnav"><button type="button" class="icon-btn bare" data-a="mon" data-n="-1" aria-label="Previous month">‹</button><h2>${esc(name)}</h2><button type="button" class="icon-btn bare" data-a="mon" data-n="1" aria-label="Next month" ${spendMonth>=now?'disabled':''}>›</button></div>
 <div class="spent"><strong>${money(sum)}</strong><div>${bud?`<b class="${sum>bud?'low':''}">${sum>bud?`${money(sum-bud)} over`:`${money(bud-sum)} left`}</b><span class="fine">of your ${money(bud)} budget</span>`:''}<button type="button" class="link" data-a="budget">${bud?'Change':'Set a budget'}</button></div></div>
 ${sum>0?`<div class="stack" aria-hidden="true">${groups.filter(g=>g.v>0).map(g=>`<i style="flex:${g.v};background:var(--${g.c})"></i>`).join('')}</div><div class="key">${groups.map(g=>`<span style="--c:var(--${g.c})">${g.n} <b>${money(g.v)}</b></span>`).join('')}</div>`:''}
 <button type="button" class="btn hot wide add-buy" data-a="buy-new">Add purchase</button></section>
 <div>${pr.length?`<section class="panel"><div class="ph"><h2>${pr.length>1?'Cheapest protein':'Protein cost'}</h2><span class="fine">per 30 g, last 90 days</span></div>${pr.map(x=>{const k=St.buyKind(x.cat);return`<div class="val"><span>${k.name}</span><span><i style="width:${x.per30/max*100}%;background:var(--${k.color})"></i></span><em>${money2(x.per30)}</em></div>`}).join('')}</section>`:''}
 <section class="panel"><div class="ph"><h2>Purchases</h2></div>${list.map(b=>`<button type="button" class="li btnrow" data-a="buy-edit" data-id="${esc(b.id)}"><div class="sp"><b>${esc(buyName(b))}${buyAmt(b)}</b><p class="fine">${fmtDate(b.date)}</p></div><b>${money(b.paid)}</b></button>`).join('')||`<p class="fine">${S.buys.length?'Nothing logged this month.':'Add what you spend on protein and supplements. You will see the monthly total and which protein costs you least.'}</p>`}</section></div></div>`}
function buySheet(b){
 const isNew=!b,cur=S.settings.currency||'$';let cat=b?b.cat:'whey',mu=(b&&b.unit)||S.settings.massUnit||U.label(),x=b||{};
 const drew=()=>{const k=St.buyKind(cat);return k.amt?`<div><label class="lbl" for="ba">${k.amt==='mass'?'Amount':k.amt==='g'?'Amount (g)':`How many ${k.unit}`}</label><div class="amt"><input id="ba" inputmode="decimal" value="${x.amt||''}">${k.amt==='mass'?`<div class="seg small" role="radiogroup" aria-label="Unit">${['kg','lb'].map(u=>`<button type="button" role="radio" aria-checked="${mu===u}" data-mu="${u}">${u}</button>`).join('')}</div>`:''}</div></div>`:`<div><label class="lbl" for="bp">Protein in it, g (optional)</label><input id="bp" inputmode="decimal" value="${x.p||''}"></div>`};
 sheet(isNew?'Add purchase':'Edit purchase',`<p class="lbl">What did you buy?</p><div class="chips" role="radiogroup" aria-label="What did you buy?">${D.BUYS.map(k=>`<button type="button" class="chip" role="radio" aria-checked="${k.id===cat}" data-cat="${k.id}">${k.name}</button>`).join('')}</div>
  <div id="bo"></div><div class="grid2"><div><label class="lbl" for="bv">Paid (${esc(cur)})</label><input id="bv" inputmode="decimal" value="${x.paid??''}"></div><div id="bm">${drew()}</div></div>
  <label class="lbl" for="bd">Date</label><input id="bd" type="date" value="${x.date||St.ymd()}" max="${St.ymd()}"><div id="bf"></div>
  <div class="row2">${isNew?'':'<button type="button" class="btn ghost danger-t" data-del>Delete</button>'}<button type="button" class="btn pri" data-ok>Save purchase</button></div>`,sh=>{
  const q=s=>sh.querySelector(s),val=s=>q(s)?St.num(q(s).value):null;let fill=isNew||!!x.refill;
  const facts=()=>{const f=St.buyFacts(cat,val('#ba'),mu);if(cat==='other'){const p=val('#bp');if(p>0)f.p=p}return f};
  const info=()=>{const f=facts(),paid=val('#bv'),k=St.buyKind(cat),s=k.supp&&St.suppById(k.supp),out=[];if(f.doses)out.push(`<b>${n0(f.doses)}</b> ${s?leftUnit(s,f.doses):'doses'}`);if(f.p>0)out.push(paid>0?`<b>${money2(paid/f.p*30)}</b> per 30 g protein`:`<b>${n0(Math.round(f.p))}</b> g protein`);else if(f.doses&&paid>0)out.push(`<b>${money2(paid/f.doses)}</b> each`);
   q('#bf').innerHTML=(out.length?`<p class="facts">${out.join(', ')}</p>`:'')+(f.doses&&s?`<label class="toggle"><input type="checkbox" id="br" ${fill?'checked':''}> Add to your ${esc(s.name.toLowerCase())} tub</label>`:'')+(k.food&&k.amt==='mass'&&k.id!=='whey'?`<p class="fine">Protein is worked out from ${esc((St.foodById(k.food)||{name:'raw weight'}).name.toLowerCase())}. Edit it in the food library.</p>`:'')};
  const other=()=>{q('#bo').innerHTML=cat==='other'?`<label class="lbl" for="bn">Name</label><input id="bn" maxlength="40" value="${esc(x.name||'')}" placeholder="e.g. Greek yogurt">`:''};
  other();info();
  sh.addEventListener('input',e=>{if(e.target.id==='br')fill=e.target.checked;else if(/^b[vap]$/.test(e.target.id))info()});
  sh.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
   if(t.dataset.cat){cat=t.dataset.cat;x=Object.assign({},x,{amt:'',p:''});sh.querySelectorAll('[data-cat]').forEach(y=>y.setAttribute('aria-checked',y===t));q('#bm').innerHTML=drew();other();info()}
   if(t.dataset.mu){mu=t.dataset.mu;sh.querySelectorAll('[data-mu]').forEach(y=>y.setAttribute('aria-checked',y===t));info()}
   if('ok' in t.dataset){const paid=val('#bv'),amt=val('#ba'),k=St.buyKind(cat),date=q('#bd').value||St.ymd();if(paid==null||paid<0||paid>1e7){toast('Enter what you paid');return q('#bv').focus()}
    if(q('#ba')&&q('#ba').value.trim()&&!(amt>0)){toast('Enter an amount above zero');return q('#ba').focus()}
    const f=facts();t.disabled=true;
    await St.saveBuy({id:b&&b.id,cat,paid,amt:amt||undefined,unit:k.amt==='mass'?mu:undefined,p:f.p?r1(f.p):undefined,name:cat==='other'?(q('#bn').value.trim()||undefined):undefined,date,refill:fill&&f.doses?f.doses:undefined,t:(b&&b.t)||Date.now()});
    if(k.amt==='mass'&&S.settings.massUnit!==mu){S.settings.massUnit=mu;await St.kv('settings',S.settings)}
    foodTab='spend';spendMonth=date.slice(0,7);closeSheet();render();toast(isNew?'Purchase added':'Saved')}
   if('del' in t.dataset){if(!await confirmSheet('Delete this purchase?',b.refill?'Its scoops or doses come off your tub too.':'It comes off your monthly total.','Delete',true))return;await St.delBuy(b.id);render();toast('Purchase deleted')}})})}
function budgetSheet(){sheet('Monthly budget',`<div class="grid2"><div><label class="lbl" for="bg">Budget (empty for none)</label><input id="bg" inputmode="decimal" value="${S.settings.budget||''}" autofocus></div><div><label class="lbl" for="bc">Currency symbol</label><input id="bc" maxlength="4" value="${esc(S.settings.currency||'$')}"></div></div><div class="row2"><button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{
 sh.querySelector('[data-ok]').onclick=async()=>{const t=sh.querySelector('#bg').value.trim(),v=St.num(t);if(t&&!(v>0)){toast('Enter a budget above zero, or leave it empty');return}S.settings.budget=t?v:null;S.settings.currency=sh.querySelector('#bc').value.trim()||'$';await St.kv('settings',S.settings);closeSheet();render();toast('Saved')}})}

/* ---------- TRAIN ---------- */
function vTrain(){
 if(summaryId)return vSummary();
 if(S.active)return vActive();
 const seg=`<div class="seg" role="tablist">${[['plan','Plan'],['history','History']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${trainTab===k}" data-a="ttab" data-k="${k}">${l}</button>`).join('')}</div>`;
 let h=`<h1 class="title">Train</h1>${seg}`;
 if(trainTab==='history'){
  if(!S.sessions.length)return h+`<section class="empty"><div class="big-num">0</div><p>No workouts yet. Your first finished session shows up here.</p></section>`;
  return h+`<section class="panel flat">${S.sessions.map(s=>`<button type="button" class="li btnrow" data-a="session" data-id="${esc(s.id)}"><span class="letter-b">${esc(s.day)}</span><div class="sp"><b>${esc(s.title||'Workout '+s.day)}</b><p class="fine">${fmtDate(s.date)} · ${St.sessionSets(s)} sets · ${dur(St.sessionDuration(s))}${s.migrated?' · imported':''}</p></div><span class="chev">›</span></button>`).join('')}</section>`}
 const nd=St.nextDay();
 h+=`<section class="panel first"><div class="ph"><h2>Plan your week</h2><span class="num-l">${weekModel().count}<small>/${S.settings.weeklyTarget}</small></span></div>${weekStrip(true)}<p class="fine">Tap days you expect to train. Workouts run A, B, C in order, so none gets skipped.</p><button type="button" class="btn ask" data-a="ask" data-k="train">Ask AI about my plan</button></section>`;
 h+='<div class="cols3">'+S.program.days.map((d,di)=>{const exs=d.slots.map((id,ix)=>({ex:St.exById((S.program.subs||{})[d.id+':'+ix]||id),ix,sub:!!(S.program.subs||{})[d.id+':'+ix],orig:id}));
  return`<section class="wk-card ${d.id===nd.id?'next':''}"><div class="wk-hd"><span class="wk-l" aria-hidden="true">${esc(d.id)}</span><div class="sp"><h2>${esc(d.title)}</h2>${d.id===nd.id?'<p class="fine">Next up</p>':''}</div></div>
  <ol class="exlist">${exs.map(({ex,ix,sub,orig})=>`<li><button type="button" class="exrow" data-a="exsheet" data-ex="${esc(ex.id)}" data-day="${esc(d.id)}" data-ix="${ix}">${icon(ex,'sm')}<span class="sp"><b>${esc(ex.name)}</b><span class="fine">${ex.sets} × ${ex.lo}–${ex.hi} · rest ${mmss(ex.rest)}${sub?' · swapped for '+esc(St.exById(orig).name):''}</span></span><span class="chev">›</span></button></li>`).join('')}</ol>
  <button type="button" class="btn ${d.id===nd.id?'hot':''} wide" data-a="start" data-d="${esc(d.id)}">Start ${esc(d.id)}</button></section>`}).join('')+'</div>';
 return h;
}
/* ---------- active workout: one set at a time ---------- */
const workOf=it=>it.sets.filter(s=>s.kind==='work'),isOpen=it=>!it.skipped&&workOf(it).some(s=>!s.done);
// where the person is: item index i, set index j (-1 when the exercise is finished)
function curSet(){const a=S.active,L=a.items;let i=L.findIndex(x=>x.id===a.cur);if(i<0)i=Math.max(0,L.findIndex(isOpen));const it=L[i];
 let j=it.sets.findIndex(s=>s.id===a.sel);if(j<0)j=isOpen(it)?it.sets.findIndex(s=>!s.done):-1;return{a,it,i,j}}
function nextOpen(i){const L=S.active.items;for(let n=1;n<L.length;n++){const k=(i+n)%L.length;if(isOpen(L[k]))return k}return -1}
function prevSets(it){const lp=St.lastPerf(it.ex,S.active.id);return lp?workOf(lp.it):[]}
const setName=(it,j)=>it.sets[j].kind==='warm'?'Warm-up':`Set ${it.sets.slice(0,j+1).filter(s=>s.kind==='work').length}`;
const repUnit=ex=>/seconds/i.test(ex.name)?'sec':'reps';
function stepFor(ex){if(U.label()==='lb')return /iso|bodyweight/.test(ex.kind)?2.5:5;return isBar(ex)?2.5:(St.incFor(ex)||1)}
function fillSet(it,j,ex){const s=it.sets[j];if(s.seen)return;s.seen=1; // start from last time, so an unchanged set is one tap
 const pv=s.kind==='work'?prevSets(it)[it.sets.slice(0,j).filter(x=>x.kind==='work').length]:null;
 if(s.w==null&&pv)s.w=pv.w;if(s.r==null)s.r=pv?pv.r:s.kind==='warm'?ex.hi:ex.lo}
const numW=v=>`style="--n:${Math.max(1,String(v).replace('.','').length+(String(v).includes('.')?.5:0))}"`;
function vActive(){
 const{a,it,i,j}=curSet(),ex=St.exById(it.ex),L=a.items,s=it.sets[j],nx=nextOpen(i),allDone=!L.some(isOpen);
 if(s)fillSet(it,j,ex);
 const lw=prevSets(it),bar=isBar(ex);let wi=0;
 const lp=St.lastPerf(it.ex,a.id),ev=lp&&!it.nb&&!workOf(it).some(x=>x.done)?St.evaluate(lp.it,ex):null;
 const ready=ev&&ev.state==='ready'&&ev.to!==ev.w&&!workOf(it).every(x=>x.w===ev.to);
 const top=`<div class="ft"><button type="button" class="icon-btn bare" data-a="leave" aria-label="Back to Today, workout keeps running">‹</button><button type="button" class="tm-e" data-a="${a.pausedAt?'resume':'pause'}" aria-label="${a.pausedAt?'Resume':'Pause'} workout"><span data-live="elapsed">${mmss(St.sessionDuration(a)/1000)}</span></button><span class="segs" aria-hidden="true">${L.map((x,n)=>`<i class="${x.skipped?'sk':isOpen(x)?'':'f'} ${n===i?'c':''}"></i>`).join('')}</span><button type="button" class="fin" data-a="finish">Finish</button></div>`;
 const sub=it.skipped?'Skipped today.':j<0?'All sets done.':`${setName(it,j)}${s.kind==='work'?` of ${workOf(it).length}. Aim for ${ex.lo} to ${ex.hi}${repUnit(ex)==='sec'?' seconds':' reps'}`:', easy reps'}.${(S.prog[it.ex]||{}).back!=null?` Lighter week, back to ${U.show(S.prog[it.ex].back)} ${U.label()} next time.`:''}`;
 const big=(f,label,val,unit)=>`<div class="stp"><button type="button" data-a="step" data-f="${f}" data-n="-1" aria-label="Less ${label}">−</button><label ${numW(val===''?'0':val)}><input class="big" type="text" inputmode="${f==='w'?'decimal':'numeric'}" enterkeyhint="done" autocomplete="off" data-f="${f}" data-i="${i}" data-j="${j}" value="${esc(val)}" placeholder="0" aria-label="${label}"><small>${unit}</small></label><button type="button" data-a="step" data-f="${f}" data-n="1" aria-label="More ${label}">+</button></div>`;
 const body=it.skipped?`<p class="lede"><button type="button" class="btn" data-a="unskip" data-i="${i}">Do it after all</button></p>`:`
  ${ready?`<div class="pn"><p>Every set hit ${ex.hi} last time. Try ${U.show(ev.to)} ${U.label()}?</p><div class="pn-a"><button type="button" class="btn sm" data-a="bump" data-to="${ev.to}">Use ${U.show(ev.to)}</button><button type="button" class="btn sm ghost" data-a="nobump">Not today</button></div></div>`:''}
  ${s?`${bar?`<div class="barb" id="barb">${barSVG(s.w)}<p>${esc(load(s.w).text)}</p></div>`:''}
  <div class="stps">${big('w','weight',U.show(s.w),U.label()+(ex.kind==='bodyweight'?' added':''))}${big('r',repUnit(ex)==='sec'?'seconds':'reps',s.r??'',repUnit(ex))}</div>`:''}
  <div class="sets">${it.sets.map((x,n)=>{const wk=x.kind==='work',pv=wk?lw[wi++]:null;return`<button type="button" data-a="pickset" data-j="${n}" class="${x.done?'ok':''} ${n===j?'now':''}" ${n===j?'aria-current="step"':''}><span>${setName(it,n)}${x.done?' ✓':''}</span><b>${x.done?`${U.show(x.w)||'0'} × ${x.r}`:n===j?'now':'–'}</b><small>${pv?`last ${U.show(pv.w)||'0'} × ${pv.r}`:wk?(lp?'':'first time'):''}</small></button>`}).join('')}</div>`;
 const pri=a.pausedAt?`<button type="button" class="btn big hot wide" data-a="resume">Resume workout</button>`
  :s&&!it.skipped?(s.done?`<div class="two"><button type="button" class="btn big hot" data-a="saveset">Save ${setName(it,j).toLowerCase()}</button><button type="button" class="btn big ghost" data-a="undoset">Undo</button></div>`:`<button type="button" class="btn big hot wide" data-a="log">Log set${s.kind==='work'&&ex.rest?`, rest ${mmss(ex.rest)}`:''}</button>`)
  :allDone?`<button type="button" class="btn big hot wide" data-a="finish">Finish workout</button>`:`<button type="button" class="btn big hot wide" data-a="goex" data-i="${nx}">Next exercise</button>`;
 return`<div class="now">${top}<div class="exh"><div class="sp"><h1>${esc(ex.name)}</h1><p>${sub}${it.ex!==it.orig?` Swapped for ${esc(St.exById(it.orig).name)}.`:''}</p></div><button type="button" class="icon-btn bare" data-a="exmenu" data-i="${i}" aria-label="Options for ${esc(ex.name)}">${DOTS}</button></div>
 ${body}<div class="dock">${pri}<div class="nx">${nx>=0?`<button type="button" data-a="goex" data-i="${nx}">Next: ${esc(St.exById(L[nx].ex).name)}</button>`:'<span></span>'}<button type="button" data-a="allex"><b>All exercises</b></button></div></div></div>
 <aside class="side" aria-label="Exercises"><h2>${esc(a.title||'Workout')}</h2>${L.map((x,n)=>{const e=St.exById(x.ex),w=workOf(x);return`<button type="button" class="exrow" data-a="goex" data-i="${n}" ${n===i?'aria-current="true"':''}>${icon(e,'sm')}<span class="sp"><b>${esc(e.name)}</b><span class="fine">${x.skipped?'Skipped':`${w.filter(z=>z.done).length} of ${w.length} sets`}</span></span></button>`}).join('')}</aside>`;
}
function allSheet(){const a=S.active,c=curSet();
 sheet('All exercises',`<div>${a.items.map((it,n)=>{const ex=St.exById(it.ex),w=workOf(it),d=w.filter(s=>s.done).length;return`<button type="button" class="exrow" data-go="${n}" ${n===c.i?'aria-current="true"':''}>${icon(ex,'sm')}<span class="sp"><b>${esc(ex.name)}</b><span class="fine">${it.skipped?'Skipped':d===w.length?'Done: '+w.map(s=>`${U.show(s.w)||'0'}×${s.r}`).join(', '):`${d} of ${w.length} sets`}</span></span><span class="chev">›</span></button>`}).join('')}</div>
  <label class="lbl" for="note">Session note</label><textarea id="note" rows="2" placeholder="How did it feel?">${esc(a.note||'')}</textarea>
  <div class="row2"><button type="button" class="btn ghost danger-t" data-drop>Discard workout</button></div>`,sh=>{
  sh.querySelector('#note').oninput=e=>{a.note=e.target.value;St.saveActive()};
  sh.querySelector('[data-drop]').onclick=()=>act('abandon');
  sh.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{closeSheet();gotoEx(+b.dataset.go)})});
}
function gotoEx(i){if(i<0)return;S.active.cur=S.active.items[i].id;S.active.sel=null;St.saveActive(true);render();scrollTo(0,0)}
function setVal(f,v,from){ // apply a new weight (kg) or rep count to the current set and refresh only what changed
 const{it,j}=curSet(),s=it.sets[j];if(!s)return;const ex=St.exById(it.ex);
 if(f==='w'){const old=s.w;s.w=v;if(s.kind==='work'&&!s.done)it.sets.slice(j+1).forEach(x=>{if(x.kind==='work'&&!x.done&&(x.w===old||x.w==null))x.w=v});
  const b=$('#barb');if(b&&isBar(ex)){b.innerHTML=barSVG(v,load(old).side)+`<p>${esc(load(v).text)}</p>`}}
 else s.r=v;
 const inp=view.querySelector(`.big[data-f=${f}]`);if(inp){if(from!==inp)inp.value=f==='w'?U.show(v):v??'';const t=inp.value||'0';inp.parentElement.style.setProperty('--n',t.replace(/[.,]/g,'').length+(/[.,]/.test(t)?.5:0))}
 St.saveActive();
}
function vSummary(){
 const s=S.sessions.find(x=>x.id===summaryId);if(!s){summaryId=null;return vTrain()}
 const up=(s.recs||[]).filter(r=>r.kind!=='light'),light=(s.recs||[]).filter(r=>r.kind==='light');
 return`${wkHead(s.day,'Workout done',`${esc(s.title||'')}, ${fmtDate(s.date)}`,'done')}${stats(s)}
 ${(s.prs||[]).length?`<section class="panel pr"><div class="ph"><h2>New personal records</h2></div>${s.prs.map(p=>{const ex=St.exById(p.ex);return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(p.w)} ${U.label()} × ${p.r} (best estimated strength so far)</p></div></div>`}).join('')}</section>`:''}
 ${up.length?`<section class="panel"><div class="ph"><h2>Ready to progress</h2></div><p class="fine">You hit the top of the range on every working set. Pick what happens next time.</p>${up.map(r=>{const ex=St.exById(r.ex);return`<div class="rec">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(r.from)} → <b>${U.show(r.to)} ${U.label()}</b></p></div>${r.state==='pending'?`<div class="rec-a"><button type="button" class="btn sm hot" data-a="rec" data-c="accept" data-ex="${esc(r.ex)}">Accept</button><button type="button" class="btn sm ghost" data-a="rec" data-c="later" data-ex="${esc(r.ex)}">Later</button><button type="button" class="btn sm ghost" data-a="rec-custom" data-ex="${esc(r.ex)}">Other</button></div>`:`<span class="tag">${r.state==='later'?'Postponed':'New working weight saved'}</span>`}</div>`}).join('')}</section>`:''}
 ${light.length?`<section class="panel"><div class="ph"><h2>Stuck? Go lighter once</h2></div><p class="fine">No progress in your last three sessions on ${light.length>1?'these':'this'}. One easier session can help you recover. The usual weight comes back the time after.</p>${light.map(r=>{const ex=St.exById(r.ex);return`<div class="rec">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(r.from)} → <b>${U.show(r.to)} ${U.label()}</b>, one session</p></div>${r.state==='pending'?`<div class="rec-a"><button type="button" class="btn sm hot" data-a="rec" data-c="accept" data-k="light" data-ex="${esc(r.ex)}">Go lighter</button><button type="button" class="btn sm ghost" data-a="rec" data-c="later" data-ex="${esc(r.ex)}">Keep ${U.show(r.from)}</button></div>`:`<span class="tag">${r.state==='accept'?'Lighter next time':'Weight kept'}</span>`}</div>`}).join('')}</section>`:''}
 <section class="panel"><div class="ph"><h2>What you did</h2></div>${s.items.map(it=>{const ex=St.exById(it.ex);return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${it.skipped?'Skipped':St.workSets(it).map(x=>`${U.show(x.w)}×${x.r}`).join(' · ')}</p></div></div>`}).join('')}</section>
 <button type="button" class="btn big pri wide" data-a="sum-close">Back to Today</button>`;
}

/* ---------- FOOD ---------- */
const MEALS=[['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snacks','Snacks']];
const usual=k=>S.meals.find(m=>m.id==='tpl-'+k)||S.meals.filter(m=>m.template===k).pop();
function vFood(){
 return`<h1 class="title">Food</h1><div class="seg" role="tablist">${[['diary','Diary'],['supps','Supplements'],['spend','Spending']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${foodTab===k}" data-a="ftab" data-k="${k}">${l}</button>`).join('')}</div>${foodTab==='supps'?vSupps():foodTab==='spend'?vSpend():vDiary()}`}
function vDiary(){
 const d=foodDate,isT=d===St.ymd(),tt=St.dayTotals(d),tg=St.targetsFor(d),es=St.dayEntries(d),dt=St.dayType(d),wd=St.pd(d).getDay(),weekday=wd>0&&wd<6;
 const slots=['breakfast','lunch','dinner'],empty=slots.filter(k=>!es.some(e=>e.meal===k)&&usual(k)),due=weekday?empty[0]:null;
 const other=dt==='train'?'rest':'train',nm={train:'training',rest:'rest'};
 let h=`<header class="hd food"><button type="button" class="icon-btn bare" data-a="fd" data-n="-1" aria-label="Previous day">‹</button><h2>${isT?'Today':esc(fmtDate(d))}</h2><button type="button" class="icon-btn bare" data-a="fd" data-n="1" aria-label="Next day" ${isT?'disabled':''}>›</button><span class="sp"></span><button type="button" class="btn sm ghost" data-a="foods">Food library</button></header>
 <div class="cols"><section><div class="lefts">${leftNum(tt.p,tg.p,'g','protein','prot')}${leftNum(tt.kcal,tg.kcal,'','kcal','kcal')}</div>
 <p class="fine">Targets for a ${nm[dt]} day. <button type="button" class="link" data-a="daytype" data-k="${other}">Switch to ${nm[other]} day</button></p>
 <div class="quick">${weekday&&empty.length===3?`<button type="button" class="btn sm" data-a="tpl">Log all usual meals</button>`:''}<button type="button" class="btn sm ghost" data-a="copyday">Copy previous day</button><button type="button" class="btn sm ghost" data-a="meals">Saved meals</button></div></section><div>`;
 h+=MEALS.map(([k,l])=>{const list=es.filter(e=>e.meal===k);const t=list.reduce((a,e)=>({kcal:a.kcal+(+e.kcal||0),p:a.p+(+e.p||0)}),{kcal:0,p:0});const shake=k==='snacks'&&weekday&&dt==='train'&&!list.some(e=>e.foodId==='whey')?S.meals.find(m=>m.id==='tpl-snacks'):null,u=shake||(!list.length&&k!=='snacks'?usual(k):null),ut=u&&u.items.reduce((a,x)=>{const m=St.macros(St.foodById(x.foodId),x.qty,x.unit);return{kcal:a.kcal+m.kcal,p:a.p+m.p}},{kcal:0,p:0});
  return`<section class="meal"><div class="meal-hd"><h2>${l}</h2>${list.length?`<span>${Math.round(t.kcal).toLocaleString()} kcal, ${Math.round(t.p)} g</span>`:''}<button type="button" class="link" data-a="add" data-m="${k}" aria-label="Add to ${l.toLowerCase()}">Add</button></div>
  ${list.map(e=>`<button type="button" class="food-row" data-a="entry" data-id="${esc(e.id)}"><span class="sp">${esc(e.name)}${e.manual?'':` <small>${r1(e.qty)}${e.unit==='g'?' g':'×'}</small>`}</span><span class="fk">${Math.round(e.kcal)} kcal</span><span class="fp">${r1(e.p)} g</span></button>`).join('')}
  ${list.length?`<button type="button" class="link quiet" data-a="savemeal" data-m="${k}">Save as meal</button>`:''}
  ${u?`<p class="fine">${shake?esc(u.name):'Your usual'}: ${u.items.map(x=>{const f=St.foodById(x.foodId);return f?esc(f.name.replace(/ \(.*\)|,.*/g,'').toLowerCase())+(x.unit==='g'?` ${r1(x.qty)} g`:x.qty==1?'':` ×${r1(x.qty)}`):''}).filter(Boolean).join(', ')}. About ${Math.round(ut.kcal)} kcal, ${Math.round(ut.p)} g protein.</p><button type="button" class="btn ${k===due?'hot':'ghost sm'}" data-a="usual" data-m="${k}">${shake?'Log '+esc(u.name.toLowerCase()):'Log usual '+l.toLowerCase()}</button>`:''}</section>`}).join('');
 return h+`</div></div><p class="fine pad">Values are editable estimates. They depend on ingredients, portion sizes and cooking.</p>`;
}
function addSheet(meal,date){
 const recents=[];for(const e of [...S.entries].sort((a,b)=>(b.t||0)-(a.t||0))){if(e.foodId&&!recents.some(r=>r.foodId===e.foodId)){recents.push(e)}if(recents.length>=8)break}
 const list=q=>{q=q.trim().toLowerCase();const fs=S.foods.filter(f=>!q||f.name.toLowerCase().includes(q));return fs.map(f=>`<button type="button" class="food-row" data-pick="${esc(f.id)}"><span class="sp"><b>${esc(f.name)}</b><span class="fine">${f.per==='100g'?`${f.kcal} kcal · ${f.p} g per 100 g`:`${f.kcal} kcal · ${f.p} g per serving (${f.servingG} g)`}${f.state?' · '+f.state:''}</span></span><span class="chev">+</span></button>`).join('')||`<p class="fine">No match. Create it as a new food.</p>`};
 sheet(`Add to ${esc(MEALS.find(m=>m[0]===meal)[1])}`,`<div class="search"><input type="search" id="fq" placeholder="Search foods" autocomplete="off" aria-label="Search foods"></div>
  ${recents.length?`<p class="lbl">Recent</p><div class="chips">${recents.map(r=>`<button type="button" class="chip" data-re="${esc(r.id)}">${esc(r.name)} <small>${r1(r.qty)}${r.unit==='g'?' g':'×'}</small></button>`).join('')}</div>`:''}
  ${S.meals.length?`<p class="lbl">Saved meals</p><div class="chips">${S.meals.map(m=>`<button type="button" class="chip" data-meal="${esc(m.id)}">${esc(m.name)}</button>`).join('')}</div>`:''}
  <p class="lbl">Library</p><div id="fl">${list('')}</div><button type="button" class="btn ghost wide" data-newfood>+ New food</button>`,sh=>{
  sh.querySelector('#fq').oninput=e=>{sh.querySelector('#fl').innerHTML=list(e.target.value)};
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.pick){qtySheet(St.foodById(b.dataset.pick),meal,date)}
   else if(b.dataset.re){const r=S.entries.find(x=>x.id===b.dataset.re);const f=St.foodById(r.foodId);if(f){await St.addEntry(St.entryFrom(f,r.qty,r.unit,meal,date));closeSheet();render();toast(`Added ${f.name}`)}}
   else if(b.dataset.meal){const m=S.meals.find(x=>x.id===b.dataset.meal);const added=await St.logMeal(m,date,meal);closeSheet();render();toast(`Added ${m.name}`,async()=>{for(const a of added)await St.delEntry(a.id);render()})}
   else if('newfood' in b.dataset){foodEditor(null,f=>qtySheet(f,meal,date))}});
 });
}
function qtySheet(food,meal,date,entry){
 const unit0=entry?entry.unit:(food.per==='100g'?'g':'serving'),q0=entry?entry.qty:(food.per==='100g'?food.servingG||100:1);
 sheet(esc(food.name),`<p class="fine">${food.note?esc(food.note)+' ':''}${food.est?'Estimate. Edit the food to match your label.':''}</p>
  <div class="qty"><input type="text" inputmode="decimal" id="qv" value="${q0}" aria-label="Amount" autofocus><div class="seg small" role="radiogroup">${[['g','grams'],['serving','servings']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${unit0===k}" data-u="${k}">${l}</button>`).join('')}</div></div>
  <div class="chips" id="qc"></div><div class="calc" id="qo"></div>
  <label class="lbl" for="qm">Meal</label><select id="qm">${MEALS.map(([k,l])=>`<option value="${k}" ${k===meal?'selected':''}>${l}</option>`).join('')}</select>
  <div class="row2">${entry?`<button type="button" class="btn ghost danger-t" data-del>Remove</button><button type="button" class="btn ghost" data-dup>Duplicate</button>`:''}<button type="button" class="btn pri" data-ok>${entry?'Save':'Add'}</button></div>`,sh=>{
  let unit=unit0;const qv=sh.querySelector('#qv');
  const upd=()=>{const m=St.macros(food,qv.value,unit);sh.querySelector('#qo').innerHTML=`<b>${Math.round(m.kcal)}</b> kcal · <b>${r1(m.p)}</b> g protein`;
   sh.querySelector('#qc').innerHTML=(unit==='g'?[50,100,150,200,250,300]:[0.5,1,1.5,2,3]).map(v=>`<button type="button" class="chip" data-q="${v}">${v}${unit==='g'?' g':'×'}</button>`).join('')};
  upd();qv.oninput=upd;qv.select();
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.u){const prev=unit;unit=b.dataset.u;sh.querySelectorAll('[data-u]').forEach(x=>x.setAttribute('aria-checked',x.dataset.u===unit));
    const n=St.num(qv.value)||0;if(prev!==unit&&food.servingG)qv.value=unit==='g'?Math.round(n*food.servingG):r1(n/food.servingG);upd()}
   if(b.dataset.q){qv.value=b.dataset.q;upd()}
   if('ok' in b.dataset){const q=St.num(qv.value);if(q==null||q<=0){qv.focus();toast('Enter an amount above zero');return}
    const e2=St.entryFrom(food,q,unit,sh.querySelector('#qm').value,date);if(entry){e2.id=entry.id;e2.t=entry.t}await St.addEntry(e2);closeSheet();render();toast(entry?'Saved':`Added ${food.name}`)}
   if('dup' in b.dataset){const c=Object.assign({},entry,{id:undefined,t:undefined});await St.addEntry(c);closeSheet();render();toast('Duplicated')}
   if('del' in b.dataset){const keep=Object.assign({},entry);await St.delEntry(entry.id);closeSheet();render();toast('Removed',async()=>{await St.addEntry(keep);render()})}});
 });
}
function manualEntrySheet(entry){
 sheet('Edit entry',`<label class="lbl" for="mn">Name</label><input id="mn" value="${esc(entry.name)}"><div class="grid2"><div><label class="lbl" for="mk">kcal</label><input id="mk" inputmode="numeric" value="${entry.kcal}"></div><div><label class="lbl" for="mp">Protein g</label><input id="mp" inputmode="decimal" value="${entry.p}"></div></div>
  <label class="lbl" for="qm">Meal</label><select id="qm">${MEALS.map(([k,l])=>`<option value="${k}" ${k===entry.meal?'selected':''}>${l}</option>`).join('')}</select>
  <div class="row2"><button type="button" class="btn ghost danger-t" data-del>Remove</button><button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{
  sh.querySelector('[data-ok]').onclick=async()=>{const k=St.num(sh.querySelector('#mk').value),p=St.num(sh.querySelector('#mp').value);if(k==null||k<0||p==null||p<0){toast('Enter calories and protein (0 or more)');return}
   Object.assign(entry,{name:sh.querySelector('#mn').value.trim()||'Food',kcal:k,p,meal:sh.querySelector('#qm').value});await St.addEntry(entry);closeSheet();render()};
  sh.querySelector('[data-del]').onclick=async()=>{const keep=Object.assign({},entry);await St.delEntry(entry.id);closeSheet();render();toast('Removed',async()=>{await St.addEntry(keep);render()})};
 });
}
function foodEditor(food,after){
 const f=food?Object.assign({},food):{id:St.uid('f'),name:'',per:'100g',kcal:'',p:'',servingG:100,state:'',note:'',est:false};
 sheet(food?'Edit food':'New food',`<label class="lbl" for="fn">Name</label><input id="fn" value="${esc(f.name)}" autofocus>
  <label class="lbl">Values are</label><div class="seg small" role="radiogroup">${[['100g','Per 100 g'],['serving','Per serving']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${f.per===k}" data-per="${k}">${l}</button>`).join('')}</div>
  <div class="grid3"><div><label class="lbl" for="fk">kcal</label><input id="fk" inputmode="decimal" value="${f.kcal}"></div><div><label class="lbl" for="fp">Protein g</label><input id="fp" inputmode="decimal" value="${f.p}"></div><div><label class="lbl" for="fs">Serving g</label><input id="fs" inputmode="decimal" value="${f.servingG||''}"></div></div>
  <label class="lbl" for="fst">Weighed</label><select id="fst">${[['','Not relevant'],['raw','Raw / dry'],['cooked','Cooked']].map(([k,l])=>`<option value="${k}" ${f.state===k?'selected':''}>${l}</option>`).join('')}</select>
  <details class="batch"><summary>Recipe batch calculator</summary><p class="fine">For homemade dishes like khichdi: add up the whole pot, weigh it cooked, and Myocardium works out per 100 g.</p><div class="grid3"><div><label class="lbl" for="bk">Pot kcal</label><input id="bk" inputmode="decimal"></div><div><label class="lbl" for="bp">Pot protein g</label><input id="bp" inputmode="decimal"></div><div><label class="lbl" for="bw">Cooked g</label><input id="bw" inputmode="decimal"></div></div><button type="button" class="btn sm" data-batch>Fill per 100 g</button></details>
  <div class="row2">${food?'<button type="button" class="btn ghost danger-t" data-del>Delete food</button>':''}<button type="button" class="btn pri" data-ok>Save food</button></div>`,sh=>{
  let per=f.per;sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.per){per=b.dataset.per;sh.querySelectorAll('[data-per]').forEach(x=>x.setAttribute('aria-checked',x.dataset.per===per))}
   if('batch' in b.dataset){const k=St.num(sh.querySelector('#bk').value),p=St.num(sh.querySelector('#bp').value),w=St.num(sh.querySelector('#bw').value);if(!k||!w){toast('Enter pot kcal and cooked weight');return}
    per='100g';sh.querySelectorAll('[data-per]').forEach(x=>x.setAttribute('aria-checked',x.dataset.per==='100g'));sh.querySelector('#fk').value=Math.round(k/w*100);sh.querySelector('#fp').value=r1((p||0)/w*100);sh.querySelector('#fst').value='cooked'}
   if('ok' in b.dataset){const name=sh.querySelector('#fn').value.trim(),k=St.num(sh.querySelector('#fk').value),p=St.num(sh.querySelector('#fp').value),sg=St.num(sh.querySelector('#fs').value);
    if(!name){sh.querySelector('#fn').focus();toast('Give the food a name');return}if(k==null||k<0||p==null||p<0){toast('Enter kcal and protein (0 or more)');return}if(per==='serving'&&!(sg>0)){toast('Enter the serving size in grams');return}
    Object.assign(f,{name:name.slice(0,80),per,kcal:k,p,servingG:sg||100,state:sh.querySelector('#fst').value,est:false});await St.DB.put('foods',f);const i=S.foods.findIndex(x=>x.id===f.id);if(i>=0)S.foods[i]=f;else S.foods.push(f);
    closeSheet();render();toast('Food saved');if(after)setTimeout(()=>after(f),220)}
   if('del' in b.dataset){if(!await confirmSheet('Delete this food?','Entries you already logged keep their values.','Delete',true))return;S.foods=S.foods.filter(x=>x.id!==f.id);await St.DB.del('foods',f.id);render();toast('Food deleted')}});
 });
}
function foodsSheet(){sheet('Food library',`<p class="fine">Tap a food to edit its values. Defaults are rough estimates.</p>${S.foods.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(f=>`<button type="button" class="food-row" data-f="${esc(f.id)}"><span class="sp"><b>${esc(f.name)}</b><span class="fine">${f.per==='100g'?`${f.kcal} kcal · ${f.p} g / 100 g`:`${f.kcal} kcal · ${f.p} g / serving`}${f.est?' · estimate':''}</span></span><span class="chev">›</span></button>`).join('')}<button type="button" class="btn wide" data-new>+ New food</button>`,sh=>{
 sh.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.f)foodEditor(St.foodById(b.dataset.f));if('new' in b.dataset)foodEditor(null)})})}
function mealsSheet(){sheet('Saved meals',S.meals.length?S.meals.map(m=>{const t=m.items.reduce((a,it)=>{const x=St.macros(St.foodById(it.foodId),it.qty,it.unit);return{kcal:a.kcal+x.kcal,p:a.p+x.p}},{kcal:0,p:0});
 return`<div class="mealcard"><div class="sp"><b>${esc(m.name)}</b><p class="fine">${m.items.map(it=>{const f=St.foodById(it.foodId);return f?esc(f.name):''}).filter(Boolean).join(', ')}</p><p class="fine">${Math.round(t.kcal)} kcal · ${r1(t.p)} g</p></div><div class="col"><button type="button" class="btn sm" data-log="${esc(m.id)}">Log</button><button type="button" class="btn sm ghost danger-t" data-rm="${esc(m.id)}">Delete</button></div></div>`}).join(''):'<p class="fine">Use “Save as meal” under any meal to keep it here.</p>',sh=>{
 sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.log){const m=S.meals.find(x=>x.id===b.dataset.log);const added=await St.logMeal(m,foodDate,m.template||'snacks');closeSheet();render();toast(`Added ${m.name}`,async()=>{for(const a of added)await St.delEntry(a.id);render()})}
  if(b.dataset.rm){const m=S.meals.find(x=>x.id===b.dataset.rm);if(!await confirmSheet('Delete saved meal?',esc(m.name),'Delete',true))return;S.meals=S.meals.filter(x=>x.id!==m.id);await St.DB.del('meals',m.id);toast('Meal deleted')}})})}

/* ---------- PROGRESS ---------- */
function vProgress(){
 const since=progRange?Date.now()-progRange*864e5:0;
 const seg=`<div class="seg small" role="radiogroup" aria-label="Time range">${[[28,'4 weeks'],[84,'12 weeks'],[0,'All']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${progRange===k}" data-a="range" data-k="${k}">${l}</button>`).join('')}</div>`;
 const ws=S.weights.filter(w=>St.pd(w.date)>=since).slice().reverse();
 let h=`<h1 class="title">Progress</h1>${seg}<div class="cols2">`;
 const lw=S.weights[0];
 h+=`<section class="panel"><div class="ph"><h2>Body weight</h2><button type="button" class="btn sm" data-a="weigh">+ Log</button></div>
  ${lw?`<p class="kpi">${U.show(lw.kg)}<small>${U.label()}</small></p><p class="fine">Last logged ${fmtDate(lw.date)}${ws.length>=2?` · ${(()=>{const d=ws[ws.length-1].kg-ws[0].kg;return(d>=0?'+':'−')+U.show(Math.abs(d))+' '+U.label()+' over this range'})()}`:''}</p>`:''}
  ${ws.length>=2?lineChart(ws.map(w=>({x:St.pd(w.date).getTime(),y:+U.show(w.kg),label:fmtDate(w.date)})),{trend:true,fmt:v=>r1(v)}):`<p class="fine">${ws.length?'One more entry and a chart appears.':'No entries yet. Weigh in at a similar time of day; for maintenance the long-term average matters more than any single day.'}</p>`}
  ${ws.length>=5?'<p class="fine">Solid line: entries. Dashed: 7-entry average.</p>':''}
  ${S.weights.length?`<details class="hist"><summary>All entries (${S.weights.length})</summary>${S.weights.map(w=>`<div class="li"><div class="sp"><b>${U.show(w.kg)} ${U.label()}</b><p class="fine">${fmtDate(w.date)}${w.note?' · '+esc(w.note):''}</p></div><button type="button" class="btn sm ghost" data-a="rmw" data-id="${esc(w.id)}">Delete</button></div>`).join('')}</details>`:''}</section>`;
 // lifts
 const used=[];S.sessions.forEach(s=>s.items.forEach(it=>{if(St.workSets(it).length&&!used.includes(it.ex))used.push(it.ex)}));
 if(!used.includes(progEx))progEx=used[0]||'';
 h+=`<section class="panel"><div class="ph"><h2>Lifts</h2></div>`;
 if(!used.length)h+=`<p class="fine">Finish a workout to see working-weight history for each exercise.</p>`;
 else{const ex=St.exById(progEx);const hist=St.history(progEx).filter(x=>x.s.finishedAt>=since).reverse();
  h+=`<div class="exsel">${icon(ex)}<select id="pex" data-a="pex" aria-label="Exercise">${used.map(id=>`<option value="${esc(id)}" ${id===progEx?'selected':''}>${esc(St.exById(id).name)}</option>`).join('')}</select></div>`;
  const pts=hist.map(x=>{const ws2=St.workSets(x.it).filter(s=>s.w!=null);if(!ws2.length)return null;const top=Math.max(...ws2.map(s=>s.w));return{x:x.s.finishedAt,y:+U.show(top),label:fmtDate(x.s.date)+': '+ws2.map(s=>U.show(s.w)+'×'+s.r).join(', ')}}).filter(Boolean);
  h+=pts.length>=2?lineChart(pts,{fmt:v=>r1(v),unit:''})+`<p class="fine">Top working weight per session (${U.label()}).</p>`:`<p class="fine">${pts.length?'Log this exercise once more to see a trend.':'No sessions in this range.'}</p>`;
  h+=hist.slice().reverse().slice(0,8).map(x=>`<div class="li"><div class="sp"><b>${fmtDate(x.s.date)}</b><p class="fine">${St.workSets(x.it).map(s=>`${U.show(s.w)}×${s.r}`).join(' · ')}</p></div></div>`).join('');
  h+=`<button type="button" class="btn sm ghost" data-a="exsheet" data-ex="${esc(progEx)}">Exercise details</button>`}
 h+=`</section>`;
 // consistency
 const weeks=[];for(let i=11;i>=0;i--){const n=St.weekSessions(-i).length;const a=St.weekStart();a.setDate(a.getDate()-i*7);weeks.push({label:a.toLocaleDateString(undefined,{day:'numeric',month:'numeric'}),v:n,hl:i===0})}
 const hit=weeks.slice(-4).filter(w=>w.v>=S.settings.weeklyTarget).length;
 h+=`<section class="panel"><div class="ph"><h2>Consistency</h2><span class="tag">${S.sessions.length} sessions total</span></div>${bars(weeks,{goal:S.settings.weeklyTarget,max:Math.max(S.settings.weeklyTarget+1,...weeks.map(w=>w.v))})}<p class="fine">Sessions per week, last 12 weeks. Target reached in ${hit} of the last 4 weeks.</p></section>`;
 // nutrition
 const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=St.ymd(d);const t=St.dayTotals(k);days.push({k,label:d.toLocaleDateString(undefined,{weekday:'narrow'}),kcal:t.kcal,p:t.p,logged:St.dayEntries(k).length>0})}
 const logged=days.filter(d=>d.logged);
 h+=`<section class="panel"><div class="ph"><h2>Nutrition</h2><span class="tag">${logged.length} of 14 days logged</span></div>${logged.length?`<p class="lbl">Protein (g)</p>${bars(days.map(d=>({label:d.label,v:d.p,hl:d.k===St.ymd()})),{goal:S.settings.targets.train.p})}<p class="lbl">Calories</p>${bars(days.map(d=>({label:d.label,v:d.kcal,hl:d.k===St.ymd()})),{goal:S.settings.targets.train.kcal})}<p class="fine">Lines show your training-day targets. Averages on logged days: ${Math.round(logged.reduce((a,d)=>a+d.kcal,0)/logged.length).toLocaleString()} kcal, ${Math.round(logged.reduce((a,d)=>a+d.p,0)/logged.length)} g protein.</p>`:'<p class="fine">Log food for a few days to see intake history.</p>'}</section></div>`;
 return h;
}
function weighSheet(){
 const last=S.weights[0];
 sheet('Log body weight',`<div class="grid2"><div><label class="lbl" for="bwv">Weight (${U.label()})</label><input id="bwv" inputmode="decimal" value="" placeholder="${last?esc(U.show(last.kg)):''}" autofocus></div><div><label class="lbl" for="bwd">Date</label><input id="bwd" type="date" value="${St.ymd()}" max="${St.ymd()}"></div></div>
  <label class="lbl" for="bwn">Note (optional)</label><input id="bwn" maxlength="80" placeholder="e.g. morning, after training">
  <div class="row2"><button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{
  sh.querySelector('[data-ok]').onclick=async()=>{const kg=U.parse(sh.querySelector('#bwv').value);if(kg==null||kg<20||kg>400){toast('Enter a realistic body weight');sh.querySelector('#bwv').focus();return}
   const w={id:St.uid('bw'),date:sh.querySelector('#bwd').value||St.ymd(),kg,note:sh.querySelector('#bwn').value.trim()};await St.DB.put('weights',w);S.weights.push(w);S.weights.sort((a,b)=>a.date<b.date?1:-1);closeSheet();render();toast('Weight saved')}});
}

/* ---------- exercise detail / edit / substitute ---------- */
function exSheet(exId,dayId,ix){
 const ex=St.exById(exId),hist=St.history(exId),pr=S.prog[exId]||{};
 const slotKey=dayId!=null?dayId+':'+ix:null,orig=dayId!=null?S.program.days.find(d=>d.id===dayId).slots[ix]:null;
 const best=hist.map(h=>St.bestOf(h.it)).filter(Boolean).sort((a,b)=>St.e1rm(b.w,b.r)-St.e1rm(a.w,a.r))[0];
 const same=St.pickable().filter(e=>e.id!==exId&&e.group===ex.group),other=St.pickable().filter(e=>e.id!==exId&&e.group!==ex.group);
 sheet(esc(ex.name),`<div class="exhead">${icon(ex,'lg')}<div><p class="tag">${esc(I.GROUPS[ex.group].label)}</p><p class="fine">${hist.length} sessions logged${pr.ww!=null?` · working weight ${U.show(pr.ww)} ${U.label()}`:''}${best?` · best ${U.show(best.w)}×${best.r}`:''}</p></div></div>
  ${btn3d(exId)}
  <div class="grid4"><div><label class="lbl" for="es">Sets</label><input id="es" inputmode="numeric" value="${ex.sets}"></div><div><label class="lbl" for="el">Min reps</label><input id="el" inputmode="numeric" value="${ex.lo}"></div><div><label class="lbl" for="eh">Max reps</label><input id="eh" inputmode="numeric" value="${ex.hi}"></div><div><label class="lbl" for="er">Rest s</label><input id="er" inputmode="numeric" value="${ex.rest}"></div></div>
  <div class="grid2"><div><label class="lbl" for="en">Name</label><input id="en" value="${esc(ex.name)}"></div><div><label class="lbl" for="ei">Increase (${U.label()})</label><input id="ei" inputmode="decimal" value="${esc(U.show(St.incFor(ex)))}"></div></div>
  <div class="grid2"><div><label class="lbl" for="ew">Working weight (${U.label()})</label><input id="ew" inputmode="decimal" value="${esc(U.show(pr.ww))}" placeholder="not set"></div></div>
  <div class="row2"><button type="button" class="btn pri" data-save>Save changes</button></div>
  ${slotKey?`<h3 class="sub-h">Substitute in Workout ${esc(dayId)}</h3><p class="fine">History stays with each exercise, so swapping never erases records.${exId!==orig?` Currently replacing <b>${esc(St.exById(orig).name)}</b>.`:''}</p>
   <select id="sub" aria-label="Substitute exercise"><option value="">Choose a replacement…</option><optgroup label="Same muscle group">${same.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup><optgroup label="Other">${other.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup></select>
   <div class="row2">${exId!==orig?`<button type="button" class="btn ghost" data-restore>Restore ${esc(St.exById(orig).name)}</button>`:''}<button type="button" class="btn" data-sub>Swap</button></div>`:''}
  <h3 class="sub-h">History</h3>${hist.length?(hist.length>=2?lineChart(hist.slice().reverse().map(x=>{const ws=St.workSets(x.it).filter(s=>s.w!=null);return ws.length?{x:x.s.finishedAt,y:+U.show(Math.max(...ws.map(s=>s.w))),label:fmtDate(x.s.date)}:null}).filter(Boolean),{fmt:v=>r1(v)}):'')+hist.slice(0,12).map(x=>`<div class="li"><div class="sp"><b>${fmtDate(x.s.date)}</b><p class="fine">${x.it.sets.filter(s=>s.done).map(s=>`${s.kind==='warm'?'W ':''}${U.show(s.w)}×${s.r}`).join(' · ')}</p></div></div>`).join(''):'<p class="fine">No sessions logged yet.</p>'}`,sh=>{
  sh.querySelector('[data-save]').onclick=async()=>{const int=(v,a,b)=>{const n=Math.round(St.num(v));return Number.isFinite(n)?Math.min(b,Math.max(a,n)):null};
   const sets=int(sh.querySelector('#es').value,1,10),lo=int(sh.querySelector('#el').value,1,100),hi=int(sh.querySelector('#eh').value,1,100),rest=int(sh.querySelector('#er').value,0,900);
   if(sets==null||lo==null||hi==null||rest==null||hi<lo){toast('Check sets, reps (min ≤ max) and rest');return}
   const inc=U.parse(sh.querySelector('#ei').value);S.exOverrides[exId]=Object.assign({},S.exOverrides[exId]||{},{sets,lo,hi,rest,name:sh.querySelector('#en').value.trim().slice(0,60)||ex.name},inc!=null?{inc}:{});
   const ww=sh.querySelector('#ew').value.trim();S.prog[exId]=Object.assign({},S.prog[exId]||{},{ww:ww?U.parse(ww):null});
   await St.kv('exOverrides',S.exOverrides);await St.kv('prog',S.prog);closeSheet();render();toast('Exercise saved')};
  const sb=sh.querySelector('[data-sub]');if(sb)sb.onclick=async()=>{const v=sh.querySelector('#sub').value;if(!v){sh.querySelector('#sub').focus();return}S.program.subs=Object.assign({},S.program.subs||{});if(v===orig)delete S.program.subs[slotKey];else S.program.subs[slotKey]=v;await St.kv('program',S.program);closeSheet();render();toast('Swapped. The original keeps its history.')};
  const rb=sh.querySelector('[data-restore]');if(rb)rb.onclick=async()=>{delete S.program.subs[slotKey];await St.kv('program',S.program);closeSheet();render();toast('Original exercise restored')};
 });
}
function exMenu(i){
 const it=S.active.items[i],ex=St.exById(it.ex);
 const same=St.pickable().filter(e=>e.id!==it.ex&&e.group===ex.group),other=St.pickable().filter(e=>e.id!==it.ex&&e.group!==ex.group);
 sheet(esc(ex.name),`<div class="menu">${IN3D[ex.id]?`<button type="button" data-3d="${esc(ex.id)}">See it in 3D</button>`:''}<button type="button" data-m="up" ${i===0?'disabled':''}>Move up</button><button type="button" data-m="down" ${i===S.active.items.length-1?'disabled':''}>Move down</button><button type="button" data-m="skip">${it.skipped?'Un-skip':'Skip today'}</button><button type="button" data-m="hist">History & settings</button><button type="button" data-m="addset">Add a set</button><button type="button" data-m="addwarm">Add a warm-up</button><button type="button" data-m="rmset" ${it.sets.length<2?'disabled':''}>Remove last set</button><button type="button" data-m="rest">Start rest ${mmss(ex.rest)}</button></div>
  <h3 class="sub-h">Substitute for this session</h3><select id="sub" aria-label="Substitute exercise"><option value="">Choose…</option><optgroup label="Same muscle group">${same.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup><optgroup label="Other">${other.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup></select><div class="row2"><button type="button" class="btn" data-m="sub">Swap</button></div>`,sh=>{
  sh.addEventListener('click',async e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,L=S.active.items;
   if(m==='up'&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];
   if(m==='down'&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];
   if(m==='skip')it.skipped=!it.skipped;
   if(m==='hist'){exSheet(it.ex);return}
   if(/^(addset|addwarm|rmset|rest)$/.test(m)){closeSheet();return act(m,{dataset:{i,s:ex.rest}})}
   S.active.sel=null;S.active.cur=it.id;if(m==='skip'&&it.skipped){const n=nextOpen(i);if(n>=0)S.active.cur=L[n].id}
   if(m==='sub'){const v=sh.querySelector('#sub').value;if(!v)return;const nx=St.exById(v);const pr=S.prog[v]||{};const lp=St.lastPerf(v);const lw=lp?St.workSets(lp.it):[];
    if(it.sets.some(s=>s.done)&&!await confirmSheet('Swap this exercise?','Sets you already ticked for it will be cleared from this session.','Swap',true))return;
    Object.assign(it,{ex:v,sub:v!==it.orig,skipped:false,sets:Array.from({length:nx.sets},(_,j)=>({id:St.uid('s'),kind:'work',w:pr.ww!=null?pr.ww:(lw[j]||lw[lw.length-1]||{}).w??null,r:null,done:false}))})}
   St.saveActive(true);closeSheet();render()});
 });
}

/* ---------- settings ---------- */
/* ---------- ask AI: writes the question here, the person pastes it into their own AI app ---------- */
const AIS=[['claude','Claude','https://claude.ai/new'],['chatgpt','ChatGPT','https://chatgpt.com/'],['gemini','Gemini','https://gemini.google.com/app']];
const ASK=[['train','Exercises'],['supps','Whey and creatine'],['food','Food and protein']];
function askText(topic,note){
 const u=U.label(),L=[],T=S.settings.targets,cur=S.settings.currency||'$',lw=S.weights[0];
 L.push({train:'Review my gym plan. Tell me which exercises you would add, remove or swap, and why. Point out any muscle group that gets too much or too little work.',
  supps:'Help me choose a whey protein and a creatine. Compare good options I can buy where I live by price per 30 g of protein (or per 5 g of creatine), ingredients and independent testing. Also tell me if anything I take is not worth the money.',
  food:'Review my protein and calorie targets and what I actually eat. Suggest simple changes that fit my usual meals and budget.'}[topic]);
 L.push('Search the web, back your advice with research and link the studies. Say where the evidence is weak. Keep it short, best changes first. Do not suggest shrugs.');
 if(note)L.push('About me: '+note);
 let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}
 L.push('Here is my data from my gym app.'+(tz?` My time zone is ${tz}.`:'')+(lw?` Body weight: ${U.show(lw.kg)} ${u} (${lw.date}).`:''));
 if(topic==='train'){
  L.push(`I train ${S.settings.weeklyTarget} times a week and rotate workouts A, B, C in order. Weights are my last top working set.`);
  S.program.days.forEach(d=>L.push(`Workout ${d.id}, ${d.title}:\n`+d.slots.map((id,ix)=>{const ex=St.exById((S.program.subs||{})[d.id+':'+ix]||id),lp=St.lastPerf(ex.id),b=lp&&St.bestOf(lp.it);return`- ${ex.name}: ${ex.sets} sets of ${ex.lo} to ${ex.hi}${b?`, last ${U.show(b.w)} ${u} x ${b.r}`:''}`}).join('\n')))}
 else{
  L.push(`Daily targets: ${T.train.kcal} kcal and ${T.train.p} g protein on training days, ${T.rest.kcal} kcal and ${T.rest.p} g on rest days.`);
  const days=[];for(let i=1;i<=14;i++){const d=new Date();d.setDate(d.getDate()-i);const t=St.dayTotals(St.ymd(d));if(t.kcal>0)days.push(t)}
  if(days.length)L.push(`Logged average over ${days.length} of the last 14 days: ${n0(days.reduce((a,t)=>a+t.kcal,0)/days.length)} kcal, ${n0(days.reduce((a,t)=>a+t.p,0)/days.length)} g protein a day.`);
  if(S.supps.length)L.push('Supplements:\n'+S.supps.map(x=>`- ${x.name}${x.when==='food'?', logged with food':`: ${x.dose||'?'} ${x.unit}, ${x.when==='daily'?'every day':'training days'}${x.caf?`, ${x.caf} mg caffeine`:''}`}`).join('\n'));
  const pr=St.proteinPrices();if(pr.length)L.push('What I pay per 30 g of protein:\n'+pr.map(x=>`- ${St.buyKind(x.cat).name}: ${cur}${x.per30.toFixed(2)}`).join('\n'));
  if(S.settings.budget)L.push(`Monthly budget: ${cur}${S.settings.budget}.`);
  if(topic==='food'){const m={};S.entries.slice(-150).forEach(e=>{m[e.name]=(m[e.name]||0)+1});const top=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0]);if(top.length)L.push('Foods I log most: '+top.join(', ')+'.')}}
 return L.join('\n\n')}
function askSheet(topic='train'){
 let ai=AIS.find(x=>x[0]===S.settings.ai)||AIS[0];
 sheet('Ask AI',`<div class="chips" role="radiogroup" aria-label="Topic">${ASK.map(([k,l])=>`<button type="button" class="chip" role="radio" aria-checked="${k===topic}" data-t="${k}">${l}</button>`).join('')}</div>
  <label class="lbl" for="an">About you (optional)</label><input id="an" maxlength="200" value="${esc(S.settings.askNote||'')}" placeholder="Goal, injuries, allergies">
  <label class="lbl" for="aq">Your question, ready to send. You can edit it.</label><textarea id="aq" rows="8"></textarea>
  <p class="lbl">Send it to</p><div class="seg small" role="radiogroup" aria-label="AI app">${AIS.map(x=>`<button type="button" role="radio" aria-checked="${x===ai}" data-ai="${x[0]}">${x[1]}</button>`).join('')}</div>
  <a class="btn hot wide" id="ago" href="${ai[2]}" target="_blank" rel="noopener noreferrer">Copy and open ${ai[1]}</a>
  <p class="fine">Paste it into the chat and send. It uses your own account, and nothing is shared until you send it. Check with a doctor or pharmacist before new supplements if you take medication or have a health condition.</p>`,sh=>{
  const q=sh.querySelector('#aq'),note=sh.querySelector('#an'),fill=()=>{q.value=askText(topic,note.value.trim())};fill();
  sh.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{topic=b.dataset.t;sh.querySelectorAll('[data-t]').forEach(y=>y.setAttribute('aria-checked',y===b));fill()});
  sh.querySelectorAll('[data-ai]').forEach(b=>b.onclick=()=>{ai=AIS.find(x=>x[0]===b.dataset.ai);sh.querySelectorAll('[data-ai]').forEach(y=>y.setAttribute('aria-checked',y===b));const g=sh.querySelector('#ago');g.href=ai[2];g.textContent='Copy and open '+ai[1];S.settings.ai=ai[0];St.kv('settings',S.settings)});
  let was=note.value.trim();note.oninput=()=>{const v=note.value.trim(),a='About me: '+was,i=was?q.value.indexOf(a):-1; // change only that line, so edits to the question stay
   if(i>=0)q.value=q.value.slice(0,i)+(v?'About me: '+v:'')+q.value.slice(i+a.length);else if(v){const at=q.value.indexOf('\n\nHere is my data');q.value=at<0?q.value+'\n\nAbout me: '+v:q.value.slice(0,at)+'\n\nAbout me: '+v+q.value.slice(at)}
   was=v;S.settings.askNote=v};
  note.onchange=()=>St.kv('settings',S.settings);
  sh.querySelector('#ago').onclick=e=>{let p;try{p=navigator.clipboard.writeText(q.value)}catch{}
   if(!p){e.preventDefault();q.focus();q.select();toast('Copy the selected text, then open '+ai[1]);return}
   p.then(()=>toast(`Copied. Paste it into ${ai[1]}.`),()=>{q.focus();q.select();toast('Copy was blocked. Copy the selected text yourself.')})};
 })}

function settingsSheet(){
 const s=S.settings,T=s.targets,inc=s.increments;
 const kinds=[['upper-bar','Upper-body barbell'],['lower-bar','Lower-body barbell'],['db','Dumbbell'],['machine','Machine / cable'],['iso','Isolation']];
 sheet('Settings',`<label class="toggle sw">Dark mode<input type="checkbox" role="switch" id="dk" ${s.theme==='dark'?'checked':''}></label>
 <p class="lbl">Units</p><div class="seg small" role="radiogroup">${[['kg','Kilograms'],['lb','Pounds']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${s.units===k}" data-units="${k}">${l}</button>`).join('')}</div>
 <p class="lbl">Targets (editable starting points, not prescriptions)</p>
 <div class="grid2"><div><label class="lbl" for="tk">Training day kcal</label><input id="tk" inputmode="numeric" value="${T.train.kcal}"></div><div><label class="lbl" for="tp">Training day protein g</label><input id="tp" inputmode="numeric" value="${T.train.p}"></div><div><label class="lbl" for="rk">Rest day kcal</label><input id="rk" inputmode="numeric" value="${T.rest.kcal}"></div><div><label class="lbl" for="rp">Rest day protein g</label><input id="rp" inputmode="numeric" value="${T.rest.p}"></div><div><label class="lbl" for="wt">Sessions per week</label><input id="wt" inputmode="numeric" value="${s.weeklyTarget}"></div></div>
 <p class="lbl">Suggested weight jumps (${U.label()})</p><div class="grid2">${kinds.map(([k,l])=>`<div><label class="lbl" for="inc-${k}">${l}</label><input id="inc-${k}" inputmode="decimal" value="${esc(U.show(inc[k]))}"></div>`).join('')}</div>
 <label class="toggle"><input type="checkbox" id="snd" ${s.sound?'checked':''}> Timer sound</label><label class="toggle"><input type="checkbox" id="vib" ${s.vibrate?'checked':''}> Vibration (where the phone supports it)</label><label class="toggle"><input type="checkbox" id="awk" ${s.awake!==false?'checked':''}> Keep the screen on during workouts</label>
 <div class="row2"><button type="button" class="btn pri" data-save>Save settings</button></div>
 <h3 class="sub-h">Backup</h3><p class="fine">Your data lives only on this device (${S.storage==='indexeddb'?'IndexedDB':'local storage'}). Clearing Safari website data or deleting the app erases it. Myocardium reminds you to back up once a month. ${s.lastBackup?`Last backup: ${esc(new Date(s.lastBackup).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}))}.`:'No backup yet.'}</p>
 <div class="row2"><button type="button" class="btn" data-export>Export backup</button><button type="button" class="btn ghost" data-copy>Copy as text</button></div>
 <label class="btn ghost wide file">Restore from backup…<input type="file" id="imp" accept="application/json,.json" hidden></label>
 <p class="fine">Restoring replaces everything on this device with the backup's contents, after you confirm.</p>
 <button type="button" class="btn ghost danger-t wide" data-reset>Reset all data…</button>
 <h3 class="sub-h">Install on iPhone</h3><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b> (square with arrow).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p class="fine">After the first load it works offline. Rest-timer alerts only sound while the app is open; it can't send notifications in the background.</p>
 <p class="fine">${esc(D.APP_NAME)} · data schema v1 · no accounts, no tracking. Your data stays on this device unless you share it yourself.</p>`,sh=>{
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.units){s.units=b.dataset.units;await St.kv('settings',s);closeSheet();render();settingsSheet()}
   if('save' in b.dataset){const n=id=>St.num(sh.querySelector(id).value);const vals=[n('#tk'),n('#tp'),n('#rk'),n('#rp')];if(vals.some(v=>v==null||v<0||v>20000)){toast('Check the targets');return}
    s.targets={train:{kcal:vals[0],p:vals[1]},rest:{kcal:vals[2],p:vals[3]}};const wt=Math.round(n('#wt'));s.weeklyTarget=wt>=1&&wt<=14?wt:3;
    kinds.forEach(([k])=>{const v=U.parse(sh.querySelector('#inc-'+k).value);if(v!=null)s.increments[k]=v});s.sound=sh.querySelector('#snd').checked;s.vibrate=sh.querySelector('#vib').checked;s.awake=sh.querySelector('#awk').checked;
    await St.kv('settings',s);closeSheet();render();toast('Settings saved')}
   if('export' in b.dataset)await backup();
   if('copy' in b.dataset){try{await navigator.clipboard.writeText(JSON.stringify(await St.exportData()));await backedUp();toast('Backup copied. Paste it into Notes to keep it.')}catch{toast('Copy was blocked. Use Export instead.')}}
   if('reset' in b.dataset){if(!await confirmSheet('Reset all data?','This deletes every workout, food entry, weight and setting on this device. Type RESET to confirm.','Delete everything',true,'<input data-gate aria-label="Type RESET" placeholder="RESET" autocomplete="off">'))return;await St.resetAll();applyTheme();route='today';location.hash='#today';render();toast('All data reset')}});
  sh.querySelector('#dk').onchange=e=>setDark(e.target.checked);
  sh.querySelector('#imp').onchange=async e=>{const file=e.target.files[0];if(!file)return;let b;try{b=JSON.parse(await file.text())}catch{toast('That file is not valid JSON. Nothing was changed.');return}
   const errs=St.validateBackup(b);if(errs.length){sheet('Can’t restore this file',`<p class="lede">Nothing was changed.</p><ul>${errs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`);return}
   const d=b.data;if(!await confirmSheet('Restore this backup?',`From ${esc(new Date(b.exportedAt).toLocaleString())}: ${(d.sessions||[]).length} workouts, ${(d.entries||[]).length} food entries, ${(d.weights||[]).length} weights. Everything currently on this device will be replaced.`,'Replace and restore',true))return;
   await St.restore(b);applyTheme();render();toast('Backup restored')};
 });
}
async function backedUp(){S.settings.lastBackup=Date.now();delete S.settings.backupSnooze;await St.kv('settings',S.settings);render()}
async function backup(){ // share sheet on phones (Save to Files, AirDrop), plain download elsewhere
 const text=JSON.stringify(await St.exportData(),null,1),name=`myocardium-backup-${St.ymd()}.json`;
 try{const f=new File([text],name,{type:'application/json'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});await backedUp();return toast('Backup saved')}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);await backedUp();toast('Backup file created')}
/* keep the screen on while a workout is running */
let wake=null,waking=false;
async function keepAwake(){const want=!!S.active&&!S.active.pausedAt&&S.settings.awake!==false&&!document.hidden;
 if(!want){if(wake){const w=wake;wake=null;try{await w.release()}catch{}}return}
 if(wake||waking||!navigator.wakeLock)return;waking=true;try{const w=await navigator.wakeLock.request('screen');wake=w;w.addEventListener('release',()=>{if(wake===w)wake=null})}catch{}waking=false;
 if(wake&&(!S.active||S.active.pausedAt))keepAwake()}
async function setDark(on){S.settings.theme=on?'dark':'light';applyTheme();await St.kv('settings',S.settings);render()}
$('#rail-dark').addEventListener('change',e=>setDark(e.target.checked));$('#rail-set').addEventListener('click',()=>settingsSheet());$('#rail-ask').addEventListener('click',()=>askSheet('train'));
function applyTheme(){const t=S.settings.theme;try{localStorage.setItem('form-theme',JSON.stringify(t))}catch{}document.documentElement.dataset.theme=t==='dark'?'dark':'light';$('#rail-dark').checked=t==='dark';
 themeColor()}
function themeColor(){const t=S.settings.theme,dark=t==='dark';document.querySelector('meta[name=theme-color]').content=focusOn?'#48212e':dark?'#3a2c34':'#f6f2e9'}

/* ---------- rest timer (timestamp based) ---------- */
function timerLeft(){const t=S.timer;if(!t)return 0;return t.paused?t.left:(t.endAt-Date.now())/1000}
function startTimer(sec){unlockAudio();S.timer={endAt:Date.now()+sec*1000,dur:sec,paused:false,left:sec,fired:false};St.kv('timer',S.timer);drawTimer()}
function drawTimer(){const el=$('#timer');const t=S.timer;if(!t){el.hidden=true;document.body.classList.remove('has-timer');return}
 el.hidden=false;document.body.classList.add('has-timer');const left=timerLeft();
 el.classList.toggle('end',left<=0);
 el.innerHTML=`<div class="tm-bar"><i style="width:${Math.max(0,Math.min(100,left/t.dur*100))}%"></i></div><div class="tm-row"><span class="tm-l">${left<=0?'Rest over':t.paused?'Paused':'Rest'}</span><b id="tmv">${mmss(Math.max(0,Math.ceil(left)))}</b><span class="sp"></span>
  <button type="button" data-tc="less" aria-label="15 seconds less">−15</button><button type="button" data-tc="more" aria-label="15 seconds more">+15</button><button type="button" data-tc="toggle" aria-label="${t.paused?'Resume':'Pause'} timer">${t.paused?'Resume':'Pause'}</button><button type="button" data-tc="close">${left<=0?'Close':'Skip'}</button></div>`}
$('#timer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!S.timer)return;const t=S.timer,k=b.dataset.tc;
 if(k==='toggle'){if(t.paused){t.endAt=Date.now()+t.left*1000;t.paused=false}else{t.left=timerLeft();t.paused=true}}
 if(k==='less'||k==='more'){const l=Math.max(0,Math.max(0,timerLeft())+(k==='more'?15:-15));t.left=l;t.endAt=Date.now()+l*1000;t.dur=Math.max(t.dur,l);if(l>0)t.fired=false}
 if(k==='close')S.timer=null;
 St.kv('timer',S.timer);drawTimer()});
setInterval(()=>{const t=S.timer;if(t){const left=timerLeft();const v=$('#tmv');if(v)v.textContent=mmss(Math.max(0,Math.ceil(left)));const bar=$('#timer .tm-bar i');if(bar)bar.style.width=Math.max(0,left/t.dur*100)+'%';
  if(left<=0&&!t.fired){t.fired=true;St.kv('timer',t);drawTimer();chime();buzz([200,100,200])}if(left<-120){S.timer=null;St.kv('timer',null);drawTimer()}}
 document.querySelectorAll('[data-live=elapsed]').forEach(el=>{if(S.active)el.textContent=mmss(St.sessionDuration(S.active)/1000)})},250);
document.addEventListener('visibilitychange',()=>{keepAwake();if(!document.hidden){drawTimer();if(route==='today')render()}});

/* ---------- actions ---------- */
async function act(a,b){
 const i=+b.dataset.i,j=+b.dataset.j;
 switch(a){
 case'settings':return settingsSheet();
 case'mig-ok':S.migratedSeen=true;return render();
 case'install-hide':localStorage.setItem('form-install-hide','1');return render();
 case'go-train':return go('train');case'go-food':foodDate=St.ymd();foodTab='diary';return go('food');case'go-supps':foodTab='supps';return go('food');
 case'ftab':foodTab=b.dataset.k;if(foodTab==='spend')spendMonth=St.ymd().slice(0,7);return render();
 case'supp-tick':{const x=St.suppById(b.dataset.id),y=scrollY;const on=await St.toggleSupp(x.id,St.ymd());buzz();render();scrollTo(0,y);const f=view.querySelector(`.tick[data-id="${CSS.escape(x.id)}"]`);if(f)f.focus({preventScroll:true});return toast(on?`${x.name} taken`:`${x.name} unticked`)}
 case'supp-edit':return suppSheet(St.suppById(b.dataset.id));case'supp-new':return suppSheet();case'ask':return askSheet(b.dataset.k);
 case'buy-new':return buySheet();case'buy-edit':return buySheet(S.buys.find(x=>x.id===b.dataset.id));case'budget':return budgetSheet();
 case'mon':{const d=St.pd(spendMonth+'-01');d.setMonth(d.getMonth()+(+b.dataset.n));const k=St.ymd(d).slice(0,7),n=St.ymd().slice(0,7);spendMonth=k>n?n:k;return render()}
 case'backup':return backup();case'backup-later':S.settings.backupSnooze=Date.now()+7*St.DAY;await St.kv('settings',S.settings);return render();case'go-progress':return go('progress');
 case'weigh':return weighSheet();
 case'start':{if(S.active){go('train');return}unlockAudio();St.startSession(b.dataset.d);summaryId=null;go('train');window.scrollTo(0,0);return}
 case'ttab':trainTab=b.dataset.k;return render();
 case'plan':{const k=b.dataset.k;if(St.pd(k)<St.pd(St.ymd()))return;if(S.plan[k])delete S.plan[k];else S.plan[k]=true;await St.kv('plan',S.plan);return render()}
 case'session':return sessionSheet(b.dataset.id);
 case'exsheet':return exSheet(b.dataset.ex,b.dataset.day,b.dataset.ix!=null?+b.dataset.ix:undefined);
 case'exmenu':return exMenu(i);
 case'unskip':S.active.items[i].skipped=false;St.saveActive(true);return render();
 case'more-ex':moreEx=!moreEx;return render();
 case'leave':return go('today');
 case'goex':return gotoEx(i);
 case'allex':return allSheet();
 case'step':{const c=curSet(),s=c.it.sets[c.j];if(!s)return;const n=+b.dataset.n,ex=St.exById(c.it.ex);buzz(6);
  if(b.dataset.f==='r')return setVal('r',Math.min(999,Math.max(0,(s.r||0)+n*(repUnit(ex)==='sec'?5:1))));
  if(s.w==null&&n>0&&isBar(ex)){const P=PLATES[U.label()];return setVal('w',U.parse(P.bar))}
  return setVal('w',U.parse(Math.max(0,Math.round(((+U.show(s.w)||0)+n*stepFor(ex))*100)/100)))}
 case'pickset':{const c=curSet(),s=c.it.sets[j];S.active.cur=c.it.id;S.active.sel=c.a.sel===s.id?null:s.id;St.saveActive(true);const y=scrollY;render();return scrollTo(0,y)}
 case'saveset':case'log':{unlockAudio();const c=curSet(),s=c.it.sets[c.j],ex=St.exById(c.it.ex);
  if(s.w==null&&ex.kind!=='bodyweight'){toast('Set a weight first');return view.querySelector('.big[data-f=w]').focus()}
  if(!s.r){toast(`Enter ${repUnit(ex)==='sec'?'seconds':'reps'} first`);return view.querySelector('.big[data-f=r]').focus()}
  S.active.sel=null;S.active.cur=c.it.id;if(a==='saveset'){St.saveActive(true);return render()}
  s.done=true;buzz();const more=isOpen(c.it),n=more?c.i:nextOpen(c.i);
  if(s.kind==='work'&&ex.rest&&n>=0)startTimer(ex.rest);
  if(!more&&n>=0){S.active.cur=S.active.items[n].id;toast(`${ex.name} done`,()=>{if(!S.active)return;s.done=false;S.active.cur=c.it.id;S.active.sel=null;S.timer=null;St.kv('timer',null);St.saveActive(true);render()})}
  St.saveActive(true);render();if(!more)scrollTo(0,0);return}
 case'undoset':{const c=curSet();c.it.sets[c.j].done=false;S.active.cur=c.it.id;S.active.sel=null;St.saveActive(true);return render()}
 case'addset':S.active.items[i].sets.push({id:St.uid('s'),kind:'work',w:(S.active.items[i].sets.filter(s=>s.kind==='work').slice(-1)[0]||{}).w??null,r:null,done:false});St.saveActive(true);return render();
 case'addwarm':{const it=S.active.items[i];const first=it.sets.findIndex(s=>s.kind==='work');const ww=(it.sets[first]||{}).w;it.sets.splice(first<0?0:first,0,{id:St.uid('s'),kind:'warm',w:ww!=null?Math.round(ww*.5*4)/4:null,r:null,done:false});St.saveActive(true);return render()}
 case'rmset':{const it=S.active.items[i];const last=it.sets[it.sets.length-1];if(last.done&&!await confirmSheet('Remove a completed set?','This set is ticked as done.','Remove',true))return;it.sets.pop();St.saveActive(true);return render()}
 case'rest':return startTimer(+b.dataset.s||90);
 case'bump':{const c=curSet(),to=+b.dataset.to;c.it.sets.forEach(s=>{if(s.kind==='work'&&!s.done)s.w=to});S.prog[c.it.ex]=Object.assign({},S.prog[c.it.ex]||{},{ww:to});await St.kv('prog',S.prog);St.saveActive(true);render();return toast('New working weight saved')}
 case'nobump':curSet().it.nb=1;St.saveActive(true);return render();
 case'pause':S.active.pausedAt=Date.now();St.saveActive(true);return render();
 case'resume':S.active.pausedMs+=Date.now()-S.active.pausedAt;S.active.pausedAt=null;St.saveActive(true);return render();
 case'finish':{const done=S.active.items.reduce((n,it)=>n+it.sets.filter(s=>s.done&&s.kind==='work').length,0);
  if(!done){if(await confirmSheet('No sets completed','Nothing is ticked yet, so there is nothing to save. Discard this workout?','Discard',true)){S.active=null;await St.kv('active',null);render()}return}
  const open=S.active.items.reduce((n,it)=>n+(it.skipped?0:it.sets.filter(s=>!s.done&&s.kind==='work').length),0);
  if(open&&!await confirmSheet('Finish workout?',`${open} working set${open>1?'s are':' is'} not ticked. Unticked sets won't be saved.`,'Finish'))return;
  b.disabled=true;const s=await St.finishSession();S.timer=null;St.kv('timer',null);drawTimer();summaryId=s&&s.id;$('#toast').hidden=true;buzz([30,60,30]);render();scrollTo(0,0);return}
 case'abandon':{const done=S.active.items.some(it=>it.sets.some(s=>s.done));if(done&&!await confirmSheet('Discard this workout?','Every set you logged in this session will be lost.','Discard workout',true))return;S.active=null;await St.kv('active',null);S.timer=null;St.kv('timer',null);drawTimer();closeSheet();render();return toast('Workout discarded')}
 case'rec':await St.decideRec(summaryId,b.dataset.ex,b.dataset.c);render();return toast(b.dataset.k==='light'?'Lighter weight set for next time':b.dataset.c==='accept'?'New working weight saved':'Postponed. Same weight next time.');
 case'rec-custom':{const exId=b.dataset.ex;sheet('Set next working weight',`<label class="lbl" for="cw">Weight (${U.label()})</label><input id="cw" inputmode="decimal" autofocus><div class="row2"><button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{sh.querySelector('[data-ok]').onclick=async()=>{const v=U.parse(sh.querySelector('#cw').value);if(v==null){toast('Enter a weight');return}await St.decideRec(summaryId,exId,'custom',v);closeSheet();render();toast('New working weight saved')}});return}
 case'sum-close':summaryId=null;return go('today');
 case'fd':{const d=St.pd(foodDate);d.setDate(d.getDate()+(+b.dataset.n));const k=St.ymd(d);foodDate=k>St.ymd()?St.ymd():k;return render()}
 case'daytype':S.dayTypes[foodDate]=b.dataset.k;await St.kv('dayTypes',S.dayTypes);return render();
 case'add':return addSheet(b.dataset.m,foodDate);
 case'entry':{const e=S.entries.find(x=>x.id===b.dataset.id);const f=e&&e.foodId&&St.foodById(e.foodId);return f?qtySheet(f,e.meal,foodDate,e):manualEntrySheet(e)}
 case'usual':case'tpl':{b.disabled=true;const added=[],ks=a==='usual'?[b.dataset.m]:['breakfast','lunch','dinner'];for(const k of ks){const m=usual(k);if(m)added.push(...await St.logMeal(m,foodDate,k))}const y=scrollY;render();scrollTo(0,y);return toast(a==='usual'?(b.dataset.m==='snacks'?'Shake added':`Usual ${b.dataset.m} added`):'Usual meals added',async()=>{for(const x of added)await St.delEntry(x.id);render()})}
 case'copyday':{const d=St.pd(foodDate);d.setDate(d.getDate()-1);const prev=St.dayEntries(St.ymd(d));if(!prev.length)return toast('Nothing logged the day before');const added=[];for(const e of prev)added.push(await St.addEntry(Object.assign({},e,{id:undefined,t:undefined,date:foodDate})));render();return toast(`Copied ${added.length} entries`,async()=>{for(const a of added)await St.delEntry(a.id);render()})}
 case'meals':return mealsSheet();
 case'foods':return foodsSheet();
 case'savemeal':{const list=St.dayEntries(foodDate).filter(e=>e.meal===b.dataset.m&&e.foodId);if(!list.length)return toast('Only library foods can be saved in a meal');
  sheet('Save as meal',`<label class="lbl" for="mn">Name</label><input id="mn" value="${esc(MEALS.find(m=>m[0]===b.dataset.m)[1])} favourite" autofocus><div class="row2"><button type="button" class="btn pri" data-ok>Save meal</button></div>`,sh=>{sh.querySelector('[data-ok]').onclick=async()=>{const m={id:St.uid('m'),name:sh.querySelector('#mn').value.trim()||'Meal',template:b.dataset.m,items:list.map(e=>({foodId:e.foodId,qty:e.qty,unit:e.unit}))};await St.DB.put('meals',m);S.meals.push(m);closeSheet();toast('Meal saved')}});return}
 case'range':progRange=+b.dataset.k;return render();
 case'rmw':{const w=S.weights.find(x=>x.id===b.dataset.id);S.weights=S.weights.filter(x=>x.id!==w.id);await St.DB.del('weights',w.id);render();return toast('Entry deleted',async()=>{await St.DB.put('weights',w);S.weights.push(w);S.weights.sort((a,b)=>a.date<b.date?1:-1);render()})}
 }
}
function sessionSheet(id){const s=S.sessions.find(x=>x.id===id);if(!s)return;
 sheet(`${esc(s.title||'Workout '+s.day)}`,`<p class="fine">${fmtDate(s.date,{weekday:'long',day:'numeric',month:'long'})} · ${dur(St.sessionDuration(s))} · ${St.sessionSets(s)} working sets · ${Math.round(+U.show(St.sessionVolume(s))||0).toLocaleString()} ${U.label()}</p>
  ${s.items.map(it=>{const ex=St.exById(it.ex);return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${it.skipped?'Skipped':it.sets.filter(x=>x.done).map(x=>`${x.kind==='warm'?'W ':''}${U.show(x.w)}×${x.r}`).join(' · ')}</p></div></div>`}).join('')}${s.note?`<p class="lede">“${esc(s.note)}”</p>`:''}
  <div class="row2"><button type="button" class="btn ghost danger-t" data-del>Delete workout</button></div>`,sh=>{
  sh.querySelector('[data-del]').onclick=async()=>{if(!await confirmSheet('Delete this workout?','It will be removed from history and charts.','Delete',true))return;S.sessions=S.sessions.filter(x=>x.id!==id);await St.DB.del('sessions',id);render();toast('Workout deleted',async()=>{await St.DB.put('sessions',s);S.sessions.push(s);S.sessions.sort((a,b)=>b.finishedAt-a.finishedAt);render()})}})}

view.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||b.tagName==='SELECT')return;act(b.dataset.a,b)});
view.addEventListener('change',e=>{const t=e.target;if(t.id==='pex'){progEx=t.value;render()}});
view.addEventListener('input',e=>{const t=e.target,f=t.dataset.f;if(!f||!S.active)return;
 if(f==='w')return setVal('w',U.parse(t.value),t);
 const n=Math.round(St.num(t.value));setVal('r',t.value.trim()!==''&&Number.isFinite(n)&&n>=0&&n<1000?n:null,t)});
view.addEventListener('focusin',e=>{if(e.target.matches('input.big'))e.target.select()});
view.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('input.big')){e.preventDefault();e.target.blur()}});

/* ---------- routing + render ---------- */
const ROUTES=['today','train','food','progress'];
function go(r){if(location.hash!=='#'+r)location.hash='#'+r;else{route=r;render()}}
window.addEventListener('hashchange',()=>{const r=location.hash.slice(1);route=ROUTES.includes(r)?r:'today';closeSheet();render();scrollTo(0,0)});
let focusOn=false;
function render(){
 if(!S.ready)return;
 document.querySelectorAll('.tabs a').forEach(a=>{const on=a.dataset.r===route;a.classList.toggle('on',on);a.setAttribute('aria-current',on?'page':'false')});
 document.querySelector('.tabs a[data-r=train]').classList.toggle('live',!!S.active);
 const f=route==='train'&&!!S.active&&!summaryId;if(document.documentElement.classList.toggle('focus',f)!==focusOn){focusOn=f;themeColor()}
 view.innerHTML=route==='train'?vTrain():route==='food'?vFood():route==='progress'?vProgress():vToday();
 drawTimer();keepAwake();
}
async function boot(){
 try{await St.load()}catch(e){view.innerHTML=`<section class="empty"><h1 class="title">Storage unavailable</h1><p>Myocardium couldn't open on-device storage. Private Browsing can block it. Details: ${esc(e&&e.message)}</p></section>`;return}
 applyTheme();const r=location.hash.slice(1);route=ROUTES.includes(r)?r:'today';
 if(S.newer)toast('This backup or data came from a newer version.');
 render();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
}
boot();
window.FORM_UI={render,go};
})();
