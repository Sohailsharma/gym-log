// Myocardium in 3D: one body, one block per exercise. Bundled with esbuild into ../viewer.js (see ../README.md).
import {WebGLRenderer,Scene,PerspectiveCamera,Color,Vector2,Vector3,Vector4,Quaternion,Matrix4,Group,Mesh,BoxGeometry,CylinderGeometry,PlaneGeometry,MeshStandardMaterial,MeshBasicMaterial,SphereGeometry,ShaderMaterial,DirectionalLight,HemisphereLight,PMREMGenerator,NeutralToneMapping,AnimationMixer,WebGLRenderTarget,NoColorSpace} from 'three';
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
document.title=EX.title+' in 3D · Myocardium';$('h1').textContent=EX.title;$('#still').src=`still-${EXID}.jpg`;$('#still').alt=EX.alt;$('#view').setAttribute('aria-label',EX.aria+' Use the left and right arrow keys to turn it.');$('#hidden').textContent=EX.hidden;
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
 controls=new OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=true;controls.dampingFactor=.12;controls.target.set(0,EX.view.y,EX.view.z??.03);controls.maxPolarAngle=1.62;controls.minPolarAngle=.5;controls.addEventListener('change',()=>dirty=true);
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
function barbell(g){const steel=new MeshStandardMaterial({color:0xb9bcc0,metalness:.9,roughness:.32}),dark=new MeshStandardMaterial({color:0x2a2b30,roughness:.55}),mid=new MeshStandardMaterial({color:0x3f4046,roughness:.5}),cy=(r,l,x,m)=>{const c=new Mesh(new CylinderGeometry(r,r,l,40),m);c.rotation.z=Math.PI/2;c.position.x=x;g.add(c)};
 cy(.014,2.0,0,steel);for(const s of [-1,1]){cy(.025,.34,s*.85,steel);cy(.03,.02,s*.67,steel);cy(.225,.035,s*.71,dark);cy(.17,.04,s*.71,mid);cy(.06,.045,s*.71,steel);cy(.17,.03,s*.75,dark);cy(.05,.036,s*.75,steel)}
 plates.push(dark,mid)}
function buildBar(){
 bar=new Group();barbell(bar);scene.add(bar);
 mixer.setTime(0);if(EX.hinge){root.updateMatrixWorld(true);setGrip();return}armsPose();
 const c=wp(B.Neck,V()).lerp(wp(B.LeftArm,V()).lerp(wp(B.RightArm,V()),.5),.35);barLocal=new Vector3(0,c.y+.02,c.z-.09).applyMatrix4(B.Spine2.matrixWorld.clone().invert());
 setGrip();
}
function setGrip(){
 for(const s of ['Left','Right']){ // how the closed hand sits around a bar in the press pose
  const h=wp(B[s+'Hand'],V()),m=V(),t=V();for(const k of ['Fingers1','Fingers2','Fingers3','Thumb3'])m.add(wp(B[s+k],t));m.multiplyScalar(.25).sub(h);
  grip[s]={q:B[s+'Hand'].getWorldQuaternion(Q()),off:m,fore:h.clone().sub(wp(B[s+'ForeArm'],V())).normalize()}}
}
const HX=EX.hinge?.25:.37,PLATE=.225,plates=[];
// The clip is a squat without weight. With a bar on the back, balance needs the bar above the middle of the foot, so lean the trunk to put it there.
const FOOT_Z=.085;
function balance(){
 for(let i=0;i<3;i++){const p=barLocal.clone().applyMatrix4(B.Spine2.matrixWorld),h=wp(B.Spine,V()),a=(FOOT_Z-p.z)/(p.y-h.y);
  for(const n of ['Spine','Spine1'])setWorldQ(B[n],Q().setFromAxisAngle(X,a/2).multiply(B[n].getWorldQuaternion(Q())));
  setWorldQ(B.Neck,Q().setFromAxisAngle(X,-a*.8).multiply(B.Neck.getWorldQuaternion(Q())))}
}
// ---- hinge lifts (deadlift). Built from the standing pose, not from a clip: the bar's height sets the shoulders (straight arms),
// the knee and shin angles for that height set the hips, and the trunk turns as one flat piece between them. Angles follow Escamilla et al. 2000.
const HG=EX.hinge,ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};let rest,stand,zs;
const keys=(k,u)=>{let i=1;while(i<k.length-1&&u>k[i][0])i++;const [a,b]=[k[i-1],k[i]],m=n=>{const l=k[n-1],r=k[n+1];return l&&r?(r[1]-l[1])/(r[0]-l[0]):0},h=b[0]-a[0],x=Math.min(1,Math.max(0,(u-a[0])/h)),x2=x*x,x3=x2*x;
 return (2*x3-3*x2+1)*a[1]+(x3-2*x2+x)*h*m(i-1)+(3*x2-2*x3)*b[1]+(x3-x2)*h*m(i)};
