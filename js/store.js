/* Myocardium — data model, persistence (IndexedDB), migration, training + nutrition logic. */
(function(){
const D=window.FORM_DEFAULTS;
const clone=o=>JSON.parse(JSON.stringify(o));
const uid=p=>(p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
const ymd=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[a,b,c]=String(s).split('-').map(Number);return new Date(a,(b||1)-1,c||1)};
const num=v=>{if(v===''||v==null)return null;const n=parseFloat(String(v).replace(',','.'));return Number.isFinite(n)?n:null};
const SCHEMA=1;

/* ---------- IndexedDB wrapper (falls back to localStorage) ---------- */
const STORES=['kv','sessions','entries','foods','meals','weights'];
const DB={db:null,mem:false,
 open(){return new Promise(res=>{
  try{const r=indexedDB.open('form-db',1);
   r.onupgradeneeded=()=>{const db=r.result;STORES.forEach(s=>{if(!db.objectStoreNames.contains(s))db.createObjectStore(s,{keyPath:'id'})})};
   r.onsuccess=()=>{DB.db=r.result;res(true)};r.onerror=()=>{DB.mem=true;res(false)};r.onblocked=()=>{DB.mem=true;res(false)};
  }catch(e){DB.mem=true;res(false)}})},
 tx(store,mode,fn){return new Promise((res,rej)=>{
  if(DB.mem){try{const all=JSON.parse(localStorage.getItem('form-fallback-'+store)||'{}');const out=fn({
    getAll:()=>Object.values(all),put:o=>{all[o.id]=o},delete:id=>{delete all[id]},clear:()=>{for(const k in all)delete all[k]}});
    if(mode==='readwrite')localStorage.setItem('form-fallback-'+store,JSON.stringify(all));res(out)}catch(e){rej(e)}return}
  const t=DB.db.transaction(store,mode),s=t.objectStore(store);let out;
  const r=fn({getAll:()=>{const q=s.getAll();q.onsuccess=()=>{out=q.result};},put:o=>s.put(o),delete:id=>s.delete(id),clear:()=>s.clear()});
  t.oncomplete=()=>res(out!==undefined?out:r);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error)})},
 all(s){return DB.tx(s,'readonly',x=>x.getAll()).then(v=>v||[])},
 put(s,o){return DB.tx(s,'readwrite',x=>{x.put(clone(o))})},
 del(s,id){return DB.tx(s,'readwrite',x=>{x.delete(id)})},
 clear(s){return DB.tx(s,'readwrite',x=>{x.clear()})},
};

/* ---------- state ---------- */
const S={settings:null,program:null,exOverrides:{},customEx:[],prog:{},active:null,timer:null,plan:{},dayTypes:{},
 sessions:[],entries:[],foods:[],meals:[],weights:[],supps:[],suppLog:[],buys:[],created:0,ready:false,storage:'indexeddb'};
const kv=(id,value)=>DB.put('kv',{id,value});

function exById(id){
 const base=D.EXERCISES.find(e=>e.id===id)||S.customEx.find(e=>e.id===id);
 if(!base)return{id,name:'Unknown exercise',group:'core',icon:'generic',sets:3,lo:8,hi:12,rest:90,kind:'iso'};
 return Object.assign({},base,S.exOverrides[id]||{});
}
const allExercises=()=>[...D.EXERCISES,...S.customEx].map(e=>exById(e.id));
const pickable=()=>allExercises().filter(e=>!e.archived&&!/shrug/i.test(e.name)); // never offer shrugs
const incFor=ex=>{const o=S.exOverrides[ex.id];if(o&&o.inc!=null)return o.inc;return (S.settings.increments||{})[ex.kind]??2.5};

async function load(){
 const ok=await DB.open();S.storage=ok?'indexeddb':'localstorage';
 const kvs=await DB.all('kv');const g=k=>{const r=kvs.find(x=>x.id===k);return r?r.value:undefined};
 S.settings=Object.assign(clone(D.SETTINGS),g('settings')||{});
 S.settings.targets=Object.assign(clone(D.SETTINGS.targets),S.settings.targets||{});
 S.settings.increments=Object.assign(clone(D.SETTINGS.increments),S.settings.increments||{});
 if(S.settings.theme!=='dark')S.settings.theme='light'; // always light unless dark was picked in Settings
 S.program=g('program')||clone(D.PROGRAM);
 S.exOverrides=g('exOverrides')||{};S.customEx=g('customEx')||[];S.prog=g('prog')||{};
 S.active=g('active')||null;S.timer=g('timer')||null;S.plan=g('plan')||{};S.dayTypes=g('dayTypes')||{};
 S.sessions=await DB.all('sessions');S.entries=await DB.all('entries');S.weights=await DB.all('weights');
 S.foods=await DB.all('foods');S.meals=await DB.all('meals');
 const meta=g('meta');
 if(!meta){ // first run: seed library + template, migrate older app data if found
  for(const f of D.FOODS){await DB.put('foods',f)}S.foods=clone(D.FOODS);
  for(const m of ['breakfast','lunch','dinner']){const meal={id:'tpl-'+m,name:'Weekday '+m,template:m,items:D.TEMPLATE[m].map(([foodId,qty,unit])=>({foodId,qty,unit}))};await DB.put('meals',meal);S.meals.push(meal)}
  let mig=null;if(!localStorage.getItem('form-migrated-v1')){mig=await migrateV1();try{localStorage.setItem('form-migrated-v1','1')}catch{}}
  await kv('settings',S.settings);await kv('meta',{schema:SCHEMA,created:Date.now(),migrated:mig});
  S.migrated=mig;
 }else if(meta.schema>SCHEMA){S.newer=true}
 S.created=(meta&&meta.created)||Date.now();
 S.supps=g('supps')||clone(D.SUPPS);S.suppLog=g('suppLog')||[];S.buys=g('buys')||[];
 if(!g('up2'))await upgrade2();
 sortAll();S.ready=true;
}
async function upgrade2(){ // once: new library foods, the plan's bigger oats portion, the post-workout shake. Anything edited by hand is left alone.
 for(const f of D.FOODS)if(!S.foods.some(x=>x.id===f.id)&&/-(raw|cooked)$/.test(f.id)&&/^(salmon|thigh|beef|pork)/.test(f.id)){const c=clone(f);await DB.put('foods',c);S.foods.push(c)}
 const b=S.meals.find(m=>m.id==='tpl-breakfast');
 const old=[['oats',60,'g'],['whey',1,'serving'],['milk',200,'g'],['banana',1,'serving']];
 if(b&&JSON.stringify(b.items.map(i=>[i.foodId,i.qty,i.unit]))===JSON.stringify(old)){b.items[0].qty=100;await DB.put('meals',b)}
 if(!S.meals.some(m=>m.id===D.SHAKE.id)){const m=clone(D.SHAKE);await DB.put('meals',m);S.meals.push(m)}
 await kv('up2',true);
}
function sortAll(){S.sessions.sort((a,b)=>b.finishedAt-a.finishedAt);S.weights.sort((a,b)=>a.date<b.date?1:-1)}

/* ---------- migration from the earlier Gym log (localStorage 'gymlog-v1') ---------- */
const norm=t=>String(t||'').toLowerCase().replace(/dumbbell/g,'db').replace(/barbell/g,'bb').replace(/[^a-z0-9]+/g,' ').replace(/\bups?\b/g,'up').trim();
function matchEx(name){
 const k=norm(name);if(!k)return null;
 const ex=allExercises();
 return (ex.find(e=>norm(e.name)===k)||ex.find(e=>(e.aliases||[]).some(a=>norm(a)===k))||ex.find(e=>k.includes(norm(e.name))||norm(e.name).includes(k))||{}).id||null;
}
function guessGroup(name){const k=norm(name);
 return /squat|leg press|lunge|glute|hip|extension/.test(k)&&!/tricep/.test(k)?'quads':/pec|chest|bench|fly|press up|push up|dip/.test(k)&&!/reverse|rear/.test(k)?'chest':/row|pull|lat|chin/.test(k)?'back':/shoulder|lateral|delt|overhead press|face/.test(k)?'shoulders':/curl|tricep|bicep|arm/.test(k)&&!/leg curl/.test(k)?'arms':/deadlift|hamstring|leg curl|rdl/.test(k)?'hams':'core'}
async function migrateV1(){
 let raw=null;try{raw=JSON.parse(localStorage.getItem('gymlog-v1')||'null')}catch{}
 if(!raw||typeof raw!=='object')return null;
 const unit=(raw.P&&raw.P.unit)||'lb',toKg=w=>{const n=num(w);return n==null?null:(unit==='lb'?n/2.20462:n)};
 let ns=0,ne=0;const dayMap={d1:'A',d2:'B',d3:'C'};
 for(const w of Object.values(raw.W||{})){
  if(!w||!w.finishedAt||!Array.isArray(w.ex))continue;
  const items=[];
  for(const e of w.ex){
   let id=matchEx(e.name);
   if(!id){id='x-'+String(e.name).toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,40);
    if(!S.customEx.some(c=>c.id===id))S.customEx.push({id,name:String(e.name).slice(0,60),group:guessGroup(e.name),icon:'generic',archived:/shrug/i.test(e.name)||undefined,sets:e.target||3,lo:e.lo||8,hi:e.hi||12,rest:e.rest||90,kind:'iso',aliases:[]})}
   const sets=(e.sets||[]).filter(s=>s.done).map(s=>({id:uid('s'),kind:'work',w:toKg(s.w),r:num(s.r),done:true}));
   if(sets.length)items.push({id:uid('i'),ex:id,orig:id,sets});
  }
  if(!items.length)continue;
  const s={id:'m-'+w.id,day:dayMap[w.dayId]||'A',date:w.date,startedAt:w.startedAt||w.finishedAt,finishedAt:w.finishedAt,pausedMs:0,items,note:w.note||'',migrated:true};
  await DB.put('sessions',s);S.sessions.push(s);ns++;
 }
 for(const m of Object.values(raw.M||{})){
  for(const it of (m&&m.items)||[]){const e={id:'m-'+it.id,date:m.date,meal:'snacks',name:String(it.name||'Food').slice(0,80),qty:1,unit:'serving',kcal:num(it.kcal)||0,p:num(it.p)||0,manual:true,t:it.t||Date.now()};await DB.put('entries',e);S.entries.push(e);ne++}
 }
 if(S.customEx.length)await kv('customEx',S.customEx);
 return{sessions:ns,entries:ne,unit};
}

