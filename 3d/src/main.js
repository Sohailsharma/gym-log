// FORM in 3D: one body, one back squat. Bundled with esbuild into ../viewer.js (see ../README.md).
import {WebGLRenderer,Scene,PerspectiveCamera,Color,Vector2,Vector3,Vector4,Quaternion,Matrix4,Group,Mesh,CylinderGeometry,PlaneGeometry,MeshStandardMaterial,MeshBasicMaterial,ShaderMaterial,DirectionalLight,HemisphereLight,PMREMGenerator,NeutralToneMapping,AnimationMixer,WebGLRenderTarget,NoColorSpace} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createMuscleMaterial,createBoneMaterial,applyMuscleState} from './materials.js';
import {createFibreTexture} from './fibre.js';
import ARMS from './arms.json';
import {EXERCISES,SHORT} from './exercises.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const t0=performance.now();
const asked=new URLSearchParams(location.search).get('ex'),EXID=Object.hasOwn(EXERCISES,asked)?asked:'squat',EX=EXERCISES[EXID],GROUPS=EX.groups;
document.title=EX.title+' in 3D · FORM';$('h1').textContent=EX.title;$('#still').src=`still-${EXID}.jpg`;$('#still').alt=EX.alt;$('#view').setAttribute('aria-label',EX.aria+' Use the left and right arrow keys to turn it.');$('#hidden').textContent=EX.hidden;
const parts=id=>GROUPS[id]?GROUPS[id][2]:[id];
const ROLES=Object.fromEntries(Object.entries(EX.roles).map(([r,l])=>[r,l.flatMap(parts)]));
const groupOf=id=>Object.keys(GROUPS).find(k=>GROUPS[k][2].includes(id))||id;
const isPicked=id=>!!picked&&parts(picked).includes(id);
const LABEL={primary:'Primary',secondary:'Secondary',stabilizer:'Stabilizer'};
const COLOR={primary:new Color('#d02a1c'),secondary:new Color('#ee8a52'),stabilizer:new Color('#5b86bd')},PICKED=new Color('#0f8f86');
const roleOf=id=>Object.keys(ROLES).find(k=>ROLES[k].includes(parts(id)[0]))||null;
const base=id=>id.replace(/_(left|right)$/,'');
const PHASES=EX.phases;

const SPEED=.7; // one calm pace for the whole rep
let mode='work',picked=null,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,time=0,dirty=true,dead=false,DATA={};
const stage=$('#stage'),canvas=$('#view');

function fail(e){console.error(e);dead=true;document.body.classList.add('failed');$('#status').textContent='The 3D view could not start here, so this is a still picture.';$('#ran').textContent='3D did not start: '+(e&&e.message||e)}

let renderer,scene,camera,controls,mixer,clipLen=3,root,rig,shadow;const muscles=[],B={};
function setup(){
 renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setClearColor(0,0);
 renderer.toneMapping=NeutralToneMapping;renderer.toneMappingExposure=1;
 scene=new Scene();camera=new PerspectiveCamera(26,1,.1,30);
 const pm=new PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pm.fromScene(room,.04).texture;scene.environmentIntensity=.42;pm.dispose();room.dispose&&room.dispose();
 rig=new Group();const L=(c,i,x,y,z)=>{const l=new DirectionalLight(c,i);l.position.set(x,y,z);rig.add(l)};
 L(0xfff4ea,2.4,-2.2,4,3);L(0xffffff,.7,3,1.5,2);L(0xffffff,.9,1,2.5,-3);scene.add(rig,new HemisphereLight(0xffffff,0xd9cfc4,.6));
 shadow=new Mesh(new PlaneGeometry(1.5,1.3),new ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float a=smoothstep(1.,0.,length(u-.5)*2.);gl_FragColor=vec4(.2,.1,.08,a*a*.3);}'}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.002;scene.add(shadow);
 controls=new OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.12;controls.target.set(0,EX.view.y,.03);controls.maxPolarAngle=1.62;controls.minPolarAngle=.5;controls.addEventListener('change',()=>dirty=true);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('the browser stopped the 3D view'))});
}

