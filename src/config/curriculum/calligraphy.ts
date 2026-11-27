export type CalligraphyStyleCategory = 'arabic' | 'western' | 'modern';

export interface CalligraphyStyleGuide {
  id: string;
  name: string;
  arabicName?: string;
  category: CalligraphyStyleCategory;
  categoryLabel: string;
  origin: string;
  penTool: string;
  penAngle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  keyPrinciples: string[];
  sampleText: string;
  sampleIsArabic?: boolean;
  sampleTransliteration?: string;
  practiceDrill: string;
}

export interface StrokeStep {
  label: string;
  instruction: string;
  pressure: 'Light hairline' | 'Medium glide' | 'Heavy swell' | 'Taper release';
  path: string;
}

export interface InteractiveStrokeGuide {
  id: string;
  name: string;
  styleTag: string;
  penAngleDeg: number;
  nibType: string;
  description: string;
  viewBox: string;
  steps: StrokeStep[];
}

export interface SupplyChecklistItem {
  id: string;
  category: 'Arabic Qalam & Reed' | 'Western Nibs & Brushes' | 'Inks & Pigments' | 'Paper & Guides';
  name: string;
  purpose: string;
  essential: boolean;
}

export const calligraphyStyles: CalligraphyStyleGuide[] = [
  {
    id: 'thuluth',
    name: 'Thuluth',
    arabicName: 'خط الثلث',
    category: 'arabic',
    categoryLabel: 'Arabic Classical',
    origin: 'Abbasid / Mamluk & Ottoman traditions (10th–16th c.)',
    penTool: 'Bamboo or Hand-cut Reed Qalam (3–6mm nib)',
    penAngle: '35°–40° qalam cut',
    difficulty: 'Advanced',
    summary:
      'Known as the "Mother of Scripts" for its majestic verticals, sweeping bowls, and interlocking compositions used in architectural inscriptions.',
    keyPrinciples: [
      'Measured strictly by nuqta (rhomboid dots) produced by the qalam nib — Alif stands 7 to 9 dots tall.',
      'One-third of each letter slopes softly while deep curves balance tall upright stems.',
      'Tashkeel (vowel marks) and decorative fillers weave harmoniously into negative space.',
    ],
    sampleText: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    sampleIsArabic: true,
    sampleTransliteration: 'Bismillahi ar-Rahmani ar-Rahim',
    practiceDrill: 'Draw 10 vertical Alif stems (7 nuqta tall) with a crisp 35° serif head (Zulf).',
  },
  {
    id: 'naskh',
    name: 'Naskh',
    arabicName: 'خط النسخ',
    category: 'arabic',
    categoryLabel: 'Arabic Classical',
    origin: 'Standardized by Ibn Muqla & Ibn al-Bawwab for manuscripts',
    penTool: 'Fine Reed Qalam (1–2mm) or Chisel Calligraphy Pen',
    penAngle: '35°–45° slant',
    difficulty: 'Beginner',
    summary:
      'Clean, balanced, and deeply legible — Naskh is the gold-standard book script of the Qur’an and the best starting point for Arabic calligraphy.',
    keyPrinciples: [
      'Alif measures 4–5 nuqta tall with a gentle leftward lean at the base.',
      'Letters sit clearly along an imaginary baseline with generous open counters (eyes of Waw, Fa, Mim).',
      'Consistent horizontal spacing makes extended lines rhythmic and effortless to read.',
    ],
    sampleText: 'رَبِّ زِدْنِي عِلْمًا',
    sampleIsArabic: true,
    sampleTransliteration: 'Rabbi zidni ilma (My Lord, increase me in knowledge)',
    practiceDrill: 'Practice connecting Ba-Ta-Tha bowls along a ruled baseline at 1.5mm nib width.',
  },
  {
    id: 'copperplate',
    name: 'Copperplate',
    category: 'western',
    categoryLabel: 'Western Pointed Pen',
    origin: '18th-century English Roundhand engraved on copper plates',
    penTool: 'Oblique Nib Holder + Flexible Pointed Nib (Nikko G / Hunt 101)',
    penAngle: '55° slant line',
    difficulty: 'Intermediate',
    summary:
      'Defined by dramatic contrast between razor-thin entrance hairlines and velvety shaded downstrokes angled at a uniform 55°.',
    keyPrinciples: [
      'Apply pressure ONLY on downstrokes; release completely before turning into an upstroke.',
      'Every letter builds from 8 foundational strokes: entrance hairline, overturn, underturn, compound curve, oval, ascending & descending loops.',
      'Square off tops and bottoms of shaded stems by lifting or sliding nib tines cleanly.',
    ],
    sampleText: 'Graceful Rhythm & Precision',
    practiceDrill: 'Fill two rows of 55° shaded ovals and underturns on smooth Rhodia 80gsm paper.',
  },
  {
    id: 'brush-lettering',
    name: 'Brush Lettering',
    category: 'western',
    categoryLabel: 'Western Modern Brush',
    origin: 'Contemporary sign-painting & flexible brush-pen revival',
    penTool: 'Pentel Fude Touch / Tombow Dual Brush Pen',
    penAngle: '45° pen hold relative to paper',
    difficulty: 'Beginner',
    summary:
      'Expressive, portable, and forgiving — brush lettering teaches pressure control without ink bottles, perfect for journals and bounce lettering.',
    keyPrinciples: [
      'Hold the brush pen at a 45° angle so the tip bends smoothly rather than fraying straight down.',
      'Slow down on heavy downstrokes and speed up slightly on light hairline upstrokes.',
      'Vary baseline bounce intentionally once consistent x-height letterforms feel natural.',
    ],
    sampleText: 'Create Every Single Day',
    practiceDrill: 'Alternate 15 thin upstrokes and 15 thick downstrokes without lifting at the turns.',
  },
  {
    id: 'modern-ink',
    name: 'Modern Ink & Mixed Media',
    category: 'modern',
    categoryLabel: 'Modern Ink',
    origin: 'Contemporary expressive calligraphy & watercolor washes',
    penTool: 'Ruling Pen, Folded Brass Pen, or Glass Dip Pen + Sumi/Walnut Ink',
    penAngle: 'Variable 20°–75° edge tilt',
    difficulty: 'Intermediate',
    summary:
      'Breaks free from strict grids by pairing textured dry-brush splatters, walnut ink washes, and gold mica highlights with expressive lettering.',
    keyPrinciples: [
      'Tilt a folded pen onto its side edge for wide expressive ribbons or use the tip for crisp hairlines.',
      'Layer translucent watercolor washes first, let dry completely, then ink crisp letterforms on top.',
      'Balance energetic, irregular letterforms with generous margins and breathing room.',
    ],
    sampleText: 'Ink, Breath & Stillness',
    practiceDrill: 'Paint a pale indigo wash background, then write a 3-word quote using walnut ink.',
  },
];