/* ---------- units ---------- */
const U={
 kg:()=>S.settings.units!=='lb',
 label:()=>S.settings.units==='lb'?'lb':'kg',
 show(kg){if(kg==null||!Number.isFinite(kg))return'';const v=U.kg()?kg:kg*2.20462;return String(Math.round(v*(U.kg()?4:2))/(U.kg()?4:2))},
 parse(v){const n=num(v);if(n==null||n<0)return null;return U.kg()?n:n/2.20462},
};

/* ---------- training logic ---------- */
const finished=()=>S.sessions;
function nextDay(){
 const days=S.program.days;const last=S.sessions.find(s=>days.some(d=>d.id===s.day));
 if(!last)return days[0];const i=days.findIndex(d=>d.id===last.day);return days[(i+1)%days.length];
}
function lastPerf(exId,skipId){ // most recent finished session item for this exact exercise
 for(const s of S.sessions){if(s.id===skipId)continue;const it=s.items.find(i=>i.ex===exId&&!i.skipped&&!i.light&&i.sets.some(x=>x.done&&x.kind==='work'));if(it)return{s,it}}return null;
}
function history(exId){return S.sessions.map(s=>({s,it:s.items.find(i=>i.ex===exId&&i.sets.some(x=>x.done&&x.kind==='work'))})).filter(x=>x.it)}
const workSets=it=>it.sets.filter(x=>x.kind==='work'&&x.done&&x.r!=null);
const e1rm=(w,r)=>w*(1+r/30);
function bestOf(it){const ws=workSets(it).filter(x=>x.w!=null);if(!ws.length)return null;return ws.reduce((a,x)=>e1rm(x.w,x.r)>e1rm(a.w,a.r)?x:a)}
function evaluate(it,ex){ // double progression across all prescribed working sets
 const ws=workSets(it);const need=ex.sets;
 if(!ws.length)return{state:'none'};
 const reps=ws.map(x=>x.r);const top=Math.max(...ws.map(x=>x.w||0));
 const atTop=ws.filter(x=>(x.w||0)===top);
 if(ws.length>=need&&atTop.length>=need&&atTop.slice(0,need).every(x=>x.r>=ex.hi)){
  const inc=incFor(ex);return{state:'ready',w:top,to:inc?Math.round((top+inc)*100)/100:top,reps}}
 return{state:'build',w:top,reps};
}
// Stalled: the best of the last 3 sessions (top weight, then total reps at it) is no better than what came before.
function score(it,ex){const ws=workSets(it);if(!ws.length)return null;const w=Math.max(...ws.map(x=>x.w||0));return[w,ws.filter(x=>(x.w||0)===w).slice(0,ex.sets).reduce((a,x)=>a+x.r,0)]}
const better=(a,b)=>a[0]>b[0]+.01||(Math.abs(a[0]-b[0])<=.01&&a[1]>b[1]);
function stalled(exId){
 const ex=exById(exId),since=(S.prog[exId]||{}).stallFrom||0;
 const h=history(exId).filter(x=>!x.it.light&&x.s.finishedAt>since).map(x=>score(x.it,ex)).filter(Boolean);
 if(h.length<4||!h[0][0])return false;
 const best=l=>l.reduce((a,b)=>better(b,a)?b:a);
 return !better(best(h.slice(0,3)),best(h.slice(3)));
}
function lighter(w,ex){const step=U.kg()?(incFor(ex)||2.5):(ex.kind==='iso'?2.5:5)/2.20462;const to=Math.round(w*.9/step)*step;return Math.round(Math.max(0,to<w-.01?to:w-step)*100)/100}
function startSession(dayId,date){
 const d=S.program.days.find(x=>x.id===dayId);if(!d)return null;
 const s={id:uid('w'),day:d.id,title:d.title,date:date||ymd(),startedAt:Date.now(),pausedMs:0,pausedAt:null,finishedAt:null,note:'',
  items:d.slots.map((slot,ix)=>{const subId=(S.program.subs||{})[d.id+':'+ix];const id=subId||slot;const ex=exById(id);const pr=S.prog[id]||{};const last=lastPerf(id);
   const lw=last?workSets(last.it):[];
   return{id:uid('i'),ex:id,orig:slot,sub:!!subId,sets:Array.from({length:ex.sets},(_,j)=>({id:uid('s'),kind:'work',w:pr.ww!=null?pr.ww:(lw[j]||lw[lw.length-1]||{}).w??null,r:null,done:false}))}})};
 S.active=s;saveActive(true);return s;
}
let activeT=null;
function saveActive(now){clearTimeout(activeT);const f=()=>kv('active',S.active);if(now)return f();activeT=setTimeout(f,350)}
let finishing=null;
function finishSession(){if(!finishing)finishing=doFinish().finally(()=>{finishing=null});return finishing}
async function doFinish(){
 const s=S.active;if(!s)return null;
 if(S.sessions.some(x=>x.id===s.id)){S.active=null;await kv('active',null);return S.sessions.find(x=>x.id===s.id)} // idempotent
 if(s.pausedAt){s.pausedMs+=Date.now()-s.pausedAt;s.pausedAt=null}
 s.finishedAt=Date.now();
 delete s.cur;delete s.sel; // screen position only, not history
 s.items.forEach(it=>{delete it.nb;it.sets=it.sets.filter(x=>x.done);it.sets.forEach(x=>{delete x.seen})});
 // records + recommendations, computed against history before this session
 s.prs=[];s.recs=[];
 for(const it of s.items){
  if(!workSets(it).length)continue;const ex=exById(it.ex);const b=bestOf(it);
  const pg=S.prog[it.ex]||{};
  if(pg.back!=null&&b&&b.w<pg.back-.01){it.light=true;const n=Object.assign({},pg,{ww:pg.back,last:s.id});delete n.back;S.prog[it.ex]=n;continue} // lighter week done: usual weight next time
  if(pg.back!=null){delete pg.back}
  const prev=history(it.ex).map(h=>bestOf(h.it)).filter(Boolean);
  if(b&&prev.length&&e1rm(b.w,b.r)>Math.max(...prev.map(x=>e1rm(x.w,x.r)))+0.01)s.prs.push({ex:it.ex,w:b.w,r:b.r});
  const ev=evaluate(it,ex);
  S.prog[it.ex]=Object.assign({},S.prog[it.ex]||{},{ww:ev.w,last:s.id});
  if(ev.state==='ready')s.recs.push({ex:it.ex,from:ev.w,to:ev.to,state:'pending'});
 }
 s.items=s.items.filter(it=>it.sets.length||it.skipped);
 S.sessions.unshift(s);sortAll();
 for(const it of s.items){if(it.light||!workSets(it).length||s.recs.some(r=>r.ex===it.ex)||!stalled(it.ex))continue;const w=S.prog[it.ex].ww;s.recs.push({ex:it.ex,from:w,to:lighter(w,exById(it.ex)),kind:'light',state:'pending'})}
 await DB.put('sessions',s);
 await kv('prog',S.prog);S.active=null;await kv('active',null);
 return s;
}
async function decideRec(sessionId,exId,choice,custom){
 const s=S.sessions.find(x=>x.id===sessionId);if(!s)return;const r=(s.recs||[]).find(x=>x.ex===exId);if(!r)return;
 r.state=choice;
 if(r.kind==='light'){const p=S.prog[exId]=Object.assign({},S.prog[exId]||{},{stallFrom:s.finishedAt});if(choice==='accept'){p.back=r.from;p.ww=r.to}}
 else if(choice==='accept'||choice==='custom'){const to=choice==='custom'?custom:r.to;if(to!=null){S.prog[exId]=Object.assign({},S.prog[exId]||{},{ww:to});r.to=to}}
 await DB.put('sessions',s);await kv('prog',S.prog);
}
const sessionVolume=s=>s.items.reduce((a,it)=>a+workSets(it).reduce((b,x)=>b+(x.w||0)*(x.r||0),0),0);
const sessionSets=s=>s.items.reduce((a,it)=>a+workSets(it).length,0);
const sessionDuration=s=>Math.max(0,((s.finishedAt||Date.now())-s.startedAt-(s.pausedMs||0)-(s.pausedAt?Date.now()-s.pausedAt:0)));
function weekStart(d=new Date()){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return x}
function weekSessions(offset=0){const a=weekStart();a.setDate(a.getDate()+offset*7);const b=new Date(a);b.setDate(b.getDate()+7);return S.sessions.filter(s=>{const d=pd(s.date);return d>=a&&d<b})}