function adopt(){
 const shared={pulse:{value:0},curvature:{value:2.2},hatchFreq:{value:.05},rim:new Color('#ffffff'),fibre:{value:createFibreTexture(512,256,4)},fibreAmount:{value:2},belly:{value:new Vector3(.86,1.75,1.45)},grey:{value:new Vector2(1.2,.55)}};
 const full=g=>/neck|head|hands|feet/.test(g)?0:/forearms|lower_legs/.test(g)?.6:g==='core'?.45:1;
 root.traverse(n=>{
  if(n.isBone)B[n.name]=n;
  if(!n.isMesh)return;n.frustumCulled=false;
  if(n.userData.fitnit_kind!=='muscle'){n.material=createBoneMaterial();n.userData.pick=new MeshBasicMaterial({color:0,toneMapped:false});if(n.name==='skeleton')softenEyes(n);return}
  const id=n.userData.fitnit_id||n.name;n.material=createMuscleMaterial(shared,{fibre:!!n.geometry.attributes.uv});n.material.roughness=.45;
  n.material.userData.u.uBulge.value=.014*full(n.userData.fitnit_group||'')/(n.skeleton.boneInverses[0].getMaxScaleOnAxis()||1);
  muscles.push({id,base:base(id),mesh:n});n.userData.pick=new MeshBasicMaterial({color:new Color().setHex(muscles.length,NoColorSpace),toneMapped:false});
 });
}
// Blank, statue-like eyes instead of a stare: the pupils and irises are the only near-black points on the skull.
function softenEyes(n){const c=n.geometry.attributes.color;for(let i=0;i<c.count;i++){const l=(c.getX(i)+c.getY(i)+c.getZ(i))/3;if(l<.13)c.setXYZ(i,.5,.47,.42)}c.needsUpdate=true}

// ---- barbell and hands. The squat clip has empty hands, so the arms are solved to hold a bar on the upper back.
const V=()=>new Vector3(),Q=()=>new Quaternion(),X=new Vector3(1,0,0);let bar,barLocal;const grip={};
const wp=(b,v)=>v.setFromMatrixPosition(b.matrixWorld);
function setWorldQ(b,q){b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q));b.updateMatrixWorld(true)}
function swing(b,from,to){setWorldQ(b,Q().setFromUnitVectors(from.normalize(),to.normalize()).multiply(b.getWorldQuaternion(Q())))}
function armsPose(){for(const k in ARMS)if(B[k])B[k].quaternion.fromArray(ARMS[k]);root.updateMatrixWorld(true)}
function buildBar(){
 const steel=new MeshStandardMaterial({color:0xb9bcc0,metalness:.9,roughness:.32}),dark=new MeshStandardMaterial({color:0x2a2b30,roughness:.55}),mid=new MeshStandardMaterial({color:0x3f4046,roughness:.5});
 bar=new Group();const cy=(r,l,x,m)=>{const c=new Mesh(new CylinderGeometry(r,r,l,40),m);c.rotation.z=Math.PI/2;c.position.x=x;bar.add(c)};
 cy(.014,2.0,0,steel);for(const s of [-1,1]){cy(.025,.34,s*.85,steel);cy(.03,.02,s*.67,steel);cy(.225,.035,s*.71,dark);cy(.17,.04,s*.71,mid);cy(.06,.045,s*.71,steel);cy(.17,.03,s*.75,dark);cy(.05,.036,s*.75,steel)}
 scene.add(bar);plates.push(dark,mid);
 mixer.setTime(0);if(EX.bar==='hands'){root.updateMatrixWorld(true);setGrip();return}armsPose();
 const c=wp(B.Neck,V()).lerp(wp(B.LeftArm,V()).lerp(wp(B.RightArm,V()),.5),.35);barLocal=new Vector3(0,c.y+.02,c.z-.09).applyMatrix4(B.Spine2.matrixWorld.clone().invert());
 setGrip();
}
function setGrip(){
 for(const s of ['Left','Right']){ // how the closed hand sits around a bar in the press pose
  const h=wp(B[s+'Hand'],V()),m=V(),t=V();for(const k of ['Fingers1','Fingers2','Fingers3','Thumb3'])m.add(wp(B[s+k],t));m.multiplyScalar(.25).sub(h);
  grip[s]={q:B[s+'Hand'].getWorldQuaternion(Q()),off:m,fore:h.clone().sub(wp(B[s+'ForeArm'],V())).normalize()}}
}
const HX=EX.bar==='hands'?.255:.37,PLATE=.225,plates=[];
// The clip is a squat without weight. With a bar on the back, balance needs the bar above the middle of the foot, so lean the trunk to put it there.
const FOOT_Z=.085;
function balance(){
 for(let i=0;i<3;i++){const p=barLocal.clone().applyMatrix4(B.Spine2.matrixWorld),h=wp(B.Spine,V()),a=(FOOT_Z-p.z)/(p.y-h.y);
  for(const n of ['Spine','Spine1'])setWorldQ(B[n],Q().setFromAxisAngle(X,a/2).multiply(B[n].getWorldQuaternion(Q())));
  setWorldQ(B.Neck,Q().setFromAxisAngle(X,-a*.8).multiply(B.Neck.getWorldQuaternion(Q())))}
}
// Deadlift: the bar hangs from straight arms, stays off the shins and thighs, and never goes below the plates' radius.
let path; // how far forward the bar is through the rep: clear of the legs everywhere, then smoothed so it never swings
function findPath(){const N=68,z=[],at=(a,i)=>a[(i+N)%N],span=[-4,-3,-2,-1,0,1,2,3,4];
 for(let i=0;i<N;i++){clipPose(clipLen*i/N);root.updateMatrixWorld(true);legs();z.push(hangBar().z)}
 const wide=z.map((_,i)=>Math.max(...span.map(d=>at(z,i+d))));path=wide.map((_,i)=>span.reduce((a,d)=>a+at(wide,i+d),0)/9)}
