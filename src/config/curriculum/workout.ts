export type WorkoutTrackId = 'male' | 'female' | 'mountain' | 'vo2max';
export type WorkoutViewMode =
  | 'auto'
  | 'male'
  | 'female'
  | 'mountain'
  | 'vo2max'
  | 'cramp-relief';

export interface ExerciseItem {
  id: string;
  name: string;
  sets: string;
  reps: string;
  restSeconds: number;
  targetMuscles: string;
  formCue: string;
}

export interface WorkoutRoutine {
  id: string;
  track: WorkoutTrackId;
  category:
    | 'Strength Training'
    | 'Hypertrophy'
    | 'Bodyweight Conditioning'
    | 'Mobility & Recovery'
    | 'Strength & Toning'
    | 'Low-Impact Sculpt'
    | 'Pelvic Floor & Core'
    | 'Mountain & Altitude'
    | 'VO2 Max & Vmax';
  title: string;
  subtitle: string;
  durationMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  focusTags: string[];
  warmupNote: string;
  exercises: ExerciseItem[];
}

export interface CrampReliefPose {
  id: string;
  order: number;
  name: string;
  sanskritName: string;
  durationSeconds: number;
  breathing: {
    inhaleSeconds: number;
    holdSeconds: number;
    exhaleSeconds: number;
    patternLabel: string;
    guidance: string;
  };
  instructions: string[];
  comfortTips: string[];
  benefits: string;
}

export interface TimerPreset {
  id: string;
  label: string;
  seconds: number;
  description: string;
}

export const TIMER_PRESETS: TimerPreset[] = [
  { id: 'rest-30', label: '30s', seconds: 30, description: 'Short conditioning rest' },
  { id: 'rest-45', label: '45s', seconds: 45, description: 'Accessory & core rest' },
  { id: 'rest-60', label: '60s', seconds: 60, description: 'Hypertrophy standard' },
  { id: 'rest-90', label: '90s', seconds: 90, description: 'Compound lift rest' },
  { id: 'rest-120', label: '2m', seconds: 120, description: 'Heavy strength recovery' },
];

