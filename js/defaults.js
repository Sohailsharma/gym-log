/* FORM — generic defaults only. No personal data lives in this file:
   everything the person changes is stored on their device. */
(function(){
const APP_NAME='FORM';
// id, name, group, icon, sets, lo, hi, rest(s), kind, aliases
const E=(id,name,group,icon,sets,lo,hi,rest,kind,aliases=[])=>({id,name,group,icon,sets,lo,hi,rest,kind,aliases});
const EXERCISES=[
 // Workout A
 E('back-squat','Barbell Back Squat','quads','back-squat',3,5,8,180,'lower-bar',['squat','barbell squat']),
 E('incline-db-press','Incline Dumbbell Bench Press','chest','incline-db-press',3,6,10,150,'db',['incline bench press','incline db press']),
 E('chest-supported-row','Chest-Supported Row','back','chest-supported-row',3,8,12,120,'machine',['chest-supported t-bar','t-bar row']),
 E('rdl','Romanian Deadlift','hams','rdl',3,8,10,150,'lower-bar',['romanian deadlift']),
 E('db-lateral-raise','Dumbbell Lateral Raise','shoulders','db-lateral-raise',3,12,15,60,'iso',['db lateral raise','lateral raise']),
 E('triceps-pressdown','Cable Triceps Pressdown','arms','triceps-pressdown',3,10,12,60,'iso',['triceps pressdown','pressdown']),
 E('curl','Dumbbell or EZ-Bar Curl','arms','curl',3,10,12,60,'iso',['ez bar curl','db curl','bicep curl','biceps curl']),
 E('standing-calf','Standing Calf Raise','core','standing-calf',3,10,15,60,'iso',['calf raise']),
 // Workout B
 E('deadlift','Conventional Deadlift','hams','deadlift',3,5,6,210,'lower-bar',['deadlift']),
 E('seated-db-press','Seated Dumbbell Shoulder Press','shoulders','seated-db-press',3,6,10,150,'db',['dumbbell shoulder press','db shoulder press','shoulder press']),
 E('lat-pulldown','Lat Pulldown or Assisted Pull-Up','back','lat-pulldown',3,8,12,120,'machine',['lat pulldown']),
 E('leg-curl','Leg Curl','hams','leg-curl',3,10,12,90,'machine',['seated leg curl','lying leg curl']),
 E('machine-chest-press','Machine Chest Press','chest','machine-chest-press',3,8,12,120,'machine',['chest press']),
 E('cable-lateral-raise','Cable Lateral Raise','shoulders','cable-lateral-raise',2,12,15,60,'iso',[]),
 E('incline-db-curl','Incline Dumbbell Curl','arms','incline-db-curl',2,10,12,60,'iso',['incline bicep curl','incline curl']),
 E('cable-crunch','Cable Crunch','core','cable-crunch',3,12,15,60,'iso',[]),
 // Workout C
 E('leg-press','Leg Press','quads','leg-press',3,8,12,150,'machine',[]),
 E('flat-db-press','Flat Dumbbell Bench Press','chest','flat-db-press',3,8,10,150,'db',['flat db press']),
 E('seated-cable-row','Seated Cable Row','back','seated-cable-row',3,8,12,120,'machine',['cable row','machine row','dumbbell row','bb row','barbell row']),
 E('hip-thrust','Hip Thrust','quads','hip-thrust',3,8,12,120,'lower-bar',[]),
 E('rear-delt-fly','Rear-Delt Fly','shoulders','rear-delt-fly',3,12,15,60,'iso',['reverse pec deck','rope face pull','face pull','reverse cable fly']),
 E('overhead-triceps','Overhead Cable Triceps Extension','arms','overhead-triceps',3,10,12,60,'iso',['overhead triceps ext','overhead triceps extension']),
 E('hammer-curl','Hammer Curl','arms','hammer-curl',2,10,12,60,'iso',[]),
 E('seated-calf','Seated Calf Raise','core','seated-calf',3,12,15,60,'iso',[]),
 // Substitutes
 E('front-squat','Front Squat','quads','front-squat',3,5,8,180,'lower-bar',[]),
 E('lunge','Dumbbell Lunge','quads','lunge',3,8,12,90,'db',['db lunge']),
 E('leg-extension','Leg Extension','quads','leg-extension',3,12,15,75,'machine',[]),
 E('bench-press','Barbell Bench Press','chest','bench-press',3,5,8,180,'upper-bar',['bench press']),
 E('pull-up','Pull-Up','back','pull-up',3,6,10,120,'bodyweight',['pull ups','pull-ups','chin-up']),
 E('overhead-press','Overhead Barbell Press','shoulders','overhead-press',3,5,8,150,'upper-bar',['overhead barbell press']),
 E('hanging-leg-raise','Hanging Leg Raise','core','hanging-leg-raise',3,10,15,45,'bodyweight',[]),
 E('plank','Plank (seconds)','core','plank',3,30,60,45,'bodyweight',[]),
];
const PROGRAM={days:[
 {id:'A',title:'Squat + Incline Bench',slots:['back-squat','incline-db-press','chest-supported-row','rdl','db-lateral-raise','triceps-pressdown','curl','standing-calf']},
 {id:'B',title:'Deadlift + Shoulder Press',slots:['deadlift','seated-db-press','lat-pulldown','leg-curl','machine-chest-press','cable-lateral-raise','incline-db-curl','cable-crunch']},
 {id:'C',title:'Leg Press + Flat Press',slots:['leg-press','flat-db-press','seated-cable-row','hip-thrust','rear-delt-fly','overhead-triceps','hammer-curl','seated-calf']},
]};
// Default weight jumps in kg, by exercise kind (editable in Settings)
const INCREMENTS={'upper-bar':2.5,'lower-bar':5,'db':2,'machine':2.5,'iso':1,'bodyweight':0};
// Food estimates. per: 'serving' (with servingG) or '100g'. All values are rough, editable estimates.
const F=(id,name,per,kcal,p,servingG,state,note='')=>({id,name,per,kcal,p,servingG,state,note,est:true});
const FOODS=[
 F('oats','Rolled oats (dry)','100g',379,13,40,'raw'),
 F('whey','Whey protein (1 scoop)','serving',120,24,30,''),
 F('milk','Milk, toned','100g',58,3.2,200,''),
 F('banana','Banana, medium','serving',105,1.3,118,''),
 F('khichdi','Khichdi, homemade (cooked)','100g',125,5,300,'cooked','Depends on your recipe: edit, or use the batch calculator.'),
 F('egg','Egg, whole (large)','serving',72,6.3,50,''),
 F('roti','Roti, whole wheat','serving',110,3.5,40,''),
 F('chicken-cooked','Chicken breast (cooked)','100g',165,31,200,'cooked'),
 F('chicken-raw','Chicken breast (raw)','100g',120,22.5,200,'raw'),
 F('rice-cooked','White rice (cooked)','100g',130,2.7,200,'cooked'),
 F('rice-raw','White rice (dry, raw)','100g',360,7,75,'raw'),
 F('veg','Mixed vegetables','100g',45,2.5,100,''),
 F('oil','Cooking oil or ghee (1 tsp)','serving',40,0,5,''),
 F('yogurt','Plain yogurt (dahi)','100g',61,3.5,150,''),
 F('greek-yogurt','Greek yogurt','100g',97,9,150,''),
 F('paneer','Paneer','100g',265,18,100,''),
 F('dal','Dal, cooked','100g',105,6,200,'cooked'),
 F('peanut-butter','Peanut butter (1 tbsp)','serving',95,3.5,16,''),
 F('apple','Apple, medium','serving',95,0.5,180,''),
 F('bread','Bread slice, whole wheat','serving',80,4,30,''),
 F('salmon','Salmon fillet (cooked)','100g',206,22,150,'cooked'),
];
// Weekday template: meal -> [foodId, qty, unit('g'|'serving')]
const TEMPLATE={
 breakfast:[['oats',60,'g'],['whey',1,'serving'],['milk',200,'g'],['banana',1,'serving']],
 lunch:[['khichdi',300,'g'],['egg',3,'serving'],['roti',1,'serving']],
 dinner:[['chicken-cooked',200,'g'],['rice-cooked',200,'g'],['veg',100,'g'],['oil',2,'serving']],
};
const SETTINGS={schema:1,units:'kg',theme:'system',weeklyTarget:3,sound:true,vibrate:true,
 targets:{train:{kcal:2400,p:180},rest:{kcal:2250,p:160}},increments:INCREMENTS,mealSplit:{breakfast:.3,lunch:.3,dinner:.3,snacks:.1}};
window.FORM_DEFAULTS={APP_NAME,EXERCISES,PROGRAM,FOODS,TEMPLATE,SETTINGS};
})();