function hangBar(){
 const H=wp(B.LeftUpLeg,V()),K=wp(B.LeftLeg,V()),A=wp(B.LeftFoot,V()),S=wp(B.LeftArm,V()),E=wp(B.LeftForeArm,V()),W=wp(B.LeftHand,V()),L=(S.distanceTo(E)+E.distanceTo(W))*.9993,g=grip.Left,p=new Vector3(0,.5,.14);
 let th=0;for(let i=0;i<8;i++){const o=g.off.clone().applyQuaternion(Q().setFromAxisAngle(X,th)),wx=HX-o.x-S.x,wz=p.z-o.z-S.z,wy=-Math.sqrt(Math.max(.01,L*L-wx*wx-wz*wz));p.y=Math.max(PLATE,S.y+wy+o.y);th=Math.atan2(wz,wy)-Math.atan2(g.fore.z,g.fore.y);
  const front=(P,Q2,r)=>{const u=Math.min(1,Math.max(0,(p.y-P.y)/(Q2.y-P.y)));return P.z+(Q2.z-P.z)*u+r},s=Math.min(1,Math.max(0,(p.y-K.y+.06)/.12)),k=s*s*(3-2*s);
  if(path){const f=time/clipLen*path.length,i=Math.floor(f),a=path[i%path.length];p.z=a+(path[(i+1)%path.length]-a)*(f-i)}else p.z=Math.max(EX.barZ,front(A,K,.048)*(1-k)+front(K,H,.09)*k)}
 return p}
function holdBar(){let p;
 if(EX.bar==='hands')p=hangBar();else{armsPose();balance();p=barLocal.clone().applyMatrix4(B.Spine2.matrixWorld);p.x=0}
 bar.position.copy(p);for(const s of ['Left','Right'])arm(s,p)}
function arm(s,p){const sg=s==='Left'?1:-1,g=grip[s];let th=0;
  for(let it=0;it<3;it++){
   const hq=Q().setFromAxisAngle(X,th),tgt=new Vector3(sg*HX,p.y,p.z).sub(g.off.clone().applyQuaternion(hq));
   const S=wp(B[s+'Arm'],V()),E=wp(B[s+'ForeArm'],V()),W=wp(B[s+'Hand'],V()),l1=S.distanceTo(E),l2=E.distanceTo(W),d=tgt.clone().sub(S),len=Math.min(d.length(),(l1+l2)*.9998),u=d.normalize();
   const pole=EX.bar==='hands'?new Vector3(sg*.5,0,-1):new Vector3(sg*.45,-1,-.35);pole.addScaledVector(u,-pole.dot(u)).normalize();
   const x=(l1*l1-l2*l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,l1*l1-x*x)),E2=S.clone().addScaledVector(u,x).addScaledVector(pole,h);
   swing(B[s+'Arm'],E.sub(S),E2.sub(S));const e=wp(B[s+'ForeArm'],V());swing(B[s+'ForeArm'],wp(B[s+'Hand'],V()).sub(e),tgt.sub(e));
   const f=wp(B[s+'Hand'],V()).sub(wp(B[s+'ForeArm'],V())).normalize();th=Math.atan2(f.z,f.y)-Math.atan2(g.fore.z,g.fore.y);
   setWorldQ(B[s+'Hand'],Q().setFromAxisAngle(X,th).multiply(g.q));
  }}