export const MALE_WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'male-ppl-push',
    track: 'male',
    category: 'Strength Training',
    title: 'Push Day — Chest, Shoulders & Triceps',
    subtitle: 'Compound pressing paired with controlled hypertrophy isolation.',
    durationMinutes: 55,
    difficulty: 'Intermediate',
    focusTags: ['Push/Pull/Legs', 'Hypertrophy', 'Upper Body'],
    warmupNote: '5 min: band pull-aparts (2×15), scapular push-ups (2×12), and 2 light ramp-up bench sets.',
    exercises: [
      {
        id: 'mp-bench',
        name: 'Barbell Flat Bench Press',
        sets: '4 sets',
        reps: '6–8 reps',
        restSeconds: 120,
        targetMuscles: 'Pectorals, Anterior Deltoids, Triceps',
        formCue: 'Retract shoulder blades into the bench, plant heels, and lower to mid-chest with a 2-second eccentric.',
      },
      {
        id: 'mp-ohp',
        name: 'Seated Dumbbell Overhead Press',
        sets: '3 sets',
        reps: '8–10 reps',
        restSeconds: 90,
        targetMuscles: 'Deltoids, Upper Chest, Triceps',
        formCue: 'Keep ribs stacked over pelvis and press slightly forward of ears without arching the lower back.',
      },
      {
        id: 'mp-incline-fly',
        name: 'Incline Dumbbell Press & Fly Hybrid',
        sets: '3 sets',
        reps: '10–12 reps',
        restSeconds: 75,
        targetMuscles: 'Clavicular Pectorals',
        formCue: 'Set bench to 30°, feel a deep stretch at the bottom, and drive elbows inward rather than clanking weights.',
      },
      {
        id: 'mp-lat-raise',
        name: 'Cable or Dumbbell Lateral Raises',
        sets: '4 sets',
        reps: '12–15 reps',
        restSeconds: 60,
        targetMuscles: 'Lateral Deltoids',
        formCue: 'Lead with elbows slightly forward in the scapular plane and pause for 1 count at shoulder height.',
      },
      {
        id: 'mp-tricep-pushdown',
        name: 'Rope Tricep Pushdowns',
        sets: '3 sets',
        reps: '12–15 reps',
        restSeconds: 60,
        targetMuscles: 'Triceps Brachii',
        formCue: 'Pin upper arms to your sides and split the rope outward at full lockout.',
      },
    ],
  },
  {
    id: 'male-ppl-pull',
    track: 'male',
    category: 'Hypertrophy',
    title: 'Pull Day — Back Width, Thickness & Biceps',
    subtitle: 'Balanced vertical and horizontal pulling for posture and V-taper.',
    durationMinutes: 55,
    difficulty: 'Intermediate',
    focusTags: ['Push/Pull/Legs', 'Back & Biceps', 'Posture'],
    warmupNote: '5 min: dead hangs (2×25s), thoracic cat-cow rotations (8/side), and light lat pulldowns.',
    exercises: [
      {
        id: 'mpl-pullup',
        name: 'Weighted or Bodyweight Pull-Ups',
        sets: '4 sets',
        reps: '6–10 reps',
        restSeconds: 120,
        targetMuscles: 'Latissimus Dorsi, Teres Major, Biceps',
        formCue: 'Initiate by depressing shoulders down away from ears; drive chest toward the bar.',
      },
      {
        id: 'mpl-barbell-row',
        name: 'Pendlay or Bent-Over Barbell Row',
        sets: '4 sets',
        reps: '8–10 reps',
        restSeconds: 90,
        targetMuscles: 'Rhomboids, Mid-Traps, Lats, Rear Delts',
        formCue: 'Hinge at 45° with a braced spine; pull toward your lower sternum and control the descent.',
      },
      {
        id: 'mpl-cable-row',
        name: 'Single-Arm Seated Cable Row',
        sets: '3 sets',
        reps: '10–12 reps / side',
        restSeconds: 60,
        targetMuscles: 'Mid-Back, Lats',
        formCue: 'Allow gentle protraction at the start for a full lat stretch before sweeping elbow to hip.',
      },
      {
        id: 'mpl-face-pull',
        name: 'Rope Face Pulls with External Rotation',
        sets: '3 sets',
        reps: '15 reps',
        restSeconds: 45,
        targetMuscles: 'Rear Deltoids, Rotator Cuff, Lower Traps',
        formCue: 'Pull toward your forehead while rotating thumbs backward into a double-biceps finish.',
      },
      {
        id: 'mpl-incline-curl',
        name: 'Incline Dumbbell Curls',
        sets: '3 sets',
        reps: '10–12 reps',
        restSeconds: 60,
        targetMuscles: 'Biceps Long Head, Brachialis',
        formCue: 'Keep elbows anchored behind your torso so tension stays in the stretched biceps.',
      },
    ],
  },
  {
    id: 'male-ppl-legs',
    track: 'male',
    category: 'Strength Training',
    title: 'Leg Day — Quads, Posterior Chain & Calves',
    subtitle: 'Foundational squat and hinge mechanics for lower-body power.',
    durationMinutes: 60,
    difficulty: 'Intermediate',
    focusTags: ['Push/Pull/Legs', 'Strength', 'Lower Body'],
    warmupNote: '6 min: 90/90 hip switches, bodyweight goblet squat holds (2×20s), and glute bridges.',
    exercises: [
      {
        id: 'mlg-squat',
        name: 'Barbell Back Squat',
        sets: '4 sets',
        reps: '5–8 reps',
        restSeconds: 120,
        targetMuscles: 'Quadriceps, Glutes, Core',
        formCue: 'Brace 360° into your belt line, track knees over second toes, and hit parallel with upright chest.',
      },
      {
        id: 'mlg-rdl',
        name: 'Romanian Deadlift (RDL)',
        sets: '3 sets',
        reps: '8–10 reps',
        restSeconds: 90,
        targetMuscles: 'Hamstrings, Glutes, Erector Spinae',
        formCue: 'Keep bar grazing thighs, push hips straight back until hamstrings reach tension, then snap hips forward.',
      },
      {
        id: 'mlg-lunge',
        name: 'Dumbbell Walking Lunges',
        sets: '3 sets',
        reps: '10 reps / leg',
        restSeconds: 75,
        targetMuscles: 'Quads, Glutes, Adductors',
        formCue: 'Take a stride long enough for a vertical front shin and drive through the whole front foot.',
      },
      {
        id: 'mlg-leg-curl',
        name: 'Seated or Lying Leg Curls',
        sets: '3 sets',
        reps: '12–15 reps',
        restSeconds: 60,
        targetMuscles: 'Hamstrings',
        formCue: 'Keep hips pressed into the pad and lower on a slow 3-second count.',
      },
      {
        id: 'mlg-calf',
        name: 'Standing Calf Raises',
        sets: '4 sets',
        reps: '12–15 reps',
        restSeconds: 45,
        targetMuscles: 'Gastrocnemius, Soleus',
        formCue: 'Pause 2 seconds in the bottom stretch before rising high onto the big toe mound.',
      },
    ],
  },
  {
    id: 'male-conditioning',
    track: 'male',
    category: 'Bodyweight Conditioning',
    title: 'Metabolic Bodyweight Conditioning Circuit',
    subtitle: '4 rounds of high-output athletic intervals with zero equipment.',
    durationMinutes: 28,
    difficulty: 'Intermediate',
    focusTags: ['HIIT', 'Endurance', 'No Equipment'],
    warmupNote: '4 min: jumping jacks, world’s greatest stretch, and high-knee marches.',
    exercises: [
      {
        id: 'mc-burpees',
        name: 'Athletic Chest-to-Deck Burpees',
        sets: '4 rounds',
        reps: '40s work',
        restSeconds: 20,
        targetMuscles: 'Full Body, Cardiovascular Engine',
        formCue: 'Snap feet flat outside hands on the stand-up to protect your lower back.',
      },
      {
        id: 'mc-plyo-pushup',
        name: 'Tempo / Explosive Push-Ups',
        sets: '4 rounds',
        reps: '40s work',
        restSeconds: 20,
        targetMuscles: 'Chest, Shoulders, Core',
        formCue: 'Maintain a rigid plank line; scale to incline push-ups if form slows down.',
      },
      {
        id: 'mc-jump-squat',
        name: 'Pulse-to-Jump Squats',
        sets: '4 rounds',
        reps: '40s work',
        restSeconds: 20,
        targetMuscles: 'Quads, Glutes, Calves',
        formCue: 'Land softly through balls of feet straight into the next controlled descent.',
      },
      {
        id: 'mc-mountain',
        name: 'Cross-Body Mountain Climbers',
        sets: '4 rounds',
        reps: '40s work',
        restSeconds: 20,
        targetMuscles: 'Core, Hip Flexors, Shoulders',
        formCue: 'Keep shoulders stacked directly over wrists and avoid bouncing your hips.',
      },
      {
        id: 'mc-plank-tap',
        name: 'Anti-Rotation Plank Shoulder Taps',
        sets: '4 rounds',
        reps: '40s work',
        restSeconds: 60,
        targetMuscles: 'Transverse Abdominis, Obliques',
        formCue: 'Widen feet slightly and resist hip sway as you tap opposite shoulders.',
      },
    ],
  },
  {
    id: 'male-mobility',
    track: 'male',
    category: 'Mobility & Recovery',
    title: 'Mobility & Active Recovery Flow',
    subtitle: 'Restore joint range of motion, decompress the spine, and prime next-day lifts.',
    durationMinutes: 20,
    difficulty: 'Beginner',
    focusTags: ['Mobility', 'Recovery', 'Joint Health'],
    warmupNote: 'Move gently within pain-free ranges and pair every end-range hold with slow nasal exhales.',
    exercises: [
      {
        id: 'mm-wgs',
        name: "World's Greatest Stretch",
        sets: '2 sets',
        reps: '6 reps / side',
        restSeconds: 30,
        targetMuscles: 'Hip Flexors, Thoracic Spine, Hamstrings',
        formCue: 'Drop back knee if needed, reach elbow toward instep, then open chest toward the ceiling.',
      },
      {
        id: 'mm-9090',
        name: '90/90 Hip Internal & External Switches',
        sets: '3 sets',
        reps: '8 switches',
        restSeconds: 30,
        targetMuscles: 'Hip Capsule, Glute Medius',
        formCue: 'Keep torso tall as you pivot knees smoothly from side to side.',
      },
      {
        id: 'mm-open-book',
        name: 'Side-Lying Thoracic Open-Books',
        sets: '2 sets',
        reps: '8 reps / side',
        restSeconds: 30,
        targetMuscles: 'Thoracic Spine, Pectorals',
        formCue: 'Pin top knee onto a foam roller or pillow so rotation comes from your upper back.',
      },
      {
        id: 'mm-dead-hang',
        name: 'Passive Bar Dead Hang',
        sets: '3 sets',
        reps: '30–45s hold',
        restSeconds: 45,
        targetMuscles: 'Shoulders, Lats, Grip, Spine',
        formCue: 'Relax your ribcage downward and breathe deeply into your sides.',
      },
    ],
  },
];

