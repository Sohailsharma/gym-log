/* FORM — UI: rendering, interactions, charts, sheets, timer. */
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
let route='today',trainTab='plan',foodDate=St.ymd(),progRange=84,progEx='',summaryId=null;

/* ---------- feedback ---------- */
let toastT;
function toast(msg,undo){const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${undo?'<button type="button" class="link" id="undo">Undo</button>':''}`;t.hidden=false;
 if(undo)$('#undo').onclick=()=>{t.hidden=true;undo()};clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,undo?6000:2600)}
function buzz(p){try{if(S.settings.vibrate&&navigator.vibrate)navigator.vibrate(p||12)}catch{}}
let ac=null;function unlockAudio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch{}}
function chime(){if(!S.settings.sound||!ac)return;try{[0,.18,.36].forEach((d,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=[784,988,1175][i];o.connect(g);g.connect(ac.destination);const t=ac.currentTime+d;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.25);o.start(t);o.stop(t+.3)})}catch{}}

/* ---------- bottom sheet ---------- */
let lastFocus=null;
function sheet(title,body,onMount){
 lastFocus=document.activeElement;const el=$('#sheet');
 el.innerHTML=`<div class="sh-bg" data-close></div><div class="sh" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="sh-grab" aria-hidden="true"></div><div class="sh-hd"><h2 id="sh-t">${title}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div><div class="sh-body">${body}</div></div>`;
 el.hidden=false;document.body.classList.add('locked');
 const sh=el.querySelector('.sh');requestAnimationFrame(()=>el.classList.add('on'));
 el.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheet);
 if(onMount)onMount(sh);
 const f=sh.querySelector('[autofocus]')||sh.querySelector('.sh-hd button');f&&f.focus({preventScroll:true});
}
function closeSheet(){const el=$('#sheet');if(el.hidden)return;el.classList.remove('on');document.body.classList.remove('locked');setTimeout(()=>{el.hidden=true;el.innerHTML=''},180);if(lastFocus&&lastFocus.focus)try{lastFocus.focus({preventScroll:true})}catch{}}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();if(e.key==='Tab'){const sh=$('#sheet .sh');if(!sh)return;const f=[...sh.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}}});
function confirmSheet(title,text,action,danger,extra=''){return new Promise(res=>{let done=false;
 sheet(esc(title),`<p class="lede">${text}</p>${extra}<div class="row2"><button type="button" class="btn ghost" data-no>Cancel</button><button type="button" class="btn ${danger?'danger':'pri'}" data-yes>${esc(action)}</button></div>`,sh=>{
  sh.querySelector('[data-no]').onclick=()=>{done=true;closeSheet();res(false)};
  sh.querySelector('[data-yes]').onclick=()=>{if(sh.querySelector('[data-gate]')&&sh.querySelector('[data-gate]').value.trim().toUpperCase()!=='RESET'){sh.querySelector('[data-gate]').focus();return}done=true;closeSheet();res(true)};
  $('#sheet .sh-bg').addEventListener('click',()=>{if(!done)res(false)},{once:true});
 })})}

/* ---------- artwork ---------- */
function stipple(canvas,opts={}){if(!canvas)return;const w=canvas.clientWidth||200,h=canvas.clientHeight||200,dpr=Math.min(3,devicePixelRatio||1);canvas.width=w*dpr;canvas.height=h*dpr;const x=canvas.getContext('2d');x.scale(dpr,dpr);
 const ink=getComputedStyle(canvas).color,bg=opts.bg||getComputedStyle(canvas.parentElement).backgroundColor;let sd=opts.seed||11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const L=[-.55,-.6,.58],ln=Math.hypot(...L);
 (opts.spheres||[[.74,.22,.17],[.5,.5,.12],[.8,.68,.2]]).forEach(([cx,cy,cr])=>{const sx=cx*w,sy=cy*h,r=cr*Math.min(w,h)*1.3;
  x.fillStyle=bg;x.beginPath();x.arc(sx,sy,r+.5,0,7);x.fill();x.fillStyle=ink;const n=Math.round(r*r*2.6);
  for(let i=0;i<n;i++){const a=rnd()*6.2832,d=Math.sqrt(rnd()),dx=Math.cos(a)*d,dy=Math.sin(a)*d,nz=Math.sqrt(Math.max(0,1-dx*dx-dy*dy));const sh=Math.max(0,(dx*L[0]+dy*L[1]+nz*L[2])/ln);
   if(rnd()<.95-sh*.85+(d>.94?.3:0))x.fillRect(sx+dx*r,sy+dy*r,.9,.9)}})}

/* ---------- charts (inline SVG, fixed viewBox) ---------- */
function lineChart(pts,{fmt=v=>v,trend=false,goal=null,unit=''}={}){
 const W=340,H=170,pl=36,pr=14,pt=18,pb=24;if(!pts.length)return'';
 const ys=pts.map(p=>p.y).concat(goal!=null?[goal]:[]);let lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo<1){lo-=1;hi+=1}const pad=(hi-lo)*.15;lo-=pad;hi+=pad;
 const t0=pts[0].x,t1=pts[pts.length-1].x,X=t=>pts.length===1?(pl+W-pr)/2:pl+(t-t0)/(t1-t0||1)*(W-pl-pr),Y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);
 let s=`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img">`;
 [lo+pad,hi-pad].forEach(v=>{s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${pl-6}" y="${Y(v)+4}" text-anchor="end">${esc(fmt(v))}</text>`});
 if(goal!=null)s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(goal)}" y2="${Y(goal)}" class="goal"/>`;
 if(pts.length>1)s+=`<polyline class="ln" points="${pts.map(p=>X(p.x)+','+Y(p.y)).join(' ')}"/>`;
 if(trend&&pts.length>=5){const tr=pts.map((p,i)=>{const w=pts.slice(Math.max(0,i-6),i+1);return{x:p.x,y:w.reduce((a,q)=>a+q.y,0)/w.length}});s+=`<polyline class="tr" points="${tr.map(p=>X(p.x)+','+Y(p.y)).join(' ')}"/>`}
 s+=pts.map((p,i)=>`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${i===pts.length-1?4.5:3}" class="${i===pts.length-1?'pt last':'pt'}"><title>${esc(p.label||'')}</title></circle>`).join('');
 const L=pts[pts.length-1];s+=`<text x="${X(L.x)}" y="${Y(L.y)-10}" text-anchor="${pts.length===1?'middle':'end'}" class="lab">${esc(fmt(L.y))}${unit}</text>`;
 const dl=t=>esc(new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short'}));
 s+=`<text x="${X(t0)}" y="${H-6}" text-anchor="${pts.length===1?'middle':'start'}">${dl(t0)}</text>`;if(pts.length>1)s+=`<text x="${X(t1)}" y="${H-6}" text-anchor="end">${dl(t1)}</text>`;
 return s+'</svg>'}
function bars(items,{goal=null,max=null,fmt=v=>Math.round(v)}={}){ // items:[{label,v,hl}]
 const mx=max||Math.max(1,goal||0,...items.map(i=>i.v))*1.1;
 return`<div class="bars" style="--n:${items.length}">${goal!=null?`<span class="bgoal" style="bottom:calc(22px + ${goal/mx*100}% * .72)"></span>`:''}${items.map(i=>`<div class="bc ${i.hl?'hl':''} ${goal!=null&&i.v>=goal?'hit':''}"><span class="bv">${i.v?esc(fmt(i.v)):''}</span><i style="height:${Math.max(2,i.v/mx*72)}%"></i><span class="bl">${esc(i.label)}</span></div>`).join('')}</div>`}
const meter=(v,goal,label,unit,cls='')=>`<div class="meter ${cls}"><div class="mt"><span class="mv">${Math.round(v).toLocaleString()}<small>${unit}</small></span><span class="mg">of ${Math.round(goal).toLocaleString()} ${label}</span></div><div class="track"><i style="width:${Math.min(100,goal?v/goal*100:0)}%"></i></div><p class="mr">${v>=goal?(label==='kcal'?'Target reached':'Protein target reached'):`${Math.round(goal-v).toLocaleString()} ${unit==='g'?'g protein':'kcal'} to go`}</p></div>`;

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
function greeting(){const h=new Date().getHours();return h<5?'Late night':h<12?'Good morning':h<17?'Good afternoon':'Good evening'}
function vToday(){
 const today=St.ymd(),nd=St.nextDay(),act=S.active,doneToday=S.sessions.filter(s=>s.date===today),tt=St.dayTotals(today),tg=St.targetsFor(today),w=weekModel();
 const planned=S.plan[today],anyPlan=w.days.some(d=>d.state==='plan');
 let hero;
 if(act){const ex=act.items.reduce((a,it)=>a+it.sets.filter(s=>s.kind==='work').length,0),dn=act.items.reduce((a,it)=>a+it.sets.filter(s=>s.kind==='work'&&s.done).length,0);
  hero=`<section class="hero live grain"><div class="h-top"><p class="eyebrow">${act.pausedAt?'Paused':'In progress'}</p><p class="meta">${dn} of ${ex} sets · <span data-live="elapsed">${mmss(St.sessionDuration(act)/1000)}</span></p></div><div class="h-letter" aria-hidden="true">${esc(act.day)}</div><canvas class="art"></canvas><h2 class="h-title">${esc(act.title||'')}</h2><button type="button" class="btn big hot" data-a="go-train">Resume workout</button></section>`}
 else if(doneToday.length){const s=doneToday[0];
  hero=`<section class="hero done grain"><div class="h-top"><p class="eyebrow">Session complete</p><p class="meta">${fmtDate(s.date)}</p></div><div class="h-letter" aria-hidden="true">${esc(s.day)}</div><canvas class="art"></canvas><h2 class="h-title">Nice work.</h2>
  <dl class="h-stats"><div><dt>Sets</dt><dd>${St.sessionSets(s)}</dd></div><div><dt>Time</dt><dd>${dur(St.sessionDuration(s))}</dd></div><div><dt>Volume</dt><dd>${Math.round(+U.show(St.sessionVolume(s))||0).toLocaleString()}<small>${U.label()}</small></dd></div></dl>
  <p class="h-next">Next time: <b>${esc(nd.id)} · ${esc(nd.title)}</b></p></section>`}
 else{const exs=nd.slots.map((id,ix)=>St.exById((S.program.subs||{})[nd.id+':'+ix]||id));const est=Math.round(exs.reduce((a,e)=>a+e.sets*((+e.rest||60)+45),0)/300)*5;
  const rest=anyPlan&&!planned;
  hero=`<section class="hero grain"><div class="h-top"><p class="eyebrow">${rest?'Rest day, if you like':'Up next'}</p><p class="meta">${exs.length} exercises · ~${est} min</p></div><div class="h-letter" aria-hidden="true">${esc(nd.id)}</div><canvas class="art"></canvas>
  <h2 class="h-title">${esc(nd.title)}</h2><div class="h-ics">${exs.map(e=>icon(e,'xs')).join('')}</div>
  <button type="button" class="btn big hot" data-a="start" data-d="${esc(nd.id)}">Start workout ${esc(nd.id)}</button>${rest?'<p class="h-note">Nothing is missed: '+esc(nd.id)+' stays next until you train.</p>':''}</section>`}
 const last=S.sessions[0];
 const prog=(()=>{const out=[];for(const s of S.sessions.slice(0,6))for(const it of s.items){if(out.find(o=>o.ex===it.ex))continue;const h=St.history(it.ex);if(h.length<2)continue;const a=St.bestOf(h[h.length-1].it),b=St.bestOf(h[0].it);if(a&&b&&b.w!=null&&a.w!=null)out.push({ex:it.ex,from:a.w,to:b.w})}return out.slice(0,3)})();
 return`<header class="hd"><div><p class="meta">${esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))}</p><p class="greet">${greeting()}</p></div><button type="button" class="icon-btn" data-a="settings" aria-label="Settings">${GEAR}</button></header>
 <h1 class="headline">Your training,<br><em>in motion.</em></h1>
 ${S.migrated&&!S.migratedSeen?`<div class="note">Your earlier logs came across: ${S.migrated.sessions} workouts and ${S.migrated.entries} food entries. <button type="button" class="link" data-a="mig-ok">OK</button></div>`:''}
 ${hero}
 <section class="panel"><div class="ph"><h3>Today's fuel</h3><span class="tag">${St.dayType(today)==='train'?'Training day':'Rest day'}</span></div>
  <div class="meters">${meter(tt.kcal,tg.kcal,'kcal','','kcal')}${meter(tt.p,tg.p,'g protein','g','prot')}</div>
  <div class="row2"><button type="button" class="btn" data-a="go-food">Add food</button><button type="button" class="btn ghost" data-a="weigh">Log weight</button></div></section>
 <section class="panel"><div class="ph"><h3>This week</h3><span class="num-l">${w.count}<small>/${w.target}</small></span></div>${weekStrip(false)}
  <p class="fine">${w.count>=w.target?'Weekly target met. Anything extra is a bonus.':w.count?`${w.target-w.count} more to reach your target, whenever suits.`:'Three sessions, any days you like.'}</p></section>
 ${last||prog.length?`<section class="panel"><div class="ph"><h3>Lately</h3><button type="button" class="link" data-a="go-progress">Progress →</button></div>
  ${last?`<div class="li"><span class="letter-b">${esc(last.day)}</span><div class="sp"><b>${esc(last.title||'Workout '+last.day)}</b><p class="fine">${fmtDate(last.date)} · ${St.sessionSets(last)} sets · ${dur(St.sessionDuration(last))}</p></div></div>`:''}
  ${prog.map(p=>{const ex=St.exById(p.ex);const d=p.to-p.from;return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(p.from)} → ${U.show(p.to)} ${U.label()}</p></div><span class="delta ${d>0?'up':''}">${d>0?'+':''}${U.show(Math.abs(d))&&(d<0?'−':'')+U.show(Math.abs(d))}</span></div>`}).join('')}</section>`:''}
 ${!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone&&!localStorage.getItem('form-install-hide')?`<section class="panel quiet"><div class="ph"><h3>Put FORM on your Home Screen</h3><button type="button" class="link" data-a="install-hide">Hide</button></div><p class="fine">In Safari, tap Share, then “Add to Home Screen”. It then opens full screen and works offline.</p></section>`:''}`;
}

/* ---------- TRAIN ---------- */
function vTrain(){
 if(summaryId)return vSummary();
 if(S.active)return vActive();
 const seg=`<div class="seg" role="tablist">${[['plan','Plan'],['history','History']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${trainTab===k}" data-a="ttab" data-k="${k}">${l}</button>`).join('')}</div>`;
 let h=`<header class="hd"><div><p class="meta">A → B → C, in order</p><h1 class="title">Train</h1></div></header>${seg}`;
 if(trainTab==='history'){
  if(!S.sessions.length)return h+`<section class="empty"><div class="big-num">0</div><p>No workouts yet. Your first finished session shows up here.</p></section>`;
  return h+`<section class="panel flat">${S.sessions.map(s=>`<button type="button" class="li btnrow" data-a="session" data-id="${esc(s.id)}"><span class="letter-b">${esc(s.day)}</span><div class="sp"><b>${esc(s.title||'Workout '+s.day)}</b><p class="fine">${fmtDate(s.date)} · ${St.sessionSets(s)} sets · ${dur(St.sessionDuration(s))}${s.migrated?' · imported':''}</p></div><span class="chev">›</span></button>`).join('')}</section>`}
 const nd=St.nextDay();
 h+=`<section class="panel"><div class="ph"><h3>Plan your week</h3><span class="num-l">${weekModel().count}<small>/${S.settings.weeklyTarget}</small></span></div>${weekStrip(true)}<p class="fine">Tap days you expect to train. Letters follow the A → B → C order and never skip a workout.</p></section>`;
 h+=S.program.days.map((d,di)=>{const exs=d.slots.map((id,ix)=>({ex:St.exById((S.program.subs||{})[d.id+':'+ix]||id),ix,sub:!!(S.program.subs||{})[d.id+':'+ix],orig:id}));
  return`<section class="wk-card ${d.id===nd.id?'next':''}"><div class="wk-hd"><span class="wk-l" aria-hidden="true">${esc(d.id)}</span><div class="sp"><p class="eyebrow">${d.id===nd.id?'Next up':'Workout '+esc(d.id)}</p><h2>${esc(d.title)}</h2></div></div>
  <ol class="exlist">${exs.map(({ex,ix,sub,orig})=>`<li><button type="button" class="exrow" data-a="exsheet" data-ex="${esc(ex.id)}" data-day="${esc(d.id)}" data-ix="${ix}">${icon(ex,'sm')}<span class="sp"><b>${esc(ex.name)}</b><span class="fine">${ex.sets} × ${ex.lo}–${ex.hi} · rest ${mmss(ex.rest)}${sub?' · swapped for '+esc(St.exById(orig).name):''}</span></span><span class="chev">›</span></button></li>`).join('')}</ol>
  <button type="button" class="btn ${d.id===nd.id?'hot':''} wide" data-a="start" data-d="${esc(d.id)}">Start ${esc(d.id)}</button></section>`}).join('');
 return h;
}
function progressNote(ex,lastP){
 if(!lastP)return`<p class="pn empty-n">No previous result yet. Pick a weight you can do for ${ex.lo}–${ex.hi} clean reps.</p>`;
 const ev=St.evaluate(lastP.it,ex);const reps=St.workSets(lastP.it).map(s=>s.r).join(' / ');
 if(ev.state==='ready')return`<div class="pn ready"><p><b>Target reached</b> last time (${reps}). Consider ${U.show(ev.to)} ${U.label()} today.</p><div class="pn-a"><button type="button" class="btn sm hot" data-a="bump" data-to="${ev.to}">Use ${U.show(ev.to)}</button><button type="button" class="btn sm ghost" data-a="nobump">Not today</button></div></div>`;
 return`<p class="pn">Build reps: <b>${reps}</b> → aim for ${ex.hi} on every set at ${U.show(ev.w)} ${U.label()}.</p>`;
}
function vActive(){
 const a=S.active;const tot=a.items.reduce((n,it)=>n+(it.skipped?0:it.sets.filter(s=>s.kind==='work').length),0),dn=a.items.reduce((n,it)=>n+it.sets.filter(s=>s.kind==='work'&&s.done).length,0);
 let h=`<div class="act-bar"><span class="letter-b">${esc(a.day)}</span><div class="sp"><b>${esc(a.title||'Workout')}</b><p class="fine"><span data-live="elapsed">${mmss(St.sessionDuration(a)/1000)}</span>${a.pausedAt?' · paused':''} · ${dn}/${tot} sets</p></div>
  <button type="button" class="btn sm ghost" data-a="${a.pausedAt?'resume':'pause'}">${a.pausedAt?'Resume':'Pause'}</button><button type="button" class="btn sm pri" data-a="finish">Finish</button></div>
  <div class="prog-bar" aria-hidden="true"><i style="width:${tot?dn/tot*100:0}%"></i></div>`;
 h+=a.items.map((it,i)=>{const ex=St.exById(it.ex);const lp=St.lastPerf(it.ex,a.id);const lw=lp?lp.it.sets.filter(s=>s.kind==='work'):[];let wi=0;
  const full=it.sets.filter(s=>s.kind==='work').every(s=>s.done)&&it.sets.some(s=>s.kind==='work');
  return`<section class="exc g-${ex.group} ${it.skipped?'skipped':''} ${full?'full':''}" id="it-${esc(it.id)}"><div class="exc-hd">${icon(ex)}<div class="sp"><h3>${esc(ex.name)}</h3><p class="fine">${ex.sets} × ${ex.lo}–${ex.hi} reps · rest ${mmss(ex.rest)}${it.sub||it.ex!==it.orig?` · <span class="subtag">swap for ${esc(St.exById(it.orig).name)}</span>`:''}</p></div><button type="button" class="icon-btn" data-a="exmenu" data-i="${i}" aria-label="Options for ${esc(ex.name)}">${DOTS}</button></div>
  ${it.skipped?`<p class="pn">Skipped today. <button type="button" class="link" data-a="unskip" data-i="${i}">Undo</button></p>`:`
  ${progressNote(ex,lp)}
  ${lp?`<p class="prev">Last time · ${fmtDate(lp.s.date)}: ${lw.map(s=>`${U.show(s.w)}×${s.r}`).join(' · ')}</p>`:''}
  <div class="sets"><div class="set-h"><span>Set</span><span>${U.label()}</span><span>Reps</span><span>Prev</span><span></span></div>
  ${it.sets.map((s,j)=>{const wk=s.kind==='work';const pv=wk?lw[wi++]:null;return`<div class="set ${s.done?'done':''} ${wk?'':'warm'}"><span class="sl">${wk?wi:'W'}</span>
   <input type="text" inputmode="decimal" enterkeyhint="next" aria-label="${wk?'Set '+wi:'Warm-up'} weight in ${U.label()}" data-f="w" data-i="${i}" data-j="${j}" value="${esc(U.show(s.w))}" placeholder="${pv?esc(U.show(pv.w)):'–'}">
   <input type="text" inputmode="numeric" enterkeyhint="done" aria-label="${wk?'Set '+wi:'Warm-up'} reps" data-f="r" data-i="${i}" data-j="${j}" value="${s.r??''}" placeholder="${pv?pv.r:(wk?ex.lo+'–'+ex.hi:'')}">
   <span class="pv">${pv?`${esc(U.show(pv.w))}×${pv.r}`:'—'}</span>
   <button type="button" class="tick" data-a="tick" data-i="${i}" data-j="${j}" aria-pressed="${s.done}" aria-label="${s.done?'Undo':'Complete'} ${wk?'set '+wi:'warm-up'}">${CHECK}</button></div>`}).join('')}</div>
  <div class="exc-ft"><button type="button" class="btn sm" data-a="addset" data-i="${i}">+ Set</button><button type="button" class="btn sm ghost" data-a="addwarm" data-i="${i}">+ Warm-up</button>${it.sets.length>1?`<button type="button" class="btn sm ghost" data-a="rmset" data-i="${i}">− Set</button>`:''}<span class="sp"></span><button type="button" class="btn sm ghost" data-a="rest" data-s="${ex.rest}">Rest ${mmss(ex.rest)}</button></div>`}
  </section>`}).join('');
 h+=`<section class="panel"><label class="lbl" for="note">Session note</label><textarea id="note" data-f="note" rows="2" placeholder="How did it feel?">${esc(a.note||'')}</textarea></section>
 <div class="row2 end"><button type="button" class="btn ghost danger-t" data-a="abandon">Discard workout</button><button type="button" class="btn big pri" data-a="finish">Finish workout</button></div>`;
 return h;
}
function vSummary(){
 const s=S.sessions.find(x=>x.id===summaryId);if(!s){summaryId=null;return vTrain()}
 return`<section class="sum grain"><p class="eyebrow">Workout ${esc(s.day)} · ${fmtDate(s.date)}</p><h1 class="done-h">Done.</h1><canvas class="art"></canvas>
 <dl class="h-stats"><div><dt>Working sets</dt><dd>${St.sessionSets(s)}</dd></div><div><dt>Time</dt><dd>${dur(St.sessionDuration(s))}</dd></div><div><dt>Volume</dt><dd>${Math.round(+U.show(St.sessionVolume(s))||0).toLocaleString()}<small>${U.label()}</small></dd></div></dl></section>
 ${(s.prs||[]).length?`<section class="panel pr"><div class="ph"><h3>New personal records</h3></div>${s.prs.map(p=>{const ex=St.exById(p.ex);return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(p.w)} ${U.label()} × ${p.r} (best estimated strength so far)</p></div></div>`}).join('')}</section>`:''}
 ${(s.recs||[]).length?`<section class="panel"><div class="ph"><h3>Ready to progress</h3></div><p class="fine">You hit the top of the range on every working set. Pick what happens next time.</p>${s.recs.map(r=>{const ex=St.exById(r.ex);return`<div class="rec">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${U.show(r.from)} → <b>${U.show(r.to)} ${U.label()}</b></p></div>${r.state==='pending'?`<div class="rec-a"><button type="button" class="btn sm hot" data-a="rec" data-c="accept" data-ex="${esc(r.ex)}">Accept</button><button type="button" class="btn sm ghost" data-a="rec" data-c="later" data-ex="${esc(r.ex)}">Later</button><button type="button" class="btn sm ghost" data-a="rec-custom" data-ex="${esc(r.ex)}">Other</button></div>`:`<span class="tag">${r.state==='later'?'Postponed':'New working weight saved'}</span>`}</div>`}).join('')}</section>`:''}
 <section class="panel"><div class="ph"><h3>What you did</h3></div>${s.items.map(it=>{const ex=St.exById(it.ex);return`<div class="li">${icon(ex,'sm')}<div class="sp"><b>${esc(ex.name)}</b><p class="fine">${it.skipped?'Skipped':St.workSets(it).map(x=>`${U.show(x.w)}×${x.r}`).join(' · ')}</p></div></div>`}).join('')}</section>
 <button type="button" class="btn big pri wide" data-a="sum-close">Back to Today</button>`;
}

/* ---------- FOOD ---------- */
const MEALS=[['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snacks','Snacks']];
function vFood(){
 const d=foodDate,isT=d===St.ymd(),tt=St.dayTotals(d),tg=St.targetsFor(d),es=St.dayEntries(d),dt=St.dayType(d),wd=St.pd(d).getDay();
 const hasTpl=es.some(e=>['breakfast','lunch','dinner'].includes(e.meal));
 let h=`<header class="hd"><div><p class="meta">Estimates, not lab values</p><h1 class="title">Food</h1></div><button type="button" class="icon-btn" data-a="foods" aria-label="Food library">${'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>'}</button></header>
 <div class="datenav"><button type="button" class="icon-btn" data-a="fd" data-n="-1" aria-label="Previous day">‹</button><b>${isT?'Today':esc(fmtDate(d,{weekday:'long',day:'numeric',month:'short'}))}</b><button type="button" class="icon-btn" data-a="fd" data-n="1" aria-label="Next day" ${isT?'disabled':''}>›</button></div>
 <div class="seg small" role="radiogroup" aria-label="Day type">${[['train','Training day'],['rest','Rest day']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${dt===k}" data-a="daytype" data-k="${k}">${l}</button>`).join('')}</div>
 <section class="panel"><div class="meters">${meter(tt.kcal,tg.kcal,'kcal','','kcal')}${meter(tt.p,tg.p,'g protein','g','prot')}</div></section>
 <div class="quick">${!hasTpl&&wd>0&&wd<6?`<button type="button" class="btn" data-a="tpl">Log weekday meals</button>`:''}<button type="button" class="btn ghost" data-a="copyday">Copy previous day</button><button type="button" class="btn ghost" data-a="meals">Saved meals</button></div>`;
 h+=MEALS.map(([k,l])=>{const list=es.filter(e=>e.meal===k);const t=list.reduce((a,e)=>({kcal:a.kcal+(+e.kcal||0),p:a.p+(+e.p||0)}),{kcal:0,p:0});const share=S.settings.mealSplit[k]||0;
  return`<section class="meal"><div class="meal-hd"><h3>${l}</h3><span class="fine">${Math.round(t.kcal)} / ~${Math.round(tg.kcal*share)} kcal · ${r1(t.p)} g</span></div>
  ${list.map(e=>`<button type="button" class="food-row" data-a="entry" data-id="${esc(e.id)}"><span class="sp"><b>${esc(e.name)}</b><span class="fine">${e.manual?'':`${r1(e.qty)} ${e.unit==='g'?'g':(e.qty==1?'serving':'servings')} · `}${Math.round(e.kcal)} kcal</span></span><span class="fp">${r1(e.p)}<small>g</small></span></button>`).join('')}
  <div class="meal-ft"><button type="button" class="btn sm" data-a="add" data-m="${k}">+ Add</button>${list.length?`<button type="button" class="btn sm ghost" data-a="savemeal" data-m="${k}">Save as meal</button>`:''}</div></section>`}).join('');
 return h+`<p class="fine pad">Values are editable estimates. They depend on ingredients, portion sizes and cooking.</p>`;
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
  <details class="batch"><summary>Recipe batch calculator</summary><p class="fine">For homemade dishes like khichdi: add up the whole pot, weigh it cooked, and FORM works out per 100 g.</p><div class="grid3"><div><label class="lbl" for="bk">Pot kcal</label><input id="bk" inputmode="decimal"></div><div><label class="lbl" for="bp">Pot protein g</label><input id="bp" inputmode="decimal"></div><div><label class="lbl" for="bw">Cooked g</label><input id="bw" inputmode="decimal"></div></div><button type="button" class="btn sm" data-batch>Fill per 100 g</button></details>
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
 let h=`<header class="hd"><div><p class="meta">Real entries only</p><h1 class="title">Progress</h1></div></header>${seg}`;
 const lw=S.weights[0];
 h+=`<section class="panel"><div class="ph"><h3>Body weight</h3><button type="button" class="btn sm" data-a="weigh">+ Log</button></div>
  ${lw?`<p class="kpi">${U.show(lw.kg)}<small>${U.label()}</small></p><p class="fine">Last logged ${fmtDate(lw.date)}${ws.length>=2?` · ${(()=>{const d=ws[ws.length-1].kg-ws[0].kg;return(d>=0?'+':'−')+U.show(Math.abs(d))+' '+U.label()+' over this range'})()}`:''}</p>`:''}
  ${ws.length>=2?lineChart(ws.map(w=>({x:St.pd(w.date).getTime(),y:+U.show(w.kg),label:fmtDate(w.date)})),{trend:true,fmt:v=>r1(v)}):`<p class="fine">${ws.length?'One more entry and a chart appears.':'No entries yet. Weigh in at a similar time of day; for maintenance the long-term average matters more than any single day.'}</p>`}
  ${ws.length>=5?'<p class="fine">Solid line: entries. Dashed: 7-entry average.</p>':''}
  ${S.weights.length?`<details class="hist"><summary>All entries (${S.weights.length})</summary>${S.weights.map(w=>`<div class="li"><div class="sp"><b>${U.show(w.kg)} ${U.label()}</b><p class="fine">${fmtDate(w.date)}${w.note?' · '+esc(w.note):''}</p></div><button type="button" class="btn sm ghost" data-a="rmw" data-id="${esc(w.id)}">Delete</button></div>`).join('')}</details>`:''}</section>`;
 // lifts
 const used=[];S.sessions.forEach(s=>s.items.forEach(it=>{if(St.workSets(it).length&&!used.includes(it.ex))used.push(it.ex)}));
 if(!used.includes(progEx))progEx=used[0]||'';
 h+=`<section class="panel"><div class="ph"><h3>Lifts</h3></div>`;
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
 h+=`<section class="panel"><div class="ph"><h3>Consistency</h3><span class="tag">${S.sessions.length} sessions total</span></div>${bars(weeks,{goal:S.settings.weeklyTarget,max:Math.max(S.settings.weeklyTarget+1,...weeks.map(w=>w.v))})}<p class="fine">Sessions per week, last 12 weeks. Target reached in ${hit} of the last 4 weeks.</p></section>`;
 // nutrition
 const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=St.ymd(d);const t=St.dayTotals(k);days.push({k,label:d.toLocaleDateString(undefined,{weekday:'narrow'}),kcal:t.kcal,p:t.p,logged:St.dayEntries(k).length>0})}
 const logged=days.filter(d=>d.logged);
 h+=`<section class="panel"><div class="ph"><h3>Nutrition</h3><span class="tag">${logged.length} of 14 days logged</span></div>${logged.length?`<p class="lbl">Protein (g)</p>${bars(days.map(d=>({label:d.label,v:d.p,hl:d.k===St.ymd()})),{goal:S.settings.targets.train.p})}<p class="lbl">Calories</p>${bars(days.map(d=>({label:d.label,v:d.kcal,hl:d.k===St.ymd()})),{goal:S.settings.targets.train.kcal})}<p class="fine">Lines show your training-day targets. Averages on logged days: ${Math.round(logged.reduce((a,d)=>a+d.kcal,0)/logged.length).toLocaleString()} kcal, ${Math.round(logged.reduce((a,d)=>a+d.p,0)/logged.length)} g protein.</p>`:'<p class="fine">Log food for a few days to see intake history.</p>'}</section>`;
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
 sheet(esc(ex.name),`<div class="menu"><button type="button" data-m="up" ${i===0?'disabled':''}>Move up</button><button type="button" data-m="down" ${i===S.active.items.length-1?'disabled':''}>Move down</button><button type="button" data-m="skip">${it.skipped?'Un-skip':'Skip today'}</button><button type="button" data-m="hist">History & settings</button></div>
  <h3 class="sub-h">Substitute for this session</h3><select id="sub" aria-label="Substitute exercise"><option value="">Choose…</option><optgroup label="Same muscle group">${same.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup><optgroup label="Other">${other.map(e=>`<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup></select><div class="row2"><button type="button" class="btn" data-m="sub">Swap</button></div>`,sh=>{
  sh.addEventListener('click',async e=>{const b=e.target.closest('[data-m]');if(!b)return;const m=b.dataset.m,L=S.active.items;
   if(m==='up'&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];
   if(m==='down'&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];
   if(m==='skip')it.skipped=!it.skipped;
   if(m==='hist'){exSheet(it.ex);return}
   if(m==='sub'){const v=sh.querySelector('#sub').value;if(!v)return;const nx=St.exById(v);const pr=S.prog[v]||{};const lp=St.lastPerf(v);const lw=lp?St.workSets(lp.it):[];
    if(it.sets.some(s=>s.done)&&!await confirmSheet('Swap this exercise?','Sets you already ticked for it will be cleared from this session.','Swap',true))return;
    Object.assign(it,{ex:v,sub:v!==it.orig,skipped:false,sets:Array.from({length:nx.sets},(_,j)=>({id:St.uid('s'),kind:'work',w:pr.ww!=null?pr.ww:(lw[j]||lw[lw.length-1]||{}).w??null,r:null,done:false}))})}
   St.saveActive(true);closeSheet();render()});
 });
}

/* ---------- settings ---------- */
function settingsSheet(){
 const s=S.settings,T=s.targets,inc=s.increments;
 const kinds=[['upper-bar','Upper-body barbell'],['lower-bar','Lower-body barbell'],['db','Dumbbell'],['machine','Machine / cable'],['iso','Isolation']];
 sheet('Settings',`<p class="lbl">Appearance</p><div class="seg small" role="radiogroup">${[['system','System'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${s.theme===k}" data-theme="${k}">${l}</button>`).join('')}</div>
 <p class="lbl">Units</p><div class="seg small" role="radiogroup">${[['kg','Kilograms'],['lb','Pounds']].map(([k,l])=>`<button type="button" role="radio" aria-checked="${s.units===k}" data-units="${k}">${l}</button>`).join('')}</div>
 <p class="lbl">Targets (editable starting points, not prescriptions)</p>
 <div class="grid2"><div><label class="lbl" for="tk">Training day kcal</label><input id="tk" inputmode="numeric" value="${T.train.kcal}"></div><div><label class="lbl" for="tp">Training day protein g</label><input id="tp" inputmode="numeric" value="${T.train.p}"></div><div><label class="lbl" for="rk">Rest day kcal</label><input id="rk" inputmode="numeric" value="${T.rest.kcal}"></div><div><label class="lbl" for="rp">Rest day protein g</label><input id="rp" inputmode="numeric" value="${T.rest.p}"></div><div><label class="lbl" for="wt">Sessions per week</label><input id="wt" inputmode="numeric" value="${s.weeklyTarget}"></div></div>
 <p class="lbl">Suggested weight jumps (${U.label()})</p><div class="grid2">${kinds.map(([k,l])=>`<div><label class="lbl" for="inc-${k}">${l}</label><input id="inc-${k}" inputmode="decimal" value="${esc(U.show(inc[k]))}"></div>`).join('')}</div>
 <label class="toggle"><input type="checkbox" id="snd" ${s.sound?'checked':''}> Timer sound</label><label class="toggle"><input type="checkbox" id="vib" ${s.vibrate?'checked':''}> Vibration (where the phone supports it)</label>
 <div class="row2"><button type="button" class="btn pri" data-save>Save settings</button></div>
 <h3 class="sub-h">Backup</h3><p class="fine">Your data lives only on this device (${S.storage==='indexeddb'?'IndexedDB':'local storage'}). Clearing Safari website data or deleting the app erases it, so export a backup now and then.</p>
 <div class="row2"><button type="button" class="btn" data-export>Export backup</button><button type="button" class="btn ghost" data-copy>Copy as text</button></div>
 <label class="btn ghost wide file">Restore from backup…<input type="file" id="imp" accept="application/json,.json" hidden></label>
 <p class="fine">Restoring replaces everything on this device with the backup's contents, after you confirm.</p>
 <button type="button" class="btn ghost danger-t wide" data-reset>Reset all data…</button>
 <h3 class="sub-h">Install on iPhone</h3><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b> (square with arrow).</li><li>Choose <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol><p class="fine">After the first load it works offline. Rest-timer alerts only sound while the app is open; it can't send notifications in the background.</p>
 <p class="fine">${esc(D.APP_NAME)} · data schema v1 · no accounts, no tracking, nothing leaves your phone.</p>`,sh=>{
  sh.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.theme){s.theme=b.dataset.theme;applyTheme();sh.querySelectorAll('[data-theme]').forEach(x=>x.setAttribute('aria-checked',x.dataset.theme===s.theme));await St.kv('settings',s);render()}
   if(b.dataset.units){s.units=b.dataset.units;await St.kv('settings',s);closeSheet();render();settingsSheet()}
   if('save' in b.dataset){const n=id=>St.num(sh.querySelector(id).value);const vals=[n('#tk'),n('#tp'),n('#rk'),n('#rp')];if(vals.some(v=>v==null||v<0||v>20000)){toast('Check the targets');return}
    s.targets={train:{kcal:vals[0],p:vals[1]},rest:{kcal:vals[2],p:vals[3]}};const wt=Math.round(n('#wt'));s.weeklyTarget=wt>=1&&wt<=14?wt:3;
    kinds.forEach(([k])=>{const v=U.parse(sh.querySelector('#inc-'+k).value);if(v!=null)s.increments[k]=v});s.sound=sh.querySelector('#snd').checked;s.vibrate=sh.querySelector('#vib').checked;
    await St.kv('settings',s);closeSheet();render();toast('Settings saved')}
   if('export' in b.dataset){const data=await St.exportData();const blob=new Blob([JSON.stringify(data,null,1)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`form-backup-${St.ymd()}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast('Backup file created')}
   if('copy' in b.dataset){try{await navigator.clipboard.writeText(JSON.stringify(await St.exportData()));toast('Backup copied. Paste it into Notes to keep it.')}catch{toast('Copy was blocked. Use Export instead.')}}
   if('reset' in b.dataset){if(!await confirmSheet('Reset all data?','This deletes every workout, food entry, weight and setting on this device. Type RESET to confirm.','Delete everything',true,'<input data-gate aria-label="Type RESET" placeholder="RESET" autocomplete="off">'))return;await St.resetAll();applyTheme();route='today';location.hash='#today';render();toast('All data reset')}});
  sh.querySelector('#imp').onchange=async e=>{const file=e.target.files[0];if(!file)return;let b;try{b=JSON.parse(await file.text())}catch{toast('That file is not valid JSON. Nothing was changed.');return}
   const errs=St.validateBackup(b);if(errs.length){sheet('Can’t restore this file',`<p class="lede">Nothing was changed.</p><ul>${errs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`);return}
   const d=b.data;if(!await confirmSheet('Restore this backup?',`From ${esc(new Date(b.exportedAt).toLocaleString())}: ${(d.sessions||[]).length} workouts, ${(d.entries||[]).length} food entries, ${(d.weights||[]).length} weights. Everything currently on this device will be replaced.`,'Replace and restore',true))return;
   await St.restore(b);applyTheme();render();toast('Backup restored')};
 });
}
function applyTheme(){const t=S.settings.theme;try{localStorage.setItem('form-theme',JSON.stringify(t))}catch{}if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;else delete document.documentElement.dataset.theme;
 const dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.querySelector('meta[name=theme-color]').content=dark?'#1d1418':'#f6f2e9'}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{applyTheme();render()});

/* ---------- rest timer (timestamp based) ---------- */
function timerLeft(){const t=S.timer;if(!t)return 0;return t.paused?t.left:(t.endAt-Date.now())/1000}
function startTimer(sec){unlockAudio();S.timer={endAt:Date.now()+sec*1000,dur:sec,paused:false,left:sec,fired:false};St.kv('timer',S.timer);drawTimer()}
function drawTimer(){const el=$('#timer');const t=S.timer;if(!t){el.hidden=true;document.body.classList.remove('has-timer');return}
 el.hidden=false;document.body.classList.add('has-timer');const left=timerLeft();
 el.classList.toggle('end',left<=0);
 el.innerHTML=`<div class="tm-bar"><i style="width:${Math.max(0,Math.min(100,left/t.dur*100))}%"></i></div><div class="tm-row"><div class="tm-t"><span class="lbl">${left<=0?'Rest over':t.paused?'Paused':'Rest'}</span><b id="tmv">${mmss(Math.max(0,Math.ceil(left)))}</b></div>
  <div class="tm-p">${[60,90,120,180].map(s=>`<button type="button" data-ts="${s}" aria-label="Restart at ${s} seconds">${s}</button>`).join('')}</div>
  <div class="tm-c"><button type="button" data-tc="toggle" aria-label="${t.paused?'Resume':'Pause'} timer">${t.paused?'▶':'❚❚'}</button><button type="button" data-tc="reset" aria-label="Reset timer">↺</button><button type="button" data-tc="close" aria-label="Close timer">✕</button></div></div>`}
$('#timer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=S.timer;
 if(b.dataset.ts)return startTimer(+b.dataset.ts);
 if(b.dataset.tc==='toggle'){if(t.paused){t.endAt=Date.now()+t.left*1000;t.paused=false}else{t.left=timerLeft();t.paused=true}}
 if(b.dataset.tc==='reset'){t.endAt=Date.now()+t.dur*1000;t.left=t.dur;t.fired=false}
 if(b.dataset.tc==='close'){S.timer=null}
 St.kv('timer',S.timer);drawTimer()});
setInterval(()=>{const t=S.timer;if(t){const left=timerLeft();const v=$('#tmv');if(v)v.textContent=mmss(Math.max(0,Math.ceil(left)));const bar=$('#timer .tm-bar i');if(bar)bar.style.width=Math.max(0,left/t.dur*100)+'%';
  if(left<=0&&!t.fired){t.fired=true;St.kv('timer',t);drawTimer();chime();buzz([200,100,200])}if(left<-120){S.timer=null;St.kv('timer',null);drawTimer()}}
 document.querySelectorAll('[data-live=elapsed]').forEach(el=>{if(S.active)el.textContent=mmss(St.sessionDuration(S.active)/1000)})},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){drawTimer();if(route==='today')render()}});