/* ---------- nutrition logic ---------- */
const foodById=id=>S.foods.find(f=>f.id===id);
function macros(food,qty,unit){ // returns {kcal,p}
 if(!food)return{kcal:0,p:0};const q=num(qty)||0;
 let grams=unit==='g'?q:q*(food.servingG||100);
 if(food.per==='serving'){const servings=unit==='g'?(food.servingG?q/food.servingG:0):q;return{kcal:food.kcal*servings,p:food.p*servings}}
 return{kcal:food.kcal*grams/100,p:food.p*grams/100};
}
const dayEntries=date=>S.entries.filter(e=>e.date===date).sort((a,b)=>(a.t||0)-(b.t||0));
const dayTotals=date=>dayEntries(date).reduce((a,e)=>({kcal:a.kcal+(+e.kcal||0),p:a.p+(+e.p||0)}),{kcal:0,p:0});
function dayType(date){
 if(S.dayTypes[date])return S.dayTypes[date];
 if(S.sessions.some(s=>s.date===date)||(S.active&&S.active.date===date)||S.plan[date])return'train';return'rest';
}
const targetsFor=date=>S.settings.targets[dayType(date)]||S.settings.targets.train;
async function addEntry(e){e.id=e.id||uid('e');e.t=e.t||Date.now();await DB.put('entries',e);const i=S.entries.findIndex(x=>x.id===e.id);if(i>=0)S.entries[i]=e;else S.entries.push(e);return e}
async function delEntry(id){S.entries=S.entries.filter(x=>x.id!==id);await DB.del('entries',id)}
function entryFrom(food,qty,unit,meal,date){const m=macros(food,qty,unit);return{date,meal,foodId:food.id,name:food.name,qty:num(qty)||0,unit,kcal:Math.round(m.kcal),p:Math.round(m.p*10)/10}}
async function logMeal(meal,date,mealSlot){
 const out=[];for(const it of meal.items){const f=foodById(it.foodId);if(!f)continue;out.push(await addEntry(entryFrom(f,it.qty,it.unit,mealSlot||meal.template||'snacks',date)))}return out;
}