export const FEMALE_WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'female-lower-sculpt',
    track: 'female',
    category: 'Strength & Toning',
    title: 'Lower Body Sculpt — Glutes, Hamstrings & Quads',
    subtitle: 'Targeted lower-body shaping with controlled tempo and unilateral balance.',
    durationMinutes: 45,
    difficulty: 'Intermediate',
    focusTags: ['Glutes', 'Lower Body', 'Toning'],
    warmupNote: '5 min: banded lateral walks (2×15), glute bridge pulses (2×15), and ankle mobility circles.',
    exercises: [
      {
        id: 'fls-hip-thrust',
        name: 'Barbell or Dumbbell Hip Thrust',
        sets: '4 sets',
        reps: '10–12 reps',
        restSeconds: 90,
        targetMuscles: 'Gluteus Maximus, Hamstrings',
        formCue: 'Tuck chin slightly, keep shins vertical at the top, and pause 2 seconds in full glute squeeze.',
      },
      {
        id: 'fls-bulgarian',
        name: 'Bulgarian Split Squat',
        sets: '3 sets',
        reps: '10 reps / leg',
        restSeconds: 75,
        targetMuscles: 'Glutes, Quads, Hip Stabilizers',
        formCue: 'Hinge slightly forward at the torso for extra glute emphasis and push evenly through the front heel.',
      },
      {
        id: 'fls-goblet',
        name: 'Heel-Elevated Goblet Squat',
        sets: '3 sets',
        reps: '12 reps',
        restSeconds: 75,
        targetMuscles: 'Quads, Adductors, Core',
        formCue: 'Lower for a slow 3-second count and keep elbows tucked inside knees at the bottom.',
      },
      {
        id: 'fls-single-rdl',
        name: 'Kickstand Single-Leg Romanian Deadlift',
        sets: '3 sets',
        reps: '10 reps / side',
        restSeconds: 60,
        targetMuscles: 'Hamstrings, Glutes, Core',
        formCue: 'Keep 80% of weight on the working leg and slide dumbbells straight along your shin.',
      },
      {
        id: 'fls-clamshell',
        name: 'Banded Side-Lying Clamshells',
        sets: '3 sets',
        reps: '15–20 reps / side',
        restSeconds: 45,
        targetMuscles: 'Gluteus Medius, Outer Hip',
        formCue: 'Keep hips stacked vertically without rolling backward as you open the top knee.',
      },
    ],
  },
  {
    id: 'female-upper-tone',
    track: 'female',
    category: 'Strength & Toning',
    title: 'Upper Body Tone — Posture, Shoulders & Arms',
    subtitle: 'Balanced upper-body strength for sculpted arms and strong upper-back posture.',
    durationMinutes: 40,
    difficulty: 'Beginner',
    focusTags: ['Upper Body', 'Posture', 'Arms & Shoulders'],
    warmupNote: '4 min: arm circles, band pull-aparts (2×15), and cat-cow thoracic sweeps.',
    exercises: [
      {
        id: 'fut-arnold',
        name: 'Dumbbell Arnold Press',
        sets: '3 sets',
        reps: '10–12 reps',
        restSeconds: 60,
        targetMuscles: 'All Three Deltoid Heads, Triceps',
        formCue: 'Rotate palms smoothly from facing you at chest level to facing forward overhead.',
      },
      {
        id: 'fut-row',
        name: 'Chest-Supported Dumbbell Row',
        sets: '3 sets',
        reps: '12 reps',
        restSeconds: 60,
        targetMuscles: 'Upper Back, Rear Delts, Lats',
        formCue: 'Draw shoulder blades together without shrugging toward your ears.',
      },
      {
        id: 'fut-pushup',
        name: 'Incline or Knee-to-Toe Tempo Push-Ups',
        sets: '3 sets',
        reps: '8–12 reps',
        restSeconds: 60,
        targetMuscles: 'Chest, Anterior Shoulders, Core',
        formCue: 'Angle elbows at 45° rather than flaring straight out to the sides.',
      },
      {
        id: 'fut-tricep',
        name: 'Overhead Dumbbell Tricep Extension',
        sets: '3 sets',
        reps: '12–15 reps',
        restSeconds: 45,
        targetMuscles: 'Triceps Long Head',
        formCue: 'Keep elbows pointing forward and ribcage knitted down.',
      },
      {
        id: 'fut-hammer',
        name: 'Alternating Hammer Curls',
        sets: '3 sets',
        reps: '12 reps / arm',
        restSeconds: 45,
        targetMuscles: 'Biceps, Brachioradialis',
        formCue: 'Avoid swinging the torso; pause briefly at the top of each curl.',
      },
    ],
  },
  {
    id: 'female-low-impact',
    track: 'female',
    category: 'Low-Impact Sculpt',
    title: 'Low-Impact Pilates-Inspired Sculpt',
    subtitle: 'Joint-friendly, high-burn isometric & tempo flow with zero jumping.',
    durationMinutes: 30,
    difficulty: 'Beginner',
    focusTags: ['Low Impact', 'Pilates', 'Joint-Friendly'],
    warmupNote: '3 min: standing roll-downs, calf raises, and gentle torso spirals.',
    exercises: [
      {
        id: 'fli-curtsy',
        name: 'Curtsy Lunge to Side Knee Lift',
        sets: '3 sets',
        reps: '12 reps / side',
        restSeconds: 45,
        targetMuscles: 'Glutes, Inner Thighs, Balance',
        formCue: 'Keep front knee aligned over toes and move smoothly without bouncing.',
      },
      {
        id: 'fli-squat-calf',
        name: 'Sumo Squat to Calf Raise',
        sets: '3 sets',
        reps: '15 reps',
        restSeconds: 45,
        targetMuscles: 'Inner Thighs, Glutes, Calves',
        formCue: 'Stay low in the sumo squat while lifting heels one count at a time or together.',
      },
      {
        id: 'fli-kickback',
        name: 'Slow-Tempo Quadruped Glute Kickbacks',
        sets: '3 sets',
        reps: '15 reps / side',
        restSeconds: 30,
        targetMuscles: 'Glutes, Core',
        formCue: 'Keep lower back still; lift only as high as your glute contracts.',
      },
      {
        id: 'fli-oblique',
        name: 'Standing Slow-Motion Oblique Crunch',
        sets: '3 sets',
        reps: '14 reps / side',
        restSeconds: 30,
        targetMuscles: 'Obliques, Hip Stabilizers',
        formCue: 'Exhale forcefully as elbow meets knee to deepen core engagement.',
      },
    ],
  },
  {
    id: 'female-pelvic-core',
    track: 'female',
    category: 'Pelvic Floor & Core',
    title: 'Pelvic Floor & Deep Core Stability',
    subtitle: 'Breath-synchronized transverse abdominis and pelvic floor conditioning.',
    durationMinutes: 22,
    difficulty: 'Beginner',
    focusTags: ['Pelvic Floor', 'Deep Core', 'Breathwork'],
    warmupNote: 'Begin lying supine with knees bent and one hand on belly, one on lower ribs.',
    exercises: [
      {
        id: 'fpc-360-breath',
        name: '360° Diaphragmatic & Pelvic Floor Release',
        sets: '2 sets',
        reps: '8 slow breaths',
        restSeconds: 30,
        targetMuscles: 'Diaphragm, Pelvic Floor',
        formCue: 'Inhale into back ribs and soften the pelvic floor; exhale gently lifting from the base upward.',
      },
      {
        id: 'fpc-dead-bug',
        name: 'Slow-Exhale Dead Bug',
        sets: '3 sets',
        reps: '8 reps / side',
        restSeconds: 45,
        targetMuscles: 'Transverse Abdominis, Deep Stabilizers',
        formCue: 'Imprint lower back lightly against the mat as opposite arm and leg extend.',
      },
      {
        id: 'fpc-bridge-lift',
        name: 'Glute Bridge with Pelvic Floor Exhale',
        sets: '3 sets',
        reps: '12 reps',
        restSeconds: 45,
        targetMuscles: 'Glutes, Pelvic Floor, Hamstrings',
        formCue: 'Inhale at bottom, exhale and zip pelvic floor gently as you peel hips upward.',
      },
      {
        id: 'fpc-bird-dog',
        name: 'Quadruped Bird-Dog Hold',
        sets: '3 sets',
        reps: '8 reps / side (3s hold)',
        restSeconds: 30,
        targetMuscles: 'Multifidus, Core, Glutes',
        formCue: 'Imagine balancing a warm mug on your lower back; reach long rather than high.',
      },
      {
        id: 'fpc-side-plank',
        name: 'Modified Knee Side Plank',
        sets: '2 sets',
        reps: '30s / side',
        restSeconds: 30,
        targetMuscles: 'Obliques, Quadratus Lumborum, Glute Medius',
        formCue: 'Stack shoulder over elbow and lift bottom waist away from the floor.',
      },
    ],
  },
];

