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
  hidden:'In two small studies, a machine worked the main chest about as much as a flat barbell press.'}};
export const SHORT={adductor_magnus:'Inner thigh',rectus_abdominis:'Abs',external_oblique:'Obliques',trapezius_middle:'Mid traps',flexor_digitorum_superficialis:'Grip',deltoid_anterior:'Front delts',trapezius_upper:'Upper traps',serratus_anterior:'Serratus',pectoralis_major_clavicular:'Upper chest',infraspinatus:'Rear cuff',brachioradialis:'Outer forearm',deltoid_lateral:'Side delts',deltoid_posterior:'Rear delts',latissimus_dorsi:'Lats',teres_major:'Teres major',teres_minor:'Teres minor',triceps_brachii_long_head:'Long triceps'};
