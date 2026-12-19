// Graft plan and nutrition engine, v2. Pure functions, no DOM. Port this to TypeScript unchanged in behaviour.
// v2 adds: HIIT and hybrid training styles, the InBody scan analysis that drives goal, focus, calories, protein,
// HIIT dose and rep ranges, scan-to-scan adaptation, and a muscle recovery model.
// A profile with no `style` and no `scan` behaves exactly like v1 (the v1 test still runs against it).

// ---------- Exercise library ----------
// s: movement slot, s2: extra slots it also fills, e: equipment needed (an inner array means any one of),
// t: loading tier, l: minimum level, avoid: joints it stresses, jump: high impact, uni: one side at a time,
// unit 's' = timed, 'min' = steady cardio, bw = bodyweight (added weight optional)
const EX = [
 // squat
 {id:'box_squat',n:'Sit-to-stand squat',s:'squat',e:[],t:1,l:1,bw:1,cue:'Tap a chair with your hips, stand tall. Knees track over toes.'},
 {id:'bw_squat',n:'Bodyweight squat',s:'squat',e:[],t:1,l:1,bw:1,cue:'Sit between your heels, chest proud, full foot on the floor.'},
 {id:'jump_squat',n:'Jump squat',s:'squat',e:[],t:1,l:2,bw:1,jump:1,avoid:['knee'],cue:'Land soft and quiet, straight into the next rep.'},
 {id:'goblet',n:'Goblet squat',s:'squat',e:[['db','kb']],t:2,l:1,cue:'Hold the weight at your chest, elbows inside knees at the bottom.'},
 {id:'back_squat',n:'Barbell back squat',s:'squat',e:['bb','rack'],t:3,l:2,avoid:['back'],cue:'Brace before you descend. Hips and knees break together.'},
 {id:'leg_press',n:'Leg press',s:'squat',e:['machine'],t:3,l:1,cue:'Lower until knees reach 90 degrees. Do not lock out hard.'},
 // hinge
 {id:'glute_bridge',n:'Glute bridge',s:'hinge',e:[],t:1,l:1,bw:1,cue:'Drive through heels, squeeze at the top for a second.'},
 {id:'sl_rdl',n:'Single-leg Romanian deadlift',s:'hinge',e:[],t:1,l:2,bw:1,uni:1,cue:'Hips back, flat back, reach the free leg behind you.'},
 {id:'band_gm',n:'Band good morning',s:'hinge',e:['band'],t:1,l:1,cue:'Soft knees, push hips back until hamstrings stretch.'},
 {id:'db_rdl',n:'Dumbbell Romanian deadlift',s:'hinge',e:['db'],t:2,l:1,cue:'Slide the weights down your thighs, hips travel back.'},
 {id:'kb_swing',n:'Kettlebell swing',s:'hinge',s2:['full'],e:['kb'],t:2,l:2,avoid:['back'],cue:'Snap the hips. Arms are ropes, the bell floats.'},
 {id:'ham_curl',n:'Hamstring curl machine',s:'hinge',e:['machine'],t:2,l:1,cue:'Control the way back for 2 to 3 seconds.'},
 {id:'back_ext',n:'45° back extension',s:'hinge',e:['machine'],t:2,l:1,cue:'Pad below the hip bones. Round slightly at the bottom, squeeze the glutes to rise.'},
 {id:'pull_through',n:'Cable pull-through',s:'hinge',e:['machine'],t:2,l:1,cue:'Face away from a low cable, hinge back with soft knees, snap the hips forward.'},
 {id:'bb_rdl',n:'Barbell Romanian deadlift',s:'hinge',e:['bb'],t:3,l:2,cue:'Bar stays against your legs, stop when hips stop moving back.'},
 {id:'deadlift',n:'Barbell deadlift',s:'hinge',e:['bb'],t:3,l:2,avoid:['back'],cue:'Wedge in, take the slack out, push the floor away.'},
 // lunge / single leg
 {id:'step_up',n:'Low step-up',s:'lunge',e:[],t:1,l:1,bw:1,uni:1,cue:'Whole foot on the step, stand tall, lower slowly.'},
 {id:'rev_lunge',n:'Reverse lunge',s:'lunge',e:[],t:1,l:1,bw:1,uni:1,avoid:['knee'],cue:'Step back, drop the back knee straight down.'},
 {id:'band_walk',n:'Lateral band walk',s:'lunge',e:['band'],t:1,l:1,cue:'Stay low, keep tension on the band the whole time.'},
 {id:'db_split',n:'Dumbbell split squat',s:'lunge',e:['db'],t:2,l:1,uni:1,avoid:['knee'],cue:'Long stance, torso upright, front heel stays down.'},
 {id:'bulgarian',n:'Bulgarian split squat',s:'lunge',e:['db'],t:2,l:2,uni:1,avoid:['knee'],cue:'Back foot on a chair or bench, most weight on the front leg.'},
 {id:'walk_lunge',n:'Dumbbell walking lunge',s:'lunge',e:['db'],t:2,l:2,uni:1,avoid:['knee'],cue:'Even steps, push through the front heel.'},
 // horizontal push
 {id:'incline_pushup',n:'Incline push-up',s:'hpush',e:[],t:1,l:1,bw:1,cue:'Hands on a chair or counter, body in one straight line.'},
 {id:'pushup',n:'Push-up',s:'hpush',e:[],t:1,l:2,bw:1,cue:'Elbows about 45 degrees from your ribs, chest to the floor.'},
 {id:'decline_pushup',n:'Feet-elevated push-up',s:'hpush',e:[],t:1,l:3,bw:1,cue:'Feet on a chair, keep hips level with shoulders.'},
 {id:'band_press',n:'Band chest press',s:'hpush',e:['band'],t:1,l:1,cue:'Anchor behind you, press forward and slightly together.'},
 {id:'floor_press',n:'Dumbbell floor press',s:'hpush',e:['db'],t:2,l:1,cue:'Upper arms touch the floor gently, then press.'},
 {id:'cable_press',n:'Standing cable chest press',s:'hpush',e:['machine'],t:2,l:1,cue:'Cables at chest height, one foot forward, press out and slightly together.'},
 {id:'db_bench',n:'Dumbbell bench press',s:'hpush',e:['db','bench'],t:3,l:1,cue:'Shoulder blades pinched back, lower to chest height.'},
 {id:'bb_bench',n:'Barbell bench press',s:'hpush',e:['bb','bench','rack'],t:3,l:2,cue:'Feet planted, bar to lower chest, press back toward the rack.'},
 {id:'chest_press',n:'Chest press machine',s:'hpush',e:['machine'],t:3,l:1,cue:'Handles at mid-chest, do not let shoulders roll forward.'},
 // vertical push
 {id:'wall_slide',n:'Wall slide',s:'vpush',e:[],t:1,l:1,bw:1,cue:'Back and forearms on the wall, slide up without arching.'},
 {id:'pike_pushup',n:'Pike push-up',s:'vpush',e:[],t:1,l:2,bw:1,avoid:['shoulder'],cue:'Hips high, lower the top of your head between your hands.'},
 {id:'band_ohp',n:'Band overhead press',s:'vpush',e:['band'],t:1,l:1,avoid:['shoulder'],cue:'Stand on the band, ribs down, press straight up.'},
 {id:'machine_ohp',n:'Shoulder press machine',s:'vpush',e:['machine'],t:2,l:1,avoid:['shoulder'],cue:'Seat set so handles start at ear height.'},
 {id:'db_ohp',n:'Dumbbell shoulder press',s:'vpush',e:['db'],t:3,l:1,avoid:['shoulder'],cue:'Squeeze glutes, press until arms are by your ears.'},
 {id:'bb_ohp',n:'Barbell overhead press',s:'vpush',e:['bb'],t:3,l:2,avoid:['shoulder'],cue:'Bar starts on collarbones, head through at the top.'},
 // horizontal pull
 {id:'pack_row',n:'Backpack row',s:'hpull',e:[],t:1,l:1,bw:1,uni:1,cue:'Load a backpack, one hand on a chair, pull to your hip.'},
 {id:'band_row',n:'Band seated row',s:'hpull',e:['band'],t:2,l:1,cue:'Pull to your lower ribs, pause, shoulders away from ears.'},
 {id:'rack_row',n:'Inverted row on racked bar',s:'hpull',e:['bb','rack'],t:2,l:2,cue:'Body straight like a plank, chest to the bar.'},
 {id:'db_row',n:'One-arm dumbbell row',s:'hpull',e:['db'],t:3,l:1,uni:1,cue:'Flat back, pull the elbow toward your back pocket.'},
 {id:'bb_row',n:'Barbell bent-over row',s:'hpull',e:['bb'],t:3,l:2,avoid:['back'],cue:'Hinge to about 45 degrees and hold it still.'},
 {id:'cable_row',n:'Seated cable row',s:'hpull',e:['machine'],t:3,l:1,cue:'Sit tall, do not rock. Squeeze shoulder blades.'},
 // vertical pull
 {id:'towel_pull',n:'Prone towel lat pull',s:'vpull',e:[],t:1,l:1,bw:1,cue:'Face down, pull a taut towel from overhead to your chest.'},
 {id:'band_pulldown',n:'Band lat pulldown',s:'vpull',e:['band'],t:2,l:1,cue:'Anchor high, drive elbows down to your sides.'},
 {id:'db_pullover',n:'Dumbbell pullover',s:'vpull',e:['db'],t:2,l:1,avoid:['shoulder'],cue:'Slight elbow bend, feel the lats stretch, pull over the chest.'},
 {id:'straight_arm',n:'Straight-arm pulldown',s:'vpull',e:['machine'],t:2,l:1,cue:'Cable high, arms long, sweep the bar down to your thighs.'},
 {id:'neg_pullup',n:'Slow lowering pull-up',s:'vpull',e:['bar'],t:2,l:2,cue:'Jump to the top, take 5 seconds to lower.'},
 {id:'band_pullup',n:'Band-assisted pull-up',s:'vpull',e:['bar','band'],t:3,l:2,cue:'Full hang at the bottom, chin over the bar.'},
 {id:'pullup',n:'Pull-up',s:'vpull',e:['bar'],t:3,l:3,cue:'Start from a dead hang, lead with the chest.'},
 {id:'lat_pulldown',n:'Lat pulldown',s:'vpull',e:['machine'],t:3,l:1,cue:'Bar to upper chest, lean back only slightly.'},
 // core
 {id:'dead_bug',n:'Dead bug',s:'core',e:[],t:1,l:1,bw:1,cue:'Lower back stays glued to the floor.'},
 {id:'plank',n:'Plank',s:'core',e:[],t:1,l:1,bw:1,unit:'s',cue:'Squeeze glutes, pull elbows toward toes.'},
 {id:'side_plank',n:'Side plank (each side)',s:'core',e:[],t:1,l:1,bw:1,unit:'s',cue:'Hips high, body in a straight line.'},
 {id:'bicycle',n:'Bicycle crunch',s:'core',e:[],t:1,l:1,bw:1,cue:'Slow. Shoulder to opposite knee, not elbow.'},
 {id:'russian_twist',n:'Russian twist',s:'core',e:[],t:1,l:1,bw:1,cue:'Lean back slightly, rotate from the ribs, touch beside each hip.'},
 {id:'shoulder_tap',n:'Plank shoulder taps',s:'core',e:[],t:1,l:1,bw:1,cue:'Feet wide, hips still, tap the opposite shoulder.'},
 {id:'leg_raise',n:'Lying leg raise',s:'core',e:[],t:1,l:1,bw:1,avoid:['back'],cue:'Lower back stays down. Lower the legs slowly.'},
 {id:'v_up',n:'V-up',s:'core',e:[],t:1,l:3,bw:1,avoid:['back'],cue:'Reach hands to feet, meet in the middle, lower with control.'},
 {id:'knee_raise',n:'Hanging knee raise',s:'core',e:['bar'],t:2,l:2,cue:'No swinging. Curl the pelvis up.'},
 {id:'pallof',n:'Pallof press',s:'core',e:[['machine','band']],t:2,l:1,uni:1,cue:'Side-on to the anchor, press straight out and hold two seconds without rotating.'},
 {id:'cable_crunch',n:'Cable crunch',s:'core',e:['machine'],t:2,l:1,cue:'Round the spine, hips stay still.'},
 // glutes
 {id:'donkey_kick',n:'Donkey kick',s:'glutes',e:[],t:1,l:1,bw:1,uni:1,cue:'On all fours, press the heel to the ceiling without arching.'},
 {id:'sl_bridge',n:'Single-leg glute bridge',s:'glutes',e:[],t:1,l:2,bw:1,uni:1,cue:'Hips stay level. Pause at the top.'},
 {id:'band_bridge',n:'Banded glute bridge',s:'glutes',e:['band'],t:1,l:1,cue:'Band above knees, push knees out as you lift.'},
 {id:'sl_thrust',n:'Single-leg hip thrust',s:'glutes',e:['bench'],t:1,l:2,bw:1,uni:1,cue:'Upper back on the bench, one foot down, keep the hips level.'},
 {id:'db_thrust',n:'Dumbbell hip thrust',s:'glutes',e:['db','bench'],t:2,l:1,cue:'Shoulders on the bench, chin tucked, full lockout.'},
 {id:'abduction',n:'Hip abduction machine',s:'glutes',e:['machine'],t:2,l:1,cue:'Sit tall, push out, pause for a beat, control the return.'},
 {id:'kickback',n:'Cable glute kickback',s:'glutes',e:['machine'],t:2,l:1,uni:1,cue:'Small lean forward, kick back and slightly out.'},
 {id:'bb_thrust',n:'Barbell hip thrust',s:'glutes',e:['bb','bench'],t:3,l:2,cue:'Pad the bar. Shins vertical at the top.'},
 // calves
 {id:'calf_bw',n:'Single-leg calf raise',s:'calves',e:[],t:1,l:1,bw:1,uni:1,cue:'On a step edge, full stretch, pause at the top.'},
 {id:'calf_db',n:'Dumbbell calf raise',s:'calves',e:['db'],t:2,l:1,cue:'Slow down, fast up, pause high.'},
 {id:'calf_machine',n:'Calf raise machine',s:'calves',e:['machine'],t:3,l:1,cue:'Full range. Do not bounce.'},
 // biceps
 {id:'pack_curl',n:'Backpack curl',s:'biceps',e:[],t:1,l:1,bw:1,cue:'Hold a loaded backpack by the top handle, elbows pinned.'},
 {id:'band_curl',n:'Band curl',s:'biceps',e:['band'],t:1,l:1,cue:'Stand on the band, no swinging.'},
 {id:'db_curl',n:'Dumbbell curl',s:'biceps',e:['db'],t:2,l:1,cue:'Turn palms up as you lift, lower for 3 seconds.'},
 {id:'hammer_curl',n:'Hammer curl',s:'biceps',e:['db'],t:2,l:1,cue:'Palms face each other the whole time, elbows pinned.'},
 {id:'bb_curl',n:'Barbell curl',s:'biceps',e:['bb'],t:2,l:1,cue:'Elbows stay just in front of your hips.'},
 {id:'cable_curl',n:'Cable curl',s:'biceps',e:['machine'],t:2,l:1,cue:'Constant tension, squeeze at the top.'},
 // triceps
 {id:'close_incline',n:'Close-grip incline push-up',s:'triceps',e:[],t:1,l:1,bw:1,cue:'Hands under shoulders, elbows brush your ribs.'},
 {id:'chair_dip',n:'Chair dip',s:'triceps',e:[],t:1,l:1,bw:1,avoid:['shoulder'],cue:'Hips close to the chair, lower to 90 degrees only.'},
 {id:'diamond',n:'Diamond push-up',s:'triceps',e:[],t:1,l:2,bw:1,cue:'Hands together under your chest.'},
 {id:'band_pushdown',n:'Band pushdown',s:'triceps',e:['band'],t:1,l:1,cue:'Anchor high, elbows locked at your sides.'},
 {id:'db_ext',n:'Dumbbell overhead extension',s:'triceps',e:['db'],t:2,l:1,cue:'Elbows point forward, lower behind the head.'},
 {id:'skull',n:'Skull crusher',s:'triceps',e:['bb','bench'],t:2,l:2,cue:'Lower to the forehead, upper arms stay still.'},
 {id:'pushdown',n:'Cable pushdown',s:'triceps',e:['machine'],t:2,l:1,cue:'Lock elbows to your sides, finish fully straight.'},
 // shoulders
 {id:'prone_y',n:'Prone Y raise',s:'delts',e:[],t:1,l:1,bw:1,cue:'Face down, thumbs up, lift arms in a Y.'},
 {id:'band_lateral',n:'Band lateral raise',s:'delts',e:['band'],t:1,l:1,cue:'Lead with the elbows, stop at shoulder height.'},
 {id:'db_lateral',n:'Dumbbell lateral raise',s:'delts',e:['db'],t:2,l:1,cue:'Light weight, slight forward lean, no shrugging.'},
 {id:'face_pull',n:'Cable face pull',s:'delts',e:['machine'],t:2,l:1,cue:'Pull to eye level, thumbs point behind you.'},
 // full body (power moves for HIIT circuits)
 {id:'inchworm',n:'Inchworm to plank',s:'full',e:[],t:1,l:1,bw:1,cue:'Walk your hands out to a plank, then walk them back to your feet.'},
 {id:'bear_crawl',n:'Bear crawl',s:'full',e:[],t:1,l:1,bw:1,unit:'s',cue:'Knees an inch off the floor, move opposite hand and foot together.'},
 {id:'squat_press_band',n:'Band squat to press',s:'full',e:['band'],t:1,l:1,avoid:['shoulder'],cue:'Stand on the band, squat, then press overhead as you stand.'},
 {id:'thruster',n:'Dumbbell thruster',s:'full',e:[['db','kb']],t:2,l:1,avoid:['shoulder'],cue:'Squat, then drive up and press overhead in one move.'},
 {id:'renegade',n:'Push-up to renegade row',s:'full',e:['db'],t:2,l:2,cue:'Push-up on the dumbbells, then row one to your hip without twisting.'},
 {id:'kb_clean_press',n:'Kettlebell clean and press',s:'full',e:['kb'],t:2,l:2,uni:1,avoid:['shoulder'],cue:'Clean the bell to your shoulder, brace, press it straight up.'},
 {id:'db_snatch',n:'Alternating dumbbell snatch',s:'full',e:['db'],t:2,l:2,avoid:['shoulder','back'],cue:'Hinge, then pull the dumbbell from the floor to overhead in one fast line.'},
 // conditioning (timed)
 {id:'shadow_box',n:'Shadow boxing',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',cue:'Stay light on your feet, keep punching.'},
 {id:'mtn_climber',n:'Mountain climbers',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',cue:'Hips low, quick knees.'},
 {id:'step_jack',n:'Low-impact jacks',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',cue:'Step one foot out as the arms go up, alternate sides. No jumping.'},
 {id:'knee_drive',n:'Standing knee drives',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',cue:'Drive one knee up to meet both hands, fast and tall. No jumping.'},
 {id:'jacks',n:'Jumping jacks',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',jump:1,avoid:['knee'],cue:'Steady rhythm you can hold.'},
 {id:'high_knees',n:'High knees',s:'cond',e:[],t:1,l:1,bw:1,unit:'s',jump:1,avoid:['knee'],cue:'Run on the spot, knees to hip height, light on the balls of your feet.'},
 {id:'skater',n:'Skater hops',s:'cond',e:[],t:1,l:2,bw:1,unit:'s',jump:1,avoid:['knee'],cue:'Leap side to side and land softly on one leg.'},
 {id:'plank_jack',n:'Plank jacks',s:'cond',e:[],t:1,l:2,bw:1,unit:'s',jump:1,avoid:['back'],cue:'Hold a strong plank and jump the feet wide and back.'},
 {id:'burpee',n:'Burpees',s:'cond',e:[],t:1,l:2,bw:1,unit:'s',jump:1,avoid:['knee','back'],cue:'Smooth, not frantic. Step back if you need to.'},
 // cardio machine intervals
 {id:'bike_sprint',n:'Bike sprints',s:'cardio',e:['cardio'],t:2,l:1,unit:'s',cue:'Hard and fast on the work interval, easy spin on the rest.'},
 {id:'elliptical_int',n:'Elliptical intervals',s:'cardio',e:['cardio'],t:2,l:1,unit:'s',cue:'Raise pace and resistance on the work interval. Stand tall.'},
 {id:'row_sprint',n:'Rower intervals',s:'cardio',e:['cardio'],t:2,l:1,unit:'s',avoid:['back'],cue:'Legs, then body, then arms. Drive hard on every stroke.'},
 // easy, steady cardio
 {id:'zone2',n:'Brisk walk, conversational pace',s:'easy',e:[],t:1,l:1,bw:1,unit:'min',cue:'Walk briskly at a pace where you can still hold a conversation.'},
 {id:'zone2_machine',n:'Zone 2 on a cardio machine',s:'easy',e:['cardio'],t:2,l:1,unit:'min',cue:'Bike, elliptical or incline walk at a pace where you can still talk.'},
 // added for the Lean & Strong programme (Dec 2026)
 {id:'elliptical',n:'Elliptical, steady',s:'easy',e:['cardio'],t:2,l:1,unit:'min',cue:'Steady pace where you can still talk. Stand tall and push through the whole foot.'},
 {id:'seated_curl',n:'Seated hamstring curl',s:'hinge',e:['machine'],t:2,l:1,cue:'Knees in line with the pivot. Curl down and under, then control the way up.'},
 {id:'sa_kb_swing',n:'Single-arm kettlebell swing',s:'hinge',s2:['full'],e:['kb'],t:2,l:2,uni:1,avoid:['back'],cue:'Same hinge as the two-hand swing. Keep the shoulders square.'},
 {id:'incline_db',n:'Incline dumbbell press',s:'hpush',e:['db','bench'],t:3,l:1,cue:'Bench at about 30 degrees. Lower to the upper chest, press without rolling the shoulders.'},
 {id:'machine_row',n:'Machine row',s:'hpull',e:['machine'],t:3,l:1,cue:'Chest on the pad, pull the elbows back and squeeze the shoulder blades.'},
 {id:'ab_wheel',n:'Ab wheel rollout',s:'core',e:['wheel'],t:2,l:2,avoid:['back'],cue:'Roll out only as far as your lower back stays flat, then pull back.'},
 {id:'seated_calf',n:'Seated calf raise',s:'calves',e:['machine'],t:3,l:1,cue:'Full stretch at the bottom, press up high and pause.'},
 {id:'ez_curl',n:'EZ bar curl',s:'biceps',e:['bb'],t:2,l:1,cue:'Grip the angled part of the bar. No swinging, two seconds down.'},
 {id:'rope_ext',n:'Triceps rope extension',s:'triceps',e:['machine'],t:2,l:1,cue:'Elbows tucked. Push down and pull the rope ends apart at the bottom.'}
];
const EXM = Object.fromEntries(EX.map(x=>[x.id,x]));
const EQUIP = {db:'Dumbbells',bb:'Barbell and plates',rack:'Squat rack',bench:'Bench',bar:'Pull-up bar',band:'Resistance bands',kb:'Kettlebell',machine:'Cables and machines',cardio:'Cardio machines',wheel:'Ab wheel'};
const COMPOUND = ['squat','hinge','lunge','hpush','vpush','hpull','vpull','full'];
const SLOT_LABEL = {squat:'Legs',hinge:'Hamstrings',lunge:'Legs',hpush:'Chest',vpush:'Shoulders',hpull:'Back',vpull:'Lats',core:'Core',glutes:'Glutes',calves:'Calves',biceps:'Biceps',triceps:'Triceps',delts:'Shoulders',full:'Full body',cond:'Conditioning',cardio:'Cardio',easy:'Cardio'};
const TPL = {
 fullA:['Full body A',['squat','hpush','hpull','hinge','core','delts','biceps']],
 fullB:['Full body B',['hinge','vpush','vpull','lunge','core','triceps','calves']],
 fullC:['Full body C',['lunge','hpush','vpull','glutes','hpull','core','biceps']],
 upA:['Upper body A',['hpush','hpull','vpush','vpull','delts','biceps','triceps']],
 upB:['Upper body B',['vpush','vpull','hpush','hpull','triceps','biceps','delts']],
 loA:['Lower body A',['squat','hinge','lunge','glutes','calves','core','core']],
 loB:['Lower body B',['hinge','squat','glutes','lunge','core','calves','core']],
 push:['Push',['hpush','vpush','hpush','delts','triceps','triceps','core']],
 pull:['Pull',['vpull','hpull','vpull','hpull','biceps','delts','core']],
 legs:['Legs',['squat','hinge','lunge','glutes','calves','core','core']]
};
const SPLIT = {2:['fullA','fullB'],3:['fullA','fullB','fullC'],4:['upA','loA','upB','loB'],5:['upA','loA','push','pull','legs'],6:['push','pull','legs','push','pull','legs']};
const WEEKDAYS = {2:['Mon','Thu'],3:['Mon','Wed','Fri'],4:['Mon','Tue','Thu','Fri'],5:['Mon','Tue','Wed','Fri','Sat'],6:['Mon','Tue','Wed','Thu','Fri','Sat']};
const FOCUS = {upper:'delts',legs:'glutes',core:'core'};
const LV = {new:1,some:2,exp:3};

// HIIT session themes. A = strength circuit (reps), B = metabolic intervals (timed), C = core finisher (tabata).
const THEMES = {
 power:['Full body · Power',{A:['squat','hpush','hpull','hinge'],B:['full','cond','lunge','cond'],C:['core','core']}],
 burn:['Full body · Burn',{A:['hinge','vpush','vpull','lunge'],B:['full','cond','hpush','cond'],C:['core','core']}],
 sculpt:['Full body · Sculpt',{A:['glutes','hpull','hinge','delts'],B:['full','cond','squat','cond'],C:['core','core']}],
 engine:['Full body · Engine',{A:['lunge','hpush','vpull','squat'],B:['cardio','full','cond','core'],C:['core','core']}]
};
const THEME_ORDER = ['power','burn','sculpt','engine'];
const BLOCK_SIZE = {30:{A:3,B:3,C:0},45:{A:3,B:4,C:2},60:{A:4,B:4,C:2}};
// ---------- Fixed programmes. Each item: [exercise id, sets, low, high, rest seconds]. ----------
// The programme runs as written for anyone with the kit. Missing kit or a joint to protect swaps that one move for
// the closest one in the same slot, and the swap is recorded on the item (swappedFrom) so the UI can say so.
const PROGRAMS = {
 lean_strong:{name:'Lean & Strong',
  sub:'Five gym days: glutes and hamstrings twice, an upper push day, an upper pull day, and core with conditioning. Knee-friendly: no squats or lunges.',
  weekdays:['Mon','Tue','Wed','Thu','Fri','Sat'],
  days:[
   {name:'Lower A',focus:'Glutes and hamstrings',items:[['bb_thrust',4,8,10,90],['bb_rdl',3,8,10,90],['ham_curl',3,10,12,60],['back_ext',3,12,12,60],['kb_swing',3,12,15,60],['calf_machine',3,12,15,45]]},
   {name:'Upper push',focus:'Chest, shoulders and triceps',items:[['db_bench',3,8,10,90],['cable_press',3,10,12,75],['db_ohp',3,10,10,75],['db_lateral',3,12,15,45],['rope_ext',3,12,12,45],['pushup',3,8,12,60]]},
   {name:'Core and conditioning',focus:'Elliptical, then core work',items:[['elliptical',1,20,30,0],['leg_raise',3,10,12,45],['ab_wheel',3,8,10,60],['pallof',3,10,10,45],['russian_twist',3,12,12,45],['renegade',3,6,8,60]]},
   {name:'Lower B',focus:'Glutes, hamstrings and hips',items:[['sl_thrust',3,10,12,60],['sa_kb_swing',3,10,10,60],['seated_curl',3,10,12,60],['kickback',3,12,12,45],['abduction',3,15,15,45],['elliptical',1,15,15,0]]},
   {name:'Upper pull',focus:'Back and biceps',items:[['lat_pulldown',4,8,10,90],['db_row',3,10,10,60],['machine_row',3,10,12,60],['straight_arm',3,12,15,45],['face_pull',3,15,15,45],['hammer_curl',3,10,12,45],['ez_curl',3,10,12,45]]},
   {name:'Easy cardio',focus:'Optional. 30 to 40 minutes at a pace where you can talk.',optional:true,items:[['elliptical',1,30,40,0]]}
  ]}
};
const STYLES = {hiit:['HIIT circuits','Full-body circuits, higher reps and timed intervals'],hybrid:['Hybrid','Strength days and HIIT days, alternating'],classic:['Classic sets','Straight sets with rests, one exercise at a time']};

function hasEquip(x,eq){return x.e.every(g=>Array.isArray(g)?g.some(k=>eq.includes(k)):eq.includes(g));}
function inSlot(x,slot){return x.s===slot||(x.s2||[]).includes(slot);}
function candidates(slot,p){
  const c=EX.filter(x=>inSlot(x,slot)&&hasEquip(x,p.equip)&&x.l<=LV[p.level]&&!(x.avoid||[]).some(a=>p.avoid.includes(a))&&!(p.impact==='low'&&x.jump));
  return c.sort((a,b)=>b.t-a.t||b.l-a.l);
}
// Moves you can switch into within a 15 to 20 second transition: nothing that needs a barbell, rack or cable station.
function quick(x){return x.e.flat().every(k=>!['bb','rack','machine'].includes(k));}
function prescribe(x,p){
  const lv=LV[p.level], comp=COMPOUND.includes(x.s);
  if(x.unit==='min') return {sets:1,lo:p.mins>=45?30:20,hi:p.mins>=45?45:30,rest:0};
  if(x.unit==='s'){const d=x.s==='cond'?[[20,30],[30,40],[40,45]]:[[20,30],[30,45],[45,60]];return {sets:x.s==='cond'?(lv>1?4:3):3,lo:d[lv-1][0],hi:d[lv-1][1],rest:x.s==='cond'?30:45};}
  const T={fat:comp?[3,10,12,60]:[3,12,15,45],muscle:comp?[4,8,12,90]:[3,10,15,60],strength:comp?[4,4,6,150]:[3,8,10,90],fit:comp?[3,10,12,75]:[2,12,15,45],recomp:comp?[4,8,12,75]:[3,10,15,45]}[p.goal];
  let [sets,lo,hi,rest]=T;
  if(lv===1){sets=Math.max(2,sets-1); if(p.goal==='strength'&&comp){lo=5;hi=8;rest=120;}}
  if(x.t===1&&x.bw&&p.goal!=='fat'){lo=Math.max(lo,10);hi=Math.max(hi,lo+5);rest=Math.min(rest,75);}
  return {sets,lo,hi,rest};
}
function classicDay(k,p,used,label){
  const count={30:4,45:6,60:7}[p.mins];
  let slots=TPL[k][1].slice();
  if(FOCUS[p.focus]) slots.splice(3,0,FOCUS[p.focus]);
  slots=slots.slice(0,count);
  if((p.goal==='fat'||p.goal==='fit'||p.goal==='recomp')&&p.mins>=45) slots[slots.length-1]='cond';
  const taken=[], items=[];
  slots.forEach(s=>{
    let c=[];
    for(const alt of [s,'core','delts','calves','glutes','biceps','triceps','hinge','lunge','hpull','hpush','squat','vpull']){
      c=candidates(alt,p).filter(x=>!taken.includes(x.id)); if(c.length){s=alt;break;}
    }
    if(!c.length) return;
    const top=c.filter(x=>x.t>=c[0].t-1).slice(0,4);
    const x=top[(used[s]||0)%top.length]; used[s]=(used[s]||0)+1;
    taken.push(x.id); items.push(Object.assign({id:x.id,block:'S'},prescribe(x,p)));
  });
  return {name:label?label+TPL[k][0]:TPL[k][0],kind:'strength',blocks:[{id:'S',type:'sets',label:'Straight sets'}],items};
}

// ---------- HIIT ----------
const FALL = {A:['core','delts','calves','glutes','biceps','triceps','hinge','lunge','hpull','hpush','squat','vpull'],
 B:['cond','full','core','squat','lunge','hpush','glutes','hinge','calves'],C:['core','cond','glutes']};
function pickFor(slot,p,block,taken,used){
  for(const alt of [slot].concat(FALL[block])){
    let c=candidates(alt,p).filter(x=>!taken.includes(x.id)&&x.unit!=='min');
    if(block!=='A') c=c.filter(quick);
    else{const q=c.filter(quick);if(q.length)c=q;}   // circuits prefer moves with no station to set up
    if(!c.length) continue;
    const top=c.filter(x=>x.t>=c[0].t-1).slice(0,4);
    const x=top[(used[alt]||0)%top.length]; used[alt]=(used[alt]||0)+1;
    taken.push(x.id); return x;
  }
  return null;
}
// Interval timing by level. Under-fat and lean scans get gentler, shorter intervals.
function hiitDose(p){
  const lv=LV[p.level], gentle=p.scanType==='underfat'||p.scanType==='lean';
  const iv=gentle?[30,30]:lv===1?[30,30]:lv===2?[40,20]:[45,15];
  let rB=p.mins===30?(lv===1?2:3):p.mins===45?3:(lv===3?4:3); if(gentle) rB=2;
  const tab=lv===1?{work:20,rest:20,rounds:3}:{work:20,rest:10,rounds:4};
  const A={fat:[4,12,15,15,60],recomp:[3,10,15,20,75],fit:[3,12,15,20,75],muscle:[4,8,12,30,90],strength:[4,6,10,45,120]}[p.goal];
  let [rA,lo,hi,trans,roundRest]=A;
  if(lv===1) rA=Math.max(2,rA-1);
  if(p.mins===30) rA=Math.min(rA,3);
  return {iv,rB,tab,rA,lo,hi,trans,roundRest};
}
function hiitDay(theme,p,used){
  const [name,T]=THEMES[theme], size=BLOCK_SIZE[p.mins], d=hiitDose(p), taken=[], items=[];
  let A=T.A.slice(0,size.A);
  if(FOCUS[p.focus]) A.splice(Math.min(2,A.length),0,FOCUS[p.focus]);
  const B=T.B.slice(0,size.B), C=T.C.slice(0,size.C);
  A.forEach(s=>{const x=pickFor(s,p,'A',taken,used);if(!x)return;
    const timed=x.unit==='s';
    if(timed){const base=prescribe(x,p);items.push({id:x.id,block:'A',sets:d.rA,lo:base.lo,hi:base.hi,rest:d.trans});}
    else{let lo=d.lo,hi=d.hi;if(x.t===1&&x.bw&&p.goal!=='fat'&&p.goal!=='strength'){lo=Math.max(lo,10);hi=Math.max(hi,lo+5);}
      items.push({id:x.id,block:'A',sets:d.rA,lo,hi,rest:d.trans});}});
  B.forEach(s=>{const x=pickFor(s,p,'B',taken,used);if(x)items.push({id:x.id,block:'B',sets:d.rB,lo:d.iv[0],hi:d.iv[0],rest:d.iv[1],timed:1});});
  C.forEach(s=>{const x=pickFor(s,p,'C',taken,used);if(x)items.push({id:x.id,block:'C',sets:d.tab.rounds,lo:d.tab.work,hi:d.tab.work,rest:d.tab.rest,timed:1});});
  const blocks=[{id:'A',type:'circuit',label:'Strength circuit',rounds:d.rA,restRound:d.roundRest,note:`Do one set of each move back to back, ${d.trans} s between moves, then rest ${d.roundRest} s. ${d.rA} rounds.`},
    {id:'B',type:'interval',label:'Metabolic intervals',rounds:d.rB,work:d.iv[0],rest:d.iv[1],restRound:60,note:`${d.iv[0]} s on, ${d.iv[1]} s off, straight through the list. ${d.rB} rounds, 60 s between rounds.`}];
  if(size.C) blocks.push({id:'C',type:'tabata',label:'Core finisher',rounds:d.tab.rounds,work:d.tab.work,rest:d.tab.rest,restRound:0,note:`Alternate the two moves, ${d.tab.work} s on, ${d.tab.rest} s off, ${d.tab.rounds} rounds each.`});
  return {name,kind:'hiit',theme,blocks,items};
}
function easyDay(p,used){
  const taken=[], items=[];
  const z=candidates('easy',p)[0];
  items.push(Object.assign({id:z.id,block:'Z'},prescribe(z,p)));taken.push(z.id);
  ['core','glutes'].forEach(s=>{const x=pickFor(s,p,'C',taken,used);if(x){const pr=prescribe(x,Object.assign({},p,{goal:'recomp'}));items.push(Object.assign({id:x.id,block:'S'},pr,{sets:Math.max(2,pr.sets)}));}});
  return {name:'Zone 2 + core',kind:'easy',blocks:[{id:'Z',type:'steady',label:'Easy cardio',note:'Keep it conversational. This builds your engine without eating into recovery.'},{id:'S',type:'sets',label:'Core and glutes'}],items};
}
// Spread n HIIT days evenly through a week of `days` sessions.
function hiitSlots(days,n){const s=new Set();for(let i=0;i<n;i++)s.add(Math.floor(i*days/n));return s;}

// ---------- InBody scan ----------
// One scan, canonical keys. seg/segFat are % of the ideal for that body; segKg/segFatKg kilograms. la ra tr ll rl = left arm, right arm, trunk, left leg, right leg.
const SCAN_FIELDS = [
 {k:'weight',l:'Weight',u:'kg',min:25,max:300,req:1},
 {k:'smm',l:'Skeletal muscle mass',u:'kg',min:8,max:80,req:1},
 {k:'bfm',l:'Body fat mass',u:'kg',min:1,max:200},
 {k:'pbf',l:'Percent body fat',u:'%',min:2,max:75},
 {k:'tbw',l:'Total body water',u:'L',min:10,max:90},
 {k:'protein',l:'Protein',u:'kg',min:2,max:30},
 {k:'minerals',l:'Minerals',u:'kg',min:.8,max:10},
 {k:'ffm',l:'Fat free mass',u:'kg',min:15,max:150},
 {k:'bmi',l:'BMI',u:'kg/m²',min:10,max:80},
 {k:'bmr',l:'Basal metabolic rate',u:'kcal',min:700,max:4000},
 {k:'vfl',l:'Visceral fat level',u:'',min:1,max:30},
 {k:'whr',l:'Waist-hip ratio',u:'',min:.5,max:1.5},
 {k:'score',l:'InBody score',u:'/100',min:20,max:120},
 {k:'targetWeight',l:'Target weight',u:'kg',min:25,max:250},
 {k:'fatControl',l:'Fat control',u:'kg',min:-150,max:50},
 {k:'muscleControl',l:'Muscle control',u:'kg',min:-20,max:30}
];
const SEGS = [['la','Left arm'],['ra','Right arm'],['tr','Trunk'],['ll','Left leg'],['rl','Right leg']];
const PBF_RANGE = {male:[10,20],female:[18,28]};
const PBF_LOW = {male:8,female:15};
function num(v){if(v===''||v==null)return null;const n=+String(v).replace(',','.');return isFinite(n)?n:null;}
function normalizeScan(raw){
  const s={date:raw.date||null,sex:raw.sex||null,age:num(raw.age),height:num(raw.height)};
  SCAN_FIELDS.forEach(f=>{s[f.k]=num(raw[f.k]);});
  ['seg','segKg','segFat','segFatKg'].forEach(g=>{const src=raw[g]||{};const o={};let any=false;SEGS.forEach(([k])=>{o[k]=num(src[k]);if(o[k]!=null)any=true;});s[g]=any?o:null;});
  if(s.bfm==null&&s.pbf!=null&&s.weight) s.bfm=Math.round(s.weight*s.pbf)/100;
  if(s.pbf==null&&s.bfm!=null&&s.weight) s.pbf=Math.round(s.bfm/s.weight*1000)/10;
  if(s.ffm==null&&s.bfm!=null&&s.weight) s.ffm=Math.round((s.weight-s.bfm)*10)/10;
  if(s.bmi==null&&s.height&&s.weight) s.bmi=Math.round(s.weight/((s.height/100)**2)*10)/10;
  if(s.bmr==null&&s.ffm!=null) s.bmr=Math.round(370+21.6*s.ffm);   // InBody's own BMR formula (Katch-McArdle)
  return s;
}
// Returns problems that block saving (errors) and oddities worth a second look (warnings).
function checkScan(s){
  const errors=[], warnings=[];
  SCAN_FIELDS.forEach(f=>{const v=s[f.k];if(v==null){if(f.req)errors.push(`${f.l} is needed.`);return;}if(v<f.min||v>f.max)errors.push(`${f.l} of ${v} ${f.u} looks wrong. Check it against the sheet.`);});
  if(s.pbf==null) errors.push('Body fat is needed, as a percentage or in kg.');
  if(!s.date) errors.push('The scan date is needed.');
  if(s.weight&&s.bfm!=null&&s.pbf!=null&&Math.abs(s.weight*s.pbf/100-s.bfm)>1.5) warnings.push('Body fat in kg and body fat % do not agree. One of them may be mistyped.');
  if(s.weight&&s.smm&&s.smm>s.weight*0.65) warnings.push('Skeletal muscle mass is very high for this weight. Check you did not type fat-free mass.');
  if(s.seg){const v=Object.values(s.seg).filter(x=>x!=null);if(v.some(x=>x<40||x>250))warnings.push('Segmental lean values should be the % figures (usually 80 to 160).');}
  return {errors,warnings};
}
// ---- Reading an InBody result sheet from text: the words a phone reads off a photo, or the text inside a PDF ----
// Photos often lose the small decimal comma (45,9 becomes 459) or misread a bracket as a 1, so every number is fitted
// to the decimals InBody prints, range-checked, then checked against the sheet's own sums (water + protein + minerals + fat = weight).
const SHEET_DEC={weight:1,smm:1,bfm:1,pbf:1,tbw:1,protein:1,minerals:2,ffm:1,bmi:1,bmr:0,vfl:0,whr:2,score:0,targetWeight:1,fatControl:1,muscleControl:1};
const SHEET_LABELS=[ // longer labels first, so 'Target Weight' is never read as 'Weight'
 ['targetWeight',/target\s*w\w{0,2}[gq]\w?t/i],['_wc',/w\w{0,3}[gq]?h?t\s*c[o0]\w{0,2}r\w?[o0]?l/i],
 ['fatControl',/fat\s*c[o0]\w{0,2}r\w?[o0]?l/i],['muscleControl',/muscle\s*c[o0]\w{0,2}r\w?[o0]?l/i],
 ['tbw',/total\s*body\s*wat\w*/i],['ffm',/fat\s*free\s*mass/i],['bfm',/b\w{1,3}\s*fat\s*mass/i],
 ['smm',/skeletal\s*muscle\s*mass|\bsmm\b/i],['pbf',/percent\s*body\s*fat|\bpbf\b/i],
 ['_bmc',/bone\s*mineral\w*\s*content|mineral\s*content/i],['minerals',/minera\w*/i],['protein',/prot[e\w]*/i],
 ['bmr',/basal\s*meta\w*\s*rate|\bbmr\b/i],['whr',/waist[\s-]*hip\s*ratio|hip\s*ratio/i],
 ['vfl',/visceral\s*fat\s*level|visceral/i],['bmi',/\bbmi\b|body\s*mass\s*index/i],['weight',/\bw[eé]\w?[gq]h?t\b|\bweight\b/i]];
const SHEET_SCALE={weight:[55,70,85,100,115,130,145,160,175,190,205],smm:[70,80,90,100,110,120,130,140,150,160,170],bfm:[40,60,80,100,160,220,280,340,400,460,520],
 bmi:[10,15,18.5,21,25,30,35,40,45,50,55],pbf:[0,5,8,10,13,15,18,20,23,25,28,30,33,35,38,40,43,45,48,50,53,55,58]}; // the printed chart axes, never a reading
const fieldRange=k=>{const f=SCAN_FIELDS.find(x=>x.k===k);return f?[f.min,f.max]:[-1e9,1e9];};
function sheetTokens(str){const out=[],re=/([+\-–]\s?)?(\d+)(?:[.,](\d+))?/g;let m;while((m=re.exec(str)))out.push({neg:!!m[1]&&m[1].trim()!=='+',int:m[2],frac:m[3]==null?null:m[3]});return out;}
function tokenValues(k,t){ // the value a token stands for, best guess first
  const d=SHEET_DEC[k]==null?1:SHEET_DEC[k],[lo,hi]=fieldRange(k),sg=t.neg?-1:1,out=[];
  const add=v=>{v=Math.round(v*100)/100;if(v>=lo&&v<=hi&&!out.includes(v))out.push(v);};
  if(t.frac!=null)add(sg*+(t.int+'.'+t.frac));
  else{add(sg*(+t.int)/10**d);for(let cut=1;cut<=2&&t.int.length-cut>=Math.max(1,d);cut++)add(sg*(+t.int.slice(0,-cut))/10**d);}
  return out;}
function parseInBodyText(text){
  const lines=String(text||'').split(/\r?\n/).map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean),all=lines.join('\n'),cand={};
  const push=(k,toks,rank)=>{toks.forEach((t,i)=>tokenValues(k,t).forEach((v,j)=>(cand[k]=cand[k]||[]).push({v,r:rank+i*2+j*3})));};
  const hist=lines.findIndex(l=>/composition\s*hist|\bhistory\b/i.test(l)); // past scans: only a fallback, and the newest is printed last
  lines.forEach((ln,li)=>{const hits=[],old=hist>=0&&li>hist;
    SHEET_LABELS.forEach(([k,re])=>{const g=new RegExp(re.source,'gi');let m;while((m=g.exec(ln))){const a=m.index,b=a+m[0].length;if(m[0]&&!hits.some(h=>a<h.b&&b>h.a))hits.push({k,a,b});if(!m[0].length)g.lastIndex++;}});
    hits.sort((x,y)=>x.a-y.a);
    hits.forEach((h,i)=>{if(h.k[0]==='_')return;const seg=ln.slice(h.b,i+1<hits.length?hits[i+1].a:ln.length);let toks=sheetTokens(seg);
      if(old){push(h.k,toks.reverse().slice(0,1),20);if(!toks.length&&lines[li+1])push(h.k,sheetTokens(lines[li+1]).reverse().slice(0,1),22);return;}
      const chart=toks.length>=5,sc=SHEET_SCALE[h.k]||[],onScale=t=>{const v=t.frac!=null?+(t.int+'.'+t.frac):+t.int;return sc.includes(v)||(t.frac==null&&sc.includes(v/10));},keep=a=>a.filter(t=>!onScale(t));
      if(chart){const rest=keep(toks);push(h.k,rest.filter(t=>t.frac!=null),4);if(lines[li+1])push(h.k,keep(sheetTokens(lines[li+1])).filter(t=>t.frac!=null).slice(0,2),6);push(h.k,rest.filter(t=>t.frac==null),9);}
      else if(toks.length)push(h.k,toks,0);
      else if(lines[li+1])push(h.k,sheetTokens(lines[li+1]).slice(0,2),10);});});
  const first=k=>cand[k]&&cand[k].length?cand[k].slice().sort((a,b)=>a.r-b.r)[0].v:null,o={};
  // Header: height, age, sex and the scan date
  let m=all.match(/\b(\d{3})\s*cm\W{0,6}(\d{1,2})\b/i);if(m){if(m[1]>=120&&m[1]<=230)o.height=+m[1];if(m[2]>=10&&m[2]<=99)o.age=+m[2];}
  if(!o.height&&(m=all.match(/\b(\d{3})\s*cm\b/i))&&m[1]>=120&&m[1]<=230)o.height=+m[1];
  if(!o.age&&(m=all.match(/\bage\b\D{0,12}(\d{2})\b/i))&&m[1]>=10)o.age=+m[1];
  if(/\bfemale\b/i.test(all))o.sex='female';else if(/\bmale\b/i.test(all))o.sex='male';
  const pad=n=>String(n).padStart(2,'0'),okDate=(y,mo,d)=>mo>=1&&mo<=12&&d>=1&&d<=31?`${y}-${pad(mo)}-${pad(d)}`:null;
  if((m=all.match(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d\d)\b/)))o.date=okDate(m[3],+m[2],+m[1]);
  else if((m=all.match(/\b(20\d\d)[.\/-](\d{1,2})[.\/-](\d{1,2})\b/)))o.date=okDate(m[1],+m[2],+m[3]);
  if(!o.date)delete o.date;
  if((m=all.match(/\b(\d{2,3})\s*\/\s*100\b/))&&m[1]>=20&&m[1]<=100)o.score=+m[1];
  // Weight first, then the five numbers that must add up, then the rest
  o.weight=first('weight');
  const grp=['tbw','protein','minerals','bfm','ffm'],opts=grp.map(k=>(cand[k]||[]).slice().sort((a,b)=>a.r-b.r).filter((c,i,a)=>a.findIndex(x=>x.v===c.v)===i).slice(0,5).concat([{v:null,r:6}]));
  const near=(a,b,t)=>Math.abs(a-b)<=t;let best=null;
  const walk=(i,pick,cost)=>{if(i===grp.length){const [tbw,pro,min,bfm,ffm]=pick,W=o.weight;let sc=-cost;
      const id=(vals,ok)=>{if(vals.every(x=>x!=null))sc+=ok()?12:-12;};
      if(W!=null){id([tbw,pro,min,bfm],()=>near(tbw+pro+min+bfm,W,.35));id([bfm,ffm],()=>near(W-bfm-ffm,0,.25));if(bfm!=null&&bfm>=W)sc-=50;}
      id([tbw,pro,min,ffm],()=>near(tbw+pro+min,ffm,.35));
      if(!best||sc>best.sc)best={sc,pick:pick.slice()};return;}
    opts[i].forEach(c=>{pick[i]=c.v;walk(i+1,pick,cost+(c.v==null?4:c.r));});};
  walk(0,[],0);grp.forEach((k,i)=>{if(best.pick[i]!=null)o[k]=best.pick[i];});
  const fit=(k,want,tol)=>{const c=(cand[k]||[]).slice().sort((a,b)=>a.r-b.r);if(want==null)return c.length?c[0].v:null;const hit=c.find(x=>near(x.v,want,tol));return hit?hit.v:null;};
  const pb=fit('pbf',o.bfm!=null&&o.weight?o.bfm/o.weight*100:null,.35);if(pb!=null)o.pbf=pb;
  const bm=fit('bmi',o.height&&o.weight?o.weight/((o.height/100)**2):null,.35);if(bm!=null)o.bmi=bm;
  const sm=(cand.smm||[]).slice().sort((a,b)=>a.r-b.r).find(c=>!o.weight||(c.v>o.weight*.15&&c.v<o.weight*.7&&(o.ffm==null||c.v<o.ffm)));if(sm)o.smm=sm.v;
  ['vfl','whr','targetWeight','fatControl','muscleControl'].forEach(k=>{const v=first(k);if(v!=null)o[k]=v;});
  let bmr=first('bmr');if(bmr==null&&(m=all.match(/\b(\d{4})\b[^()\n]{0,10}\(\s*(\d{3,4})\s*[-~–]\s*(\d{3,4})\s*\)/)))bmr=+m[1];if(bmr!=null&&bmr>=700&&bmr<=4000)o.bmr=bmr;
  if(!o.score)delete o.score;Object.keys(o).forEach(k=>{if(o[k]==null)delete o[k];});
  // Segmental analysis: rows of kg figures (4, 2, 4) and % figures (4, 2, 4); left side printed on the left
  const si=lines.findIndex(l=>/segmental/i.test(l));
  if(si>=0){const kg=[],pc=[],R={la:[.2,12],ra:[.2,12],tr:[4,60],ll:[.8,25],rl:[.8,25]},RF={la:[0,15],ra:[0,15],tr:[0,80],ll:[0,30],rl:[0,30]};
    lines.slice(si,si+40).forEach(l=>{const k=[...l.matchAll(/(\d+(?:[.,]\d+)?)\s?(?:kg|k9|kq|g)\b/gi)].map(x=>x[1]),p=[...l.matchAll(/(\d+(?:[.,]\d+)?)\s?%/g)].map(x=>x[1]);
      if(k.length>=2&&k.length>=p.length)kg.push(k);else if(p.length>=2)pc.push(p);});
    const kgv=(raw,[lo,hi])=>{if(/[.,]/.test(raw)){const v=+raw.replace(',','.');return v>=lo&&v<=hi?v:null;}for(const d of raw.length>=3?[100,10]:[10]){const v=+raw/d;if(v>=lo&&v<=hi)return v;}return null;};
    const pcv=(raw,lo,hi)=>{const v=/[.,]/.test(raw)?+raw.replace(',','.'):+raw/10;return v>=lo&&v<=hi?v:null;};
    const rows=[['la','ra'],['tr'],['ll','rl']],seg={},segKg={},segFat={},segFatKg={};
    rows.forEach((ks,ri)=>{const a=kg[ri],b=pc[ri];
      if(a&&a.length===ks.length*2)ks.forEach((k,j)=>{segKg[k]=kgv(a[j],R[k]);segFatKg[k]=kgv(a[j+ks.length],RF[k]);});
      if(b&&b.length===ks.length*2)ks.forEach((k,j)=>{seg[k]=pcv(b[j],40,250);segFat[k]=pcv(b[j+ks.length],1,600);});});
    [['seg',seg],['segKg',segKg],['segFat',segFat],['segFatKg',segFatKg]].forEach(([g,v])=>{if(SEGS.every(([k])=>v[k]!=null))o[g]=v;});}
  return o;
}
function analyseScan(raw,p){
  const s=normalizeScan(raw), sex=s.sex||p.sex||'male', ht=s.height||p.height, h=ht/100;
  const [lo,hi]=PBF_RANGE[sex], low=PBF_LOW[sex];
  const stdWeight=(sex==='male'?22:21)*h*h;
  const smmStd=stdWeight*(sex==='male'?.85*.57:.77*.56);
  const smmPct=Math.round(s.smm/smmStd*100), pbf=s.pbf, ffm=s.ffm, ffmi=ffm/(h*h), fmi=s.bfm/(h*h);
  const F=[]; let type, label, summary, rec, hiitCap=3, adjMin=-1, adjMax=1, override={}, lowImpact=false, focus=null;
  if(pbf<low){
    type='underfat';label='Under-fat: refuel and rebuild';rec='muscle';hiitCap=1;adjMin=0.10;override={fat:'muscle',recomp:'muscle',fit:'muscle'};
    summary=`Body fat is ${pbf}%, below the healthy range of ${lo} to ${hi}% for ${sex==='male'?'men':'women'}. Graft will not plan any calorie deficit. You eat above maintenance, lift to rebuild muscle, and HIIT drops to one short session a week.`;
    F.push({tone:'flag',title:'Body fat is below the healthy range',text:`Very low body fat can affect hormones, bone health, immunity and energy${sex==='female'?', and can stop periods':''}. Please go through this scan with your doctor, dietitian or biokineticist.`});
  }else if(pbf<lo){
    type='lean';label='Lean: build, do not cut';rec='recomp';hiitCap=2;adjMin=0;override={fat:'recomp'};
    summary=`Body fat is ${pbf}%, just under the ${lo} to ${hi}% range. There is no fat to lose safely, so Graft keeps you at maintenance or above and puts the effort into muscle.`;
  }else if(pbf>hi){
    if(smmPct<90){type='hidden';label='Build muscle while you lose fat';rec='recomp';hiitCap=2;adjMin=-0.15;adjMax=0;override={muscle:'recomp'};
      summary=`Body fat is ${pbf}% (above ${hi}%) and muscle is ${smmPct}% of the standard for your height. Losing weight fast would cost muscle you need, so the plan is a small deficit, plenty of protein and strength-led circuits.`;}
    else{type='overfat';label='Lean down';rec='fat';hiitCap=3;adjMax=0;override={muscle:'recomp'};
      summary=`Body fat is ${pbf}%, above the ${lo} to ${hi}% range, while muscle is healthy at ${smmPct}% of standard. That is the ideal setup for fat loss: a steady deficit, high-rep circuits and three HIIT sessions a week.`;}
    if((s.bmi||0)>=30||pbf>=hi+12){lowImpact=true;F.push({tone:'info',title:'Low-impact HIIT',text:'Jumping moves are swapped for low-impact versions to protect your joints. You still get the same heart-rate work.'});}
  }else if(smmPct<90){
    type='undermuscled';label='Build muscle';rec='muscle';hiitCap=2;adjMin=pbf>(lo+hi)/2?0:0.05;override={fat:'recomp'};
    summary=`Body fat is in range at ${pbf}%, but muscle is ${smmPct}% of the standard for your height. More muscle is the biggest win here, so lifting comes first and HIIT is kept to two sessions.`;
  }else if(smmPct>=110&&pbf<=(lo+hi)/2){
    type='athletic';label='Athletic: perform and maintain';rec='fit';hiitCap=4;
    summary=`Muscle is high at ${smmPct}% of standard and body fat is ${pbf}%. You can handle more conditioning, so up to four HIIT sessions a week.`;
  }else{
    type='balanced';label='Balanced: shape and condition';rec='recomp';hiitCap=3;
    summary=`Body fat (${pbf}%) and muscle (${smmPct}% of standard) are both in the healthy range. The plan tones and conditions: circuits, intervals and steady progress.`;
  }
  if(s.vfl!=null&&s.vfl>=10){F.push({tone:'warn',title:`Visceral fat level ${s.vfl}`,text:'Ten or more is above the healthy range. This is the fat around the organs, and it responds well to regular HIIT, daily walking and a calorie deficit.'});
    if(type==='balanced'||type==='athletic'){rec='fat';adjMax=0;}}
  const whrLim=sex==='male'?0.9:0.85;
  if(s.whr!=null&&s.whr>whrLim) F.push({tone:'warn',title:`Waist-hip ratio ${s.whr}`,text:`Above ${whrLim}, which means more fat is stored around the middle. Total fat loss is what shrinks it: spot exercises like side bends do not.`});
  if(s.seg){const g=s.seg, arms=((g.la||0)+(g.ra||0))/2, legs=((g.ll||0)+(g.rl||0))/2;
    if(g.ll!=null&&g.la!=null){
      if(legs+10<arms||legs<90){focus='legs';F.push({tone:'info',title:'Legs lag behind the upper body',text:`Legs are at ${Math.round(legs)}% against ${Math.round(arms)}% for the arms. Every session gets an extra lower-body move.`});}
      else if(arms+10<legs||arms<90){focus='upper';F.push({tone:'info',title:'Upper body lags behind the legs',text:`Arms are at ${Math.round(arms)}% against ${Math.round(legs)}% for the legs. Every session gets an extra upper-body move.`});}
      else F.push({tone:'good',title:'Even muscle spread',text:`Arms ${Math.round(arms)}%, trunk ${Math.round(g.tr||0)}%, legs ${Math.round(legs)}%. No area needs extra work.`});
      [['la','ra','arm'],['ll','rl','leg']].forEach(([a,b,n])=>{if(g[a]!=null&&g[b]!=null&&Math.abs(g[a]-g[b])>=6){const weak=g[a]<g[b]?'left':'right';F.push({tone:'info',title:`Your ${weak} ${n} is weaker`,text:`${Math.abs(Math.round(g[a]-g[b]))} points behind the other side. On one-sided moves start with the ${weak} side and match the reps on the stronger side.`});}});
    }}
  if(type!=='underfat'&&type!=='lean'&&smmPct>=100) F.push({tone:'good',title:'Muscle is a strength',text:`Skeletal muscle is ${s.smm} kg, ${smmPct}% of the standard for your height.`});
  return {type,label,summary,recommendedGoal:rec,hiitCap,adjMin,adjMax,override,lowImpact,focus,findings:F,
    metrics:{bmi:s.bmi,ffm,bfm:s.bfm,pbf,smm:s.smm,smmPct,smmStd:Math.round(smmStd*10)/10,stdWeight:Math.round(stdWeight*10)/10,ffmi:Math.round(ffmi*10)/10,fmi:Math.round(fmi*10)/10,pbfRange:[lo,hi],bmr:s.bmr}};
}
// What changed between two scans, and how much to move calories by.
function compareScans(prev,cur,goal){
  const a=normalizeScan(prev), b=normalizeScan(cur);
  const days=Math.max(7,(new Date(b.date+'T12:00')-new Date(a.date+'T12:00'))/864e5), weeks=days/7;
  const r1=v=>Math.round(v*10)/10;
  const dW=r1(b.weight-a.weight), dSMM=r1(b.smm-a.smm), dBFM=r1((b.bfm||0)-(a.bfm||0)), dPBF=r1((b.pbf||0)-(a.pbf||0));
  const rate=Math.round(dW/a.weight/weeks*1000)/10;   // % of body weight a week
  const items=[]; let nudge=0, verdict;
  const muscleLoss=dSMM<=-0.5, tooFast=rate<-1;
  if(muscleLoss) items.push({tone:'flag',text:`Muscle went down ${Math.abs(dSMM)} kg. Calories and protein go up so the next block rebuilds it.`});
  if(tooFast) items.push({tone:'flag',text:`Weight dropped ${Math.abs(rate)}% a week, faster than the 1% limit. That speed usually costs muscle.`});
  if(muscleLoss||tooFast){nudge=muscleLoss&&tooFast?250:150;verdict='Too fast. Ease off.';}
  else if(dSMM>=0&&dBFM<0){verdict='Recomposition is working.';items.push({tone:'good',text:`You lost ${Math.abs(dBFM)} kg of fat${dSMM>0?' and gained '+dSMM+' kg of muscle':' and kept all your muscle'}. Keep going exactly as you are.`});}
  else if(goal==='fat'&&weeks>=4&&dBFM>-0.3*weeks/4){nudge=-150;verdict='Fat loss has stalled.';items.push({tone:'warn',text:`Fat changed by ${dBFM} kg in ${Math.round(weeks)} weeks. Calories drop by 150 a day.`});}
  else if(goal==='muscle'&&weeks>=6&&dSMM<0.25*weeks/4){nudge=150;verdict='Muscle gain is slow.';items.push({tone:'warn',text:`Muscle changed by ${dSMM} kg in ${Math.round(weeks)} weeks. Calories go up by 150 a day.`});}
  else verdict='Steady.';
  return {weeks:Math.round(weeks*10)/10,dW,dSMM,dBFM,dPBF,rate,nudge,verdict,items};
}
const RESCAN_WEEKS = 8;

// The profile the planner actually uses: the scan can change goal, focus, HIIT dose and impact.
function resolve(p){
  const q=Object.assign({style:'classic',impact:'normal',focus:'balanced'},p);
  q.hiitCap=q.level==='exp'?4:3; q.scanType=null; q.goalWas=null;
  if(p.scan){const a=analyseScan(p.scan,p);q.scanType=a.type;
    if(a.override[q.goal]){q.goalWas=q.goal;q.goal=a.override[q.goal];}
    if(q.focus==='balanced'&&a.focus) q.focus=a.focus;
    q.hiitCap=Math.min(q.hiitCap,a.hiitCap);
    if(a.lowImpact) q.impact='low';}
  return q;
}
function programDay(d,q,taken0){
  const taken=[], items=[], blocks=[];
  d.items.forEach(([id,sets,lo,hi,rest])=>{
    let x=EXM[id], from=null;
    const ok=y=>hasEquip(y,q.equip)&&!(y.avoid||[]).some(a=>q.avoid.includes(a))&&!(q.impact==='low'&&y.jump);
    if(!ok(x)||taken.includes(id)){
      const c=EX.filter(y=>inSlot(y,x.s)&&ok(y)&&!taken.includes(y.id)&&(y.unit==='min')===(x.unit==='min')&&(y.unit==='s')===(x.unit==='s')).sort((a,b)=>b.t-a.t);
      if(!c.length) return;
      from=id; x=c[0];
    }
    taken.push(x.id);
    const steady=x.unit==='min', type=steady?'steady':'sets';
    let b=blocks[blocks.length-1];
    if(!b||b.type!==type){b={id:'P'+blocks.length,type,label:steady?(items.length?'Cardio finisher':'Easy cardio'):'Straight sets',note:steady?'Keep it conversational.':''};blocks.push(b);}
    const it={id:x.id,block:b.id,sets,lo,hi,rest};
    if(from) it.swappedFrom=from;
    items.push(it);
  });
  return {name:d.name,focus:d.focus,kind:d.optional?'easy':'strength',optional:!!d.optional,blocks,items};
}
function programPlan(q){
  const P=PROGRAMS[q.program], defs=P.days.filter(d=>!d.optional||q.days>=6);
  const days=defs.map(d=>programDay(d,q)).filter(d=>d.items.length);
  return {days,weekdays:P.weekdays.slice(0,days.length),style:'program',program:q.program,goal:q.goal,focus:q.focus};
}
function buildPlan(p){
  const q=resolve(p), used={};
  if(q.program&&PROGRAMS[q.program]) return programPlan(q);
  if(q.style==='classic') return {days:SPLIT[q.days].map(k=>classicDay(k,q,used)),weekdays:WEEKDAYS[q.days],style:'classic',goal:q.goal,focus:q.focus};
  const nH=q.style==='hybrid'?Math.max(1,Math.min(Math.floor(q.days/2),q.hiitCap)):Math.min(q.days,q.hiitCap);
  const growth=['underfat','lean','undermuscled','hidden'].includes(q.scanType)||q.goal==='muscle'||q.goal==='strength';
  const nOther=q.days-nH, otherIsStrength=q.style==='hybrid'||growth;
  const sKeys=nOther>=2?SPLIT[Math.min(3,nOther)]:['fullA'];
  const H=hiitSlots(q.days,nH); let hi=0, si=0;
  const days=[];
  for(let i=0;i<q.days;i++){
    if(H.has(i)) days.push(hiitDay(THEME_ORDER[hi++%THEME_ORDER.length],q,used));
    else if(otherIsStrength) days.push(classicDay(sKeys[si++%sKeys.length],q,used,'Strength · '));
    else days.push(easyDay(q,used));
  }
  return {days,weekdays:WEEKDAYS[q.days],style:q.style,goal:q.goal,focus:q.focus};
}
function swapOptions(day,i,p){const q=resolve(p),it=day.items[i],cur=it.id,ids=day.items.map(x=>x.id);
  let c=candidates(EXM[cur].s,q).filter(x=>x.id===cur||!ids.includes(x.id));
  if(!c.some(x=>x.id===cur)) c.unshift(EXM[cur]);
  if(it.block==='B'||it.block==='C') c=c.filter(x=>x.id===cur||(quick(x)&&x.unit!=='min'));
  return c;}
// Swapping keeps the slot's prescription when the block is timed or a circuit.
function prescribeFor(it,x,p){if(it.block==='A'||it.block==='B'||it.block==='C'||/^P/.test(it.block))return {sets:it.sets,lo:it.lo,hi:it.hi,rest:it.rest};return prescribe(x,resolve(p));}

// ---------- Nutrition ----------
function targets(p,weight){
  const w=weight||p.weight, q=resolve(p), a=p.scan?analyseScan(p.scan,p):null, s=p.scan?normalizeScan(p.scan):null;
  const mifflin=10*w+6.25*p.height-5*p.age+(p.sex==='male'?5:-161);   // Mifflin-St Jeor
  const bmr=s&&s.bmr?s.bmr:mifflin;                                      // a scan's measured BMR beats the formula
  const tdee=bmr*(1.3+0.05*p.days);
  const floor=p.sex==='male'?1500:1200;
  let adj={fat:-0.2,muscle:0.1,strength:0.05,fit:0,recomp:-0.05}[q.goal];
  if(a) adj=Math.min(a.adjMax,Math.max(a.adjMin,adj));
  let nudge=adj<=0?(p.kcalNudge||0):Math.min(0,p.kcalNudge||0);
  if(a&&a.adjMin>=0) nudge=Math.max(0,nudge);                            // never nudge an under-fat or lean person into a deficit
  if(p.age<18){adj=0;nudge=0;}                                           // no deficit or surplus for under-18s
  let kcal=tdee*(1+adj)+nudge;
  if(kcal<tdee) kcal=Math.max(kcal,tdee-w*0.01*7700/7);                  // never faster than 1% of body weight a week
  kcal=Math.max(kcal,floor);
  kcal=Math.round(kcal/10)*10;
  let protein;
  if(s&&s.ffm){protein=s.ffm*{fat:2.5,recomp:2.5,muscle:2.3,strength:2.1,fit:2}[q.goal];protein=Math.round(Math.min(w*2.4,Math.max(w*1.4,protein)));}
  else protein=Math.round(w*{fat:2,muscle:1.8,strength:1.6,fit:1.6,recomp:2}[q.goal]);
  const lowFat=a&&(a.type==='underfat'||a.type==='lean')&&p.sex==='female';
  const fat=Math.round(lowFat?Math.max(w*1,kcal*0.25/9):Math.max(w*0.8,kcal*0.2/9));
  const carbs=Math.max(0,Math.round((kcal-protein*4-fat*9)/4));
  return {kcal,protein,fat,carbs,tdee:Math.round(tdee),bmr:Math.round(bmr),bmrFrom:s&&s.bmr?'scan':'formula',adj,nudge,goal:q.goal,floor,water:Math.round(w*35/100)/10};
}
// per 100 g: kcal, protein, carbs, fat
const FOOD = {
 oats:['rolled oats',389,17,66,7], soy:['soy milk',45,3.3,3,1.8], milk:['low-fat milk',50,3.4,5,1.5], banana:['banana',89,1.1,23,.3],
 pb:['peanut butter',590,25,20,50], egg:['eggs',143,13,1,10,50,'egg'], bread:['wholewheat bread',250,12,43,3.5,35,'slice'], avo:['avocado',160,2,9,15],
 yog:['low-fat Greek yoghurt',73,10,4,2], berries:['berries',50,.7,12,.3], honey:['honey',304,0,82,0], whey:['whey protein',380,78,8,5],
 pea:['pea protein',370,75,6,6], tofu:['firm tofu',144,17,3,9], spinach:['spinach',23,2.9,3.6,.4], oil:['olive oil',884,0,0,100],
 chicken:['cooked chicken breast',165,31,0,3.6], rice:['cooked rice',130,2.7,28,.3], broc:['broccoli',34,2.8,7,.4], mince:['cooked lean beef mince',215,26,0,12],
 swp:['cooked sweet potato',90,2,21,.1], veg:['mixed vegetables',60,3,11,.5], salmon:['cooked salmon',206,22,0,13], potato:['boiled potato',87,1.9,20,.1],
 tuna:['tinned tuna in water',116,26,0,1], pasta:['cooked pasta',158,6,31,1], tom:['tomato sauce',40,1.5,8,.5], lentil:['cooked lentils',116,9,20,.4],
 chick:['cooked chickpeas',164,9,27,2.6], beans:['cooked black beans',132,9,24,.5], wrap:['tortilla wrap',310,8,52,8], quinoa:['cooked quinoa',120,4.4,21,1.9],
 cottage:['cottage cheese',98,11,3.4,4.3], biltong:['lean biltong',250,50,2,5], apple:['apple',52,.3,14,.2], almond:['almonds',579,21,22,50], hummus:['hummus',166,8,14,10],
 hake:['grilled hake',105,22,0,1.5], ostrich:['ostrich fillet',125,26,0,2], pap:['stiff maize pap',110,2.5,24,.4], butternut:['butternut',45,1,12,.1]
};
// d: who can eat it ('any' has meat or fish, 'veg' vegetarian, 'vegan')
const MEALS = {
 breakfast:[
  {n:'Oats with banana and peanut butter',d:'vegan',i:{oats:60,soy:200,banana:100,pb:15}},
  {n:'Eggs and avocado on toast',d:'veg',i:{egg:150,bread:70,avo:50}},
  {n:'Greek yoghurt bowl',d:'veg',i:{yog:250,berries:100,oats:30,honey:10}},
  {n:'Tofu scramble on toast',d:'vegan',i:{tofu:150,bread:70,spinach:50,oil:5}},
  {n:'Protein smoothie',d:'veg',i:{whey:30,milk:300,banana:100,oats:30}}],
 main:[
  {n:'Chicken, rice and broccoli',d:'any',i:{chicken:150,rice:200,broc:150,oil:5}},
  {n:'Lentil and chickpea curry with rice',d:'vegan',i:{lentil:180,chick:100,rice:180,tom:100,oil:5}},
  {n:'Beef mince with sweet potato',d:'any',i:{mince:130,swp:250,veg:150}},
  {n:'Egg fried rice with vegetables',d:'veg',i:{egg:150,rice:220,veg:150,oil:5}},
  {n:'Salmon, potatoes and spinach',d:'any',i:{salmon:140,potato:250,spinach:80,oil:5}},
  {n:'Tofu stir-fry with rice',d:'vegan',i:{tofu:180,rice:200,veg:200,oil:5}},
  {n:'Tuna pasta',d:'any',i:{tuna:120,pasta:200,tom:120,oil:5}},
  {n:'Black bean burrito bowl',d:'vegan',i:{beans:180,rice:180,avo:50,veg:100}},
  {n:'Grilled hake, sweet potato and vegetables',d:'any',i:{hake:180,swp:200,veg:150,oil:5}},
  {n:'Chicken and avocado wrap',d:'any',i:{chicken:120,wrap:70,avo:40,veg:80}},
  {n:'Ostrich, pap and butternut',d:'any',i:{ostrich:150,pap:250,butternut:200,veg:80}},
  {n:'Cottage cheese jacket potato',d:'veg',i:{potato:300,cottage:200,veg:100}},
  {n:'Quinoa and chickpea salad',d:'vegan',i:{quinoa:200,chick:150,spinach:60,oil:10}}],
 snack:[
  {n:'Biltong and an apple',d:'any',i:{biltong:40,apple:150}},
  {n:'Yoghurt and berries',d:'veg',i:{yog:200,berries:100}},
  {n:'Almonds and a banana',d:'vegan',i:{almond:30,banana:120}},
  {n:'Hummus, vegetables and toast',d:'vegan',i:{hummus:60,bread:35,veg:100}},
  {n:'Pea protein shake and an apple',d:'vegan',i:{pea:30,soy:250,apple:150}},
  {n:'Cottage cheese on toast',d:'veg',i:{cottage:150,bread:35}}]
};
function macros(i){let k=0,p=0,c=0,f=0;for(const key in i){const F=FOOD[key],g=i[key]/100;k+=F[1]*g;p+=F[2]*g;c+=F[3]*g;f+=F[4]*g;}return {k:Math.round(k),p:Math.round(p),c:Math.round(c),f:Math.round(f)};}
function eligible(list,diet){return list.filter(m=>diet==='any'||m.d==='vegan'||(diet==='veg'&&m.d==='veg'));}
function scaleMeal(m,kcalTarget){
  const f=Math.min(1.8,Math.max(0.6,kcalTarget/macros(m.i).k)), i={};
  for(const key in m.i) i[key]=Math.max(5,Math.round(m.i[key]*f/5)*5);
  return {n:m.n,i,m:macros(i)};
}
function mealDay(p,t,d){
  const B=eligible(MEALS.breakfast,p.diet),M=eligible(MEALS.main,p.diet),Sn=eligible(MEALS.snack,p.diet);
  return [
   ['Breakfast',scaleMeal(B[d%B.length],t.kcal*.25)],
   ['Lunch',scaleMeal(M[(2*d)%M.length],t.kcal*.3)],
   ['Dinner',scaleMeal(M[(2*d+1)%M.length],t.kcal*.3)],
   ['Snack',scaleMeal(Sn[d%Sn.length],t.kcal*.15)]];
}
function e1rm(w,r){return w*(1+r/30);}

// ---------- Recovery ----------
const MUSCLES = {chest:'Chest',delts:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',abs:'Abs',obliques:'Obliques',traps:'Traps',lats:'Lats',lowback:'Lower back',glutes:'Glutes',quads:'Quads',hams:'Hamstrings',calves:'Calves'};
const SLOT_MUSCLES = {
 squat:{quads:1,glutes:.6,hams:.2,abs:.2}, hinge:{hams:1,glutes:.8,lowback:.5}, lunge:{quads:.8,glutes:.8,hams:.3},
 hpush:{chest:1,triceps:.5,delts:.4}, vpush:{delts:1,triceps:.6,traps:.3}, hpull:{lats:.8,traps:.6,biceps:.5,delts:.3},
 vpull:{lats:1,biceps:.6,forearms:.3}, core:{abs:1,obliques:.6}, glutes:{glutes:1,hams:.3}, calves:{calves:1},
 biceps:{biceps:1,forearms:.4}, triceps:{triceps:1}, delts:{delts:1,traps:.3},
 full:{quads:.6,glutes:.6,delts:.5,hams:.3,abs:.3,triceps:.2}, cond:{quads:.3,abs:.3,delts:.2,calves:.2},
 cardio:{quads:.4,hams:.2,calves:.3,glutes:.2}, easy:{quads:.1,calves:.1}
};
const BIG = ['chest','lats','glutes','quads','hams','lowback'];
// Recovery 0 to 100 per muscle from the last few days of logs. Big muscles take about 72 h, small ones 48 h.
function recovery(logs,now){
  const load={};Object.keys(MUSCLES).forEach(m=>load[m]=0);
  (logs||[]).forEach(l=>{const ts=l.ts||new Date(l.date+'T12:00').getTime(),hrs=(now-ts)/36e5;if(hrs<0||hrs>96)return;
    l.ex.forEach(e=>{const x=EXM[e.id];if(!x)return;const vol=e.sets.length*(e.timed?0.6:1),mm=SLOT_MUSCLES[x.s]||{};
      for(const m in mm){const rt=BIG.includes(m)?72:48;load[m]+=mm[m]*vol*Math.max(0,1-hrs/rt);}});});
  const out={};for(const m in load) out[m]=Math.round(100*(1-Math.min(1,load[m]/6)));
  return out;
}
function dayMuscles(day){const w={};day.items.forEach(it=>{const x=EXM[it.id],mm=SLOT_MUSCLES[x.s]||{};for(const m in mm)w[m]=(w[m]||0)+mm[m]*it.sets;});return w;}
// How ready a day is: recovery of the muscles it hits, weighted by how hard it hits them.
function readiness(day,rec){const w=dayMuscles(day);let a=0,b=0;for(const m in w){a+=w[m]*rec[m];b+=w[m];}return b?Math.round(a/b):100;}