export const CRAMP_RELIEF_POSES: CrampReliefPose[] = [
  {
    id: 'pose-childs',
    order: 1,
    name: "Supported Child's Pose",
    sanskritName: 'Balasana',
    durationSeconds: 120,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 2,
      exhaleSeconds: 6,
      patternLabel: '4s Inhale · 2s Soft Pause · 6s Exhale',
      guidance: 'Breathe into the back of your lower ribs and let your belly soften toward your thighs.',
    },
    instructions: [
      'Kneel on a mat or soft blanket with big toes touching and knees comfortably wide.',
      'Rest your torso forward over a bolster or stacked pillows if desired.',
      'Let your forehead settle onto the mat or folded forearms and relax your jaw.',
    ],
    comfortTips: [
      'Place a warm pillow or folded blanket between your thighs and torso for gentle abdominal warmth.',
      'Widen your knees further if you feel any pressure on your lower belly.',
    ],
    benefits: 'Gently releases lower-back tension, quiets the nervous system, and eases pelvic tightness.',
  },
  {
    id: 'pose-cat-cow',
    order: 2,
    name: 'Slow Cat-Cow Flow',
    sanskritName: 'Marjaryasana–Bitilasana',
    durationSeconds: 90,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 0,
      exhaleSeconds: 5,
      patternLabel: '4s Inhale (Cow) · 5s Exhale (Cat)',
      guidance: 'Move at half-speed: inhale as your chest opens, exhale as your spine rounds smoothly.',
    },
    instructions: [
      'Come onto hands and knees with a folded blanket under your knees for extra cushion.',
      'On an inhale, soften your belly gently downward and lift your gaze slightly (Cow).',
      'On a slow exhale, press the mat away, tuck your tailbone, and round your mid-back (Cat).',
    ],
    comfortTips: [
      'Keep the arch small and soothing—avoid over-stretching the abdomen.',
      'Rest on forearms instead of wrists if your hands feel fatigued.',
    ],
    benefits: 'Encourages warm blood flow through the pelvis and massages cramped lumbar muscles.',
  },
  {
    id: 'pose-reclined-bound-angle',
    order: 3,
    name: 'Reclined Bound Angle Pose',
    sanskritName: 'Supta Baddha Konasana',
    durationSeconds: 150,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 2,
      exhaleSeconds: 6,
      patternLabel: '4s Inhale · 2s Pause · 6s Exhale',
      guidance: 'Rest one hand over your heart and one over your lower belly; feel the warmth under your palm.',
    },
    instructions: [
      'Lie back on your mat—or recline over a lengthwise bolster/pillow for a restorative chest opener.',
      'Bring the soles of your feet together and let your knees open gently out to the sides.',
      'Prop rolled blankets or pillows beneath each outer thigh so your hips feel completely supported.',
    ],
    comfortTips: [
      'Never let knees hang without support; cushions allow your inner thighs and pelvic floor to truly let go.',
      'A warm heating pad across the lower belly pairs wonderfully with this pose.',
    ],
    benefits: 'Opens cramped hip flexors and pelvic fascia without muscular effort.',
  },
  {
    id: 'pose-seated-forward-fold',
    order: 4,
    name: 'Cushioned Seated Forward Fold',
    sanskritName: 'Paschimottanasana',
    durationSeconds: 120,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 0,
      exhaleSeconds: 6,
      patternLabel: '4s Lengthen · 6s Soft Fold',
      guidance: 'Lengthen softly on each inhale and melt forward only a millimeter more on each exhale.',
    },
    instructions: [
      'Sit on the edge of a folded blanket with legs extended in front and knees softly bent.',
      'Rest a pillow across your thighs and hinge slowly from the hips, draping your torso forward.',
      'Let your hands rest comfortably beside your shins or on the pillow—no pulling.',
    ],
    comfortTips: [
      'Keep knees generously bent if your hamstrings or lower back feel tight today.',
      'Keep the movement soothing rather than striving to touch your toes.',
    ],
    benefits: 'Calms uterine contractions through gentle compression and relieves lower-back ache.',
  },
  {
    id: 'pose-supine-twist',
    order: 5,
    name: 'Gentle Supine Spinal Twist',
    sanskritName: 'Supta Matsyendrasana',
    durationSeconds: 120,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 1,
      exhaleSeconds: 6,
      patternLabel: '4s Inhale · 1s Pause · 6s Release',
      guidance: 'Spend 60 seconds on the right side, then switch smoothly to the left side for 60 seconds.',
    },
    instructions: [
      'Lie on your back with knees bent and feet flat on the floor.',
      'Shift hips slightly right and let both knees drift softly to the left, resting on a pillow.',
      'Open arms into a relaxed T-shape and repeat gently on the opposite side halfway through.',
    ],
    comfortTips: [
      'Place a pillow between your knees to keep your sacroiliac joint neutral and cozy.',
      'Only turn your head to the side if your neck feels completely relaxed.',
    ],
    benefits: 'Releases deep lower-back and hip tension while aiding digestion and bloating relief.',
  },
  {
    id: 'pose-legs-up-wall',
    order: 6,
    name: 'Legs Up the Wall',
    sanskritName: 'Viparita Karani',
    durationSeconds: 180,
    breathing: {
      inhaleSeconds: 4,
      holdSeconds: 2,
      exhaleSeconds: 7,
      patternLabel: '4s Inhale · 2s Rest · 7s Long Exhale',
      guidance: 'Close your eyes, let your shoulders melt into the floor, and enjoy slow restorative exhales.',
    },
    instructions: [
      'Sit sideways near a wall, then gently swing your legs up the wall as you lie back.',
      'Scoot hips a few inches away from the baseboard so your hamstrings stay relaxed.',
      'Place a thin folded blanket under your lower back or head and rest arms comfortably at your sides.',
    ],
    comfortTips: [
      'If lying flat feels tight on your hamstrings, bend your knees slightly or rest calves on a chair seat.',
      'Dim the lights or drape a soft cloth over your eyes for deep nervous-system calm.',
    ],
    benefits: 'Reduces lower-body heaviness and water retention while soothing prostaglandin-driven cramps.',
  },
];

