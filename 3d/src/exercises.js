// One block per exercise. Roles are expected roles, not measured activity. `phases` are [share of the clip where it ends, name, cue].
const QUADS=['vastus_lateralis','vastus_medialis','rectus_femoris'],HAMS=['biceps_femoris_long_head','semitendinosus','semimembranosus'],CALVES=['gastrocnemius_medial_head','gastrocnemius_lateral_head'],TRAPS=['trapezius_upper','trapezius_middle'];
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
  hidden:'The lower back works very hard here, holding your spine still. It sits under other muscles, so you can\'t see it on this body.'}};
export const SHORT={adductor_magnus:'Inner thigh',rectus_abdominis:'Abs',external_oblique:'Obliques',trapezius_middle:'Mid traps',flexor_digitorum_superficialis:'Grip'};