/* ---------- supplements ---------- */
const saveSupps=()=>kv('supps',S.supps);
const suppById=id=>S.supps.find(x=>x.id===id);
const servingsOf=e=>{const f=foodById(e.foodId);return e.unit==='g'?(f&&f.servingG?e.qty/f.servingG:0):+e.qty||0};
const foodDoses=(x,test)=>S.entries.reduce((a,e)=>e.foodId===x.foodId&&test(e)?a+servingsOf(e):a,0);
const tookOn=(x,date)=>x.when==='food'?foodDoses(x,e=>e.date===date):S.suppLog.filter(l=>l.s===x.id&&l.date===date).length;
function suppLeft(x){if(!x.stock)return null;const since=x.stock.at;
 return Math.max(0,x.stock.n-(x.when==='food'?foodDoses(x,e=>(e.t||0)>since):S.suppLog.filter(l=>l.s===x.id&&l.t>since).length))}
function suppPace(x){ // doses per week
 if(x.when==='daily')return 7;if(x.when==='train')return S.settings.weeklyTarget||3;
 const a=new Date();a.setDate(a.getDate()-14);const k=ymd(a),days=new Set(S.entries.filter(e=>e.foodId===x.foodId&&e.date>k).map(e=>e.date)).size;
 return days>=3?foodDoses(x,e=>e.date>k)/2:null; // needs a few logged days before it says anything
}
async function toggleSupp(id,date){const x=suppById(id),i=S.suppLog.findIndex(l=>l.s===id&&l.date===date);
 if(i<0)S.suppLog.push({id:uid('d'),s:id,date,t:Date.now()});
 else{const l=S.suppLog.splice(i,1)[0];if(x.stock&&l.t<=x.stock.at){x.stock.n++;await saveSupps()}} // ticked before the last refill: hand the dose back
 await kv('suppLog',S.suppLog);return i<0}