export const MOUNTAIN_WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'mountain-ascent-pack',
    track: 'mountain',
    category: 'Mountain & Altitude',
    title: 'Ascent Power, Step-Ups & Pack Stability',
    subtitle: 'Build sustained uphill leg drive, loaded trunk bracing, and steep-grade climbing stamina.',
    durationMinutes: 50,
    difficulty: 'Intermediate',
    focusTags: ['Mountain Climbing', 'Weighted Step-Ups', 'Pack Core'],
    warmupNote: '6 min: easy incline walk or stair climb, ankle dorsiflexion rocks (10/side), and glute bridges (2×12).',
    exercises: [
      {
        id: 'mtn-weighted-stepups',
        name: 'Weighted Step-Ups',
        sets: '4 sets',
        reps: '12–16 reps / leg',
        restSeconds: 75,
        targetMuscles: 'Quadriceps, Glutes, Hip Stabilizers, Calves',
        formCue: 'Use a 12–16 inch box with dumbbells or a loaded pack; drive solely through the top heel without pushing off the trailing toe.',
      },
      {
        id: 'mtn-pack-carries',
        name: 'Pack Core Carries (Ruck / Farmer & Pallof Anti-Rotation)',
        sets: '4 sets',
        reps: '40m carry + 10/side press',
        restSeconds: 60,
        targetMuscles: 'Obliques, Transverse Abdominis, Traps, Grip, Erectors',
        formCue: 'Walk tall with ribs stacked over pelvis, avoiding side-lean under asymmetric load; follow immediately with slow Pallof anti-rotation presses.',
      },
      {
        id: 'mtn-zone2-incline',
        name: 'Zone 2 Incline Endurance (Treadmill / Stair / Hill)',
        sets: '1 continuous block',
        reps: '30–45 min @ 10–15% grade',
        restSeconds: 120,
        targetMuscles: 'Aerobic Base, Slow-Twitch Quads, Glutes, Calves',
        formCue: 'Maintain nasal-conversational breathing inside your Zone 2 HR range (65–75% HRmax); shorten stride on steep grades to save knees.',
      },
    ],
  },
  {
    id: 'mountain-descent-armor',
    track: 'mountain',
    category: 'Mountain & Altitude',
    title: 'Eccentric Descent & Knee Armor',
    subtitle: 'Condition quads and patellar tendons to absorb thousands of downhill braking steps without soreness.',
    durationMinutes: 42,
    difficulty: 'Intermediate',
    focusTags: ['Downhill Control', 'Eccentric Strength', 'Knee Health'],
    warmupNote: '5 min: backwards treadmill walk, tibialis raises (2×15), and Spanish squat holds (2×20s).',
    exercises: [
      {
        id: 'mtn-eccentric-squats',
        name: 'Eccentric Downhill Squats',
        sets: '4 sets',
        reps: '8–10 reps (4s lower)',
        restSeconds: 90,
        targetMuscles: 'Quadriceps (VMO), Patellar Tendon, Glutes',
        formCue: 'Elevate heels on a slant board or plates, lower for a strict 4-second descent keeping knees tracking over toes, then drive smoothly up.',
      },
      {
        id: 'mtn-step-downs',
        name: 'Single-Leg Step-Downs',
        sets: '3 sets',
        reps: '10–12 reps / leg',
        restSeconds: 60,
        targetMuscles: 'VMO, Gluteus Medius, Ankle Stabilizers',
        formCue: 'Stand on a 6–8 inch step, keep hips level without dropping the free pelvis, lightly tap the lower heel to the floor on a 3-second count, and return.',
      },
      {
        id: 'mtn-pack-carries-suitcase',
        name: 'Single-Arm Suitcase Carry + Dead-Bug Bracing',
        sets: '3 sets',
        reps: '35m / side + 12 reps',
        restSeconds: 60,
        targetMuscles: 'Quadratus Lumborum, Obliques, Deep Core',
        formCue: 'Keep shoulders perfectly horizontal against the off-center weight to mimic shifting pack balance on uneven scree.',
      },
    ],
  },
  {
    id: 'mountain-altitude-engine',
    track: 'mountain',
    category: 'Mountain & Altitude',
    title: 'Altitude Conditioning & Sustained Vertical',
    subtitle: 'High-volume muscular endurance and aerobic efficiency for long summit pushes at elevation.',
    durationMinutes: 55,
    difficulty: 'Advanced',
    focusTags: ['Altitude Prep', 'Zone 2 Incline', 'Summit Endurance'],
    warmupNote: '6 min: brisk flat-to-incline ramp walk, calf stretches, and hip airplane openers (6/side).',
    exercises: [
      {
        id: 'mtn-alt-stepups',
        name: 'Weighted Step-Ups (Ruck Pace Cadence)',
        sets: '5 sets',
        reps: '20 reps alternating (light pack)',
        restSeconds: 60,
        targetMuscles: 'Quads, Glutes, Cardiorespiratory System',
        formCue: 'Keep a steady mountaineering rest-step rhythm—lock the rear knee briefly between high steps to conserve energy.',
      },
      {
        id: 'mtn-alt-zone2-climb',
        name: 'Zone 2 Incline Endurance (Loaded Uphill Climb)',
        sets: '2 blocks',
        reps: '20 min @ 12% grade',
        restSeconds: 180,
        targetMuscles: 'Mitochondrial Density, Aerobic Engine, Posterior Chain',
        formCue: 'Carry a 10–15% bodyweight pack if comfortable; keep heart rate strictly capped at the top of Zone 2 so lactate stays low.',
      },
      {
        id: 'mtn-alt-stepdowns',
        name: 'Controlled Single-Leg Step-Downs (Fatigued State)',
        sets: '3 sets',
        reps: '10 reps / leg',
        restSeconds: 60,
        targetMuscles: 'Quads, Hip Abductors, Knee Joint',
        formCue: 'Practice crisp alignment while tired—simulating late-day descent stability when focus tends to drift.',
      },
    ],
  },
];

