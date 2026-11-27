export type PaintingTrackId = 'pencil' | 'brush';
export type PaintingMedium = 'pencil' | 'watercolor' | 'acrylic-oil';
export type GuideOverlayId =
  | 'none'
  | 'hatching-grid'
  | 'value-bar'
  | 'comma-arcs'
  | 'sphere-light';

export type CanvasToolId =
  | 'pencil-hb'
  | 'pencil-2b'
  | 'pencil-6b'
  | 'brush-flat'
  | 'brush-round'
  | 'brush-dry';

export interface PaintingDrill {
  id: string;
  track: PaintingTrackId;
  trackLabel: string;
  drillNumber: number;
  title: string;
  mediums: PaintingMedium[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  recommendedTools: string[];
  summary: string;
  steps: string[];
  commonMistakes: string[];
  completionCriteria: string;
  recommendedCanvasTool: CanvasToolId;
  recommendedGuide: GuideOverlayId;
}

export interface WarmUpPrompt {
  id: string;
  title: string;
  prompt: string;
  focus: string;
  recommendedTool: string;
}

export const paintingDrills: PaintingDrill[] = [
  // Track 1 — Pencil Sketching
  {
    id: 'pencil-grip-lines',
    track: 'pencil',
    trackLabel: 'Track 1: Pencil Sketching',
    drillNumber: 1,
    title: 'Grip & Shoulder Line Control',
    mediums: ['pencil'],
    difficulty: 'Beginner',
    estimatedMinutes: 20,
    recommendedTools: ['HB Graphite', '2B Graphite', '18x24cm Smooth Sketch Pad', 'Kneaded Eraser'],
    summary:
      'Train arm-driven movement from the shoulder and elbow so long straight lines, ellipses, and gesture arcs flow smoothly without wrist wobble.',
    steps: [
      'Hold an HB pencil in an overhand grip (thumb opposite index/middle, shaft resting under palm) for broad sweeps, then switch to tripod grip for short accents.',
      'Mark two target dots 15 cm apart. Ghost the path twice above the paper before touching down in one continuous, confident pass.',
      'Fill one page with 20 parallel horizontals, 20 verticals, and 20 45° diagonals using only shoulder pivot.',
      'Draw 15 continuous ellipses in both clockwise and counter-clockwise directions, aiming for consistent minor-axis symmetry.',
    ],
    commonMistakes: [
      'Locking the wrist on long strokes, producing hairy "petting" lines instead of single clean strokes.',
      'Pressing too hard with HB early, leaving irreversible grooves in the paper tooth.',
      'Slowing down mid-line out of hesitation, which creates visible kinks.',
    ],
    completionCriteria:
      'Complete 3 pages of dot-to-dot straight lines and smooth ellipses where 80% of strokes hit both target dots in a single pass.',
    recommendedCanvasTool: 'pencil-hb',
    recommendedGuide: 'hatching-grid',
  },
  {
    id: 'value-scale-9step',
    track: 'pencil',
    trackLabel: 'Track 1: Pencil Sketching',
    drillNumber: 2,
    title: '9-Step Pressure Value Scale',
    mediums: ['pencil'],
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    recommendedTools: ['HB Graphite', '2B Graphite', '6B Graphite', 'Blending Stump (optional)'],
    summary:
      'Calibrate finger pressure and graphite grade transitions across nine distinct value steps — from crisp paper-white highlights to velvety darks.',
    steps: [
      'Draw a horizontal strip divided into 9 equal boxes labeled 1 (Highlight) through 9 (Deepest Dark).',
      'Leave Box 1 pure paper white. Use HB with feather-light circular strokes to shade Boxes 2–4 in even, gradual increments.',
      'Switch to 2B for Boxes 5–6, overlapping gentle layers rather than grinding into the paper.',
      'Use 6B for Boxes 7–9, building dense dark tones in Box 9 without burnishing the graphite into a shiny glare.',
    ],
    commonMistakes: [
      'Jumping straight to heavy pressure on Step 3, leaving no room for darker values later.',
      'Burnishing 6B graphite until it reflects light instead of reading as rich matte shadow.',
      'Visible pencil seams or gaps between adjacent value steps.',
    ],
    completionCriteria:
      'Produce a 9-step bar and a continuous gradient ribbon below it with clear visual separation between every adjacent step.',
    recommendedCanvasTool: 'pencil-2b',
    recommendedGuide: 'value-bar',
  },
  {
    id: 'hatching-stippling',
    track: 'pencil',
    trackLabel: 'Track 1: Pencil Sketching',
    drillNumber: 3,
    title: 'Parallel, Cross & Contour Hatching & Stippling',
    mediums: ['pencil'],
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    recommendedTools: ['HB Graphite', '2B Graphite', '6B Graphite', 'Fine Liner (optional)'],
    summary:
      'Build tonal depth and describe 3D surface curvature cleanly using directional line spacing, layered cross-hatching, and controlled stippling.',
    steps: [
      'Create three 4×4 cm squares: fill the first with evenly spaced parallel diagonal hatches (HB) keeping start/end pressure tapered.',
      'In the second square, layer a second set of hatches at 30°–45° (cross-hatching) using 2B, avoiding rigid 90° tic-tac-toe grids.',
      'Draw a curving cylinder and wrap contour hatches along its cross-section arcs to communicate volume.',
      'In the third square, practice stippling with a vertical 2B/6B point, clustering dots tighter toward the shadow edge.',
    ],
    commonMistakes: [
      'Crossing hatches at 90°, which flattens form into a woven screen texture.',
      'Hooking the ends of hatch lines ("fishhooks") from flicking the wrist too rapidly.',
      'Dragging the pencil tip during stippling, creating tiny commas instead of clean dots.',
    ],
    completionCriteria:
      'Complete four tonal texture swatches (parallel, cross-hatch, contour wrap, stipple) transitioning smoothly from light to dark.',
    recommendedCanvasTool: 'pencil-hb',
    recommendedGuide: 'hatching-grid',
  },
  {
    id: 'light-shadow-primitives',
    track: 'pencil',
    trackLabel: 'Track 1: Pencil Sketching',
    drillNumber: 4,
    title: '3D Light & Shadow Primitives',
    mediums: ['pencil'],
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    recommendedTools: ['HB Graphite', '2B Graphite', '6B Graphite', 'Kneaded Eraser'],
    summary:
      'Master the five-part light model — highlight, halftone, core shadow, reflected light, and cast shadow — on spheres, cylinders, and cubes.',
    steps: [
      'Lightly sketch a sphere, cylinder, and cube in HB and choose a single upper-left 45° light source.',
      'Map the shadow family first: draw the terminator ellipse on the sphere and the cast shadow shape anchored to the base.',
      'Lay in a unified mid-value tone across the entire shadow side and cast shadow with 2B before adding details.',
      'Deepen the core shadow along the terminator and occlusion crevice with 6B, keeping reflected light darker than the halftone.',
    ],
    commonMistakes: [
      'Making reflected light on the shadow side as bright as the lit halftone, breaking the illusion of volume.',
      'Forgetting ambient occlusion where the sphere meets the table surface.',
      'Outlining the bright edge of the sphere with a heavy dark contour line.',
    ],
    completionCriteria:
      'Render a shaded sphere, cylinder, and cube with clearly separated light and shadow families and grounded cast shadows.',
    recommendedCanvasTool: 'pencil-6b',
    recommendedGuide: 'sphere-light',
  },

  // Track 2 — Painting Brush Strokes
  {
    id: 'brush-chisel-comma',
    track: 'brush',
    trackLabel: 'Track 2: Brush Strokes',
    drillNumber: 1,
    title: 'Chisel-Edge & Comma/Leaf Strokes',
    mediums: ['watercolor', 'acrylic-oil'],
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    recommendedTools: ['Round #6 Brush', 'Flat #8 Brush', 'Rigger #2 Brush', 'Cold-Press Paper'],
    summary:
      'Learn brush anatomy — tip, belly, and chisel edge — to execute razor-sharp lines, rhythmic comma strokes, and single-pass botanical leaves.',
    steps: [
      'Load a Flat brush evenly and pull thin crisp lines using only its narrow chisel edge, then pivot 90° mid-stroke for ribbon turns.',
      'With a pointed Round brush, touch down lightly with the tip, press the belly down smoothly to swell the stroke, then lift to a fine tail.',
      'Practice pairs of inward-facing comma strokes to form balanced leaf and petal silhouettes in two strokes.',
      'Use a Rigger brush at a near-vertical angle to pull long, fluid stem lines and fine calligraphic accents.',
    ],
    commonMistakes: [
      'Over-twisting the ferrule instead of letting the bristles spring naturally back to a point.',
      'Loading paint only on the extreme tip so the belly runs dry mid-comma.',
      'Stopping halfway through a leaf stroke, leaving choppy ridges.',
    ],
    completionCriteria:
      'Fill one practice sheet with crisp Flat chisel ribbons, 20 uniform Round comma strokes, and 10 two-stroke leaves.',
    recommendedCanvasTool: 'brush-round',
    recommendedGuide: 'comma-arcs',
  },
  {
    id: 'washes-wet-blending',
    track: 'brush',
    trackLabel: 'Track 2: Brush Strokes',
    drillNumber: 2,
    title: 'Flat/Graded Washes & Wet-on-Wet Blending',
    mediums: ['watercolor'],
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    recommendedTools: ['Flat 3/4" Wash Brush', 'Round #10 Brush', '300gsm Cold-Press Paper', 'Masking Tape'],
    summary:
      'Control water-to-pigment ratios and paper tilt to lay streak-free flat washes, smooth sky gradients, and soft wet-into-wet color transitions.',
    steps: [
      'Tape paper at a 15°–20° tilt and pre-mix plenty of puddle pigment so you never run out mid-wash.',
      'Charge a Flat brush and pull a horizontal band across the top, leaving a wet "bead" along the bottom edge; overlap the next pass through the bead.',
      'For a graded wash, dip the brush in clean water before each subsequent pass so tone fades seamlessly to paper white.',
      'Pre-wet a rectangle with clean water until it has a satin sheen (not a mirror puddle), then drop in two complementary pigments to blend wet-on-wet.',
    ],
    commonMistakes: [
      'Re-entering a half-dry wash with a wet brush, causing hard cauliflower backruns (blooms).',
      'Mixing too little paint upfront and losing momentum while remixing.',
      'Laying paper flat on wet-on-wet washes so pigment pools unevenly.',
    ],
    completionCriteria:
      'Complete one uniform flat wash, one streak-free graded wash, and one soft two-color wet-on-wet transition without blooms.',
    recommendedCanvasTool: 'brush-flat',
    recommendedGuide: 'value-bar',
  },
  {
    id: 'drybrush-glazing',
    track: 'brush',
    trackLabel: 'Track 2: Brush Strokes',
    drillNumber: 3,
    title: 'Dry-Brush, Scumbling & Glazing Textures',
    mediums: ['watercolor', 'acrylic-oil'],
    difficulty: 'Intermediate',
    estimatedMinutes: 35,
    recommendedTools: ['Flat #6 Hog/Synthetic Brush', 'Round #8 Brush', 'Rigger #2', 'Paper Towel'],
    summary:
      'Master opposing surface effects: broken textured dry-brush highlights over rough tooth versus luminous multi-layer transparent glazes.',
    steps: [
      'Load a Flat brush with thick paint or low-water pigment, blot excess onto a paper towel, and skim sideways across the paper grain for dry-brush sparkle.',
      'Practice scumbling by lightly scrubbing semi-opaque paint in irregular circular motions over a darker dry underlayer.',
      'Paint three overlapping transparent glaze strips (e.g., yellow, then dry completely, then ultramarine, then rose) to create optical greens and violets.',
      'Keep each glaze layer completely dry (matte, cool to touch) before applying the next pass to avoid lifting.',
    ],
    commonMistakes: [
      'Applying a glaze before the underlayer is 100% dry, turning luminous layers into mud.',
      'Pressing perpendicularly during dry-brush instead of skimming the side of the bristles.',
      'Using opaque titanium-heavy pigments for glazes instead of transparent pigments.',
    ],
    completionCriteria:
      'Produce a 3-panel study demonstrating broken dry-brush water reflections, scumbled foliage texture, and crisp 3-layer optical glazes.',
    recommendedCanvasTool: 'brush-dry',
    recommendedGuide: 'hatching-grid',
  },
  {
    id: 'filbert-impasto',
    track: 'brush',
    trackLabel: 'Track 2: Brush Strokes',
    drillNumber: 4,
    title: 'Filbert Impasto & Double-Loading',
    mediums: ['acrylic-oil'],
    difficulty: 'Intermediate',
    estimatedMinutes: 40,
    recommendedTools: ['Filbert #6 & #10 Brushes', 'Flat #8 Brush', 'Palette Knife', 'Heavy-Body Acrylic / Oil'],
    summary:
      'Shape sculptural impasto ridges and soft rounded petal edges using the oval Filbert profile and two-color double-loading.',
    steps: [
      'Scoop heavy-body paint onto the belly of a Filbert brush and lay confident single-pass strokes that leave crisp directional bristle ridges.',
      'Rotate the Filbert onto its narrow side for crisp contours, then flatten onto its broad oval face to blend softly without harsh corners.',
      'Double-load a Flat or Filbert brush by dipping one corner into a light highlight tint and the opposite corner into a mid-tone shadow hue.',
      'Pull curved strokes across a dark ground so each pass deposits a self-shaded 3D ribbon in one motion.',
    ],
    commonMistakes: [
      'Over-brushing thick impasto strokes repeatedly, flattening the lively texture into dull paste.',
      'Mixing the two double-loaded colors together on the palette instead of side-by-side on the bristles.',
      'Using soft watercolor brushes for heavy-body paint, losing edge crispness.',
    ],
    completionCriteria:
      'Paint an expressive floral or cloud impasto study using double-loaded Filbert strokes left untouched after placement.',
    recommendedCanvasTool: 'brush-flat',
    recommendedGuide: 'comma-arcs',
  },
];

export const warmUpPrompts: WarmUpPrompt[] = [
  {
    id: 'warmup-ghost-lines',
    title: 'Ghost & Strike Straight Lines',
    prompt:
      'Plot 10 pairs of dots across your page. Ghost each path twice in the air, then strike a single crisp HB line from shoulder to paper.',
    focus: 'Confidence & shoulder pivot',
    recommendedTool: 'HB Pencil',
  },
  {
    id: 'warmup-blind-contour',
    title: '60-Second Blind Contour',
    prompt:
      'Place your 2B pencil on the page, look ONLY at a nearby cup or your non-drawing hand, and trace its edges continuously without lifting.',
    focus: 'Eye-hand observation',
    recommendedTool: '2B Pencil',
  },
  {
    id: 'warmup-comma-garden',
    title: 'Rhythmic Comma & Leaf Cascade',
    prompt:
      'Fill two rows with alternating thick-to-thin Round brush comma strokes, varying pressure from tip to belly and snapping cleanly off the paper.',
    focus: 'Pressure release & taper',
    recommendedTool: 'Round #6 Brush',
  },
  {
    id: 'warmup-gradient-ribbon',
    title: '30-Second Value Ribbon',
    prompt:
      'Shade a 12 cm ribbon from 10% pressure on the left to 90% pressure on the right in one continuous back-and-forth shading pass.',
    focus: 'Smooth pressure modulation',
    recommendedTool: '6B Pencil',
  },
  {
    id: 'warmup-chisel-angles',
    title: 'Chisel Edge Architecture',
    prompt:
      'Using a Flat brush, draw 8 crisp architectural blocks using only chisel-edge lines, broad vertical pulls, and 45° corner turns.',
    focus: 'Edge sharpness & brush rotation',
    recommendedTool: 'Flat #8 Brush',
  },
];