const mid=n=>{const a=wp(B['Left'+n],V());return a.set(0,(a.y+wp(B['Right'+n],V()).y)/2,(a.z+wp(B['Right'+n],V()).z)/2)};
function moveHips(d){B.Hips.position.copy(B.Hips.parent.worldToLocal(wp(B.Hips,V()).add(d)));B.Hips.updateMatrixWorld(true)}
function turnFeet(){if(EX.toes==null)return;for(const s of ['Left','Right']){const f=B[s+'Foot'],a=wp(f,V()),t=wp(B[s+'ToeBase'],V()),now=Math.atan2(t.x-a.x,t.z-a.z),want=(s==='Left'?1:-1)*EX.toes*Math.PI/180;setWorldQ(f,Q().setFromAxisAngle(new Vector3(0,1,0),want-now).multiply(f.getWorldQuaternion(Q())))}}
// Put the hips where the knee has angle k (degrees), keeping the ankles where they are.
function bendLegs(old,knees=HG.knees,to=[0,1]){for(const s of ['Left','Right']){const [l1,l2,A,q]=old[s],sg=s==='Left'?1:-1,H=wp(B[s+'UpLeg'],V()),u=A.clone().sub(H),d=Math.min(u.length(),(l1+l2)*.9995);u.normalize();
  const pole=new Vector3(sg*knees,to[0],to[1]);pole.addScaledVector(u,-pole.dot(u)).normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),K=H.clone().addScaledVector(u,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x)));
  swing(B[s+'UpLeg'],wp(B[s+'Leg'],V()).sub(H),K.clone().sub(H));const k1=wp(B[s+'Leg'],V());swing(B[s+'Leg'],wp(B[s+'Foot'],V()).sub(k1),A.clone().sub(k1));setWorldQ(B[s+'Foot'],q)}}
function legsNow(){const o={};for(const s of ['Left','Right']){const H=wp(B[s+'UpLeg'],V()),K=wp(B[s+'Leg'],V()),A=wp(B[s+'Foot'],V());o[s]=[H.distanceTo(K),K.distanceTo(A),A,B[s+'Foot'].getWorldQuaternion(Q())]}return o}
const reach=(l1,l2,k)=>Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos(k*Math.PI/180));
function restore(){for(const [b,q,p] of rest){b.quaternion.copy(q);b.position.copy(p)}root.updateMatrixWorld(true)}
function readyHinge(){
 clipPose(clipLen*.44);root.updateMatrixWorld(true);turnFeet();rest=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
 const old=legsNow(),[l1,l2,A]=old.Left,H=wp(B.LeftUpLeg,V()),d=reach(l1,l2,EX.tall);moveHips(new Vector3(0,A.y+Math.sqrt(d*d-(H.x-A.x)**2-(H.z-A.z)**2)-H.y,0));bendLegs(old);
 rest=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);const S=mid('Arm'),h=mid('UpLeg');
 const a=wp(B.LeftArm,V()),e=wp(B.LeftForeArm,V()),w=wp(B.LeftHand,V()),r=reach(l1,l2,EX.tall);stand={S,h,T:S.distanceTo(h),phi:Math.atan2(S.z-h.z,S.y-h.y),L:(a.distanceTo(e)+e.distanceTo(w))*.9993,sx:a.x,A,dx:H.x-A.x,l1,l2,shin:(Math.atan2(h.y-A.y,h.z-A.z)-atAnkle(l1,l2,r))*180/Math.PI};
 // the bar's height when standing, then its path: clear of the legs everywhere, and smooth
 let y=.8;for(let i=0;i<8;i++)y+=S.y-shoulderY(y,EX.barZ);stand.top=y;const N=40;zs=Array(N+1).fill(EX.barZ);
 for(let n=0;n<3;n++){const z=zs.map((_,i)=>{hinge(i/N);return Math.max(EX.barZ,clear(barY(i/N)))}),near=(a,i,f)=>f([-4,-3,-2,-1,0,1,2,3,4].map(d=>a[Math.min(N,Math.max(0,i+d))]));const wide=z.map((_,i)=>near(z,i,v=>Math.max(...v)));zs=wide.map((_,i)=>near(wide,i,v=>v.reduce((a,b)=>a+b)/9))}}
