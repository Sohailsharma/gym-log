// One block per exercise. Roles are expected roles, not measured activity. `phases` are [share of the clip where it ends, name, cue].
const QUADS=['vastus_lateralis','vastus_medialis','rectus_femoris'],HAMS=['biceps_femoris_long_head','semitendinosus','semimembranosus'],CALVES=['gastrocnemius_medial_head','gastrocnemius_lateral_head'],TRAPS=['trapezius_upper','trapezius_middle'],BICEPS=['biceps_brachii_long_head','biceps_brachii_short_head'],TRI=['triceps_brachii_long_head','triceps_brachii_lateral_head'],GRIP=['flexor_digitorum_superficialis','flexor_carpi_radialis','flexor_carpi_ulnaris'],D=Math.PI/180;
// A bench with the back leaning `lean` degrees from upright, and the hips and feet to match.
const STAND={tip:0,hip:[.873,.08],foot:[.12,.08],knees:.2,pads:[],frame:[]};
const bench=(lean,y,z)=>{const a=lean*D,c=Math.cos(a),s=Math.sin(a),py=y+.34*c-.153*s,pz=z-.34*s-.153*c;return{tip:-a,hip:[y,z],foot:[.2,z+.43],knees:.35,
 pads:[[.3,.07,.42,.375,z+.04,0],[.3,.66,.06,py,pz,-a,1]],frame:[[.05,.34,.05,.17,z+.19,0],[.05,py-.05,.05,(py-.05)/2,pz-.03,0],[.4,.03,.05,.015,z+.19,0],[.4,.03,.05,.015,pz-.03,0],[.05,.05,z+.19-pz,.32,(z+.19+pz)/2,0]]}};