function paint(){for(const m of muscles){const r=roleOf(m.base),mat=m.mesh.material;
  if(isPicked(m.base))applyMuscleState(mat,{color:PICKED,tint:.92,glow:.05,rim:.04});
  else if(mode==='all')applyMuscleState(mat,{dim:0,rim:.04});
  else if(r)applyMuscleState(mat,{color:COLOR[r],tint:.9,glow:.05,rim:.04});
  else applyMuscleState(mat,{dim:1,rim:.04})}dirty=true}

// The mixer only writes a bone when the clip's value changes. balance() turns these bones afterwards, so put the clip's own pose back first or the lean adds up frame after frame.
const TURNED=['Spine','Spine1','Neck','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'],clean={};let hips0;
function clipPose(t){for(const n of TURNED)if(clean[n])B[n].quaternion.copy(clean[n]);if(hips0)B.Hips.position.copy(hips0);mixer.setTime(t);for(const n of TURNED)(clean[n]??=Q()).copy(B[n].quaternion);(hips0??=V()).copy(B.Hips.position)}
// The clip stops short of standing tall and (for the squat) a little above parallel. Stretch the hips' travel at both ends and solve the legs again with the feet where they were.
let range;
function hipY(){return (wp(B.LeftUpLeg,V()).y+wp(B.RightUpLeg,V()).y)/2}
function findRange(){let lo=9,hi=-9,top=0;for(let i=0;i<=60;i++){clipPose(clipLen*i/60*.999);root.updateMatrixWorld(true);const y=hipY();lo=Math.min(lo,y);if(y>hi+1e-5){hi=y;top=i}}
 clipPose(clipLen*top/60*.999);root.updateMatrixWorld(true);const H=wp(B.LeftUpLeg,V()),K=wp(B.LeftLeg,V()),A=wp(B.LeftFoot,V()),a=H.distanceTo(K),b=K.distanceTo(A),d=Math.sqrt(a*a+b*b-2*a*b*Math.cos(EX.tall*Math.PI/180)),flat=Math.hypot(H.x-A.x,H.z-A.z);
 range=[lo,hi,Math.sqrt(d*d-flat*flat)+A.y-H.y]}
function legs(){const [lo,hi,up]=range,k=(hipY()-lo)/(hi-lo),dy=EX.low.y+(up-EX.low.y)*k,dz=EX.low.z*(1-k)**9,old={};
 for(const s of ['Left','Right'])old[s]=[wp(B[s+'UpLeg'],V()),wp(B[s+'Leg'],V()),wp(B[s+'Foot'],V()),B[s+'Foot'].getWorldQuaternion(Q())];
 const h=wp(B.Hips,V());h.y+=dy;h.z+=dz;B.Hips.position.copy(B.Hips.parent.worldToLocal(h));B.Hips.updateMatrixWorld(true);
 for(const s of ['Left','Right']){const [H0,K0,A,q]=old[s],l1=H0.distanceTo(K0),l2=K0.distanceTo(A),H=wp(B[s+'UpLeg'],V()),u=A.clone().sub(H),d=Math.min(u.length(),(l1+l2)*.9995);u.normalize();
  const pole=K0.clone().sub(H0);pole.addScaledVector(u,-pole.dot(u)).normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),K=H.clone().addScaledVector(u,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x)));
  swing(B[s+'UpLeg'],wp(B[s+'Leg'],V()).sub(H),K.clone().sub(H));const k1=wp(B[s+'Leg'],V());swing(B[s+'Leg'],wp(B[s+'Foot'],V()).sub(k1),A.clone().sub(k1));setWorldQ(B[s+'Foot'],q)}}