/* ---------- actions ---------- */
async function act(a,b){
 const i=+b.dataset.i,j=+b.dataset.j;
 switch(a){
 case'settings':return settingsSheet();
 case'mig-ok':S.migratedSeen=true;return render();
 case'install-hide':localStorage.setItem('form-install-hide','1');return render();
 case'go-train':return go('train');case'go-food':foodDate=St.ymd();return go('food');case'go-progress':return go('progress');
 case'weigh':return weighSheet();
 case'start':{if(S.active){go('train');return}unlockAudio();St.startSession(b.dataset.d);summaryId=null;go('train');window.scrollTo(0,0);return}
 case'ttab':trainTab=b.dataset.k;return render();
 case'plan':{const k=b.dataset.k;if(St.pd(k)<St.pd(St.ymd()))return;if(S.plan[k])delete S.plan[k];else S.plan[k]=true;await St.kv('plan',S.plan);return render()}
 case'session':return sessionSheet(b.dataset.id);
 case'exsheet':return exSheet(b.dataset.ex,b.dataset.day,b.dataset.ix!=null?+b.dataset.ix:undefined);
 case'exmenu':return exMenu(i);
 case'unskip':S.active.items[i].skipped=false;St.saveActive(true);return render();
 case'tick':{unlockAudio();const it=S.active.items[i],s=it.sets[j],row=b.closest('.set');
  if(!s.done){const iw=row.querySelector('[data-f=w]'),ir=row.querySelector('[data-f=r]');
   if(s.w==null&&iw.placeholder&&iw.placeholder!=='–')s.w=U.parse(iw.placeholder);if(s.r==null&&/^\d+$/.test(ir.placeholder))s.r=+ir.placeholder;
   if(s.r==null){toast('Enter reps first');ir.focus();return}
   s.done=true;buzz();if(s.kind==='work'){const ex=St.exById(it.ex);if(ex.rest)startTimer(ex.rest)}}
  else s.done=false;
  St.saveActive(true);const y=scrollY;render();scrollTo(0,y);return}
 case'addset':S.active.items[i].sets.push({id:St.uid('s'),kind:'work',w:(S.active.items[i].sets.filter(s=>s.kind==='work').slice(-1)[0]||{}).w??null,r:null,done:false});St.saveActive(true);return render();
 case'addwarm':{const it=S.active.items[i];const first=it.sets.findIndex(s=>s.kind==='work');const ww=(it.sets[first]||{}).w;it.sets.splice(first<0?0:first,0,{id:St.uid('s'),kind:'warm',w:ww!=null?Math.round(ww*.5*4)/4:null,r:null,done:false});St.saveActive(true);return render()}
 case'rmset':{const it=S.active.items[i];const last=it.sets[it.sets.length-1];if(last.done&&!await confirmSheet('Remove a completed set?','This set is ticked as done.','Remove',true))return;it.sets.pop();St.saveActive(true);return render()}
 case'rest':return startTimer(+b.dataset.s||90);
 case'bump':{const it=b.closest('.exc');const idx=[...document.querySelectorAll('.exc')].indexOf(it);const item=S.active.items[idx];const to=+b.dataset.to;item.sets.forEach(s=>{if(s.kind==='work'&&!s.done)s.w=to});S.prog[item.ex]=Object.assign({},S.prog[item.ex]||{},{ww:to});await St.kv('prog',S.prog);St.saveActive(true);render();return toast('New working weight saved')}
 case'nobump':{const c=b.closest('.pn');c.innerHTML='<p>Same weight today. The suggestion returns next time.</p>';return}
 case'pause':S.active.pausedAt=Date.now();St.saveActive(true);return render();
 case'resume':S.active.pausedMs+=Date.now()-S.active.pausedAt;S.active.pausedAt=null;St.saveActive(true);return render();
 case'finish':{const done=S.active.items.reduce((n,it)=>n+it.sets.filter(s=>s.done&&s.kind==='work').length,0);
  if(!done){if(await confirmSheet('No sets completed','Nothing is ticked yet, so there is nothing to save. Discard this workout?','Discard',true)){S.active=null;await St.kv('active',null);render()}return}
  const open=S.active.items.reduce((n,it)=>n+(it.skipped?0:it.sets.filter(s=>!s.done&&s.kind==='work').length),0);
  if(open&&!await confirmSheet('Finish workout?',`${open} working set${open>1?'s are':' is'} not ticked. Unticked sets won't be saved.`,'Finish'))return;
  b.disabled=true;const s=await St.finishSession();S.timer=null;St.kv('timer',null);drawTimer();summaryId=s&&s.id;buzz([30,60,30]);render();scrollTo(0,0);return}
 case'abandon':{const done=S.active.items.some(it=>it.sets.some(s=>s.done));if(done&&!await confirmSheet('Discard this workout?','Every set you logged in this session will be lost.','Discard workout',true))return;S.active=null;await St.kv('active',null);S.timer=null;St.kv('timer',null);drawTimer();render();return toast('Workout discarded')}
 case'rec':await St.decideRec(summaryId,b.dataset.ex,b.dataset.c);render();return toast(b.dataset.c==='accept'?'New working weight saved':'Postponed. Same weight next time.');
 case'rec-custom':{const exId=b.dataset.ex;sheet('Set next working weight',`<label class="lbl" for="cw">Weight (${U.label()})</label><input id="cw" inputmode="decimal" autofocus><div class="row2"><button type="button" class="btn pri" data-ok>Save</button></div>`,sh=>{sh.querySelector('[data-ok]').onclick=async()=>{const v=U.parse(sh.querySelector('#cw').value);if(v==null){toast('Enter a weight');return}await St.decideRec(summaryId,exId,'custom',v);closeSheet();render();toast('New working weight saved')}});return}
 case'sum-close':summaryId=null;return go('today');
 case'fd':{const d=St.pd(foodDate);d.setDate(d.getDate()+(+b.dataset.n));const k=St.ymd(d);foodDate=k>St.ymd()?St.ymd():k;return render()}
 case'daytype':S.dayTypes[foodDate]=b.dataset.k;await St.kv('dayTypes',S.dayTypes);return render();
 case'add':return addSheet(b.dataset.m,foodDate);
 case'entry':{const e=S.entries.find(x=>x.id===b.dataset.id);const f=e&&e.foodId&&St.foodById(e.foodId);return f?qtySheet(f,e.meal,foodDate,e):manualEntrySheet(e)}
 case'tpl':{const added=[];for(const m of S.meals.filter(x=>x.template))added.push(...await St.logMeal(m,foodDate,m.template));render();return toast('Weekday meals added. Edit any portion.',async()=>{for(const a of added)await St.delEntry(a.id);render()})}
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
 if(f==='note'){S.active.note=t.value;St.saveActive();return}
 const s=S.active.items[+t.dataset.i].sets[+t.dataset.j];if(f==='w')s.w=U.parse(t.value);if(f==='r'){const n=Math.round(St.num(t.value));s.r=Number.isFinite(n)&&n>=0&&n<1000?n:null}St.saveActive()});