// A bench to lie on face down, with the trunk tipped `tip` degrees forward from upright.
const prone=(tip,y,z,foot)=>{const a=tip*D,c=Math.cos(a),n=Math.sin(a),at=(l,o)=>[y+l*c-o*n,z+l*n+o*c],[py,pz]=at(.25,.155),[ly,lz]=at(.2,.2);return{tip:a,hip:[y,z],foot,knees:.35,pads:[[.27,.5,.06,py,pz,a]],frame:[[.05,ly,.05,ly/2,lz,0],[.42,.03,.05,.015,lz,0],[.05,.03,.6,.015,lz-.25,0],[.42,.03,.05,.015,lz-.52,0]]}};
const slerp=(a,b,u)=>{const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},p=n(a),q=n(b),t=Math.acos(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]),k=Math.sin((1-u)*t)/Math.sin(t),m=Math.sin(u*t)/Math.sin(t);return p.map((x,i)=>x*k+q[i]*m)};
// The thumb direction `t`, turned square to the forearm `f` so the wrist stays straight.
const square=(t,f)=>{const k=(f[0]*t[0]+f[1]*t[1]+f[2]*t[2])/(f[0]**2+f[1]**2+f[2]**2);return t.map((x,i)=>x-k*f[i])};
// Lifts where the legs move. Thigh and shin lengths of this body, and a point on the sole seen from the ankle when the foot is pitched `p` degrees.
const THIGH=.424,SHIN=.395,mix=(a,b,u)=>a+(b-a)*u,span=k=>Math.sqrt(THIGH**2+SHIN**2+2*THIGH*SHIN*Math.cos(k*D)); // hip to ankle when the knee is bent k degrees
const sole=(p,y,z)=>[y*Math.cos(p*D)+z*Math.sin(p*D),z*Math.cos(p*D)-y*Math.sin(p*D)];
// Heel raises: the ball of the foot stays at [y,z] and the ankle turns around it.
const heel=(p,y,z)=>{const [a,b]=sole(p,-.052,.102);return[y-a,z-b]};
const press=u=>{const d=mix(span(90),span(13),u);return{tip:-38,hip:[.56,-.4],foot:[.15,.6,-.4+Math.sqrt(d*d-.04**2)],pitch:68,knees:.22,pole:[1,.1]}};
const curl=u=>({tip:-8,hip:[.64,-.2],foot:[.11,.64-SHIN*Math.sin(mix(5,95,u)*D),.222+SHIN*Math.cos(mix(5,95,u)*D)],pitch:90-mix(5,95,u)+4,knees:.05,pole:[1,.25]}),shin=(u,l,o)=>{const a=mix(5,95,u)*D;return[.64-l*Math.sin(a)-o*Math.cos(a),.222+l*Math.cos(a)-o*Math.sin(a)]};
const thrust=u=>{const a=mix(52,4,u)*D;return{tip:-90+a/D,hip:[.385-.3*Math.sin(a)+.115*Math.cos(a),.3*Math.cos(a)+.115*Math.sin(a)-.2],foot:[.16,.063,.52],pitch:0,knees:.3,pole:[1,.6],neck:mix(8,24,u)}};
const stand=u=>{const p=mix(14,-32,u),[y,z]=heel(p,.131,.16),d=span(5);return{tip:1,hip:[y+Math.sqrt(d*d-(.13-z)**2-.02**2),.13],foot:[.11,y,z],pitch:p,toe:0,knees:.15}};
const sit=u=>{const p=mix(18,-30,u),[y,z]=heel(p,.151,.24);return{tip:4,hip:[.6,-.26],foot:[.12,y,z],pitch:p,toe:0,knees:.05,pole:[1,.6]}};
const crunch=u=>({tip:24,hip:[.10+THIGH*Math.cos(33*D),.1-THIGH*Math.sin(33*D)],foot:[.13,.1,.1-SHIN],pitch:-158,knees:.1,curl:mix(-10,68,u),neck:mix(0,14,u)});
const thrustBar=u=>{const b=thrust(u),t=b.tip*D,o=.14;return[b.hip[0]-o*Math.sin(t),b.hip[1]+o*Math.cos(t)]};
export const EXERCISES={
 squat:{
  title:'Back squat',word:'squat',alt:'Muscle body in a back squat with the thighs in red',aria:'Muscle body doing a barbell back squat.',tall:174,low:{y:-.045},toes:28,view:{h:2.02,w:1.42,y:.86},
  phases:[[.4333,'Lowering','Breathe in, brace, then sit down between your hips.'],[.5333,'Bottom','Stay tight. Heels down, knees in line with your toes.'],[.8667,'Rising','Push the floor away. Breathe out near the top.'],[1.01,'Standing','Reset your breath before the next rep.']],
  roles:{primary:['quads','gluteus_maximus'],secondary:['adductor_magnus','hamstrings','soleus'],stabilizer:['rectus_abdominis','external_oblique','gluteus_medius','calves','trapezius_middle']},
  groups:{
   quads:['Quads','Front of the thigh. They straighten the knee, which drives you up out of the squat. Studies disagree on how much the centre one gains from squats.',QUADS],
   hamstrings:['Hamstrings','Back of the thigh. They extend the hip and bend the knee. In squats they mostly assist: a 10-week MRI study found no growth in them.',HAMS],
   calves:['Calves','Back of the lower leg. They point the foot down and assist knee bending.',CALVES]},
  hidden:'The lower back and deepest quad work too, but sit hidden under other muscles.'},
 deadlift:{
  title:'Deadlift',word:'deadlift',alt:'Muscle body standing up with a barbell from the floor, with the thighs and glutes in red',aria:'Muscle body doing a barbell deadlift.',tall:174,toes:15,barZ:.15,
  // [share of the bar's travel, degrees]: knee angle, and shin from the floor (90 = upright)
  hinge:{knee:[[0,107],[.2,127],[.42,147],[.65,161]],shin:[[0,80],[.2,87],[.42,93],[.65,93]],knees:.25},view:{h:2.2,w:1.6,y:.8},
  phases:[[.3824,'Lifting','Push the floor away. Keep the bar close to your legs.'],[.5,'Standing','Stand tall without leaning back.'],[.8824,'Lowering','Hips back first, then bend your knees once the bar is past them.'],[1.01,'On the floor','Breathe in, brace, and pull the slack out of the bar.']],
  roles:{primary:['gluteus_maximus','hamstrings','quads'],secondary:['adductor_magnus'],stabilizer:['latissimus_dorsi','traps','flexor_digitorum_superficialis','rectus_abdominis','external_oblique']},
  groups:{
   quads:['Quads','Front of the thigh. They straighten the knee and break the bar off the floor. In a review of deadlift studies they were among the most active muscles.',QUADS],
   hamstrings:['Hamstrings','Back of the thigh. They extend the hip to bring you upright, and they load up as your hips go back.',HAMS],
   traps:['Traps','Upper and middle back. They hold your shoulders steady while the bar hangs from your arms.',TRAPS]},
  hidden:'The lower back works very hard here, holding your spine still. It sits under other muscles, so you can\'t see it on this body.'},
 // Dumbbell lifts: `clip` is where the source clip is at the bottom and at the top, `arm` gives the left arm's directions (x out, y up, z forward).
 curl:{
  title:'Biceps curl',word:'curl',alt:'Muscle body curling two dumbbells, with the biceps in red',aria:'Muscle body doing a standing dumbbell biceps curl.',toes:12,view:{h:2.02,w:1.3,y:.88},
  free:{clip:[.95,.45],len:3,seat:{tip:0,hip:[.873,.08],foot:[.12,.08],knees:.2,pads:[],frame:[]},arm:u=>{const a=(14+122*u)*D,b=(2+9*u*u)*D;return{upper:[.1,-Math.cos(b),Math.sin(b)],fore:[.2-.05*u,-Math.cos(a),Math.sin(a)],thumb:[1,.1,0]}}},
  phases:[[.38,'Curling up','Elbows by your sides, palms up. Lift without swinging.'],[.48,'Top','Squeeze, and keep your elbows from drifting forward.'],[.9,'Lowering','Take your time. Lower until your arms are nearly straight.'],[1.01,'Bottom','Stand tall and brace before the next rep.']],
  roles:{primary:['biceps'],secondary:['brachioradialis'],stabilizer:['deltoid_anterior','trapezius_upper','grip']},
  groups:{biceps:['Biceps','Front of the upper arm. They bend the elbow and turn the palm up, so they work hardest with palms facing up.',BICEPS],grip:['Grip','Forearm muscles that close the hand and keep the wrist straight.',GRIP]},
  hidden:'The brachialis, which sits under the biceps, also bends the elbow. You can\'t see it on this body.'},
 'shoulder-press':{
  title:'Shoulder press',word:'press',alt:'Muscle body pressing two dumbbells overhead on a bench, with the shoulders in red',aria:'Muscle body doing a seated dumbbell shoulder press.',toes:15,view:{h:1.95,w:1.5,y:.83,z:-.02},
  free:{clip:[.95,.4],len:3,seat:{tip:-.14,hip:[.505,-.16],foot:[.2,.27],knees:.35,pads:[[.3,.07,.42,.375,-.12,0],[.3,.72,.06,.755,-.35,-.14,1]],frame:[[.05,.34,.05,.17,.03,0],[.05,.34,.05,.17,-.3,0],[.4,.03,.05,.015,.03,0],[.4,.03,.05,.015,-.3,0],[.05,.05,.36,.32,-.13,0]]},
   arm:u=>{const e=(-28+102*u)*D,o=(32-8*u)*D;return{upper:[Math.cos(e)*Math.cos(o),Math.sin(e),Math.cos(e)*Math.sin(o)],fore:[.06-.12*Math.sin(Math.PI*Math.min(1,u))*.5-.09*u,1,.02-.05*u],thumb:[-1,0,.25]}}},
  phases:[[.4,'Pressing up','Press up and slightly in. Keep your ribs down and your back on the pad.'],[.48,'Top','Arms nearly straight, weights over your shoulders.'],[.9,'Lowering','Lower with control until the weights are about level with your ears.'],[1.01,'Bottom','Elbows a little in front of you, forearms upright.']],
  roles:{primary:['delts'],secondary:['triceps','trapezius_upper','serratus_anterior'],stabilizer:['pectoralis_major_clavicular','infraspinatus','grip']},
  groups:{delts:['Front and side delts','Front and side of the shoulder. They raise the upper arm overhead.',['deltoid_anterior','deltoid_lateral']],triceps:['Triceps','Back of the upper arm. They straighten the elbow.',TRI],grip:['Grip','Forearm muscles that hold the dumbbells and keep the wrists straight.',GRIP]},
  hidden:'The rotator cuff also keeps the shoulder joint steady. Most of it sits under other muscles.'},
 'flat-press':{
  title:'Flat press',word:'press',alt:'Muscle body pressing two dumbbells on a flat bench, with the chest in red',aria:'Muscle body doing a flat dumbbell bench press.',toes:15,view:{h:1.35,w:1.7,y:.5,z:-.02,tilt:1.08,turn:2.15},
  free:{clip:[.45,.95],len:3,seat:{tip:0,hip:[.55,.08],foot:[.23,.5],knees:.35,pads:[[.28,.08,1.15,.38,-.27,0]],frame:[[.05,.34,.05,.17,.15,0],[.05,.34,.05,.17,-.7,0],[.42,.03,.05,.015,.15,0],[.42,.03,.05,.015,-.7,0]]},
   arm:u=>{const e=(-18+92*u)*D,o=(32+6*u)*D;return{upper:[Math.cos(e)*Math.cos(o),Math.sin(e),Math.cos(e)*Math.sin(o)],fore:[.05-.12*u,1,-.03-.03*u],thumb:[-1,0,.45]}}},
  phases:[[.4,'Pressing up','Press up and slightly in. Keep your shoulder blades back on the bench.'],[.48,'Top','Arms nearly straight, weights over your shoulders.'],[.9,'Lowering','Lower slowly, elbows about 45 to 70 degrees from your sides.'],[1.01,'Bottom','A light stretch across the chest. Feet flat, forearms upright.']],
  roles:{primary:['chest'],secondary:['deltoid_anterior','triceps'],stabilizer:['biceps','serratus_anterior','grip']},
  groups:{chest:['Chest','Front of the ribcage. It brings the upper arm up and across the body.',['pectoralis_major_sternocostal','pectoralis_major_clavicular','pectoralis_major_abdominal']],triceps:['Triceps','Back of the upper arm. They straighten the elbow.',TRI],biceps:['Biceps','Front of the upper arm. In a dumbbell press they help steady the elbow and shoulder.',BICEPS],grip:['Grip','Forearm muscles that hold the dumbbells and keep the wrists straight.',GRIP]},
  hidden:'The rotator cuff also keeps the shoulder joint steady. Most of it sits under other muscles.'},
 'incline-press':{
  title:'Incline press',word:'press',clip:'shoulder-press',alt:'Muscle body pressing two dumbbells on an incline bench, with the upper chest and front shoulders in red',aria:'Muscle body doing an incline dumbbell bench press.',toes:15,view:{h:1.92,w:1.7,y:.66,z:-.02,tilt:1.2,turn:.85},
  free:{clip:[.95,.4],len:3,seat:bench(60,.505,.05),arm:u=>({upper:slerp([.8,-.52,.3],[.2,.97,.08],u),fore:[.05-.12*u,1,.02-.04*u],thumb:[-1,0,.4]})},
  phases:[[.4,'Pressing up','Press straight up. Keep your shoulder blades back on the pad.'],[.48,'Top','Arms nearly straight, weights over your shoulders.'],[.9,'Lowering','Lower slowly towards the sides of your upper chest.'],[1.01,'Bottom','Elbows below your shoulders, forearms upright. Feet flat.']],
  roles:{primary:['pectoralis_major_clavicular','deltoid_anterior'],secondary:['midchest','triceps'],stabilizer:['biceps','serratus_anterior','grip']},
  groups:{midchest:['Mid and lower chest','The larger part of the chest. It still works hard here. In one barbell study, the upper chest was most active at about this 30-degree angle.',['pectoralis_major_sternocostal','pectoralis_major_abdominal']],triceps:['Triceps','Back of the upper arm. They straighten the elbow.',TRI],biceps:['Biceps','Front of the upper arm. In a dumbbell press they help steady the elbow and shoulder.',BICEPS],grip:['Grip','Forearm muscles that hold the dumbbells and keep the wrists straight.',GRIP]},
  hidden:'The rotator cuff also keeps the shoulder joint steady. Most of it sits under other muscles.'},
 'lateral-raise':{
  title:'Lateral raise',word:'raise',clip:'shoulder-press',alt:'Muscle body raising two dumbbells out to the sides, with the side shoulders in red',aria:'Muscle body doing a standing dumbbell lateral raise.',toes:12,view:{h:2.02,w:1.95,y:.86},
  free:{clip:[.95,.17],len:3,seat:STAND,arm:u=>{const a=(9+77*u)*D,o=22*D,U=[Math.sin(a)*Math.cos(o),-Math.cos(a),Math.sin(a)*Math.sin(o)];const f=[U[0],U[1],U[2]+.3];return{upper:U,fore:f,thumb:square([-.15,.12*u,1],f)}}},
  phases:[[.4,'Raising','Lead with your elbows, arms slightly in front of you.'],[.47,'Top','Stop at about shoulder height.'],[.9,'Lowering','Lower slowly. Don\'t let the weights drop.'],[1.01,'Bottom','Soft elbows. Stand tall without swinging.']],
  roles:{primary:['deltoid_lateral'],secondary:['deltoid_posterior','deltoid_anterior','trapezius_upper'],stabilizer:['serratus_anterior','grip']},
  groups:{grip:['Grip','Forearm muscles that hold the dumbbells and keep the wrists straight.',GRIP]},
  hidden:'The supraspinatus, a small rotator cuff muscle, works with the side delts to lift the arm. It sits under the upper traps.'},
 'hammer-curl':{
  title:'Hammer curl',word:'curl',clip:'curl',alt:'Muscle body curling two dumbbells with the palms facing in, with the biceps in red',aria:'Muscle body doing a standing hammer curl.',toes:12,view:{h:2.02,w:1.3,y:.88},
  free:{clip:[.95,.45],len:3,seat:STAND,arm:u=>{const a=(14+120*u)*D,b=(2+9*u*u)*D;return{upper:[.12,-Math.cos(b),Math.sin(b)],fore:[.12,-Math.cos(a),Math.sin(a)],thumb:[-.05,Math.sin(a),Math.cos(a)]}}},
  phases:[[.38,'Curling up','Palms face each other. Elbows by your sides.'],[.48,'Top','Keep your wrists straight and your elbows still.'],[.9,'Lowering','Take your time. Lower until your arms are nearly straight.'],[1.01,'Bottom','Stand tall and brace before the next rep.']],
  roles:{primary:['biceps'],secondary:['brachioradialis'],stabilizer:['deltoid_anterior','trapezius_upper','grip']},
  groups:{biceps:['Biceps','Front of the upper arm. They bend the elbow. In one study they were less active with palms facing in than with palms up.',BICEPS],grip:['Grip','Forearm muscles that close the hand and keep the wrist straight.',GRIP]},
  hidden:'The brachialis, which sits under the biceps, also bends the elbow. You can\'t see it on this body.'},
 'incline-curl':{
  title:'Incline curl',word:'curl',clip:'curl',alt:'Muscle body curling two dumbbells while leaning back on an incline bench, with the biceps in red',aria:'Muscle body doing an incline dumbbell curl.',toes:15,view:{h:1.6,w:1.5,y:.66,z:-.02,turn:.8},
  free:{clip:[.95,.45],len:3,seat:bench(35,.505,.0),arm:u=>{const a=(10+118*u)*D,b=(-4+6*u)*D;return{upper:[.14,-Math.cos(b),Math.sin(b)],fore:[.2,-Math.cos(a),Math.sin(a)],thumb:[1,.1,0]}}},
  phases:[[.38,'Curling up','Back on the pad, palms up. Keep your upper arms hanging straight down.'],[.48,'Top','Squeeze without letting your elbows come forward.'],[.9,'Lowering','Lower slowly to feel the stretch.'],[1.01,'Bottom','Arms nearly straight, shoulders back on the pad.']],
  roles:{primary:['biceps'],secondary:['brachioradialis'],stabilizer:['deltoid_anterior','grip']},
  groups:{biceps:['Biceps','Front of the upper arm. Leaning back puts your arms behind your body, so they start from a longer stretch. In one study their activity was similar to a normal curl.',BICEPS],grip:['Grip','Forearm muscles that close the hand and keep the wrist straight.',GRIP]},
  hidden:'The brachialis, which sits under the biceps, also bends the elbow. You can\'t see it on this body.'},
 rdl:{
  title:'Romanian deadlift',word:'lift',clip:'deadlift',alt:'Muscle body hinging at the hips with a barbell, with the hamstrings and glutes in red',aria:'Muscle body doing a barbell Romanian deadlift.',tall:172,toes:12,barZ:.15,
  hinge:{fromTop:true,low:.4,knee:[[0,160],[.5,163]],shin:[[0,92],[.5,92]],knees:.2},view:{h:2.2,w:1.6,y:.8,turn:.8},
  phases:[[.42,'Lowering','Push your hips straight back. Knees soft, back flat.'],[.48,'Bottom','Stop when your hamstrings feel stretched, usually just below the knees.'],[.88,'Rising','Drive your hips forward. Keep the bar on your legs.'],[1.01,'Standing','Stand tall and brace. Don\'t lean back.']],
  roles:{primary:['hamstrings','gluteus_maximus'],secondary:['adductor_magnus'],stabilizer:['latissimus_dorsi','traps','flexor_digitorum_superficialis','external_oblique']},
  groups:{hamstrings:['Hamstrings','Back of the thigh. They stretch under load as your hips go back, then pull you upright.',HAMS],traps:['Traps','Upper and middle back. They hold your shoulders steady while the bar hangs from your arms.',TRAPS]},
  hidden:'The lower back works hard here, holding your spine still. It sits under other muscles, so you can\'t see it on this body.'},
 'lat-pulldown':{
  title:'Lat pulldown',word:'pulldown',clip:'shoulder-press',alt:'Muscle body pulling a cable bar down to the upper chest, with the lats in red',aria:'Muscle body doing a seated lat pulldown.',toes:12,view:{h:2.45,w:1.75,y:1.04,z:.1,turn:2.5},
  free:{clip:[.4,.95],len:3,blades:[0,12],seat:{tip:-.2,hip:[.505,0],foot:[.19,.34],knees:.3,pads:[[.32,.07,.34,.375,.02,0],[.46,.09,.09,.6,.27,0]],frame:[[.05,.34,.05,.17,.02,0],[.05,2.1,.07,1.05,.72,0],[.05,.05,.72,.3,.37,0],[.05,.05,.62,2.08,.43,0],[.05,.36,.05,.45,.5,0],[.05,.05,.26,.61,.38,0],[.5,.03,.07,.015,.72,0],[.5,.03,.07,.015,.02,0]]},
   gear:{kind:'bar',w:.86,ends:1,from:[0,2.02,.12]},hand:u=>({at:[.33,1.583-.643*u,.08-.04*u],pole:[.6,-1,-.12],thumb:[-1,0,0]})},
  phases:[[.4,'Pulling down','Lead with your elbows, down towards your sides.'],[.48,'Bottom','Bar near your upper chest. Chest up, no swinging back.'],[.9,'Returning','Let the bar rise slowly and under control.'],[1.01,'Top','Arms long, thighs snug under the pad.']],
  roles:{primary:['latissimus_dorsi'],secondary:['teres_major','biceps','deltoid_posterior','midtraps'],stabilizer:['infraspinatus','rectus_abdominis','triceps_brachii_long_head','grip']},
  groups:{midtraps:['Mid and lower traps','Middle of the back. They draw the shoulder blades down and together.',['trapezius_middle','trapezius_lower']],biceps:['Biceps','Front of the upper arm. They bend the elbow as you pull.',BICEPS],grip:['Grip','Forearm muscles that hold the bar.',GRIP]},
  hidden:'The rhomboids, between the shoulder blades, and the brachialis, under the biceps, help too. Both sit under other muscles. In three studies, changing the grip or handle made little difference to the lats. An assisted pull-up uses a similar pull.'},
 'cable-row':{
  title:'Seated cable row',word:'row',clip:'shoulder-press',alt:'Muscle body rowing a cable handle to the stomach, with the lats and mid traps in red',aria:'Muscle body doing a seated cable row.',toes:4,view:{h:1.55,w:1.95,y:.66,z:.22,turn:2.1},
  free:{clip:[.95,.95],len:3,blades:[-12,16],seat:{tip:-.02,hip:[.42,-.2],foot:[.13,.52,.27],pitch:62,knees:.3,pads:[[.3,.07,.5,.29,-.13,0]],frame:[[.05,.26,.05,.13,-.3,0],[.05,.05,1.25,.1,.32,0],[.44,.03,.05,.015,-.3,0],[.44,.03,.05,.015,.92,0],[.44,.32,.02,.29,.645,.49],[.05,.95,.07,.48,.98,0]]},
   gear:{kind:'v',from:[0,.66,.93]},hand:u=>({at:[.062,.71-.09*u,.348-.318*u],pole:[.25,-1,-.45],thumb:[0,1,.12]})},
  phases:[[.4,'Pulling','Pull the handle to your stomach, elbows close to your sides.'],[.48,'Squeezed','Shoulder blades together. Stay tall, don\'t lean back.'],[.9,'Returning','Let your arms go long slowly. Keep your back flat.'],[1.01,'Reach','Arms long, soft knees, chest up.']],
  roles:{primary:['latissimus_dorsi','midtraps'],secondary:['deltoid_posterior','teres_major','biceps'],stabilizer:['trapezius_upper','rectus_abdominis','grip']},
  groups:{midtraps:['Mid and lower traps','Middle of the back. They pull the shoulder blades together.',['trapezius_middle','trapezius_lower']],biceps:['Biceps','Front of the upper arm. They bend the elbow as you pull.',BICEPS],grip:['Grip','Forearm muscles that hold the handle.',GRIP]},
  hidden:'The rhomboids pull the shoulder blades together, and the lower back keeps you upright. Both sit under other muscles. In one study, a narrow handle like this worked the lats more, and a wide bar worked the traps more.'},
 'chest-row':{
  title:'Chest-supported row',word:'row',clip:'shoulder-press',alt:'Muscle body rowing two dumbbells face down on an incline bench, with the lats and mid traps in red',aria:'Muscle body doing a chest-supported dumbbell row.',toes:15,view:{h:1.62,w:1.85,y:.68,z:-.05,turn:2.0,tilt:1.25},
  free:{clip:[.95,.95],len:3,blades:[-12,16],seat:prone(50,.72,-.25,[.25,-.68]),arm:u=>{const a=(2+68*u)*D;return{upper:[.16+.12*u,-Math.cos(a),-Math.sin(a)],fore:[.04-.06*u,-1,.05+.05*u],thumb:[-.1,.1,1]}}},
  phases:[[.4,'Pulling','Drive your elbows back towards your hips.'],[.48,'Top','Squeeze your shoulder blades. Chest stays on the pad.'],[.9,'Lowering','Lower slowly until your arms hang straight.'],[1.01,'Bottom','Let your shoulders reach. Neck in line with your back.']],
  roles:{primary:['latissimus_dorsi','midtraps'],secondary:['deltoid_posterior','teres_major','biceps'],stabilizer:['infraspinatus','trapezius_upper','grip']},
  groups:{midtraps:['Mid and lower traps','Middle of the back. They pull the shoulder blades together.',['trapezius_middle','trapezius_lower']],biceps:['Biceps','Front of the upper arm. They bend the elbow as you pull.',BICEPS],grip:['Grip','Forearm muscles that hold the dumbbells.',GRIP]},
  hidden:'The rhomboids, under the traps, also pull the shoulder blades together. The pad takes strain off your lower back. A machine or T-bar version is a similar pull.'},
 'rear-delt-fly':{
  title:'Rear-delt fly',word:'fly',clip:'shoulder-press',alt:'Muscle body raising two dumbbells out to the sides face down on a bench, with the rear shoulders in red',aria:'Muscle body doing a chest-supported rear-delt fly.',toes:15,view:{h:1.55,w:1.95,y:.66,z:-.05,turn:2.5,tilt:1.1},
  free:{clip:[.95,.95],len:3,blades:[-8,8],seat:prone(62,.72,-.3,[.25,-.72]),arm:u=>{const U=slerp([.12,-1,.06],[.98,.04,.16],u);return{upper:U,fore:[U[0]-.12*u,U[1]-.3*u-.0,U[2]+.24],thumb:[-.05,.35*u,1]}}},
  phases:[[.4,'Raising','Sweep your arms out wide with soft elbows.'],[.48,'Top','Stop when your arms are level with your shoulders.'],[.9,'Lowering','Lower slowly. No swinging.'],[1.01,'Bottom','Arms hang under your shoulders, thumbs forward.']],
  roles:{primary:['deltoid_posterior'],secondary:['midtraps','infraspinatus','teres_minor','deltoid_lateral'],stabilizer:['triceps_brachii_long_head','grip']},
  groups:{midtraps:['Mid and lower traps','Middle of the back. They pull the shoulder blades together.',['trapezius_middle','trapezius_lower']],grip:['Grip','Forearm muscles that hold the dumbbells.',GRIP]},
  hidden:'The rhomboids, under the traps, help pull the shoulder blades together. A reverse pec deck trains the same muscles: in one study it worked the rear delts more than a row or pulldown.'},
 pressdown:{
  title:'Triceps pressdown',word:'pressdown',clip:'curl',alt:'Muscle body pressing a cable bar down, with the triceps in red',aria:'Muscle body doing a cable triceps pressdown.',toes:12,view:{h:2.4,w:1.6,y:1.0,z:.22,turn:1.2},
  free:{clip:[.95,.95],len:3,seat:{...STAND,tip:.06,frame:[[.05,2.06,.07,1.03,.86,0],[.05,.05,.42,2.04,.66,0],[.5,.03,.3,.015,.8,0]]},
   gear:{kind:'bar',w:.46,from:[0,1.97,.5]},hand:u=>{const a=(105-97*u)*D;return{at:[.17,1.1-.327*Math.cos(a),.13+.327*Math.sin(a)],pole:[.15,-.8,-1],thumb:[-1,0,0]}}},
  phases:[[.4,'Pressing down','Only your forearms move. Elbows stay by your sides.'],[.48,'Bottom','Straighten your arms without locking hard.'],[.9,'Returning','Let the bar rise slowly to about chest height.'],[1.01,'Top','Elbows still. Stand tall, shoulders down.']],
  roles:{primary:['triceps'],secondary:[],stabilizer:['latissimus_dorsi','deltoid_posterior','rectus_abdominis','external_oblique','grip']},
  groups:{triceps:['Triceps','Back of the upper arm. They straighten the elbow, which is the whole job here.',TRI],grip:['Grip','Forearm muscles that hold the bar and keep the wrists straight.',GRIP]},
  hidden:'The third part of the triceps, the medial head, works here too. It sits under the other two.'},
 'overhead-triceps':{
  title:'Overhead triceps',word:'extension',clip:'shoulder-press',alt:'Muscle body straightening the arms overhead with a cable rope, with the triceps in red',aria:'Muscle body doing an overhead cable triceps extension.',toes:12,view:{h:2.5,w:1.85,y:1.05,z:-.25,turn:1.9},
  free:{clip:[.4,.4],len:3,seat:{...STAND,tip:.1,frame:[[.05,1.7,.07,.85,-1.02,0],[.05,.05,.14,1.15,-.94,0],[.5,.03,.3,.015,-.96,0]]},
   gear:{kind:'rope',from:[0,1.15,-.85]},arm:u=>{const p=18*D,f=p-(120-112*u)*D,t=f+90*D;return{upper:[.06,Math.cos(p),Math.sin(p)],fore:[-.1+.1*u,Math.cos(f),Math.sin(f)],thumb:[.05,Math.cos(t),Math.sin(t)]}}},
  phases:[[.4,'Extending','Only your forearms move. Keep your upper arms by your ears.'],[.48,'Top','Arms straight, not locked hard. Ribs down, back not arched.'],[.9,'Lowering','Bend your elbows slowly behind your head.'],[1.01,'Bottom','A deep, comfortable stretch. Elbows point forward.']],
  roles:{primary:['triceps'],secondary:[],stabilizer:['delts','rectus_abdominis','external_oblique','grip']},
  groups:{triceps:['Triceps','Back of the upper arm. They straighten the elbow. In one 12-week study, they grew more from cable extensions done overhead than with the arm by the side.',TRI],delts:['Front and side delts','Front and side of the shoulder. They hold your arms overhead.',['deltoid_anterior','deltoid_lateral']],grip:['Grip','Forearm muscles that hold the rope.',GRIP]},
  hidden:'The third part of the triceps, the medial head, works here too. It sits under the other two.'},
 'cable-raise':{
  title:'Cable lateral raise',word:'raise',clip:'shoulder-press',alt:'Muscle body raising one arm out to the side with a low cable, with the side shoulders in red',aria:'Muscle body doing a one-arm cable lateral raise.',toes:12,view:{h:2.02,w:2.2,y:.86,z:.05,turn:.35},
  free:{clip:[.95,.17],len:3,seat:{...STAND,frame:[[.07,1.6,.05,.8,.24,0,-.86],[.14,.05,.05,.2,.24,0,-.78],[.3,.03,.5,.015,.24,0,-.8]]},other:{upper:[.72,-.75,-.22],fore:[-.75,-.42,.5],thumb:[-.3,.5,.8]},
   gear:{kind:'stirrup',one:1,turn:1,from:[-.7,.2,.24]},arm:u=>{const f=slerp([-.22,-1,.42],[.86,-.02,.6],u),t=[-.15,.12*u,1];return{upper:slerp([.04,-1,.12],[.93,0,.37],u),fore:f,thumb:square(t,f)}}},
  phases:[[.4,'Raising','Lead with your elbow, out and slightly forward.'],[.47,'Top','Stop at about shoulder height.'],[.9,'Lowering','Lower slowly. The cable keeps pulling, so stay in control.'],[1.01,'Bottom','Hand in front of your thigh. Do both sides.']],
  roles:{primary:['deltoid_lateral'],secondary:['deltoid_posterior','deltoid_anterior','trapezius_upper'],stabilizer:['serratus_anterior','external_oblique','grip']},
  groups:{grip:['Grip','Forearm muscles that hold the handle and keep the wrist straight.',GRIP]},
  hidden:'The supraspinatus, a small rotator cuff muscle, works with the side delts to lift the arm. It sits under the upper traps. In one 8-week study, cables and dumbbells grew the side delts about equally.'},
 'machine-press':{
  title:'Machine chest press',word:'press',clip:'shoulder-press',alt:'Muscle body pressing two machine handles forward, with the chest in red',aria:'Muscle body doing a seated machine chest press.',toes:15,view:{h:1.72,w:1.65,y:.72,z:.0,turn:.75},
  free:{clip:[.95,.95],len:3,blades:[10,0],seat:{...bench(10,.505,-.1),foot:[.2,.33],frame:[...bench(10,.505,-.1).frame,[.05,.05,.62,.1,-.08,0,.5],[.05,.05,.62,.1,-.08,0,-.5],[1.05,.05,.05,.1,-.38,0]]},
   gear:{kind:'lever',pivot:[.5,.12,.2]},hand:u=>{const a=(-11+22.5*u)*D;return{at:[.36-.03*u,.12+.76*Math.cos(a),.2+.76*Math.sin(a)],pole:[.8,-.85,-.4],thumb:[-1,0,0]}}},
  phases:[[.4,'Pressing','Press forward. Keep your back and shoulder blades on the pad.'],[.48,'Out','Arms nearly straight, without locking hard.'],[.9,'Returning','Come back slowly until the handles are level with your chest.'],[1.01,'Start','Handles level with mid chest. Feet flat.']],
  roles:{primary:['chest'],secondary:['deltoid_anterior','triceps'],stabilizer:['serratus_anterior','grip']},
  groups:{chest:['Chest','Front of the ribcage. It brings the upper arm forward and across the body.',['pectoralis_major_sternocostal','pectoralis_major_clavicular','pectoralis_major_abdominal']],triceps:['Triceps','Back of the upper arm. They straighten the elbow.',TRI],grip:['Grip','Forearm muscles that hold the handles and keep the wrists straight.',GRIP]},
  hidden:'In two small studies, a machine worked the main chest about as much as a flat barbell press.'},
 'leg-press':{
  title:'Leg press',word:'press',clip:'curl',alt:'Muscle body pressing a foot plate away on a leg press machine, with the thighs and glutes in red',aria:'Muscle body doing a seated leg press.',toes:8,view:{h:1.45,w:2.2,y:.62,z:0,turn:1.15},
  free:{clip:[.95,.95],len:3,body:press,seat:{...STAND,pads:[[.36,.07,.42,.43,-.36,0],[.36,.72,.07,.56+.34*Math.cos(38*D)-.155*Math.sin(38*D),-.4-.34*Math.sin(38*D)-.155*Math.cos(38*D),-38*D,1]],frame:[[.07,.36,.07,.2,-.36,0],[.06,.06,1.75,.05,.12,0],[.5,.04,.06,.02,-.7,0],[.5,.04,.06,.02,.96,0],[.05,.66,.05,.35,-.72,0]]},
   gear:{kind:'grip'},hand:()=>({at:[.27,.52,-.4],pole:[.5,-.3,-1],thumb:[0,.88,.48]}),
   parts:[{rod:.012,both:1,at:()=>[[.16,.43,-.4],[.27,.49,-.4]]},{box:[.52,.035,.46],at:u=>{const b=press(u),[y,z]=sole(68,-.1,.06);return[b.foot[1]+y,b.foot[2]+z,-68*D]}},{rod:.024,at:u=>{const b=press(u),[y,z]=sole(68,-.12,.0);return[[0,b.foot[1]+y,b.foot[2]+z],[0,.08,b.foot[2]+z+.02]]}}]},
  phases:[[.4,'Pressing','Push through your whole foot. Knees in line with your toes.'],[.48,'Out','Legs nearly straight. Don\'t lock your knees.'],[.9,'Returning','Bend slowly to about 90 degrees. Hips stay on the seat.'],[1.01,'Start','Back and hips flat on the pads, heels down.']],
  roles:{primary:['quads','gluteus_maximus'],secondary:['adductor_magnus','rectus_femoris','hamstrings'],stabilizer:['calves']},
  groups:{quads:['Outer and inner quads','Front of the thigh. They straighten the knee. In a 12-week MRI study, leg presses grew them about as much as knee extensions did.',['vastus_lateralis','vastus_medialis']],hamstrings:['Hamstrings','Back of the thigh. They help extend the hip. In a 12-week MRI study, they grew only a little from leg presses.',HAMS],calves:['Calves','Back of the lower leg. They keep the ankle steady as you push.',CALVES]},
  hidden:'The deepest quad works too, but sits under the others. In a 12-week MRI study, leg presses grew the glutes and inner thigh, but hardly the centre quad.'},
 'leg-curl':{
  title:'Leg curl',word:'curl',clip:'curl',alt:'Muscle body bending the knees on a seated leg curl machine, with the hamstrings in red',aria:'Muscle body doing a seated leg curl.',toes:4,view:{h:1.6,w:1.75,y:.72,z:.1,turn:1.25},
  free:{clip:[.95,.95],len:3,body:curl,seat:{...STAND,pads:[[.36,.07,.36,.51,-.13,0],[.36,.62,.07,.64+.32*Math.cos(8*D)-.155*Math.sin(8*D),-.2-.32*Math.sin(8*D)-.155*Math.cos(8*D),-8*D,1]],frame:[[.07,.46,.07,.24,-.13,0],[.05,.6,.05,.32,-.42,0],[.06,.05,1.0,.04,-.08,0],[.5,.04,.06,.02,-.48,0],[.5,.04,.06,.02,.36,0],[.05,.8,.05,.42,.222,0,.3],[.36,.05,.05,.12,.2,0,.14]]},
   gear:{kind:'grip'},hand:()=>({at:[.2,.86,.06],pole:[.5,-1,-.6],thumb:[-1,0,-.1]}),
   parts:[{roll:[.045,.4],pad:1,at:u=>shin(u,.33,.088)},{roll:[.04,.34],pad:1,at:()=>[.752,.1]},{rod:.014,at:()=>[[-.17,.76,.1],[.3,.76,.1]]},{rod:.012,both:1,at:()=>[[.2,.77,.09],[.2,.86,.06]]},{rod:.018,at:u=>[[.27,.64,.222],[.27,...shin(u,.33,.088)]]},{rod:.014,at:u=>[[.3,.64,.222],[.24,.64,.222]]},{rod:.014,at:u=>{const p=shin(u,.33,.088);return[[.28,...p],[-.2,...p]]}}]},
  phases:[[.4,'Curling','Pull your heels down and back under you.'],[.48,'Bent','Knees at about 90 degrees. Hips stay down.'],[.9,'Returning','Let the pad rise slowly. Don\'t let the weight drop.'],[1.01,'Start','Legs nearly straight. Knees in line with the machine\'s pivot.']],
  roles:{primary:['hamstrings'],secondary:['sartorius','gracilis','calves'],stabilizer:['tibialis_anterior','grip']},
  groups:{hamstrings:['Hamstrings','Back of the thigh. They bend the knee, which is the whole job here.',HAMS],calves:['Calves','Back of the lower leg. They cross the knee too, so they help bend it.',CALVES],grip:['Grip','Forearm muscles that hold the handles so your hips stay down.',GRIP]},
  hidden:'In a 12-week MRI study, seated leg curls grew the hamstrings more than lying ones: about 14% against 9%. Use the seated machine if your gym has one.'},
 'hip-thrust':{
  title:'Hip thrust',word:'hip thrust',clip:'curl',alt:'Muscle body lifting a barbell with the hips, upper back on a bench, with the glutes in red',aria:'Muscle body doing a barbell hip thrust.',toes:12,view:{h:1.3,w:2.2,y:.42,z:.05,turn:1.42,tilt:1.45},
  free:{clip:[.95,.95],len:3,body:thrust,seat:{...STAND,pads:[[1.1,.09,.32,.34,-.37,0]],frame:[[.05,.3,.05,.15,-.37,0,.42],[.05,.3,.05,.15,-.37,0,-.42],[.05,.03,.36,.015,-.37,0,.42],[.05,.03,.36,.015,-.37,0,-.42]]},
   gear:{kind:'none'},hand:u=>({at:[.3,...thrustBar(u)],pole:[1,-.4,-.3],thumb:[-1,0,0]}),parts:[{barbell:1,at:u=>thrustBar(u)}]},
  phases:[[.4,'Driving up','Drive through your heels. Ribs down, knees in line with your toes.'],[.5,'Top','Squeeze your glutes. Shins upright, body flat, lower back not arched.'],[.9,'Lowering','Lower with control. Your upper back pivots on the bench.'],[1.01,'Bottom','Hips just above the floor. Brace before the next rep.']],
  roles:{primary:['gluteus_maximus'],secondary:['hamstrings','quads','adductor_magnus'],stabilizer:['gluteus_medius','rectus_abdominis','external_oblique']},
  groups:{hamstrings:['Hamstrings','Back of the thigh. They help extend the hip, but the glutes do most of the work. In a 9-week MRI study, hip thrusts hardly grew them.',HAMS],quads:['Quads','Front of the thigh. They keep the knee steady against the push. In a 9-week MRI study, squats grew them more.',QUADS]},
  hidden:'The lower back works hard to hold your spine still, but sits under other muscles. In a 9-week MRI study of beginners, hip thrusts and squats grew the glutes about equally.'},
 'standing-calf':{
  title:'Standing calf raise',word:'calf raise',clip:'curl',alt:'Muscle body rising onto the balls of the feet on a block, with the calves in red',aria:'Muscle body doing a standing calf raise on a machine.',toes:6,view:{h:2.25,w:1.5,y:.98,z:.2,turn:2.4},
  free:{clip:[.95,.95],len:3,body:stand,seat:{...STAND,pads:[],frame:[[.5,.12,.22,.06,.25,0],[.06,1.5,.06,.75,.82,0,.24],[.06,1.5,.06,.75,.82,0,-.24],[.48,.05,.05,.9,.82,0],[.6,.04,.06,.02,.82,0],[.06,.04,.6,.02,.55,0,.24],[.06,.04,.6,.02,.55,0,-.24]]},
   gear:{kind:'grip'},hand:(u,W)=>{const y=W('Arm')[1];return{at:[.24,y+.03,.42],pole:[.5,-1,-.2],thumb:[-1,0,0]}},
   parts:[{box:[.1,.06,.2],pad:1,both:1,x:.15,at:(u,W)=>[W('Arm')[1]+.057,W('Arm')[2]-.01,0]},{rod:.02,both:1,at:(u,W)=>[[.15,W('Arm')[1]+.105,W('Arm')[2]-.08],[.24,1.42,.82]]},{rod:.014,both:1,at:(u,W)=>[[.24,W('Arm')[1]+.03,.42],[.21,mix(W('Arm')[1]+.105,1.42,.42),.44]]}]},
  phases:[[.4,'Rising','Push through the balls of your feet. Heels as high as they go.'],[.52,'Top','Pause and squeeze your calves.'],[.9,'Lowering','Lower slowly until your heels are below the block.'],[1.01,'Stretch','Feel the stretch. Knees straight, not locked hard. No bouncing.']],
  roles:{primary:['calves'],secondary:['soleus'],stabilizer:['fibularis_longus','quads','traps']},
  groups:{calves:['Outer calves','The gastrocnemius, the two-headed muscle that shapes the calf. It crosses the knee, so it works best with straight legs.',CALVES],quads:['Quads','Front of the thigh. They keep your knees straight.',QUADS],traps:['Traps','Upper and middle back. They keep your shoulders steady under the pads.',TRAPS]},
  hidden:'In a 12-week MRI study, standing raises grew the outer calves by about 9 to 12%. Seated raises grew them by less than 2%.'},
 'seated-calf':{
  title:'Seated calf raise',word:'calf raise',clip:'curl',alt:'Muscle body raising the heels on a seated calf machine, with the deep calves in red',aria:'Muscle body doing a seated calf raise.',toes:6,view:{h:1.5,w:1.6,y:.7,z:.12,turn:2.0},
  free:{clip:[.95,.95],len:3,body:sit,seat:{...STAND,pads:[[.36,.07,.36,.47,-.2,0]],frame:[[.07,.44,.07,.22,-.2,0],[.06,.05,1.1,.04,.22,0],[.5,.04,.06,.02,-.32,0],[.5,.04,.06,.02,.75,0],[.46,.13,.16,.075,.31,0],[.05,.42,.05,.22,.72,0]]},
   gear:{kind:'grip'},hand:(u,W)=>{const k=W('Leg');return{at:[.2,k[1]+.2,k[2]-.03],pole:[.5,-1,-.6],thumb:[-1,0,-.1]}},
   parts:[{box:[.46,.09,.14],pad:1,at:(u,W)=>[W('Leg')[1]+.108,W('Leg')[2]-.07,0]},{rod:.012,both:1,at:(u,W)=>{const k=W('Leg');return[[.2,k[1]+.14,k[2]-.06],[.2,k[1]+.2,k[2]-.03]]}},{rod:.02,at:(u,W)=>{const k=W('Leg');return[[0,k[1]+.12,k[2]-.05],[0,.42,.72]]}}]},
  phases:[[.4,'Rising','Push through the balls of your feet. Heels as high as they go.'],[.52,'Top','Pause and squeeze.'],[.9,'Lowering','Lower slowly until your heels are below the plate.'],[1.01,'Stretch','Feel the stretch. Pads low on your thighs. No bouncing.']],
  roles:{primary:['soleus'],secondary:['calves'],stabilizer:['fibularis_longus']},
  groups:{calves:['Outer calves','The gastrocnemius. Bent knees leave it slack, so it helps less here. In a 12-week MRI study, it barely grew from seated raises.',CALVES]},
  hidden:'The deep calf sits mostly under the outer calves, so you see it at the sides. In a 12-week MRI study, seated and standing raises grew it about equally.'},
 'cable-crunch':{
  title:'Cable crunch',word:'crunch',clip:'shoulder-press',alt:'Muscle body kneeling and curling down with a cable rope beside the head, with the abs in red',aria:'Muscle body doing a kneeling cable crunch.',toes:0,view:{h:2.35,w:1.75,y:1.02,z:.2,turn:1.15},
  free:{clip:[.95,.95],len:3,body:crunch,seat:{...STAND,pads:[[.6,.03,.9,.015,-.1,0]],frame:[[.05,2.1,.07,1.05,.88,0],[.05,.05,.4,2.08,.7,0],[.5,.03,.3,.015,.84,0]]},
   gear:{kind:'rope',from:[0,2.02,.52],tie:.27},hand:()=>({chest:1,at:[.125,1.53,.13],pole:[.45,-1,.55],thumb:[-.1,.5,.85]})},
  phases:[[.4,'Crunching','Curl your ribs towards your hips. Round your back, one part at a time.'],[.5,'Bottom','Elbows towards your thighs. Breathe out and squeeze.'],[.9,'Returning','Uncurl slowly. Keep your hips still.'],[1.01,'Top','Tall chest, hands by your head. Your arms only hold the rope.']],
  roles:{primary:['rectus_abdominis'],secondary:['external_oblique'],stabilizer:['latissimus_dorsi','rectus_femoris','grip']},
  groups:{grip:['Grip','Forearm muscles that hold the rope.',GRIP]},
  hidden:'The inner obliques and the deep hip flexors work too, but sit under other muscles. We found no study of this exact exercise, so these roles come from studies of other weighted crunches.'}};
export const SHORT={adductor_magnus:'Inner thigh',rectus_abdominis:'Abs',external_oblique:'Obliques',trapezius_middle:'Mid traps',flexor_digitorum_superficialis:'Grip',deltoid_anterior:'Front delts',trapezius_upper:'Upper traps',serratus_anterior:'Serratus',pectoralis_major_clavicular:'Upper chest',infraspinatus:'Rear cuff',brachioradialis:'Outer forearm',deltoid_lateral:'Side delts',deltoid_posterior:'Rear delts',latissimus_dorsi:'Lats',teres_major:'Teres major',teres_minor:'Teres minor',triceps_brachii_long_head:'Long triceps',gluteus_maximus:'Glutes',gluteus_medius:'Side glute',rectus_femoris:'Centre quad',sartorius:'Sartorius',gracilis:'Gracilis',tibialis_anterior:'Shin',fibularis_longus:'Outer shin',soleus:'Deep calf'};