const LOW=HG?.low??PLATE,barY=u=>LOW+(stand.top-LOW)*u,barZ=u=>{const f=u*(zs.length-1),i=Math.min(zs.length-2,Math.floor(f));return zs[i]+(zs[i+1]-zs[i])*(f-i)};
// How high the shoulders are when straight arms hold the bar at (y,z). `sz` is how far forward the shoulders are.
function shoulderY(y,z,sz=stand.S.z){const g=grip.Left;let th=0,sy=y+.55;for(let i=0;i<6;i++){const o=g.off.clone().applyQuaternion(Q().setFromAxisAngle(X,th)),wx=HX-o.x-stand.sx,wz=z-o.z-sz,wy=-Math.sqrt(Math.max(.01,stand.L**2-wx*wx-wz*wz));sy=y-o.y-wy;th=Math.atan2(wz,wy)-Math.atan2(g.fore.z,g.fore.y)}return sy}
// Front of the shin, knee or thigh at the bar's height.
function clear(y){const K=wp(B.LeftLeg,V()),A=wp(B.LeftFoot,V()),H=wp(B.LeftUpLeg,V()),f=(P,R,r)=>{const u=Math.min(1,Math.max(0,(y-P.y)/(R.y-P.y)));return P.z+(R.z-P.z)*u+r},k=ease((y-K.y+.06)/.12);return f(A,K,.048)*(1-k)+f(K,H,.09)*k}
// Angle at the ankle between the shin and the line to the hip, for a leg that is d long.
const atAnkle=(l1,l2,d)=>Math.acos(Math.min(1,(l2*l2+d*d-l1*l1)/(2*l2*d)));
function hinge(u){restore();const {h,T,phi,A,dx,l1,l2,shin}=stand,y=barY(u),z=barZ(u),r=reach(l1,l2,keys([...HG.knee,[1,EX.tall]],u)),d=Math.sqrt(r*r-dx*dx),
  at=keys([...HG.shin,[1,shin]],u)*Math.PI/180+atAnkle(l1,l2,r),hy=A.y+d*Math.sin(at),hz=A.z+d*Math.cos(at),old=legsNow();
 // tip the trunk until straight arms just reach the bar
 let a=phi-.02,b=1.5;for(let i=0;i<30;i++){const m=(a+b)/2;if(hy+T*Math.cos(m)>shoulderY(y,z,hz+T*Math.sin(m)))a=m;else b=m}const lean=(a+b)/2-phi;
 setWorldQ(B.Hips,Q().setFromAxisAngle(X,lean).multiply(B.Hips.getWorldQuaternion(Q())));const c=mid('UpLeg');moveHips(new Vector3(0,hy-c.y,hz-c.z));bendLegs(old);
 for(const [n,k] of [['Neck',.3],['Head',.12]])setWorldQ(B[n],Q().setFromAxisAngle(X,-lean*k).multiply(B[n].getWorldQuaternion(Q())))}