export const VO2MAX_WORKOUT_ROUTINES: WorkoutRoutine[] = [
  {
    id: 'vo2max-norwegian-4x4',
    track: 'vo2max',
    category: 'VO2 Max & Vmax',
    title: 'Norwegian 4×4 Intervals (90–95% HRmax)',
    subtitle: 'Gold-standard cardiac stroke-volume protocol: 4 minutes high aerobic output with 3-minute active recovery.',
    durationMinutes: 40,
    difficulty: 'Advanced',
    focusTags: ['Norwegian 4x4', 'VO2 Max', '90–95% HRmax'],
    warmupNote: '10 min progressive Zone 1→2 warm-up with 3×15s relaxed strides so heart rate ramps smoothly into the first rep.',
    exercises: [
      {
        id: 'vo2-n4x4-main',
        name: 'Norwegian 4×4 Intervals',
        sets: '4 rounds',
        reps: '4 min @ 90–95% HRmax',
        restSeconds: 180,
        targetMuscles: 'Left Ventricle Stroke Volume, Oxidative Fibers, Aerobic Ceiling',
        formCue: 'Pace the first 60 seconds evenly so you reach 90–95% HRmax by minute 2 without blowing up; stay moving at an easy jog/spin during the 3-minute active recovery.',
      },
      {
        id: 'vo2-n4x4-recovery',
        name: 'Active Recovery Jog / Spin Between Reps',
        sets: '3–4 bouts',
        reps: '3 min @ 60–70% HRmax',
        restSeconds: 30,
        targetMuscles: 'Lactate Clearance, Parasympathetic Recovery',
        formCue: 'Do not stop dead—keep legs turning gently and take long nasal exhales to drop HR into Zone 1–2 before the next 4-minute push.',
      },
      {
        id: 'vo2-n4x4-cooldown',
        name: 'Zone 1 Flush & Calf/Hip Mobility Cooldown',
        sets: '1 block',
        reps: '8 min easy + 3 min stretch',
        restSeconds: 45,
        targetMuscles: 'Cardiovascular Recovery, Lower-Leg Elasticity',
        formCue: 'Ease pace down gradually until heart rate drops below 120 bpm before finishing.',
      },
    ],
  },
  {
    id: 'vo2max-30-30-vmax',
    track: 'vo2max',
    category: 'VO2 Max & Vmax',
    title: '30/30 Vmax Sprint Repeats (Billat Protocol)',
    subtitle: 'Accumulate maximal time at vVO2max and raise top-end Vmax velocity with micro-recovery intervals.',
    durationMinutes: 32,
    difficulty: 'Advanced',
    focusTags: ['Vmax', '30/30 Repeats', 'Neuromuscular Speed'],
    warmupNote: '10 min easy jog + dynamic A-skips, leg swings, and 4×20s progressive accelerations.',
    exercises: [
      {
        id: 'vo2-3030-sprints',
        name: '30/30 Vmax Sprint Repeats',
        sets: '10 rounds',
        reps: '30s near-maximal (95–105% Vmax)',
        restSeconds: 30,
        targetMuscles: 'Fast-Twitch Oxidative Fibers, Running Economy, Vmax',
        formCue: 'Run crisp and tall at ~95–105% of your Vmax pace (hard, fast, controlled form—not an all-out tie-up), then float into a 30s slow jog-rest.',
      },
      {
        id: 'vo2-3030-post-flush',
        name: 'Easy Aerobic Stride-Down',
        sets: '1 block',
        reps: '6–8 min easy jog',
        restSeconds: 30,
        targetMuscles: 'Aerobic Clearance, Tendon Resilience',
        formCue: 'Keep cadence light and relaxed while breathing rhythm normalizes.',
      },
    ],
  },
  {
    id: 'vo2max-lactate-threshold',
    track: 'vo2max',
    category: 'VO2 Max & Vmax',
    title: 'Lactate Threshold Tempo Sessions',
    subtitle: 'Push your sustainable steady-state ceiling upward so faster paces feel controlled without lactate accumulation.',
    durationMinutes: 45,
    difficulty: 'Intermediate',
    focusTags: ['Lactate Threshold', 'Zone 4', 'Tempo'],
    warmupNote: '10 min progressive aerobic jog + 2×30s pickups to prime oxygen kinetics.',
    exercises: [
      {
        id: 'vo2-lt-cruise',
        name: 'Cruise Threshold Blocks (Zone 4)',
        sets: '3 blocks',
        reps: '8 min @ 82–88% HRmax',
        restSeconds: 120,
        targetMuscles: 'Mitochondrial Lactate Shuttling, Sustained Speed',
        formCue: 'Aim for "comfortably hard"—you can speak 3–4 words at a time; hold steady BPM inside Zone 4 with 2 minutes of easy jogging between blocks.',
      },
      {
        id: 'vo2-lt-continuous',
        name: 'Optional Continuous Tempo Finish',
        sets: '1 block',
        reps: '15–20 min steady @ Zone 3–4 border',
        restSeconds: 60,
        targetMuscles: 'Cardiac Output, Pace Control',
        formCue: 'Avoid surging on early minutes; maintain uniform split pace and relaxed shoulders.',
      },
    ],
  },
  {
    id: 'vo2max-zone2-base',
    track: 'vo2max',
    category: 'VO2 Max & Vmax',
    title: 'Zone 2 Aerobic Base Sessions',
    subtitle: 'Build capillary density, fat oxidation, and recovery capacity to support high-intensity VO2 max gains.',
    durationMinutes: 50,
    difficulty: 'Beginner',
    focusTags: ['Zone 2', 'Aerobic Base', 'Capillarization'],
    warmupNote: '5 min gradual ramp from brisk walk to easy jog/cycle before locking into target BPM.',
    exercises: [
      {
        id: 'vo2-z2-steady',
        name: 'Continuous Zone 2 Aerobic Block',
        sets: '1–3 blocks',
        reps: '15–45 min @ 65–75% HRmax',
        restSeconds: 60,
        targetMuscles: 'Capillary Network, Mitochondrial Biogenesis, Slow-Twitch Fibers',
        formCue: 'Pass the talk test: you should be able to speak full sentences comfortably; slow down or walk inclines if HR drifts above Zone 2.',
      },
      {
        id: 'vo2-z2-strides',
        name: 'Post-Base Neuromuscular Strides',
        sets: '4 reps',
        reps: '15s smooth fast (non-fatiguing)',
        restSeconds: 45,
        targetMuscles: 'Running Economy, Elastic Recoil',
        formCue: 'Finish the easy session with 4 relaxed accelerations to keep leg turnover snappy without adding fatigue.',
      },
    ],
  },
];