export const interactiveStrokeGuides: InteractiveStrokeGuide[] = [
  {
    id: 'thuluth-alif',
    name: 'Thuluth Alif (ا)',
    styleTag: 'Arabic Thuluth',
    penAngleDeg: 35,
    nibType: 'Broad Reed Qalam',
    description:
      'The foundational vertical pillar of Thuluth: begins with a delicate top serif (Zulf), glides smoothly downward, and tapers softly to the left.',
    viewBox: '0 0 240 220',
    steps: [
      {
        label: '1. Zulf (Top Crown)',
        instruction: 'Place qalam at 35° and pull a short curved hook slightly down-right.',
        pressure: 'Medium glide',
        path: 'M 105 32 Q 118 26 124 38',
      },
      {
        label: '2. Vertical Stem',
        instruction: 'Descend 7 nuqta straight with steady reed contact, curving gently left near the base.',
        pressure: 'Heavy swell',
        path: 'M 124 38 C 122 88, 120 135, 114 176',
      },
      {
        label: '3. Tapered Tail',
        instruction: 'Rotate onto the left corner of the qalam tip to release into a crisp point.',
        pressure: 'Taper release',
        path: 'M 114 176 Q 108 186 100 188',
      },
    ],
  },
  {
    id: 'naskh-ba-bowl',
    name: 'Naskh Ba Bowl (ب)',
    styleTag: 'Arabic Naskh',
    penAngleDeg: 38,
    nibType: 'Fine Reed Qalam',
    description:
      'A classic horizontal boat stroke that teaches how the wrist shifts smoothly from vertical entry into a balanced baseline curve.',
    viewBox: '0 0 240 220',
    steps: [
      {
        label: '1. Entry Tooth',
        instruction: 'Start at 38° with a short vertical drop curving softly onto the baseline.',
        pressure: 'Medium glide',
        path: 'M 185 88 Q 186 118 168 128',
      },
      {
        label: '2. Baseline Glide',
        instruction: 'Sweep smoothly right-to-left across the baseline with even pressure.',
        pressure: 'Heavy swell',
        path: 'M 168 128 C 142 138, 96 138, 68 126',
      },
      {
        label: '3. Upward Lift & Nuqta',
        instruction: 'Flick gently upward to close the bowl, then place one crisp rhomboid dot below.',
        pressure: 'Taper release',
        path: 'M 68 126 Q 54 118 52 98 M 114 156 L 122 164',
      },
    ],
  },
  {
    id: 'copperplate-underturn',
    name: 'Copperplate Underturn',
    styleTag: 'Western Copperplate',
    penAngleDeg: 55,
    nibType: 'Pointed Flex Nib',
    description:
      'Forms letters i, u, w, t, and a. Combines a weighted 55° downstroke with a feather-light hairline turn at the baseline.',
    viewBox: '0 0 240 220',
    steps: [
      {
        label: '1. Entrance Hairline',
        instruction: 'Glide lightly upward along the 55° slant from baseline to x-height.',
        pressure: 'Light hairline',
        path: 'M 52 165 L 92 65',
      },
      {
        label: '2. Shaded Downstroke',
        instruction: 'Apply gentle pressure as you pull straight down at 55°, easing off just before the baseline.',
        pressure: 'Heavy swell',
        path: 'M 108 65 L 74 150',
      },
      {
        label: '3. Hairline Turn & Exit',
        instruction: 'Release all pressure at the bottom curve and exit cleanly upward at 55°.',
        pressure: 'Light hairline',
        path: 'M 74 150 Q 72 168 92 165 Q 112 162 146 72',
      },
    ],
  },
  {
    id: 'brush-compound',
    name: 'Brush Compound Curve',
    styleTag: 'Brush Lettering',
    penAngleDeg: 45,
    nibType: 'Flexible Brush Pen',
    description:
      'Used in m, n, h, and v. Masters the transition from light upstroke -> heavy downstroke -> light exit.',
    viewBox: '0 0 240 220',
    steps: [
      {
        label: '1. Light Upstroke Arch',
        instruction: 'Use just the very tip of the brush pen to sweep lightly up and over the arch.',
        pressure: 'Light hairline',
        path: 'M 48 160 Q 72 72 104 68',
      },
      {
        label: '2. Pressured Downstroke',
        instruction: 'Press the side of the brush belly smoothly as you descend to the baseline.',
        pressure: 'Heavy swell',
        path: 'M 104 68 C 120 70, 122 128, 134 156',
      },
      {
        label: '3. Light Exit Flick',
        instruction: 'Lift pressure into a crisp, buoyant hairline exit toward the next letter.',
        pressure: 'Taper release',
        path: 'M 134 156 Q 150 174 186 84',
      },
    ],
  },
];