const lifted=f=>{const [a,b,c]=EX.phases;return f<a[0]?ease(f/a[0]):f<b[0]?1:f<c[0]?1-ease((f-b[0])/(c[0]-b[0])):0};
// ---- dumbbell lifts. The clip gives the body and the shoulder blades; `arm(u)` in exercises.js says where the left upper arm, forearm and dumbbell
// handle point at each share of the lift, and the right side mirrors it. The arm bones' twist is spread along the arm so the skin does not wring.
const FR=EX.free,dbs={},backs=[],posts=[];let shoulders,handle;
const box=(w,h,d,m,x,y,z,rx=0)=>{const b=new Mesh(new BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.rotation.x=rx;bar.add(b);return b};
function dumbbell(){const g=new Group(),steel=new MeshStandardMaterial({color:0xb9bcc0,metalness:.9,roughness:.32}),dark=new MeshStandardMaterial({color:0x2a2b30,roughness:.55}),cy=(r,l,x,m)=>{const c=new Mesh(new CylinderGeometry(r,r,l,32),m);c.rotation.z=Math.PI/2;c.position.x=x;g.add(c)};
 cy(.014,.15,0,steel);for(const s of [-1,1]){cy(.05,.012,s*.071,steel);cy(.066,.075,s*.114,dark);cy(.045,.012,s*.156,steel)}return g}
function buildFree(){
 bar=new Group();scene.add(bar);for(const s of ['Left','Right'])bar.add(dbs[s]=FR.gear?new Group():dumbbell());if(FR.gear)buildGear();buildParts();
 const at=f=>{clipPose(clipLen*f);root.updateMatrixWorld(true)};
 // The handle's direction inside the hand, read from the closed grip the squat uses.
 at(FR.clip[0]);const keep=Object.values(B).map(b=>b.quaternion.clone());armsPose();setGrip();handle={};
 for(const s of ['Left','Right']){const g=grip[s],i=g.q.clone().invert(),y=new Vector3(0,1,0),a=new Vector3(s==='Left'?-1:1,0,0).applyQuaternion(i);a.addScaledVector(y,-a.dot(y)).normalize();handle[s]={thumb:a,off:g.off.clone().applyQuaternion(i)}}
 Object.values(B).forEach((b,i)=>{if(!/Finger|Thumb/.test(b.name))b.quaternion.copy(keep[i])});
 const fingers=Object.values(B).filter(b=>/Finger|Thumb/.test(b.name)).map(b=>[b,b.quaternion.clone()]);
 shoulders=FR.clip.map(f=>{at(f);return['Left','Right'].map(s=>B[s+'Shoulder'].quaternion.clone())});at(FR.clip[0]);for(const [b,q] of fingers)b.quaternion.copy(q);
 seat();root.updateMatrixWorld(true);rest=Object.values(B).map(b=>[b,b.quaternion.clone(),b.position.clone()]);clipLen=FR.len}
// Sit or lie the body down on a bench. `hip` is the hip joint, `foot` the ankle.
function seat(){const S=FR.seat;if(!S)return;const old=legsNow();setWorldQ(B.Hips,Q().setFromAxisAngle(X,S.tip).multiply(B.Hips.getWorldQuaternion(Q())));const c=mid('UpLeg');moveHips(new Vector3(0,S.hip[0]-c.y,S.hip[1]-c.z));
 for(const s of ['Left','Right']){const sg=s==='Left'?1:-1,q=Q().setFromAxisAngle(new Vector3(0,1,0),0);old[s][2]=new Vector3(sg*S.foot[0],S.foot[2]??old[s][2].y,S.foot[1]);old[s][3]=q.multiply(old[s][3])}bendLegs(old,S.knees);turnFeet();
 if(S.pitch)for(const s of ['Left','Right'])setWorldQ(B[s+'Foot'],Q().setFromAxisAngle(X,-S.pitch*Math.PI/180).multiply(B[s+'Foot'].getWorldQuaternion(Q())));
 if(S.tip===0&&S.pads.length)shadow.scale.y=1.25;
 const pad=new MeshStandardMaterial({color:0x34303a,roughness:.7}),leg=new MeshStandardMaterial({color:0x8d8f94,metalness:.7,roughness:.4});
 for(const [w,h,d,y,z,rx,back] of S.pads){const m=back?pad.clone():pad;if(back)backs.push(m);box(w,h,d,m,0,y,z,rx)}
 for(const [w,h,d,y,z,rx,x=0] of S.frame){const tall=h>.9,m=tall?leg.clone():leg;if(tall)posts.push([m,Math.atan2(x,z)]);box(w,h,d,m,x,y,z,rx)}}
const dir=a=>new Vector3(...a).normalize(),flip=v=>v.set(-v.x,v.y,v.z);
// Cable and machine lifts. `gear.kind` is what the hands hold: one bar, a stirrup each, a rope, a close row handle, or a machine's two levers.
// A cable is a thin rod stretched each frame from the handle to the pulley at `gear.from`; a lever turns about `gear.pivot`.
const Y=new Vector3(0,1,0),rods=[];let ends;
const span=(m,a,b)=>{const d=b.clone().sub(a),l=d.length();m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,l,1);m.quaternion.setFromUnitVectors(Y,d.normalize())};
function buildGear(){const steel=new MeshStandardMaterial({color:0xb9bcc0,metalness:.9,roughness:.32}),dark=new MeshStandardMaterial({color:0x2a2b30,roughness:.6}),line=new MeshStandardMaterial({color:0x3b3c42,roughness:.6}),G=FR.gear;
 const rod=(r,m)=>{const c=new Mesh(new CylinderGeometry(r,r,1,20),m);bar.add(c);rods.push(c);return c},cyl=(g,r,l,m,x=0,y=0,a=0)=>{const c=new Mesh(new CylinderGeometry(r,r,l,28),m);c.rotation.z=Math.PI/2+a;c.position.set(x,y,0);g.add(c)};ends={rod:[]};
 if(G.from){ends.cable=rod(.0045,line);const w=new Mesh(new CylinderGeometry(.05,.05,.025,32),dark);w.rotation.z=Math.PI/2;w.position.set(...G.from);if(G.turn)w.rotation.set(Math.PI/2,0,0);bar.add(w)}
 if(G.kind==='bar'){const g=ends.bar=new Group();bar.add(g);cyl(g,.014,G.w,steel);if(G.ends)for(const k of [-1,1])cyl(g,.014,.2,steel,k*(G.w/2+.092),-.036,-k*.38);cyl(g,.02,.05,dark)}
 else for(const s of G.one?['Left']:['Left','Right']){const g=dbs[s];if(G.kind==='none')continue;if(G.kind==='grip'){cyl(g,.0155,.13,dark);continue}
  if(G.kind==='rope'){ends.rod.push([s,rod(.0125,dark),rod(.0125,dark)]);const k=ends[s]=new Mesh(new SphereGeometry(.024,20,14),dark);bar.add(k)}
  else{cyl(g,.0155,G.kind==='lever'?.17:.125,dark);if(G.kind==='lever'){ends.rod.push([s,rod(.02,steel),rod(.02,steel)])}else ends.rod.push([s,rod(.006,steel),rod(.006,steel)])}}}