export type HeartRateZoneId = 'zone2' | 'threshold' | 'vo2max';

export interface HeartRateZoneSpec {
  id: HeartRateZoneId;
  label: string;
  shortLabel: string;
  hrmaxRange: [number, number];
  hrrRange: [number, number];
  purpose: string;
  accentClass: string;
}

export const HR_ZONE_SPECS: HeartRateZoneSpec[] = [
  {
    id: 'zone2',
    label: 'Zone 2 Base / Incline',
    shortLabel: 'Zone 2 Base',
    hrmaxRange: [0.65, 0.75],
    hrrRange: [0.6, 0.7],
    purpose: 'Mitochondrial density, uphill endurance & recovery base',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'threshold',
    label: 'Lactate Threshold (Zone 4)',
    shortLabel: 'Threshold Z4',
    hrmaxRange: [0.82, 0.88],
    hrrRange: [0.8, 0.87],
    purpose: 'Sustainable tempo pace & lactate clearance ceiling',
    accentClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'vo2max',
    label: '90–95% VO2 Max Target',
    shortLabel: '90–95% VO2 max',
    hrmaxRange: [0.9, 0.95],
    hrrRange: [0.88, 0.95],
    purpose: 'Peak cardiac stroke volume & Vmax interval stimulus',
    accentClass: 'text-rose-600 dark:text-rose-400',
  },
];