function pose(){const f=time/clipLen;clipPose(Math.min(time,clipLen-.0001));root.updateMatrixWorld(true);legs();holdBar();
 const p=PHASES.find(p=>f<p[0]);if($('#phase').textContent!==p[1]){$('#phase').textContent=p[1];$('#cue').textContent=p[2]}
 $('#scrub').value=Math.round(f*1000);$('#scrub').setAttribute('aria-valuetext',p[1]);dirty=true}

function dist(){const a=camera.aspect,h=EX.view.h,w=EX.view.w,t=Math.tan(camera.fov*Math.PI/360)*2;return Math.max(h/t,w/(t*a))}
function look(az){const d=dist(),pol=1.44;controls.minDistance=d*.3;controls.maxDistance=d*1.5;camera.position.set(Math.sin(az)*Math.sin(pol)*d,Math.cos(pol)*d,Math.cos(az)*Math.sin(pol)*d).add(controls.target);controls.update();dirty=true}
function resize(first){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const old=camera.aspect;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(first===true)look(.56);else if(Math.abs(old-camera.aspect)>.01){const d=dist();controls.minDistance=d*.3;controls.maxDistance=d*1.5;camera.position.sub(controls.target).setLength(d).add(controls.target)}dirty=true}

function pickAt(x,y){const r=canvas.getBoundingClientRect(),t=new WebGLRenderTarget(1,1),px=new Uint8Array(4),env=scene.environment,keep=[];
 root.traverse(n=>{if(n.isMesh){keep.push([n,n.material]);n.material=n.userData.pick}});shadow.visible=bar.visible=false;scene.environment=null;const tm=renderer.toneMapping;renderer.toneMapping=0;
 camera.setViewOffset(r.width,r.height,x-r.left,y-r.top,1,1);renderer.setRenderTarget(t);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(t,0,0,1,1,px);
 renderer.setRenderTarget(null);renderer.setClearColor(0,0);camera.clearViewOffset();renderer.toneMapping=tm;scene.environment=env;shadow.visible=bar.visible=true;for(const [n,m] of keep)n.material=m;t.dispose();dirty=true;
 const m=muscles[(px[0]<<16|px[1]<<8|px[2])-1];return m?m.base:null}

function choose(id){picked=id===picked?null:id;const g=GROUPS[picked],d=g?[g[0],g[2].map(k=>DATA[k][1]).join(', '),g[1]]:picked&&DATA[picked],r=picked&&roleOf(picked);
 $('#info').hidden=$('#label').hidden=!d;if(d)$('#label').textContent=d[0]+(r?' · '+LABEL[r]:'');if(d){$('#m-name').textContent=d[0];$('#m-full').textContent=d[1]===d[0]?'':d[1];$('#m-role').textContent=r?LABEL[r]+` in this ${EX.word} (expected)`:`Not a main muscle in this ${EX.word}`;$('#m-role').dataset.r=r||'';$('#m-text').textContent=d[2]}
 $$('#lists button').forEach(b=>b.setAttribute('aria-pressed',!!picked&&b.dataset.id===groupOf(picked)));if(!dead)paint()}
function lists(){for(const r in ROLES){const ul=$('#l-'+r);for(const id of EX.roles[r]){if(!GROUPS[id]&&!DATA[id])continue;const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=GROUPS[id]?GROUPS[id][0]:SHORT[id]||DATA[id][0];b.dataset.id=id;b.setAttribute('aria-pressed','false');b.onclick=()=>{choose(id);if(picked)$('#info').scrollIntoView({block:'nearest'})};li.append(b);ul.append(li)}}}

function setPlay(p){playing=p;$('#play').textContent=p?'Pause':'Play';dirty=true}
const seg=(sel,fn)=>$$(sel+' button').forEach(b=>b.onclick=()=>{$$(sel+' button').forEach(o=>o.setAttribute('aria-pressed',o===b));fn(b.dataset.v)});
function wire(){
 $('#play').onclick=()=>setPlay(!playing);$('#scrub').oninput=e=>{setPlay(false);time=e.target.value/1000*clipLen;pose()};
 seg('#mode',v=>{mode=v;document.body.dataset.mode=v;paint()});
 $$('#views button').forEach(b=>b.onclick=()=>look(+b.dataset.v));$('#close').onclick=()=>choose(null);
 let d=null,many=false;canvas.addEventListener('pointerdown',e=>{many=!e.isPrimary;d=[e.clientX,e.clientY,e.timeStamp]});
 canvas.addEventListener('pointerup',e=>{if(!d||many||!e.isPrimary)return;if(Math.hypot(e.clientX-d[0],e.clientY-d[1])<8&&e.timeStamp-d[2]<500){const id=pickAt(e.clientX,e.clientY);if(id)choose(id===picked?picked:id);else choose(null)}d=null});
 canvas.addEventListener('keydown',e=>{const s={ArrowLeft:-.2,ArrowRight:.2}[e.key];if(s==null)return;e.preventDefault();look(controls.getAzimuthalAngle()+s)});
 new ResizeObserver(resize).observe(stage);
}