function moveGear(){const G=FR.gear;if(!G)return;const L=dbs.Left.position,R=dbs.Right.position,m=G.one?L.clone():L.clone().add(R).multiplyScalar(.5),to=G.from&&new Vector3(...G.from),ax=s=>X.clone().applyQuaternion(dbs[s].quaternion);let tie=m;
 if(G.kind==='bar'){ends.bar.position.copy(m)}
 else if(G.kind==='lever')for(const [s,a,b] of ends.rod){const sg=s==='Left'?1:-1,P=new Vector3(...G.pivot),h=dbs[s].position,o=new Vector3(sg*P.x,h.y,h.z);P.x*=sg;span(a,h,o);span(b,o,P)}
 else if(to){tie=m.clone().addScaledVector(to.clone().sub(m).normalize(),G.tie??(G.kind==='rope'?.15:.11));
  for(const [s,a,b] of ends.rod){const h=dbs[s].position,x=ax(s);if(G.kind==='rope'){if(x.dot(tie.clone().sub(h))>0)x.negate();const n=h.clone().addScaledVector(x,-.05),f=h.clone().addScaledVector(x,.06);span(a,tie,n);span(b,n,f);ends[s].position.copy(f)}
   else{span(a,h.clone().addScaledVector(x,.06),tie);span(b,h.clone().addScaledVector(x,-.06),tie)}}}
 if(to)span(ends.cable,tie,to)}
// Lifts where the legs or the trunk move too. `body(u)` gives the hip joint, ankle, foot pitch (toes up is +), trunk tip and spine curl, in degrees.
// `parts` are the pads, plates and levers that move with the body; W(name) is where a left-side bone is.
const movers=[],turnX=(b,a)=>setWorldQ(b,Q().setFromAxisAngle(X,a*Math.PI/180).multiply(b.getWorldQuaternion(Q())));let chest0;
function bodyTo(u){chest0??=B.Spine2.matrixWorld.clone().invert();const b=FR.body(u),old=legsNow();turnX(B.Hips,b.tip);const c=mid('UpLeg');moveHips(new Vector3(0,b.hip[0]-c.y,b.hip[1]-c.z));
 for(const s in old)old[s][2]=new Vector3((s==='Left'?1:-1)*b.foot[0],b.foot[1],b.foot[2]);bendLegs(old,b.knees,b.pole);
 for(const s in old){turnX(B[s+'Foot'],-b.pitch);if(b.toe!=null)turnX(B[s+'ToeBase'],b.pitch-b.toe)}
 if(b.curl)for(const [n,k] of [['Spine',.3],['Spine1',.36],['Spine2',.34]])turnX(B[n],b.curl*k);if(b.neck)for(const n of ['Neck','Head'])turnX(B[n],b.neck/2);
 return b.tip*Math.PI/180}
const W=n=>wp(B['Left'+n]||B[n],V()).toArray();
function buildParts(){const pad=new MeshStandardMaterial({color:0x34303a,roughness:.7}),steel=new MeshStandardMaterial({color:0x8d8f94,metalness:.7,roughness:.4});
 for(const p of FR.parts||[])for(const sg of p.both?[1,-1]:[1]){let m;
  if(p.barbell){m=new Group();barbell(m);const c=new Mesh(new CylinderGeometry(.045,.045,.42,28),pad);c.rotation.z=Math.PI/2;m.add(c)}
  else m=new Mesh(p.box?new BoxGeometry(...p.box):p.rod?new CylinderGeometry(p.rod,p.rod,1,20):new CylinderGeometry(p.roll[0],p.roll[0],p.roll[1],28),p.pad?pad:steel);
  bar.add(m);movers.push([m,p,sg])}}
function moveParts(u){for(const [m,p,sg] of movers){const a=p.at(u,W);if(p.rod){const [f,t]=a.map(v=>new Vector3(sg*v[0],v[1],v[2]));span(m,f,t);continue}
 m.position.set(sg*(p.x||0),a[0],a[1]);if(p.box)m.rotation.x=a[2]||0;else if(p.roll)m.rotation.z=Math.PI/2}}