function setStock(x,n){x.stock=n>0||n===0?{n,at:Date.now(),full:Math.max(n,1)}:null}
function refill(x,n){setStock(x,(suppLeft(x)||0)+n)}

/* ---------- spending ---------- */
const buyKind=id=>D.BUYS.find(b=>b.id===id)||D.BUYS[D.BUYS.length-1];
const KG={kg:1000,lb:453.592};
function buyFacts(cat,amt,unit){ // what an amount means: {p: grams of protein, doses}
 const b=buyKind(cat),f=b.food&&(foodById(b.food)||D.FOODS.find(x=>x.id===b.food)),x=b.supp&&suppById(b.supp);if(!(amt>0))return{};
 const g=b.amt==='mass'?amt*(KG[unit]||1000):null;const out={};
 if(f)out.p=g!=null?macros(f,g,'g').p:macros(f,amt,'serving').p;
 if(x)out.doses=b.amt==='mass'?Math.floor(g/((f&&f.servingG)||30)+1e-6):b.amt==='g'?Math.floor(amt/(x.dose||5)+1e-6):Math.floor(amt);
 return out;
}
async function saveBuy(b){ // refill: doses this purchase added to a tub
 const i=S.buys.findIndex(x=>x.id===b.id),was=i>=0?S.buys[i]:null;b.id=b.id||uid('b');
 const x=suppById(buyKind(b.cat).supp),w=was&&suppById(buyKind(was.cat).supp);
 if(w&&was.refill&&w.stock&&w!==x)w.stock.n=Math.max(0,w.stock.n-was.refill);
 if(x&&(b.refill||was&&was.refill)){const d=(b.refill||0)-(was&&w===x?was.refill||0:0);if(was&&w===x&&x.stock){x.stock.n=Math.max(0,x.stock.n+d);x.stock.full=Math.max(x.stock.full+d,1)}else if(d>0)refill(x,d)}
 if(i>=0)S.buys[i]=b;else S.buys.push(b);await kv('buys',S.buys);await saveSupps();return b;
}
async function delBuy(id){const b=S.buys.find(x=>x.id===id);if(!b)return;S.buys=S.buys.filter(x=>x!==b);
 const x=b.refill&&suppById(buyKind(b.cat).supp);if(x&&x.stock){x.stock.n=Math.max(0,x.stock.n-b.refill);x.stock.full=Math.max(1,x.stock.full-b.refill)}
 await kv('buys',S.buys);await saveSupps();return b}
