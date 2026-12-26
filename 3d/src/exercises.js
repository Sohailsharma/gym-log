// One block per exercise. Roles are expected roles, not measured activity. `phases` are [share of the clip where it ends, name, cue].
const QUADS=['vastus_lateralis','vastus_medialis','rectus_femoris'],HAMS=['biceps_femoris_long_head','semitendinosus','semimembranosus'],CALVES=['gastrocnemius_medial_head','gastrocnemius_lateral_head'],TRAPS=['trapezius_upper','trapezius_middle'],BICEPS=['biceps_brachii_long_head','biceps_brachii_short_head'],TRI=['triceps_brachii_long_head','triceps_brachii_lateral_head'],GRIP=['flexor_digitorum_superficialis','flexor_carpi_radialis','flexor_carpi_ulnaris'],D=Math.PI/180;
// A bench with the back leaning `lean` degrees from upright, and the hips and feet to match.
const STAND={tip:0,hip:[.873,.08],foot:[.12,.08],knees:.2,pads:[],frame:[]};
const bench=(lean,y,z)=>{const a=lean*D,c=Math.cos(a),s=Math.sin(a),py=y+.34*c-.153*s,pz=z-.34*s-.153*c;return{tip:-a,hip:[y,z],foot:[.2,z+.43],knees:.35,
 pads:[[.3,.07,.42,.375,z+.04,0],[.3,.66,.06,py,pz,-a,1]],frame:[[.05,.34,.05,.17,z+.19,0],[.05,py-.05,.05,(py-.05)/2,pz-.03,0],[.4,.03,.05,.015,z+.19,0],[.4,.03,.05,.015,pz-.03,0],[.05,.05,z+.19-pz,.32,(z+.19+pz)/2,0]]}};
const slerp=(a,b,u)=>{const n=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},p=n(a),q=n(b),t=Math.acos(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]),k=Math.sin((1-u)*t)/Math.sin(t),m=Math.sin(u*t)/Math.sin(t);return p.map((x,i)=>x*k+q[i]*m)};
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
  free:{clip:[.95,.17],len:3,seat:STAND,arm:u=>{const a=(9+77*u)*D,o=22*D,U=[Math.sin(a)*Math.cos(o),-Math.cos(a),Math.sin(a)*Math.sin(o)];return{upper:U,fore:[U[0],U[1],U[2]+.3],thumb:[-.15,.12*u,1]}}},
  phases:[[.4,'Raising','Lead with your elbows, arms slightly in front of you.'],[.47,'Top','Stop at about shoulder height.'],[.9,'Lowering','Lower slowly. Don\'t let the weights drop.'],[1.01,'Bottom','Soft elbows. Stand tall without swinging.']],
  roles:{primary:['deltoid_lateral'],secondary:['deltoid_anterior','trapezius_upper'],stabilizer:['deltoid_posterior','serratus_anterior','grip']},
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
  hidden:'The lower back works hard here, holding your spine still. It sits under other muscles, so you can\'t see it on this body.'}};
export const SHORT={adductor_magnus:'Inner thigh',rectus_abdominis:'Abs',external_oblique:'Obliques',trapezius_middle:'Mid traps',flexor_digitorum_superficialis:'Grip',deltoid_anterior:'Front delts',trapezius_upper:'Upper traps',serratus_anterior:'Serratus',pectoralis_major_clavicular:'Upper chest',infraspinatus:'Rear cuff',brachioradialis:'Outer forearm',deltoid_lateral:'Side delts',deltoid_posterior:'Rear delts'};