function free(u){restore();const tip=FR.body?bodyTo(u):FR.seat.tip,onChest=FR.body&&B.Spine2.matrixWorld.clone().multiply(chest0);['Left','Right'].forEach((s,i)=>{const still=s==='Right'&&FR.other,v=still?0:u,sg=s==='Left'?1:-1;
  B[s+'Shoulder'].quaternion.copy(shoulders[0][i]).slerp(shoulders[1][i],v);B[s+'Shoulder'].updateMatrixWorld(true);
  // Shoulder blades: degrees back (+) or forward (-) around the length of the trunk.
  if(FR.blades){const a=(FR.blades[0]+(FR.blades[1]-FR.blades[0])*v)*Math.PI/180,t=tip;setWorldQ(B[s+'Shoulder'],Q().setFromAxisAngle(new Vector3(0,Math.cos(t),Math.sin(t)),sg*a).multiply(B[s+'Shoulder'].getWorldQuaternion(Q())))}
  if(!FR.hand)return armTo(s,sg,still||FR.arm(u));
  // The handle's place is given, so find the elbow. The grip point depends on how the hand turns, so correct the wrist a few times.
  const p=FR.hand(u,W),at=new Vector3(...p.at);if(p.chest){at.applyMatrix4(onChest);p.pole=new Vector3(...p.pole).transformDirection(onChest).toArray();p.thumb=new Vector3(...p.thumb).transformDirection(onChest).toArray()}const S=wp(B[s+'Arm'],V()),l1=S.distanceTo(wp(B[s+'ForeArm'],V())),l2=wp(B[s+'ForeArm'],V()).distanceTo(wp(B[s+'Hand'],V()));if(sg<0)flip(at);const off=at.clone().sub(S).normalize().multiplyScalar(.08);
  for(let k=0;k<7;k++){const d=at.clone().sub(off).sub(S),len=Math.min(d.length(),(l1+l2)*.9995),n=d.normalize(),pole=new Vector3(...p.pole);if(sg<0)flip(pole);pole.addScaledVector(n,-pole.dot(n)).normalize();
   const x=(l1*l1-l2*l2+len*len)/(2*len),E=n.clone().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x))),F=n.clone().multiplyScalar(len).sub(E);if(sg<0){flip(E);flip(F)}
   armTo(s,sg,{upper:E.toArray(),fore:F.toArray(),thumb:p.thumb},true);off.copy(dbs[s].position).sub(wp(B[s+'Hand'],V()))}
  dbs[s].userData.miss=dbs[s].position.distanceTo(at)});moveGear();moveParts(u)}
function armTo(s,sg,p,exact){const D=dbs[s].userData,U=dir(p.upper),F=dir(p.fore),T=dir(p.thumb);if(sg<0)[U,F,T].forEach(flip);
  // The elbow folds towards the bone's -Z.
  const z=F.clone().addScaledVector(U,-F.dot(U)).normalize().negate(),x=U.clone().cross(z),arm=B[s+'Arm'],fore=B[s+'ForeArm'];
  setWorldQ(arm,Q().setFromRotationMatrix(new Matrix4().makeBasis(x,U,z)));const lq=arm.quaternion;let tw=wrap(2*Math.atan2(lq.y,lq.w));if(tw*sg>2.6)tw-=sg*2*Math.PI; // arms overhead twist about half a turn: always go the same way round, or the skin flips mid-rep
  D.tw=tw;const rollY=(n,a)=>B[s+n].quaternion.setFromAxisAngle(Y,a);
  ['','1','2','3'].forEach((n,k)=>rollY('ArmRoll'+n,-tw*(1-k/4)));
  fore.quaternion.setFromAxisAngle(X,-Math.acos(Math.min(1,Math.max(-1,U.dot(F)))));
  // How far the wrist has to turn for the handle to point along T.
  const h=handle[s],t=T.clone().addScaledVector(F,-T.dot(F)).normalize(),l=t.applyQuaternion(fore.getWorldQuaternion(Q()).invert()),want=wrap(Math.atan2(l.x,l.z)-Math.atan2(h.thumb.x,h.thumb.z));
  rollY('ForeArmRoll',want);for(let k=1;k<6;k++)rollY('ForeArmRoll'+k,want*k/6);const hand=B[s+'Hand'];hand.quaternion.identity();fore.updateMatrixWorld(true);
  const now=h.thumb.clone().applyQuaternion(hand.getWorldQuaternion(Q()));D.turn=want*57.3;D.wrist=now.angleTo(T)*57.3;
  if(exact)setWorldQ(hand,Q().setFromUnitVectors(now,T).multiply(hand.getWorldQuaternion(Q()))); // both hands on one stiff bar: bend the wrist sideways to stay in line with it
  const hq=hand.getWorldQuaternion(Q());dbs[s].position.copy(h.off).applyQuaternion(hq).add(wp(hand,V()));dbs[s].quaternion.setFromUnitVectors(X,h.thumb.clone().applyQuaternion(hq))}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Most lifts start at the bottom; a Romanian deadlift starts standing.
const share=f=>HG.fromTop?1-lifted(f):lifted(f);
function holdBar(){let p;
 if(HG){const u=share(time/clipLen);p=new Vector3(0,barY(u),barZ(u))}else{armsPose();balance();p=barLocal.clone().applyMatrix4(B.Spine2.matrixWorld);p.x=0}
 bar.position.copy(p);for(const s of ['Left','Right'])arm(s,p)}