const monthBuys=m=>S.buys.filter(b=>b.date.slice(0,7)===m).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:b.t-a.t);
function proteinPrices(days=90){const a=new Date();a.setDate(a.getDate()-days);const k=ymd(a),m={};
 for(const b of S.buys)if(b.date>=k&&b.p>0&&b.paid>0){const o=m[b.cat]=m[b.cat]||{cat:b.cat,paid:0,p:0};o.paid+=b.paid;o.p+=b.p}
 return Object.values(m).map(o=>({cat:o.cat,per30:o.paid/o.p*30})).sort((a,b)=>a.per30-b.per30)}

/* ---------- backup ---------- */
const DAY=864e5;
function backupDue(){const s=S.settings,now=Date.now();if(!S.sessions.length||(s.backupSnooze||0)>now)return false;return s.lastBackup?now-s.lastBackup>30*DAY:now-S.created>7*DAY}
async function exportData(){
 return{app:'Myocardium',format:'form-backup',version:SCHEMA,exportedAt:new Date().toISOString(),
  data:{settings:S.settings,program:S.program,exOverrides:S.exOverrides,customEx:S.customEx,prog:S.prog,active:S.active,plan:S.plan,dayTypes:S.dayTypes,
   sessions:S.sessions,entries:S.entries,foods:S.foods,meals:S.meals,weights:S.weights,supps:S.supps,suppLog:S.suppLog,buys:S.buys}};
}
function validateBackup(b){
 const errs=[];if(!b||typeof b!=='object')return['Not a JSON object.'];
 if(b.format!=='form-backup')errs.push('This is not a Myocardium backup file.');
 if(typeof b.version!=='number')errs.push('Missing version.');else if(b.version>SCHEMA)errs.push('Made by a newer version of Myocardium.');
 const d=b.data||{};const arr=['sessions','entries','foods','meals','weights','supps','suppLog','buys'];
 for(const k of arr)if(d[k]!=null&&!Array.isArray(d[k]))errs.push(`"${k}" should be a list.`);
 for(const k of arr)for(const r of d[k]||[])if(!r||typeof r.id!=='string'){errs.push(`A record in "${k}" has no id.`);break}
 if(d.settings!=null&&typeof d.settings!=='object')errs.push('Settings are malformed.');
 return errs;
}
async function restore(b){ // replaces everything with the backup's contents
 const d=b.data;for(const s of STORES)await DB.clear(s);
 for(const k of ['sessions','entries','foods','meals','weights'])for(const r of d[k]||[])await DB.put(k,r);
 for(const k of ['settings','program','exOverrides','customEx','prog','active','plan','dayTypes','supps','suppLog','buys'])if(d[k]!==undefined)await kv(k,d[k]);
 await kv('meta',{schema:SCHEMA,created:Date.now(),restored:true});
 await load();
}
async function resetAll(){for(const s of STORES)await DB.clear(s);await load()}

window.FORM_STORE={S,DB,kv,U,uid,ymd,pd,num,clone,exById,allExercises,pickable,incFor,load,nextDay,lastPerf,history,workSets,bestOf,e1rm,evaluate,
 startSession,saveActive,finishSession,decideRec,sessionVolume,sessionSets,sessionDuration,weekStart,weekSessions,
 foodById,macros,dayEntries,dayTotals,dayType,targetsFor,addEntry,delEntry,entryFrom,logMeal,suppById,tookOn,suppLeft,suppPace,toggleSupp,saveSupps,setStock,buyKind,buyFacts,saveBuy,delBuy,monthBuys,proteinPrices,backupDue,DAY,exportData,validateBackup,restore,resetAll,matchEx};
})();