view.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.set input')){e.preventDefault();const ins=[...view.querySelectorAll('.set input')];const n=ins[ins.indexOf(e.target)+1];n?n.focus():e.target.blur()}});

/* ---------- routing + render ---------- */
const ROUTES=['today','train','food','progress'];
function go(r){if(location.hash!=='#'+r)location.hash='#'+r;else{route=r;render()}}
window.addEventListener('hashchange',()=>{const r=location.hash.slice(1);route=ROUTES.includes(r)?r:'today';closeSheet();render();scrollTo(0,0)});
function render(){
 if(!S.ready)return;
 document.querySelectorAll('.tabs a').forEach(a=>{const on=a.dataset.r===route;a.classList.toggle('on',on);a.setAttribute('aria-current',on?'page':'false')});
 document.querySelector('.tabs a[data-r=train]').classList.toggle('live',!!S.active);
 view.innerHTML=route==='train'?vTrain():route==='food'?vFood():route==='progress'?vProgress():vToday();
 view.querySelectorAll('canvas.art').forEach((c,i)=>stipple(c,{seed:7+i+(route.length)}));
 drawTimer();
}
async function boot(){
 try{await St.load()}catch(e){view.innerHTML=`<section class="empty"><h1 class="title">Storage unavailable</h1><p>FORM couldn't open on-device storage. Private Browsing can block it. Details: ${esc(e&&e.message)}</p></section>`;return}
 applyTheme();const r=location.hash.slice(1);route=ROUTES.includes(r)?r:'today';
 if(S.newer)toast('This backup or data came from a newer version.');
 render();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
}
boot();
window.FORM_UI={render,go};
})();