export interface HrCalculatorTimerPreset {
  id: 'norwegian-4x4' | 'vmax-30-30' | 'zone2-block';
  buttonLabel: string;
  timerTitle: string;
  mode: 'interval' | 'rest';
  workSeconds: number;
  restSeconds: number;
  rounds: number;
  zoneId: HeartRateZoneId;
}

export const HR_CALCULATOR_PRESETS: HrCalculatorTimerPreset[] = [
  {
    id: 'norwegian-4x4',
    buttonLabel: 'Load Norwegian 4×4 (240s / 180s)',
    timerTitle: 'Norwegian 4×4 Interval',
    mode: 'interval',
    workSeconds: 240,
    restSeconds: 180,
    rounds: 4,
    zoneId: 'vo2max',
  },
  {
    id: 'vmax-30-30',
    buttonLabel: 'Load 30/30 Vmax (30s / 30s)',
    timerTitle: '30/30 Vmax Sprint Repeats',
    mode: 'interval',
    workSeconds: 30,
    restSeconds: 30,
    rounds: 10,
    zoneId: 'vo2max',
  },
  {
    id: 'zone2-block',
    buttonLabel: 'Load Zone 2 Block (15m)',
    timerTitle: 'Zone 2 Incline / Base Block',
    mode: 'rest',
    workSeconds: 900,
    restSeconds: 900,
    rounds: 1,
    zoneId: 'zone2',
  },
];

export function calculateHeartRateZoneBpm(
  hrMax: number,
  restingHr: number,
  useKarvonen: boolean,
  spec: HeartRateZoneSpec,
): { low: number; high: number } {
  const safeMax = Math.max(120, hrMax);
  const safeRest = Math.max(35, Math.min(safeMax - 30, restingHr));

  if (useKarvonen) {
    const reserve = safeMax - safeRest;
    return {
      low: Math.round(safeRest + reserve * spec.hrrRange[0]),
      high: Math.round(safeRest + reserve * spec.hrrRange[1]),
    };
  }

  return {
    low: Math.round(safeMax * spec.hrmaxRange[0]),
    high: Math.round(safeMax * spec.hrmaxRange[1]),
  };
}