// ---- drawing only when something changed, and a smoothness reading
// From the side the plates would hide the body, so they fade.
function seeThrough(){const k=Math.min(1,Math.max(0,(Math.abs(Math.sin(controls.getAzimuthalAngle()))-.72)/.2)),o=1-.94*k;for(const m of plates){m.opacity=o;if(m.transparent!==k>0){m.transparent=k>0;m.depthWrite=!m.transparent;m.needsUpdate=true}}}
let last=0,fr=[],low=0,loadS=0,worst=0,shown='';
function report(){const f=Math.round(1000*fr.length/fr.reduce((a,b)=>a+b)),sl=Math.round(Math.max(...fr));fr=[];
 if(f<40&&++low>=2&&renderer.getPixelRatio()>1){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()-.5));resize();low=0}
 shown=`${f} frames a second · slowest frame ${sl} ms · ready in ${loadS.toFixed(1)} s · sharpness ${renderer.getPixelRatio()}×`;$('#ran').textContent=shown}
function tick(now){if(dead)return;requestAnimationFrame(tick);const raw=now-last,dt=Math.min(raw,100);last=now;
 if(playing&&!document.hidden){time=(time+dt/1000*SPEED)%clipLen;pose();if(raw>0&&raw<1500)fr.push(raw);if(fr.length>=90||fr.reduce((a,b)=>a+b,0)>3000)report()}
 controls.update();if(!dirty)return;dirty=false;rig.rotation.y=controls.getAzimuthalAngle();seeThrough();renderer.render(scene,camera)}

async function start(){
 const names=fetch('model/muscles.json').then(r=>{if(!r.ok)throw new Error('muscle names did not load');return r.json()});
 try{
  DATA=await names;lists();setup();const L=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [b,c]=await Promise.all([L.loadAsync('model/body.glb'),L.loadAsync(`model/${EXID}.glb`)]);
  root=b.scene;scene.add(root);mixer=new AnimationMixer(root);mixer.clipAction(c.animations[0]).play();clipLen=c.animations[0].duration;
  adopt();buildBar();findRange();if(EX.bar==='hands')findPath();wire();resize(true);paint();pose();setPlay(playing);
  renderer.render(scene,camera);loadS=(performance.now()-t0)/1000;$('#status').textContent='';document.body.classList.add('ready');$('#ran').textContent=`Ready in ${loadS.toFixed(1)} s. Press Play to measure smoothness.`;
  requestAnimationFrame(t=>{last=t;tick(t)});
  // Save the other exercises too, so they open without signal.
  if(navigator.serviceWorker?.controller)setTimeout(()=>{for(const k in EXERCISES)if(k!==EXID)for(const u of [`model/${k}.glb`,`still-${k}.jpg`])fetch(u).catch(()=>{})},4000);
 }catch(e){fail(e)}
}
// Free the graphics memory when leaving, and start clean when coming back.
const stop=()=>{if(renderer&&!dead){dead=true;scene.traverse(n=>{n.geometry&&n.geometry.dispose();n.material&&n.material.dispose()});renderer.dispose();renderer.forceContextLoss()}};
addEventListener('pagehide',stop);
addEventListener('keydown',e=>{if(e.key==='Escape'&&self!==top)parent.postMessage('form3d-close',location.origin)});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.FORM3D={get state(){return{time,playing,mode,picked,calls:renderer.info.render.calls,tris:renderer.info.render.triangles}},at(t){setPlay(false);time=t*clipLen;pose()},look,B,wp:k=>wp(B[k],V()).toArray(),bar:()=>bar.position.toArray(),pickAt,stop};
start();