export const calligraphySupplyChecklist: SupplyChecklistItem[] = [
  {
    id: 'qalam-bamboo',
    category: 'Arabic Qalam & Reed',
    name: 'Seasoned Bamboo / Kamish Reed Qalam (2mm & 4mm)',
    purpose: 'Primary chisel-cut nibs for Naskh and Thuluth strokes.',
    essential: true,
  },
  {
    id: 'lika-silk',
    category: 'Arabic Qalam & Reed',
    name: 'Inkwell (Hokka) + Raw Silk Fibers (Liqa)',
    purpose: 'Regulates ink flow so the qalam never floods the page.',
    essential: false,
  },
  {
    id: 'oblique-holder',
    category: 'Western Nibs & Brushes',
    name: 'Oblique Nib Holder + Nikko G / Tachikawa G Nib',
    purpose: 'Achieves effortless 55° Copperplate slant with crisp hairlines.',
    essential: true,
  },
  {
    id: 'brush-pen-pack',
    category: 'Western Nibs & Brushes',
    name: 'Small-Tip Brush Pen (Pentel Fude Touch) & Dual Brush',
    purpose: 'Portable pressure control for daily modern brush drills.',
    essential: true,
  },
  {
    id: 'sumi-walnut-ink',
    category: 'Inks & Pigments',
    name: 'Sumi Ink or Walnut Crystal Ink',
    purpose: 'Smooth, non-clogging ink with crisp edge definition and warm shading.',
    essential: true,
  },
  {
    id: 'gouache-metallic',
    category: 'Inks & Pigments',
    name: 'FineTec Metallic Gold / White Gouache',
    purpose: 'Mixed-media highlights and dark-paper calligraphy.',
    essential: false,
  },
  {
    id: 'aherli-rhodia',
    category: 'Paper & Guides',
    name: 'Ahar (Sized Gloss) Paper or Rhodia 80gsm Dot/Grid Pad',
    purpose: 'Prevents feathering and lets pointed nibs and reeds glide cleanly.',
    essential: true,
  },
  {
    id: 'guide-sheets',
    category: 'Paper & Guides',
    name: '55° Slant & Nuqta Protractor Ruler',
    purpose: 'Keeps stem heights, baselines, and slant angles consistent.',
    essential: false,
  },
];