function arm(s,p){const sg=s==='Left'?1:-1,g=grip[s];let th=0;
  for(let it=0;it<3;it++){
   const hq=Q().setFromAxisAngle(X,th),tgt=new Vector3(sg*HX,p.y,p.z).sub(g.off.clone().applyQuaternion(hq));
   const S=wp(B[s+'Arm'],V()),E=wp(B[s+'ForeArm'],V()),W=wp(B[s+'Hand'],V()),l1=S.distanceTo(E),l2=E.distanceTo(W),d=tgt.clone().sub(S),len=Math.min(d.length(),(l1+l2)*.9998),u=d.normalize();
   const pole=HG?new Vector3(sg*.5,0,-1):new Vector3(sg*.45,-1,-.35);pole.addScaledVector(u,-pole.dot(u)).normalize();
   const x=(l1*l1-l2*l2+len*len)/(2*len),h=Math.sqrt(Math.max(0,l1*l1-x*x)),E2=S.clone().addScaledVector(u,x).addScaledVector(pole,h);
   swing(B[s+'Arm'],E.sub(S),E2.sub(S));const e=wp(B[s+'ForeArm'],V());swing(B[s+'ForeArm'],wp(B[s+'Hand'],V()).sub(e),tgt.sub(e));
   const f=wp(B[s+'Hand'],V()).sub(wp(B[s+'ForeArm'],V())).normalize();th=Math.atan2(f.z,f.y)-Math.atan2(g.fore.z,g.fore.y);
   setWorldQ(B[s+'Hand'],Q().setFromAxisAngle(X,th).multiply(g.q));
  }}

const resting=m=>EX.free?.gear?.one&&/_right$/.test(m.id)&&/^(deltoid|trapezius|serratus|flexor|extensor|brachio)/.test(m.base); // a one-arm lift leaves the other arm uncoloured
function paint(){for(const m of muscles){const r=resting(m)?null:roleOf(m.base),mat=m.mesh.material;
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
function legs(){const [lo,hi,up]=range,k=(hipY()-lo)/(hi-lo),dy=EX.low.y+(up-EX.low.y)*k,old={};
 for(const s of ['Left','Right'])old[s]=[wp(B[s+'UpLeg'],V()),wp(B[s+'Leg'],V()),wp(B[s+'Foot'],V()),B[s+'Foot'].getWorldQuaternion(Q())];
 const h=wp(B.Hips,V());h.y+=dy;B.Hips.position.copy(B.Hips.parent.worldToLocal(h));B.Hips.updateMatrixWorld(true);
 for(const s of ['Left','Right']){const [H0,K0,A,q]=old[s],l1=H0.distanceTo(K0),l2=K0.distanceTo(A),H=wp(B[s+'UpLeg'],V()),u=A.clone().sub(H),d=Math.min(u.length(),(l1+l2)*.9995);u.normalize();
  const pole=K0.clone().sub(H0);pole.addScaledVector(u,-pole.dot(u)).normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),K=H.clone().addScaledVector(u,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x)));
  swing(B[s+'UpLeg'],wp(B[s+'Leg'],V()).sub(H),K.clone().sub(H));const k1=wp(B[s+'Leg'],V());swing(B[s+'Leg'],wp(B[s+'Foot'],V()).sub(k1),A.clone().sub(k1));setWorldQ(B[s+'Foot'],q)}}
function pose(){const f=time/clipLen;if(FR)free(lifted(f));else if(HG)hinge(share(f));else{clipPose(Math.min(time,clipLen-.0001));root.updateMatrixWorld(true);turnFeet();legs()}if(!FR)holdBar();
 const p=PHASES.find(p=>f<p[0]);if($('#phase').textContent!==p[1]){$('#phase').textContent=p[1];$('#cue').textContent=p[2]}
 $('#scrub').value=Math.round(f*1000);$('#scrub').setAttribute('aria-valuetext',p[1]);dirty=true}

function dist(){const a=camera.aspect,h=EX.view.h,w=EX.view.w,t=Math.tan(camera.fov*Math.PI/360)*2;return Math.max(h/t,w/(t*a))}
function look(az){const d=dist(),pol=EX.view.tilt??1.44;controls.minDistance=d*.3;controls.maxDistance=d*1.5;camera.position.set(Math.sin(az)*Math.sin(pol)*d,Math.cos(pol)*d,Math.cos(az)*Math.sin(pol)*d).add(controls.target);controls.update();dirty=true}
function resize(first){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const old=camera.aspect;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(first===true)look(EX.view.turn??.56);else if(Math.abs(old-camera.aspect)>.01){const d=dist();controls.minDistance=d*.3;controls.maxDistance=d*1.5;camera.position.sub(controls.target).setLength(d).add(controls.target)}dirty=true}

function pickAt(x,y){const r=canvas.getBoundingClientRect(),t=new WebGLRenderTarget(1,1),px=new Uint8Array(4),env=scene.environment,keep=[];
 root.traverse(n=>{if(n.isMesh){keep.push([n,n.material]);n.material=n.userData.pick}});shadow.visible=bar.visible=false;scene.environment=null;const tm=renderer.toneMapping;renderer.toneMapping=0;
 camera.setViewOffset(r.width,r.height,x-r.left,y-r.top,1,1);renderer.setRenderTarget(t);renderer.setClearColor(0,1);renderer.clear();renderer.render(scene,camera);renderer.readRenderTargetPixels(t,0,0,1,1,px);
 renderer.setRenderTarget(null);renderer.setClearColor(0,0);camera.clearViewOffset();renderer.toneMapping=tm;scene.environment=env;shadow.visible=bar.visible=true;for(const [n,m] of keep)n.material=m;t.dispose();dirty=true;
 const m=muscles[(px[0]<<16|px[1]<<8|px[2])-1];return m?m.base:null}

function choose(id){picked=id===picked?null:id;const g=GROUPS[picked],d=g?[g[0],g[2].map(k=>DATA[k][1]).join(', '),g[1]]:picked&&DATA[picked],r=picked&&roleOf(picked);
 $('#info').hidden=$('#label').hidden=!d;if(d)$('#label').textContent=d[0]+(r?' · '+LABEL[r]:'');if(d){$('#m-name').textContent=d[0];$('#m-full').textContent=d[1]===d[0]?'':d[1];$('#m-role').textContent=r?LABEL[r]+` in this ${EX.word} (expected)`:`Not a main muscle in this ${EX.word}`;$('#m-role').dataset.r=r||'';$('#m-text').textContent=d[2]}
 $$('#lists button').forEach(b=>b.setAttribute('aria-pressed',!!picked&&b.dataset.id===groupOf(picked)));if(!dead)paint()}
function lists(){for(const r in ROLES){const ul=$('#l-'+r);for(const id of EX.roles[r]){if(!GROUPS[id]&&!DATA[id])continue;const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=GROUPS[id]?GROUPS[id][0]:SHORT[id]||DATA[id][0];b.dataset.id=id;b.setAttribute('aria-pressed','false');b.onclick=()=>{choose(id);if(picked)$('#info').scrollIntoView({block:'nearest'})};li.append(b);ul.append(li)}if(!ul.children.length){const li=document.createElement('li');li.className='none';li.textContent='None';ul.append(li)}}}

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
function seeThrough(){const k=Math.min(1,Math.max(0,(Math.abs(Math.sin(controls.getAzimuthalAngle()))-.72)/.2)),o=1-.94*k;for(const m of plates){m.opacity=o;if(m.transparent!==k>0){m.transparent=k>0;m.depthWrite=!m.transparent;m.needsUpdate=true}}
 // A backrest hides the back from behind, so it fades there.
 const b=Math.min(1,Math.max(0,(-Math.cos(controls.getAzimuthalAngle())-.1)/.3));for(const m of backs){m.opacity=1-.88*b;if(m.transparent!==b>0){m.transparent=b>0;m.depthWrite=!m.transparent;m.needsUpdate=true}}
 // So does a cable tower that stands between you and the body.
 for(const [m,a] of posts){const f=Math.min(1,Math.max(0,(Math.cos(controls.getAzimuthalAngle()-a)-.9)/.07));m.opacity=1-.86*f;if(m.transparent!==f>0){m.transparent=f>0;m.depthWrite=!m.transparent;m.needsUpdate=true}}}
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
  const [b,c]=await Promise.all([L.loadAsync('model/body.glb'),L.loadAsync(`model/${EX.clip||EXID}.glb`)]);
  root=b.scene;scene.add(root);mixer=new AnimationMixer(root);mixer.clipAction(c.animations[0]).play();clipLen=c.animations[0].duration;
  adopt();if(FR)buildFree();else buildBar();if(FR);else if(HG)readyHinge();else findRange();wire();resize(true);paint();pose();setPlay(playing);
  renderer.render(scene,camera);loadS=(performance.now()-t0)/1000;$('#status').textContent='';document.body.classList.add('ready');$('#ran').textContent=`Ready in ${loadS.toFixed(1)} s. Press Play to measure smoothness.`;
  requestAnimationFrame(t=>{last=t;tick(t)});
  // Save the other exercises too, so they open without signal.
  if(navigator.serviceWorker?.controller)setTimeout(()=>{for(const k in EXERCISES)if(k!==EXID)for(const u of [`model/${EXERCISES[k].clip||k}.glb`,`still-${k}.jpg`])fetch(u).catch(()=>{})},4000);
 }catch(e){fail(e)}
}
// Free the graphics memory when leaving, and start clean when coming back.
const stop=()=>{if(renderer&&!dead){dead=true;scene.traverse(n=>{n.geometry&&n.geometry.dispose();n.material&&n.material.dispose()});renderer.dispose();renderer.forceContextLoss()}};
addEventListener('pagehide',stop);
addEventListener('keydown',e=>{if(e.key==='Escape'&&self!==top)parent.postMessage('form3d-close',location.origin)});
addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.FORM3D={get state(){return{time,playing,mode,picked,calls:renderer.info.render.calls,tris:renderer.info.render.triangles}},at(t){setPlay(false);time=t*clipLen;pose()},look,B,wp:k=>wp(B[k],V()).toArray(),bar:()=>(dbs.Left||bar).position.toArray(),turn:()=>dbs.Left?.userData.turn,arms:()=>dbs.Left?.userData,pickAt,stop};
start();
