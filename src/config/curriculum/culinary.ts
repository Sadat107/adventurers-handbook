export type CuisineId = 'bengali' | 'pakistani' | 'british' | 'turkish' | 'global';

export interface RecipeIngredient {
  id: string;
  item: string;
  amount: string;
  note?: string;
}

export interface RecipeStep {
  stepNumber: number;
  title: string;
  instruction: string;
  durationMinutes?: number;
  chefTip?: string;
}

export interface CuisineGuide {
  id: CuisineId;
  label: string;
  tagline: string;
  bannerSummary: string;
  keySpicesAndPantry: { name: string; role: string }[];
  signatureTechniques: { title: string; detail: string }[];
}

export interface Recipe {
  id: string;
  cuisine: CuisineId;
  originLabel: string;
  title: string;
  nativeName?: string;
  description: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  tags: string[];
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  pairingNote: string;
}

export const CUISINE_GUIDES: Record<CuisineId, CuisineGuide> = {
  bengali: {
    id: 'bengali',
    label: 'Bengali Cuisine',
    tagline: 'Aromatic mustard oil, whole-spice tempering & slow-caramelized bhuna depth.',
    bannerSummary:
      'Bengali cooking balances pungent, earthy heat with floral aromatics and patient reduction—never rushing the transition from raw spice to glossy, fragrant oil.',
    keySpicesAndPantry: [
      {
        name: 'Panch Phoron (পাঁচ ফোড়ন)',
        role: 'Whole five-spice blend (fenugreek, nigella, cumin, black mustard, fennel) tempered in hot oil/ghee for dal, tarkari, and chutneys.',
      },
      {
        name: 'Cold-Pressed Mustard Oil (সরিষার তেল)',
        role: 'Gives Bengali fish and bhuna dishes their signature sharp warmth—always heat until faintly smoking, then cool slightly before adding spices.',
      },
      {
        name: 'Gobindobhog Rice & Roasted Moong',
        role: 'Short-grain aromatic rice paired with dry-toasted yellow split moong dal for unmistakable nutty fragrance.',
      },
    ],
    signatureTechniques: [
      {
        title: 'The Bhuna Method (ভুনা)',
        detail: 'Slowly sautéing sliced onions and ground spice paste in small splashes of warm water until moisture evaporates and glossy oil separates (tel chhara).',
      },
      {
        title: 'Baghar / Phoron Tempering',
        detail: 'Blooming whole spices in hot oil or ghee for seconds until they crackle—releasing volatile fat-soluble aromas without scorching.',
      },
    ],
  },
  pakistani: {
    id: 'pakistani',
    label: 'Pakistani Cuisine',
    tagline: 'Charred tawa kebabs, marrow-rich slow braises & vibrant spiced dum biryanis.',
    bannerSummary:
      'Pakistani kitchens marry Mughlai floral aromatics with bold frontier spice craft—balancing sweet-sour dried plums, crushed whole seeds, and patient low-flame extraction.',
    keySpicesAndPantry: [
      {
        name: 'Green & Black Cardamom (Sabz & Badi Elaichi)',
        role: 'Sweet floral green pods perfume layered biryanis, while smoky, camphor-rich black cardamom anchors marrow stews and nihari.',
      },
      {
        name: 'Aloo Bukhara (Dried Sour Plums)',
        role: 'Essential in Karachi and Sindhi biryanis—releasing tart, jammy pockets of acidity that cut through rich spiced meat and ghee.',
      },
      {
        name: 'Kasuri Methi & Crushed Coriander',
        role: 'Sun-dried fenugreek leaves and coarsely cracked coriander seeds bring earthy bitterness and citrusy crunch to kebabs and karahis.',
      },
      {
        name: 'Nihari Potli Spice (Pipli, Sonth & Fennel)',
        role: 'Long pepper (pipli), dried ginger powder, and sweet fennel give slow-braised shanks their unmistakable warming depth.',
      },
    ],
    signatureTechniques: [
      {
        title: 'Slow Collagen Braising & Atta Slurry',
        detail: 'Simmering bone-in beef shanks for hours extracts silky gelatin; reserving spiced surface oil (tarri) before whisking in toasted whole-wheat atta keeps the gravy glossy.',
      },
      {
        title: 'Dum Steam-Sealing & Tawa Searing',
        detail: 'Finishing layered rice over gentle indirect heat locks in saffron and kewra steam, while screaming-hot cast-iron tawas blister minced chapli patties in minutes.',
      },
    ],
  },
  british: {
    id: 'british',
    label: 'British Cuisine',
    tagline: 'Crisp roasting fats, slow savory gravies & tender pastry craftsmanship.',
    bannerSummary:
      'At its finest, British cooking champions honest seasonal ingredients, patient oven caramelization, and crisp-meets-comforting textures.',
    keySpicesAndPantry: [
      {
        name: 'Floury Potatoes (Maris Piper / Russet)',
        role: 'Essential for fluffy roast potatoes with shattered edges, crisp chips, and velvety Shepherd’s Pie mash.',
      },
      {
        name: 'Worcestershire & Dijon/English Mustard',
        role: 'Adds deep umami and gentle sharpness to braised lamb fillings and pan gravies.',
      },
      {
        name: 'Clotted Cream & Unsalted Butter',
        role: 'Cold cubed butter creates flaky scone layers, while rich clotted cream finishes warm afternoon tea bakes.',
      },
    ],
    signatureTechniques: [
      {
        title: 'Preheated Fat & Rested Batter',
        detail: 'Smoking-hot oil in muffin tins plus a 30-minute rested batter makes Yorkshire puddings soar cleanly.',
      },
      {
        title: 'Steam-Drying Parboiled Potatoes',
        detail: 'Letting drained potatoes steam dry for 3 minutes before roughing the edges gives roasties a shattering crust.',
      },
    ],
  },
  turkish: {
    id: 'turkish',
    label: 'Turkish Cuisine',
    tagline: 'Sun-ripened pepper pastes, smoky sumac & crisp layered pastries.',
    bannerSummary:
      'Rooted in Anatolian and Ottoman kitchens, Turkish cooking lets clean ingredients shine through balanced acidity, gentle chili warmth, and generous herb finishes.',
    keySpicesAndPantry: [
      {
        name: 'Aleppo & Urfa Pepper (Pul Biber & İsot)',
        role: 'Fruity, mildly smoky crushed chili flakes bloomed in butter or olive oil to finish soups, eggs, and kebabs.',
      },
      {
        name: 'Sumac (Sumak)',
        role: 'Burgundy berry spice with bright citrus tartness—massaged into thin red onions to cut rich grilled meats.',
      },
      {
        name: 'Biber & Domates Salçası',
        role: 'Concentrated sun-dried red pepper and tomato pastes that build instant umami depth in soups and braises.',
      },
    ],
    signatureTechniques: [
      {
        title: 'Zırh / Coarse Hand-Mincing & Kneading',
        detail: 'Chopping lamb and tail fat finely without over-heating keeps Adana kebab juicy and cohesive on flat skewers.',
      },
      {
        title: 'Hot Baklava, Cool Syrup',
        detail: 'Pouring completely cooled citrus-kissed syrup over blistering-hot baked phyllo preserves crispness across every layer.',
      },
    ],
  },
  global: {
    id: 'global',
    label: 'Best Global Cuisines',
    tagline: 'Italian emulsion science, Japanese tare, Levantine mezze & Thai wok balance.',
    bannerSummary:
      'Four beloved world classics united by one principle: small technical habits—emulsifying starch, balancing sweet-sour-salty, or tempering tahini—transform simple pantry staples.',
    keySpicesAndPantry: [
      {
        name: 'Aged Pecorino & Whole Tellicherry Pepper',
        role: 'Finely grated sheep’s milk cheese meets toasted cracked pepper and starchy pasta water for silkiness without cream.',
      },
      {
        name: 'Soy, Mirin & Toasted Sesame',
        role: 'Equal-harmony tare reduction coats crisp-skinned salmon in glossy savory-sweet lacquer.',
      },
      {
        name: 'Tamarind Paste, Fish Sauce & Tahini',
        role: 'Foundational acid, umami, and roasted-sesame creaminess anchoring Pad Thai and Levantine hummus.',
      },
    ],
    signatureTechniques: [
      {
        title: 'Off-Heat Cheese Emulsion',
        detail: 'Tossing pasta off direct flame with warm starchy water prevents Pecorino from clumping into strings.',
      },
      {
        title: 'Ice-Water Tahini Whipping',
        detail: 'Drizzling ice-cold water into tahini and lemon turns dense sesame paste pale, airy, and cloud-smooth.',
      },
    ],
  },
};

export const CULINARY_RECIPES: Recipe[] = [
  // ================= BENGALI =================
  {
    id: 'bengali-bhuna-khichuri',
    cuisine: 'bengali',
    originLabel: 'Bengal · Comfort Classic',
    title: 'Bhuna Khichuri',
    nativeName: 'ভুনা খিচুড়ি',
    description:
      'Fragrant rainy-day pilaf-style khichuri of Gobindobhog rice and dry-roasted moong dal, layered with caramelized onions, ginger, and whole garam masala.',
    prepMinutes: 20,
    cookMinutes: 40,
    servings: 4,
    difficulty: 'Intermediate',
    tags: ['Rice & Lentils', 'Comfort Food', 'Vegetarian-Friendly', 'Monsoon'],
    ingredients: [
      { id: 'bk-1', item: 'Gobindobhog or Kalijeera short-grain rice', amount: '2 cups', note: 'washed & drained 20 min' },
      { id: 'bk-2', item: 'Yellow split moong dal (sona moong)', amount: '1 cup', note: 'dry-roasted until golden & nutty' },
      { id: 'bk-3', item: 'Ghee + Mustard oil (split)', amount: '3 tbsp + 1 tbsp' },
      { id: 'bk-4', item: 'Red onions, thinly sliced', amount: '2 medium' },
      { id: 'bk-5', item: 'Ginger paste & garlic paste', amount: '1.5 tbsp + 1 tsp' },
      { id: 'bk-6', item: 'Whole spices: bay leaves, green cardamom, cinnamon, cloves', amount: '2 leaves, 4 pods, 2" stick, 4 cloves' },
      { id: 'bk-7', item: 'Turmeric, roasted cumin & Kashmiri chili powder', amount: '1 tsp, 1 tsp, 1/2 tsp' },
      { id: 'bk-8', item: 'Green chilies (slit) & boiling water', amount: '4 chilies · 5.5 cups hot water' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Dry-toast the moong dal',
        instruction:
          'Toast moong dal in a dry heavy-bottomed pot over medium heat for 4–5 minutes, stirring constantly until fragrant and pale golden. Rinse briefly and drain alongside the soaked rice.',
        durationMinutes: 6,
        chefTip: 'Toasting removes raw beaniness and keeps every grain separate in the finished bhuna.',
      },
      {
        stepNumber: 2,
        title: 'Temper whole spices & fry onions',
        instruction:
          'Heat mustard oil and 2 tbsp ghee in a Dutch oven. Add bay leaves, cardamom, cinnamon, cloves, and 1 tsp cumin seeds. Once fragrant, fry sliced onions until deeply golden brown.',
        durationMinutes: 10,
      },
      {
        stepNumber: 3,
        title: 'Bhuna the aromatics & spices',
        instruction:
          'Stir in ginger-garlic paste, turmeric, roasted cumin, chili powder, and 2 tbsp warm water. Cook over medium-low heat for 4 minutes until the paste thickens and glossy oil separates.',
        durationMinutes: 5,
      },
      {
        stepNumber: 4,
        title: 'Coat rice & dal thoroughly',
        instruction:
          'Add drained rice and toasted dal. Gently toss for 4 minutes so every grain glistens with spiced ghee and makes a faint rustling sound.',
        durationMinutes: 4,
      },
      {
        stepNumber: 5,
        title: 'Simmer covered until fluffy',
        instruction:
          'Pour in 5.5 cups boiling water, salt, and slit green chilies. Bring to a brisk simmer, cover tightly on the lowest heat for 16 minutes, then rest off-heat 8 minutes before fluffing with the remaining 1 tbsp ghee.',
        durationMinutes: 20,
      },
    ],
    pairingNote: 'Serve hot with crispy fried eggplant (begun bhaja), boiled egg or beef bhuna, and mango pickle.',
  },
  {
    id: 'bengali-shorshe-ilish',
    cuisine: 'bengali',
    originLabel: 'Bengal · Heritage Fish',
    title: 'Shorshe Ilish',
    nativeName: 'সরষে ইলিশ',
    description:
      'Delicate Hilsa (or rich salmon/mackerel steaks) gently poached in a velvety black-and-yellow mustard emulsion infused with green chilies and raw mustard oil.',
    prepMinutes: 20,
    cookMinutes: 18,
    servings: 4,
    difficulty: 'Intermediate',
    tags: ['Seafood', 'Mustard Oil', 'Gluten-Free', 'Signature'],
    ingredients: [
      { id: 'si-1', item: 'Hilsa steaks (or bone-in oily fish like salmon)', amount: '4 thick steaks (~650g)' },
      { id: 'si-2', item: 'Yellow mustard seeds + black mustard seeds', amount: '2 tbsp + 1 tbsp', note: 'soaked 20 min' },
      { id: 'si-3', item: 'Fresh green chilies (plus 3–4 slit for garnish)', amount: '3 for paste + 4 whole' },
      { id: 'si-4', item: 'Cold-pressed mustard oil', amount: '4 tbsp (plus 1 tbsp raw drizzle)' },
      { id: 'si-5', item: 'Nigella seeds (kalojire)', amount: '1/2 tsp' },
      { id: 'si-6', item: 'Turmeric powder & salt', amount: '1 tsp turmeric · salt to taste' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Grind a smooth, non-bitter mustard paste',
        instruction:
          'Blend soaked yellow and black mustard seeds with 3 green chilies, 1/2 tsp salt, and 3 tbsp cold water until velvety smooth. Strain lightly if desired.',
        durationMinutes: 5,
        chefTip: 'Adding salt and green chili while grinding prevents mustard seeds from turning bitter.',
      },
      {
        stepNumber: 2,
        title: 'Coat the fish gently',
        instruction:
          'Rub fish steaks lightly with 1/2 tsp turmeric, salt, and 1 tsp mustard oil. Set aside for 10 minutes without breaking the delicate belly flaps.',
        durationMinutes: 10,
      },
      {
        stepNumber: 3,
        title: 'Temper nigella & bloom turmeric',
        instruction:
          'Warm mustard oil in a wide pan until wisps of smoke appear, then lower heat. Temper nigella seeds and 2 slit green chilies for 10 seconds.',
        durationMinutes: 2,
      },
      {
        stepNumber: 4,
        title: 'Poach in mustard emulsion',
        instruction:
          'Whisk the mustard paste with 3/4 cup warm water and remaining turmeric; pour into the pan. Lay fish steaks in a single layer, cover, and simmer gently for 6 minutes per side.',
        durationMinutes: 12,
      },
      {
        stepNumber: 5,
        title: 'Finish with raw mustard oil',
        instruction:
          'Switch off the flame, scatter the remaining slit green chilies, and drizzle 1 tbsp raw mustard oil over the gravy for pungent freshness.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Best enjoyed with plain steamed miniket or basmati rice so the mustard gravy shines.',
  },
  {
    id: 'bengali-kala-bhuna',
    cuisine: 'bengali',
    originLabel: 'Chattogram · Slow Braise',
    title: 'Beef Kala Bhuna',
    nativeName: 'গরুর কালা ভুনা',
    description:
      'Chattogram’s iconic dark, deeply caramelized spiced beef—slow-roasted in its own juices without artificial coloring until tender and intensely aromatic.',
    prepMinutes: 25,
    cookMinutes: 90,
    servings: 6,
    difficulty: 'Advanced',
    tags: ['Slow-Cooked', 'Beef', 'Festive', 'Spice-Rich'],
    ingredients: [
      { id: 'kb-1', item: 'Bone-in & boneless beef chuck, cut into 2-inch pieces', amount: '1 kg' },
      { id: 'kb-2', item: 'Sliced onions (half fried crisp, half raw)', amount: '3 cups total' },
      { id: 'kb-3', item: 'Mustard oil', amount: '1/3 cup' },
      { id: 'kb-4', item: 'Ginger & garlic pastes', amount: '2 tbsp + 1.5 tbsp' },
      { id: 'kb-5', item: 'Yogurt (plain, whisked)', amount: '1/3 cup' },
      { id: 'kb-6', item: 'Spices: coriander, cumin, chili, turmeric, black pepper', amount: '2 tsp, 1.5 tsp, 2 tsp, 1/2 tsp, 1 tsp' },
      { id: 'kb-7', item: 'Kabab chini (allspice/cubeb), nutmeg-mace pinch, black cardamom', amount: '5 berries, 1/4 tsp, 2 pods' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Marinate beef with onions & yogurt',
        instruction:
          'Combine beef in a heavy pot with raw sliced onions, crispy fried onions (beresta), yogurt, ginger-garlic, turmeric, chili, coriander, cumin, salt, and half the mustard oil. Rest 30 minutes.',
        durationMinutes: 10,
      },
      {
        stepNumber: 2,
        title: 'Release natural beef juices',
        instruction:
          'Cover and cook on medium-low for 25 minutes without adding water; the meat and onions will release rich liquid.',
        durationMinutes: 25,
      },
      {
        stepNumber: 3,
        title: 'Slow bhuna until dark mahogany',
        instruction:
          'Uncover and cook on low-medium for 45 minutes, stirring frequently and scraping the dark fond from the pot bottom with tiny splashes of hot water—never burning, only caramelizing.',
        durationMinutes: 45,
        chefTip: 'The signature dark hue comes naturally from slow Maillard caramelization of onions, yogurt, and meat fond.',
      },
      {
        stepNumber: 4,
        title: 'Finish with crushed kala bhuna masala & baghar',
        instruction:
          'Stir in freshly ground kabab chini, black pepper, nutmeg-mace, and black cardamom. In a small pan, sizzle sliced garlic and dried red chilies in remaining mustard oil and pour on top.',
        durationMinutes: 10,
      },
    ],
    pairingNote: 'Serve with plain pulao, warm parathas, or Bhuna Khichuri.',
  },
  {
    id: 'bengali-mishti-doi',
    cuisine: 'bengali',
    originLabel: 'Bogra · Heritage Dessert',
    title: 'Mishti Doi',
    nativeName: 'মিষ্টি দই',
    description:
      'Velvety caramelized sweet yogurt set in earthenware or ramekins—deeply creamy with gentle toffee notes and delicate tang.',
    prepMinutes: 15,
    cookMinutes: 35,
    servings: 6,
    difficulty: 'Intermediate',
    tags: ['Dessert', 'Cultured', 'Vegetarian', 'Make-Ahead'],
    ingredients: [
      { id: 'md-1', item: 'Whole full-fat milk', amount: '1 liter (4 cups)' },
      { id: 'md-2', item: 'Date palm jaggery (khejur gur) or cane sugar', amount: '3/4 cup total (split)' },
      { id: 'md-3', item: 'Hung plain yogurt starter (thick, drained)', amount: '3 tbsp', note: 'room temperature' },
      { id: 'md-4', item: 'Green cardamom powder', amount: '1/4 tsp (optional)' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Reduce the milk by a third',
        instruction:
          'Simmer whole milk in a wide heavy pan over medium-low heat for 25 minutes, stirring and folding cream edges back in until reduced to roughly 2.75 cups.',
        durationMinutes: 25,
      },
      {
        stepNumber: 2,
        title: 'Caramelize half the sugar',
        instruction:
          'Melt 1/3 cup sugar in a clean skillet until amber-mahogany. Carefully whisk warm reduced milk into the caramel until smooth, then dissolve the remaining sugar/jaggery.',
        durationMinutes: 8,
        chefTip: 'Warm milk prevents the caramel from seizing sharply; whisk steadily over low heat.',
      },
      {
        stepNumber: 3,
        title: 'Cool to lukewarm & whisk in starter',
        instruction:
          'Cool milk to ~42°C (warm to a clean finger, never hot). Whisk hung yogurt starter smoothly into 1/2 cup of the milk, then fold into the pot.',
        durationMinutes: 5,
      },
      {
        stepNumber: 4,
        title: 'Culture undisturbed for 6–8 hours',
        instruction:
          'Pour into an unglazed clay pot or ramekins, cover with foil/towel, and keep in a warm oven (turned off, light on) for 6–8 hours until cleanly set. Chill 3 hours before serving.',
        durationMinutes: 5,
      },
    ],
    pairingNote: 'Enjoy chilled after a spicy Bengali feast.',
  },
  {
    id: 'bengali-old-dhaka-kacchi-biryani',
    cuisine: 'bengali',
    originLabel: 'Old Dhaka · Heritage Dum Feast',
    title: 'Old Dhaka Kacchi Biryani',
    nativeName: 'পুরান ঢাকার কাচ্চি বিরিয়ানি',
    description:
      'Dhaka’s regal dum feast where raw papaya-tenderized mutton is layered directly beneath fragrant parboiled Chinigura or Basmati rice, golden potatoes, and saffron milk, then slow-steamed in a sealed pot.',
    prepMinutes: 45,
    cookMinutes: 95,
    servings: 6,
    difficulty: 'Advanced',
    tags: ['Biryani', 'Mutton', 'Dum-Cooked', 'Festive'],
    ingredients: [
      { id: 'dkb-1', item: 'Bone-in mutton or goat (shoulder & leg cuts)', amount: '1 kg' },
      { id: 'dkb-2', item: 'Aged Chinigura or extra-long Basmati rice', amount: '600g', note: 'washed & soaked 30 min' },
      { id: 'dkb-3', item: 'Waxy medium potatoes, halved', amount: '350g', note: 'pricked & par-fried golden' },
      { id: 'dkb-4', item: 'Thick plain yogurt (whisked)', amount: '200g' },
      { id: 'dkb-5', item: 'Raw green papaya paste (skin-on)', amount: '2 tbsp', note: 'natural meat tenderizer' },
      { id: 'dkb-6', item: 'Ginger paste & garlic paste', amount: '2 tbsp + 2 tbsp' },
      { id: 'dkb-7', item: 'Crisp fried onions (beresta)', amount: '1.5 cups' },
      { id: 'dkb-8', item: 'Pure ghee + neutral oil (split)', amount: '120ml + 4 tbsp' },
      { id: 'dkb-9', item: 'Kacchi spice mix: mace, nutmeg, kabab chini, shahi jeera, cardamom, cinnamon, cloves', amount: '2 tbsp freshly ground' },
      { id: 'dkb-10', item: 'Kashmiri red chili powder & salt', amount: '1.5 tsp chili · 2.5 tsp salt' },
      { id: 'dkb-11', item: 'Aloo bukhara (dried plums), golden raisins & mawa/khoya', amount: '6 plums, 2 tbsp raisins, 50g mawa' },
      { id: 'dkb-12', item: 'Warm milk infused with saffron + kewra water', amount: '120ml milk + 1.5 tsp kewra' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Marinate raw mutton with papaya & kacchi masala',
        instruction:
          'Rub mutton pieces with salt, ginger-garlic paste, raw papaya paste, whisked yogurt, Kashmiri chili, freshly ground kacchi spice mix, half the beresta, 2 tbsp ghee, and 1/2 tsp kewra water. Cover and marinate 4 hours (or overnight chilled; bring to room temp before cooking).',
        durationMinutes: 15,
        chefTip: 'Raw papaya enzymes tenderize bone-in mutton evenly during dum; do not exceed 2 tbsp per kg or meat can turn mushy.',
      },
      {
        stepNumber: 2,
        title: 'Fry golden Dhaka-style potatoes',
        instruction:
          'Toss halved potatoes with 1/2 tsp salt and a pinch of saffron-zarda color. Fry in 4 tbsp hot oil/ghee until blistered and golden outside (about 60% cooked), then arrange over the raw marinated mutton in a heavy Dutch oven or handi.',
        durationMinutes: 12,
      },
      {
        stepNumber: 3,
        title: 'Parboil fragrant rice to 70% doneness',
        instruction:
          'Boil 3 liters of salted water (2 tbsp salt) with bay leaves, 4 green cardamom pods, 1 cinnamon stick, and 1 tsp shahi jeera. Add drained rice and boil briskly for 5–6 minutes until grains elongate and snap with a firm white core (70% done). Drain immediately.',
        durationMinutes: 8,
      },
      {
        stepNumber: 4,
        title: 'Layer rice, aromatics & seal for dum',
        instruction:
          'Spread hot parboiled rice evenly over the mutton and potatoes. Scatter aloo bukhara, raisins, crumbled mawa, remaining beresta, melted ghee, and drizzle saffron milk + remaining kewra water across the top. Seal the lid tightly with rolled whole-wheat atta dough or double foil.',
        durationMinutes: 8,
      },
      {
        stepNumber: 5,
        title: 'High-heat steam start, then slow tawa dum',
        instruction:
          'Cook on medium-high heat for 8 minutes until steam fills the pot, then place a heavy cast-iron tawa underneath and drop to the lowest flame for 60 minutes. Rest sealed off-heat for 15 minutes before gently lifting from the side to plate.',
        durationMinutes: 70,
        chefTip: 'The 15-minute off-heat rest lets rendered mutton fat settle into every grain without breaking the rice.',
      },
    ],
    pairingNote: 'Serve alongside chilled Borhani (spiced mint-yogurt drink), crisp cucumber-onion salad, and Jali or Shami kebab.',
  },
  {
    id: 'bengali-shahi-chicken-biryani',
    cuisine: 'bengali',
    originLabel: 'Bengal · Royal Korma-Style Dum',
    title: 'Bengali Shahi Chicken Biryani with Golden Potatoes & Eggs',
    nativeName: 'বেঙ্গলি শাহী চিকেন বিরিয়ানি',
    description:
      'Fragrant Bengali-style chicken biryani combining succulent korma-braised chicken, crisp golden potatoes, seared boiled eggs, and floral kewra-saffron rice.',
    prepMinutes: 35,
    cookMinutes: 60,
    servings: 6,
    difficulty: 'Intermediate',
    tags: ['Biryani', 'Chicken', 'Potatoes & Eggs', 'Shahi'],
    ingredients: [
      { id: 'bsb-1', item: 'Bone-in skinless chicken (thighs & drumsticks)', amount: '1 kg' },
      { id: 'bsb-2', item: 'Long-grain Basmati or Chinigura rice', amount: '550g', note: 'soaked 30 min' },
      { id: 'bsb-3', item: 'Medium potatoes, peeled & halved', amount: '400g' },
      { id: 'bsb-4', item: 'Large eggs, hard-boiled & peeled', amount: '6 whole' },
      { id: 'bsb-5', item: 'Plain yogurt, whisked smooth', amount: '150g' },
      { id: 'bsb-6', item: 'Onions, thinly sliced for beresta & gravy', amount: '4 large' },
      { id: 'bsb-7', item: 'Ginger paste & garlic paste', amount: '1.5 tbsp + 1.5 tbsp' },
      { id: 'bsb-8', item: 'Shahi biryani masala: green cardamom, mace, nutmeg, white pepper, coriander, cumin', amount: '1.5 tbsp' },
      { id: 'bsb-9', item: 'Ghee + neutral oil', amount: '4 tbsp + 4 tbsp' },
      { id: 'bsb-10', item: 'Warm milk with saffron strands & kewra water', amount: '100ml milk + 1 tsp kewra' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Crisp beresta & sear potatoes and eggs',
        instruction:
          'Fry sliced onions in oil and 2 tbsp ghee until golden-crisp; drain half for garnish. In the same aromatic oil, brown turmeric-and-salt-rubbed potato halves until golden, then lightly score and sear the boiled eggs for 2 minutes. Set potatoes and eggs aside.',
        durationMinutes: 15,
      },
      {
        stepNumber: 2,
        title: 'Braise chicken in shahi yogurt korma',
        instruction:
          'Marinate chicken 20 minutes with yogurt, ginger-garlic, shahi biryani masala, 1/2 tsp Kashmiri chili, and salt. Add to the pot with the remaining onions and cook covered on medium-low for 18 minutes until chicken is 85% tender and glossy oil rises.',
        durationMinutes: 20,
        chefTip: 'Keep a cup of rich gravy under the chicken—never dry it out completely before layering.',
      },
      {
        stepNumber: 3,
        title: 'Parboil rice with whole aromatics',
        instruction:
          'Boil soaked rice in generously salted water with 2 bay leaves, 4 cardamom pods, 4 cloves, and 1 tsp lemon juice for 5 minutes until 75% cooked. Drain well.',
        durationMinutes: 7,
      },
      {
        stepNumber: 4,
        title: 'Layer with potatoes, eggs & dum steam',
        instruction:
          'Nestle fried potatoes and seared eggs around the braised chicken. Blanket with drained rice, drizzle saffron milk, kewra water, remaining 2 tbsp melted ghee, and crisp beresta. Seal and dum over a low tawa for 22 minutes.',
        durationMinutes: 22,
      },
    ],
    pairingNote: 'Plate with fluffy rice, golden potato, and egg per serving alongside chilled cucumber raita or Borhani.',
  },

  // ================= PAKISTANI =================
  {
    id: 'pakistani-karachi-sindhi-biryani',
    cuisine: 'pakistani',
    originLabel: 'Karachi & Sindh · Fiery Layered Classic',
    title: 'Karachi / Sindhi Spicy Biryani',
    nativeName: 'کراچی سندھی بریانی',
    description:
      'Vibrant street-style Karachi biryani bursting with tangy tomato-yogurt masala, sweet-sour aloo bukhara plums, tender potatoes, fresh mint, and tri-toned saffron Basmati.',
    prepMinutes: 35,
    cookMinutes: 55,
    servings: 6,
    difficulty: 'Intermediate',
    tags: ['Biryani', 'Spicy', 'Aloo Bukhara', 'Street Classic'],
    ingredients: [
      { id: 'ksb-1', item: 'Bone-in chicken (or mutton, pre-tenderized)', amount: '900g' },
      { id: 'ksb-2', item: 'Extra-long aged Basmati or Sella rice', amount: '600g', note: 'soaked 40 min' },
      { id: 'ksb-3', item: 'Waxy potatoes, quartered into big chunks', amount: '350g' },
      { id: 'ksb-4', item: 'Ripe red tomatoes, finely chopped', amount: '3 large' },
      { id: 'ksb-5', item: 'Onions, thinly sliced', amount: '3 large' },
      { id: 'ksb-6', item: 'Plain yogurt, whisked', amount: '180g' },
      { id: 'ksb-7', item: 'Aloo bukhara (dried sour plums)', amount: '8 plums' },
      { id: 'ksb-8', item: 'Ginger-garlic paste & crushed green chilies', amount: '2 tbsp + 1.5 tbsp' },
      { id: 'ksb-9', item: 'Spices: red chili flakes, Kashmiri chili, coriander, cumin, turmeric, garam masala', amount: '3 tbsp total blend' },
      { id: 'ksb-10', item: 'Fresh mint leaves, cilantro, sliced lemon & cooking oil/ghee', amount: '1 cup herbs, 1 lemon, 120ml oil' },
      { id: 'ksb-11', item: 'Saffron-infused milk (or zarda color) + kewra essence', amount: '80ml milk + 1/2 tsp kewra' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Fry onions crisp & build spicy bhuna base',
        instruction:
          'Fry sliced onions in 120ml oil until deep golden; reserve a third for layering. Add ginger-garlic paste, crushed green chilies, and chicken; sear 5 minutes until opaque.',
        durationMinutes: 14,
      },
      {
        stepNumber: 2,
        title: 'Simmer tomato, potato & aloo bukhara masala',
        instruction:
          'Add chopped tomatoes, powdered spices, salt, and quartered potatoes. Cook until tomatoes break down and oil separates, then stir in whisked yogurt and aloo bukhara plums; simmer covered 12 minutes until potatoes are nearly fork-tender.',
        durationMinutes: 16,
        chefTip: 'Aloo bukhara softens into tangy pockets that balance the fiery chili heat of Karachi biryani.',
      },
      {
        stepNumber: 3,
        title: 'Boil Basmati to 75% & layer with fresh herbs',
        instruction:
          'Boil soaked rice in salted water with whole star anise, black cardamom, bay leaf, and cumin until 75% done. Layer half the rice over the bubbling masala, scatter mint, cilantro, lemon slices, and beresta, then top with remaining rice.',
        durationMinutes: 10,
      },
      {
        stepNumber: 4,
        title: 'Finish on colorful dum',
        instruction:
          'Drizzle saffron/zarda milk and kewra essence in spots over the white rice. Seal tightly and steam on very low heat for 20 minutes; fluff gently from the bottom to show white, amber, and spiced crimson grains.',
        durationMinutes: 20,
      },
    ],
    pairingNote: 'Serve piping hot with roasted-cumin mint raita and crisp kachumber salad.',
  },
  {
    id: 'pakistani-beef-nihari',
    cuisine: 'pakistani',
    originLabel: 'Lahore & Karachi · Dawn Marrow Stew',
    title: 'Slow-Braised Beef Nihari',
    nativeName: 'بیف نہاری',
    description:
      'Silky slow-simmered beef shank and marrow bones infused with pipli, dried ginger, fennel, and black cardamom, thickened with toasted whole-wheat atta and crowned with crimson tarri.',
    prepMinutes: 25,
    cookMinutes: 180,
    servings: 6,
    difficulty: 'Advanced',
    tags: ['Slow-Braised', 'Beef Shank', 'Marrow', 'Heritage'],
    ingredients: [
      { id: 'pbn-1', item: 'Beef shank (bong) cut in large steaks + marrow bones', amount: '1.2 kg shank + 400g bones' },
      { id: 'pbn-2', item: 'Ghee or neutral oil', amount: '160ml' },
      { id: 'pbn-3', item: 'Medium onion, thinly sliced', amount: '1 large' },
      { id: 'pbn-4', item: 'Ginger-garlic paste (freshly ground)', amount: '3 tbsp' },
      { id: 'pbn-5', item: 'Nihari spice blend: fennel, dry ginger (sonth), pipli, black cardamom, nutmeg, mace, star anise', amount: '3 tbsp freshly ground' },
      { id: 'pbn-6', item: 'Kashmiri red chili, regular chili, coriander & turmeric', amount: '2 tsp, 1 tsp, 1 tbsp, 1/2 tsp' },
      { id: 'pbn-7', item: 'Whole-wheat chakki atta (for slurry)', amount: '4 tbsp', note: 'dry-toasted until nutty' },
      { id: 'pbn-8', item: 'Warm water or light beef stock', amount: '2 liters' },
      { id: 'pbn-9', item: 'Garnish: ginger juliennes, green chilies, cilantro & lime wedges', amount: '1/2 cup mixed' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Sear beef shanks & bloom Nihari masala',
        instruction:
          'Fry sliced onion in ghee until golden. Add ginger-garlic paste, beef shanks, and marrow bones; sear on medium-high for 8 minutes. Stir in Nihari spice blend, chili powders, coriander, turmeric, and salt, splashing 3 tbsp water to bhuna for 4 minutes without scorching.',
        durationMinutes: 15,
      },
      {
        stepNumber: 2,
        title: 'Long low-flame collagen braise',
        instruction:
          'Pour in 2 liters warm water, bring to a boil, skim any foam, then cover tightly and simmer on the lowest flame for 2.5 to 3 hours until the beef yields effortlessly to a spoon and marrow enriches the broth.',
        durationMinutes: 150,
        chefTip: 'Keep the simmer gentle—never a rolling boil—so collagen dissolves into silk while meat holds its shape.',
      },
      {
        stepNumber: 3,
        title: 'Skim crimson tarri & whisk in toasted atta slurry',
        instruction:
          'Carefully ladle off half the bright red spiced oil (tarri) floating on top into a bowl. Dry-toast atta in a small pan for 2 minutes, whisk smoothly into 200ml cold water, and slowly stir into the simmering nihari.',
        durationMinutes: 8,
      },
      {
        stepNumber: 4,
        title: 'Simmer to velvety gloss & crown with tarri',
        instruction:
          'Simmer uncovered on low for 12 minutes until the gravy coats the back of a spoon with a satin sheen. Ladle into deep bowls, spoon reserved tarri on top, and scatter fresh ginger juliennes, chilies, and cilantro.',
        durationMinutes: 12,
      },
    ],
    pairingNote: 'Serve steaming hot with crisp tandoori naan or khameeri roti and fresh lime wedges.',
  },
  {
    id: 'pakistani-peshawari-chapli-kebab',
    cuisine: 'pakistani',
    originLabel: 'Peshawar · Tawa-Seared Patties',
    title: 'Peshawari Chapli Kebab',
    nativeName: 'پشاوری چپلی کباب',
    description:
      'Crisp-edged, juicy flat minced-beef patties studded with crushed coriander, tart anardana pomegranate seeds, green chilies, and a charred fresh tomato slice seared on cast iron.',
    prepMinutes: 25,
    cookMinutes: 16,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Kebab', 'Tawa-Seared', 'Peshawari', 'High-Protein'],
    ingredients: [
      { id: 'pck-1', item: 'Coarse beef mince (80/20 meat-to-fat ratio)', amount: '700g' },
      { id: 'pck-2', item: 'Red onion, finely minced & squeezed dry', amount: '1 large' },
      { id: 'pck-3', item: 'Crushed coriander seeds & roasted cumin seeds', amount: '2 tbsp + 1 tbsp' },
      { id: 'pck-4', item: 'Anardana (dried pomegranate seeds), coarsely crushed', amount: '1.5 tbsp' },
      { id: 'pck-5', item: 'Crushed red chili flakes & black pepper', amount: '1.5 tsp + 1 tsp' },
      { id: 'pck-6', item: 'Ginger-garlic paste & minced green chilies', amount: '1.5 tbsp + 3 chilies' },
      { id: 'pck-7', item: 'Roasted cornmeal (makki atta) + beaten egg', amount: '3 tbsp + 1 large egg' },
      { id: 'pck-8', item: 'Fresh cilantro & ripe tomatoes (half diced, half sliced in rounds)', amount: '1/2 cup cilantro + 2 medium tomatoes' },
      { id: 'pck-9', item: 'Ghee or beef tallow for shallow frying', amount: '4 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Knead spiced mince thoroughly until tacky',
        instruction:
          'Combine beef mince, squeezed minced onion, crushed coriander, cumin, crushed anardana, chili flakes, black pepper, ginger-garlic, green chilies, salt, makki atta, egg, cilantro, and finely diced tomato (seeds removed). Knead briskly for 4 minutes until cohesive; chill 20 minutes.',
        durationMinutes: 8,
        chefTip: 'Squeezing moisture out of the minced onions keeps flat chapli patties from cracking on the hot tawa.',
      },
      {
        stepNumber: 2,
        title: 'Shape wide patties & press in tomato rounds',
        instruction:
          'Divide mixture into 6–8 portions and flatten with damp hands into thin, wide 5-inch discs (they shrink as they sear). Press one thin round slice of fresh tomato firmly into the center of each patty.',
        durationMinutes: 5,
      },
      {
        stepNumber: 3,
        title: 'Shallow-fry on a screaming-hot tawa',
        instruction:
          'Heat ghee or tallow on a heavy cast-iron tawa over medium-high heat. Sear patties tomato-side up for 3 minutes until deeply browned and crisp at the edges, then flip gently and cook 3 minutes more until juicy and cooked through.',
        durationMinutes: 10,
      },
    ],
    pairingNote: 'Serve straight off the tawa with warm Peshawari naan, mint-yogurt chutney, and sumac-dusted onion rings.',
  },

  // ================= BRITISH =================
  {
    id: 'british-sunday-roast',
    cuisine: 'british',
    originLabel: 'Britain · Weekend Centerpiece',
    title: 'Classic Sunday Roast with Yorkshire Puddings',
    description:
      'Juicy medium-rare roast beef with tall golden Yorkshire puddings, shattered-crust roast potatoes, and rich pan gravy.',
    prepMinutes: 35,
    cookMinutes: 75,
    servings: 6,
    difficulty: 'Intermediate',
    tags: ['Sunday Roast', 'Beef', 'Comfort Food'],
    ingredients: [
      { id: 'bsr-1', item: 'Beef sirloin or ribeye roast (room temp)', amount: '1.3 kg' },
      { id: 'bsr-2', item: 'Maris Piper or Russet potatoes, quartered', amount: '1 kg' },
      { id: 'bsr-3', item: 'Yorkshire batter: plain flour, eggs, whole milk', amount: '140g flour, 4 eggs, 200ml milk' },
      { id: 'bsr-4', item: 'Beef dripping, goose fat, or high-heat oil', amount: '4 tbsp' },
      { id: 'bsr-5', item: 'Beef stock, plain flour, Dijon mustard & thyme', amount: '500ml stock, 2 tbsp flour, 1 tbsp mustard' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Mix & rest Yorkshire pudding batter',
        instruction:
          'Whisk eggs, flour, pinch of salt, and milk until completely lump-free. Rest at room temperature for at least 30 minutes.',
        durationMinutes: 5,
      },
      {
        stepNumber: 2,
        title: 'Sear & roast beef',
        instruction:
          'Rub beef with oil, salt, cracked pepper, and thyme. Sear in a hot roasting tin, then roast at 200°C (180°C fan) for 45–50 minutes until 54°C internal. Rest loosely tented for 25 minutes.',
        durationMinutes: 50,
      },
      {
        stepNumber: 3,
        title: 'Parboil & crisp roast potatoes',
        instruction:
          'Parboil potatoes for 7 minutes, drain, steam-dry 3 minutes, and shake gently in the colander to fluff edges. Tumble into hot fat in a roasting tray at 220°C for 40 minutes, turning once.',
        durationMinutes: 40,
        chefTip: 'Steaming off surface moisture is the secret to blistered, glassy-crisp roast potatoes.',
      },
      {
        stepNumber: 4,
        title: 'Bake tall Yorkshire puddings',
        instruction:
          'Heat 1 tsp fat in each muffin tin cup at 220°C for 8 minutes until smoking. Quickly pour rested batter into each cup and bake 22 minutes without opening the oven door.',
        durationMinutes: 22,
      },
      {
        stepNumber: 5,
        title: 'Whisk pan gravy',
        instruction:
          'Whisk flour into meat drippings over medium heat for 2 minutes, gradually add beef stock and resting juices, and simmer with mustard until glossy.',
        durationMinutes: 8,
      },
    ],
    pairingNote: 'Serve with steamed buttered peas, glazed carrots, and fresh horseradish cream.',
  },
  {
    id: 'british-shepherds-pie',
    cuisine: 'british',
    originLabel: 'Britain & Ireland · Hearth Classic',
    title: "Shepherd's Pie",
    description:
      'Slow-simmered minced lamb in savory rosemary and Worcestershire gravy beneath a golden, fork-ridged potato crown.',
    prepMinutes: 25,
    cookMinutes: 50,
    servings: 6,
    difficulty: 'Beginner',
    tags: ['Casserole', 'Lamb', 'Family Favorite'],
    ingredients: [
      { id: 'bsp-1', item: 'Minced lamb (15–20% fat)', amount: '750g' },
      { id: 'bsp-2', item: 'Onion, carrots & celery, finely diced', amount: '1 onion, 2 carrots, 1 stalk' },
      { id: 'bsp-3', item: 'Tomato purée, Worcestershire sauce, lamb/beef stock', amount: '2 tbsp, 2 tbsp, 350ml' },
      { id: 'bsp-4', item: 'Fresh rosemary & thyme, chopped', amount: '1 tbsp total' },
      { id: 'bsp-5', item: 'Floury potatoes, butter, warm milk & sharp cheddar', amount: '1 kg, 60g, 80ml, 50g' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Brown lamb & sweat aromatics',
        instruction:
          'Brown minced lamb deeply in batches, then soften onion, carrot, celery, and garlic in the savory fat for 8 minutes.',
        durationMinutes: 14,
      },
      {
        stepNumber: 2,
        title: 'Simmer thick glossy filling',
        instruction:
          'Stir in tomato purée, herbs, Worcestershire sauce, and stock. Simmer uncovered for 18 minutes until rich and cohesive, then fold in frozen peas if liked and transfer to a baking dish.',
        durationMinutes: 18,
      },
      {
        stepNumber: 3,
        title: 'Whip velvety mash & ridge with a fork',
        instruction:
          'Boil peeled potatoes until tender, mash smooth with butter, warm milk, and half the cheddar. Spoon over slightly cooled lamb filling, draw ridges with a fork, and scatter remaining cheese.',
        durationMinutes: 15,
        chefTip: 'Letting the meat filling cool for 5 minutes forms a slight skin so the mash sits cleanly on top.',
      },
      {
        stepNumber: 4,
        title: 'Bake until bubbling & golden',
        instruction:
          'Bake at 200°C (180°C fan) for 25–30 minutes until the peaks turn deeply golden and gravy bubbles at the edges.',
        durationMinutes: 25,
      },
    ],
    pairingNote: 'Pair with buttered cabbage or crisp pickled red cabbage.',
  },
  {
    id: 'british-fish-chips',
    cuisine: 'british',
    originLabel: 'Seaside Britain · Crispy Classic',
    title: 'Crispy Fish & Chips',
    description:
      'Flaky white fish encased in an airy, shattering sparkling-water batter alongside twice-cooked chunky pub chips.',
    prepMinutes: 25,
    cookMinutes: 25,
    servings: 2,
    difficulty: 'Intermediate',
    tags: ['Seafood', 'Crispy', 'Pub Classic'],
    ingredients: [
      { id: 'bfc-1', item: 'Thick skinless cod or haddock fillets', amount: '2 fillets (~180g each)' },
      { id: 'bfc-2', item: 'Maris Piper potatoes, cut into thick batons', amount: '600g' },
      { id: 'bfc-3', item: 'Plain flour + cornflour + baking powder', amount: '120g + 30g + 1 tsp' },
      { id: 'bfc-4', item: 'Ice-cold sparkling water (or non-alcoholic ginger/soda)', amount: '200ml' },
      { id: 'bfc-5', item: 'Neutral high-heat frying oil, sea salt & malt vinegar', amount: 'for deep/shallow fry' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Blanch chips at low temperature',
        instruction:
          'Soak cut chips briefly, pat very dry, and fry at 140°C for 6–7 minutes until soft inside without browning. Drain onto paper towels.',
        durationMinutes: 10,
      },
      {
        stepNumber: 2,
        title: 'Whisk ice-cold batter at the last minute',
        instruction:
          'Whisk flour, cornflour, baking powder, and pinch of salt with ice-cold sparkling water until just combined—tiny lumps are fine.',
        durationMinutes: 3,
        chefTip: 'Cold liquid meeting hot oil creates instant steam pockets for lace-crisp batter.',
      },
      {
        stepNumber: 3,
        title: 'Fry fish & finish chips at 190°C',
        instruction:
          'Dust dry fish fillets in seasoned plain flour, dip in batter, and fry at 190°C for 5–6 minutes until deeply golden. Drop blanched chips back in for 3 minutes until crisp.',
        durationMinutes: 9,
      },
    ],
    pairingNote: 'Serve immediately with crushed minted mushy peas, tartare sauce, lemon, and malt vinegar.',
  },
  {
    id: 'british-scones',
    cuisine: 'british',
    originLabel: 'Devon & Cornwall · Afternoon Tea',
    title: 'Buttermilk Scones with Clotted Cream',
    description:
      'Tall, feather-light bakery scones with tender flaky layers—warm from the oven for strawberry jam and clotted cream.',
    prepMinutes: 15,
    cookMinutes: 14,
    servings: 8,
    difficulty: 'Beginner',
    tags: ['Baking', 'Vegetarian', 'Tea Time'],
    ingredients: [
      { id: 'bs-1', item: 'Self-raising flour + baking powder', amount: '350g + 1 tsp' },
      { id: 'bs-2', item: 'Cold unsalted butter, cubed', amount: '85g' },
      { id: 'bs-3', item: 'Caster sugar & pinch of sea salt', amount: '45g sugar · 1/4 tsp salt' },
      { id: 'bs-4', item: 'Buttermilk (or milk + 1 tbsp lemon juice) + vanilla', amount: '185ml + 1 tsp' },
      { id: 'bs-5', item: 'Clotted cream & strawberry conserve', amount: 'to serve' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Rub cold butter into flour',
        instruction:
          'Rub cubed cold butter into flour, baking powder, and salt using fingertips until resembling fine breadcrumbs, then stir in sugar.',
        durationMinutes: 5,
      },
      {
        stepNumber: 2,
        title: 'Bring together gently with buttermilk',
        instruction:
          'Pour in buttermilk and vanilla; fold briefly with a butter knife until a soft, slightly sticky dough forms. Do not knead.',
        durationMinutes: 3,
        chefTip: 'Press straight down with a floured cutter—never twist it, or you seal the edges and prevent tall rising.',
      },
      {
        stepNumber: 3,
        title: 'Cut thick rounds & bake hot',
        instruction:
          'Pat to 3cm thickness, stamp 8 rounds cleanly, brush tops only with milk, and bake at 220°C (200°C fan) for 12–14 minutes until risen and golden.',
        durationMinutes: 14,
      },
    ],
    pairingNote: 'Split warm by hand and layer generously with clotted cream and strawberry jam.',
  },

  // ================= TURKISH =================
  {
    id: 'turkish-adana-kebab',
    cuisine: 'turkish',
    originLabel: 'Adana · Open-Flame Classic',
    title: 'Adana Kebab with Sumac Onion Salad',
    description:
      'Fragrant hand-minced spiced lamb grilled on flat skewers until smoky and succulent, served alongside bright sumac-massaged red onions.',
    prepMinutes: 25,
    cookMinutes: 12,
    servings: 4,
    difficulty: 'Intermediate',
    tags: ['Grill', 'Lamb', 'High-Protein'],
    ingredients: [
      { id: 'tak-1', item: 'Fatty lamb shoulder mince (or lamb + 20% lamb fat)', amount: '700g' },
      { id: 'tak-2', item: 'Red bell pepper, ultra-finely minced & squeezed dry', amount: '1 small' },
      { id: 'tak-3', item: 'Urfa or Aleppo pepper (pul biber), cumin & salt', amount: '1.5 tbsp, 1 tsp, 1.5 tsp' },
      { id: 'tak-4', item: 'Red onion, thinly sliced + sumac + flat-leaf parsley', amount: '1 large · 1.5 tsp · 1/2 cup' },
      { id: 'tak-5', item: 'Lavash flatbreads & whole green peppers/tomatoes', amount: '4 flatbreads' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Knead chilled spiced lamb',
        instruction:
          'Combine cold minced lamb, squeezed red pepper, pul biber, cumin, and salt. Knead firmly for 4–5 minutes until tacky and cohesive, then chill 30 minutes.',
        durationMinutes: 8,
        chefTip: 'Removing every drop of pepper moisture stops the meat from slipping off skewers.',
      },
      {
        stepNumber: 2,
        title: 'Press onto wide flat skewers',
        instruction:
          'With wet hands, mold portions evenly along wide flat metal skewers, creating subtle thumb-ridges down the length.',
        durationMinutes: 6,
      },
      {
        stepNumber: 3,
        title: 'Sear over high heat & toss sumac salad',
        instruction:
          'Grill over glowing charcoal or a smoking-hot cast-iron grill pan for 3–4 minutes per side alongside tomatoes and peppers. Massage sliced red onion with sumac, salt, and parsley.',
        durationMinutes: 10,
      },
    ],
    pairingNote: 'Slide kebab onto warm lavash soaked with grill juices, topped with sumac onion salad.',
  },
  {
    id: 'turkish-menemen',
    cuisine: 'turkish',
    originLabel: 'Istanbul · Breakfast Table',
    title: 'Turkish Menemen',
    description:
      'Silky, spoonable skillet eggs gently folded into sweet blistered green peppers, ripe tomatoes, butter, and Aleppo pepper.',
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Breakfast', 'Vegetarian', '15-Minute Cook', 'One-Pan'],
    ingredients: [
      { id: 'tm-1', item: 'Ripe vine tomatoes, grated or finely diced', amount: '3 medium (~400g)' },
      { id: 'tm-2', item: 'Turkish sivri or sweet green peppers, finely sliced', amount: '2 peppers' },
      { id: 'tm-3', item: 'Olive oil + unsalted butter', amount: '1.5 tbsp + 1 tbsp' },
      { id: 'tm-4', item: 'Eggs (lightly beaten or folded directly)', amount: '4 large' },
      { id: 'tm-5', item: 'Aleppo pepper (pul biber), dried oregano & feta/beyaz peynir', amount: '1 tsp, 1/2 tsp, 40g optional' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Soften peppers in olive oil & butter',
        instruction:
          'Warm olive oil and butter in a shallow skillet. Sauté sliced green peppers with a pinch of salt for 5 minutes until tender and sweet.',
        durationMinutes: 5,
      },
      {
        stepNumber: 2,
        title: 'Reduce ripe tomatoes to a thick sauce',
        instruction:
          'Add grated tomatoes, Aleppo pepper, and oregano. Simmer 6–7 minutes until excess water evaporates into a jammy sauce.',
        durationMinutes: 7,
      },
      {
        stepNumber: 3,
        title: 'Fold eggs gently for creamy curds',
        instruction:
          'Lower heat to gentle. Pour in lightly whisked eggs and fold slowly in broad ribbons for 2 minutes—pull off heat while still glossy and custard-soft.',
        durationMinutes: 3,
        chefTip: 'Menemen is meant to be scooped with crusty bread, so stop cooking just before eggs look dry.',
      },
    ],
    pairingNote: 'Serve straight from the pan with crusty sourdough or simit and black tea (çay).',
  },
  {
    id: 'turkish-mercimek-corbasi',
    cuisine: 'turkish',
    originLabel: 'Anatolia · Everyday Soul Soup',
    title: 'Mercimek Çorbası (Red Lentil Soup)',
    description:
      'Velvety golden-orange Turkish red lentil soup enriched with roasted pepper paste and finished with sizzling Aleppo pepper mint butter.',
    prepMinutes: 10,
    cookMinutes: 28,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Soup', 'High-Fiber', 'Budget-Friendly', 'Comfort Food'],
    ingredients: [
      { id: 'mc-1', item: 'Split red lentils, rinsed until clear', amount: '1 cup (200g)' },
      { id: 'mc-2', item: 'Onion, carrot & waxy potato, diced', amount: '1 onion, 1 carrot, 1 small potato' },
      { id: 'mc-3', item: 'Tomato or mild red pepper paste (salça)', amount: '1 tbsp' },
      { id: 'mc-4', item: 'Ground cumin & water or chicken/veg stock', amount: '1 tsp · 5 cups' },
      { id: 'mc-5', item: 'Butter + Aleppo pepper + dried mint (for drizzle)', amount: '2 tbsp + 1 tsp + 1 tsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Sweat vegetables & bloom salça',
        instruction:
          'Sauté diced onion, carrot, and potato in 2 tbsp olive oil for 6 minutes. Stir in salça and cumin for 1 minute until brick-red and aromatic.',
        durationMinutes: 7,
      },
      {
        stepNumber: 2,
        title: 'Simmer lentils until completely broken down',
        instruction:
          'Add rinsed red lentils and 5 cups stock/water. Simmer covered for 20 minutes until lentils and potato dissolve effortlessly.',
        durationMinutes: 20,
      },
      {
        stepNumber: 3,
        title: 'Blend silky & bloom spiced butter',
        instruction:
          'Purée until velvety smooth and adjust salt. Melt 2 tbsp butter in a tiny pan, stir in Aleppo pepper and dried mint off-heat, and swirl directly onto bowls.',
        durationMinutes: 3,
      },
    ],
    pairingNote: 'Always serve with fresh lemon wedges—a bright squeeze wakes up the whole bowl.',
  },
  {
    id: 'turkish-baklava',
    cuisine: 'turkish',
    originLabel: 'Gaziantep · Royal Pastry',
    title: 'Pistachio Baklava',
    description:
      'Forty whisper-thin layers of buttered phyllo packed with emerald Antep pistachios and soaked in fragrant lemon-blossom syrup.',
    prepMinutes: 40,
    cookMinutes: 45,
    servings: 16,
    difficulty: 'Advanced',
    tags: ['Dessert', 'Pastry', 'Festive', 'Pistachio'],
    ingredients: [
      { id: 'tb-1', item: 'Thin baklava phyllo sheets (thawed overnight)', amount: '1 pack (~450g)' },
      { id: 'tb-2', item: 'Raw unsalted pistachios, finely chopped', amount: '350g' },
      { id: 'tb-3', item: 'Clarified butter (ghee) or strained melted butter', amount: '220g' },
      { id: 'tb-4', item: 'Syrup: sugar, water, fresh lemon juice', amount: '2 cups sugar, 1.5 cups water, 1 tbsp lemon' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Simmer & completely chill the syrup',
        instruction:
          'Boil sugar and water for 10 minutes until slightly thickened; add lemon juice for 2 more minutes, then cool completely to room temperature.',
        durationMinutes: 12,
      },
      {
        stepNumber: 2,
        title: 'Layer buttered phyllo & pistachio heart',
        instruction:
          'Brush a 9×13" pan with clarified butter. Lay half the phyllo sheets, brushing every sheet lightly with butter. Spread chopped pistachios evenly, then layer the remaining buttered sheets.',
        durationMinutes: 25,
        chefTip: 'Using clarified butter (without milk solids) prevents dark speckles and yields shattering crispness.',
      },
      {
        stepNumber: 3,
        title: 'Score diamonds & bake low and slow',
        instruction:
          'Slice cleanly into diamonds all the way to the bottom before baking. Bake at 165°C for 45–50 minutes until deeply golden and puffed.',
        durationMinutes: 45,
      },
      {
        stepNumber: 4,
        title: 'Sizzle with cool syrup',
        instruction:
          'Immediately ladle cool syrup over the blistering-hot pastry—listen for the crisp sizzle. Rest uncovered 4 hours before serving.',
        durationMinutes: 5,
      },
    ],
    pairingNote: 'Serve alongside unsweetened Turkish coffee or strong black tea.',
  },

  // ================= GLOBAL =================
  {
    id: 'global-cacio-e-pepe',
    cuisine: 'global',
    originLabel: 'Italy · Roman Trattoria',
    title: 'Cacio e Pepe',
    description:
      'Tonnarelli or spaghetti tossed in a glossy, peppery emulsion of aged Pecorino Romano and starchy pasta water—just three core ingredients.',
    prepMinutes: 5,
    cookMinutes: 15,
    servings: 2,
    difficulty: 'Intermediate',
    tags: ['Italian', 'Vegetarian', 'Quick Dinner', 'Pasta'],
    ingredients: [
      { id: 'gcep-1', item: 'Bronze-die spaghetti or tonnarelli', amount: '220g' },
      { id: 'gcep-2', item: 'Aged Pecorino Romano, microplane-grated', amount: '110g' },
      { id: 'gcep-3', item: 'Whole black peppercorns, coarsely cracked', amount: '2 tsp' },
      { id: 'gcep-4', item: 'Fine sea salt (lightly salted water)', amount: '1.5 tsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Boil pasta in concentrated starchy water',
        instruction:
          'Cook pasta in slightly less water than usual (with less salt, since Pecorino is salty) until 2 minutes shy of al dente.',
        durationMinutes: 8,
      },
      {
        stepNumber: 2,
        title: 'Toast pepper & build a cheese paste',
        instruction:
          'Dry-toast cracked pepper in a wide skillet for 45 seconds, then add 1/2 cup starchy pasta water. Separately whisk Pecorino with 3–4 tbsp warm (not boiling) pasta water into a smooth paste.',
        durationMinutes: 3,
        chefTip: 'Pre-hydrating Pecorino into a paste prevents thermal shock and clumping.',
      },
      {
        stepNumber: 3,
        title: 'Emulsify off the heat',
        instruction:
          'Toss pasta in the peppery water for 1 minute, remove skillet completely from flame for 20 seconds, then stir in the Pecorino paste vigorously with splashes of pasta water until glossy.',
        durationMinutes: 4,
      },
    ],
    pairingNote: 'Serve immediately in warmed bowls with an extra twist of black pepper.',
  },
  {
    id: 'global-teriyaki-salmon',
    cuisine: 'global',
    originLabel: 'Japan · Umami Glaze',
    title: 'Teriyaki Salmon & Sesame Rice Bowl',
    description:
      'Crackling skin-on salmon lacquered in homemade glossy tare glaze over steamed short-grain rice, edamame, and crisp cucumber.',
    prepMinutes: 15,
    cookMinutes: 15,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Japanese', 'High-Protein', '30-Minute Meal', 'Seafood'],
    ingredients: [
      { id: 'gts-1', item: 'Skin-on salmon fillets, patted bone dry', amount: '2 fillets (~170g each)' },
      { id: 'gts-2', item: 'Tare glaze: soy sauce, mirin, sake (or water), honey/sugar', amount: '3 tbsp, 3 tbsp, 2 tbsp, 1 tbsp' },
      { id: 'gts-3', item: 'Grated fresh ginger & garlic', amount: '1 tsp each' },
      { id: 'gts-4', item: 'Steamed Japanese short-grain rice & shelled edamame', amount: '2 cups cooked · 1/2 cup' },
      { id: 'gts-5', item: 'Scallions, toasted sesame seeds & sliced cucumber', amount: 'to garnish' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Whisk the four-part tare glaze',
        instruction:
          'Combine soy sauce, mirin, sake/water, honey, ginger, and garlic in a small bowl.',
        durationMinutes: 2,
      },
      {
        stepNumber: 2,
        title: 'Crisp salmon skin-side down',
        instruction:
          'Place oiled fillets skin-side down in a medium-hot skillet. Press gently with a spatula for 15 seconds so skin stays flat; cook 4–5 minutes until 70% cooked through.',
        durationMinutes: 5,
      },
      {
        stepNumber: 3,
        title: 'Flip & reduce tare into lacquer',
        instruction:
          'Flip salmon, pour tare around the pan, and baste gently for 2–3 minutes until sauce bubbles into a syrupy sheen. Serve over rice with edamame, cucumber, scallions, and sesame.',
        durationMinutes: 4,
      },
    ],
    pairingNote: 'Finish with a dash of shichimi togarashi or pickled ginger.',
  },
  {
    id: 'global-hummus-fattoush',
    cuisine: 'global',
    originLabel: 'Levant · Mezze Table',
    title: 'Cloud-Smooth Hummus & Crisp Fattoush',
    description:
      'Ultra-creamy whipped chickpea hummus paired with a zesty sumac-pita chopped salad bursting with herbs and pomegranate molasses.',
    prepMinutes: 20,
    cookMinutes: 10,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Middle Eastern', 'Vegan', 'Fresh', 'Mezze'],
    ingredients: [
      { id: 'ghf-1', item: 'Cooked chickpeas (warmed, skins loosened)', amount: '2 cans (480g drained)' },
      { id: 'ghf-2', item: 'Smooth roasted tahini + lemon juice + ice water', amount: '1/2 cup + 1/4 cup + 3–4 tbsp' },
      { id: 'ghf-3', item: 'Garlic clove, cumin & extra-virgin olive oil', amount: '1 small, 1/2 tsp, 3 tbsp' },
      { id: 'ghf-4', item: 'Fattoush: romaine, cucumber, cherry tomatoes, radishes, mint', amount: '4 cups chopped' },
      { id: 'ghf-5', item: 'Toasted pita shards, sumac & pomegranate molasses', amount: '1 pita · 1 tbsp · 1.5 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Whip tahini, lemon & ice water first',
        instruction:
          'Blend garlic and lemon juice for 10 seconds, add tahini and blitz until thick, then stream in ice-cold water until pale, fluffy, and whipped.',
        durationMinutes: 4,
        chefTip: 'Blending tahini with ice water before adding chickpeas creates an airy restaurant-style emulsion.',
      },
      {
        stepNumber: 2,
        title: 'Purée warm chickpeas for 3 full minutes',
        instruction:
          'Add warm chickpeas, cumin, and salt; process continuously for 3 minutes until completely velvety, adding cold water 1 tbsp at a time if needed.',
        durationMinutes: 4,
      },
      {
        stepNumber: 3,
        title: 'Toss crisp Fattoush at the table',
        instruction:
          'Whisk olive oil, lemon juice, pomegranate molasses, sumac, and salt. Toss with crisp vegetables, mint, parsley, and toasted pita shards right before serving.',
        durationMinutes: 5,
      },
    ],
    pairingNote: 'Swoosh hummus onto a shallow plate, pool olive oil in the center, and serve beside warm pita.',
  },
  {
    id: 'global-pad-thai',
    cuisine: 'global',
    originLabel: 'Thailand · Street Wok Classic',
    title: 'Classic Pad Thai',
    description:
      'Chewy rice noodles flash-tossed in tangy tamarind-palm sugar sauce with crispy tofu or shrimp, egg ribbons, garlic chives, and crushed peanuts.',
    prepMinutes: 25,
    cookMinutes: 10,
    servings: 2,
    difficulty: 'Intermediate',
    tags: ['Thai', 'Wok', 'Sweet-Sour-Salty', 'Noodles'],
    ingredients: [
      { id: 'gpt-1', item: 'Flat rice noodles (medium width)', amount: '180g', note: 'soaked in warm water 25 min, not boiled' },
      { id: 'gpt-2', item: 'Tamarind paste, fish sauce & palm/brown sugar', amount: '3 tbsp, 2.5 tbsp, 2.5 tbsp' },
      { id: 'gpt-3', item: 'Firm tofu cubes and/or peeled shrimp', amount: '200g' },
      { id: 'gpt-4', item: 'Shallots, garlic & sweet preserved radish (optional)', amount: '2 tbsp minced' },
      { id: 'gpt-5', item: 'Eggs, bean sprouts, garlic chives, peanuts & lime', amount: '2 eggs, 1 cup sprouts, 1/3 cup peanuts' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Soak noodles & dissolve sauce',
        instruction:
          'Soak rice noodles in warm tap water for 25 minutes until pliable but still firm (never mushy). Warm tamarind, fish sauce, and palm sugar together until dissolved.',
        durationMinutes: 5,
        chefTip: 'Soaked (not boiled) noodles finish cooking directly in the tamarind sauce so they stay springy.',
      },
      {
        stepNumber: 2,
        title: 'Sear protein & aromatics hot',
        instruction:
          'In a smoking-hot wok with oil, sear tofu/shrimp until golden, then add shallots and garlic for 20 seconds.',
        durationMinutes: 4,
      },
      {
        stepNumber: 3,
        title: 'Toss noodles, scramble egg & fold sprouts',
        instruction:
          'Add drained noodles and tamarind sauce, tossing 2 minutes until absorbed. Push noodles aside, scramble eggs into curds, fold everything with bean sprouts and chives for 30 seconds.',
        durationMinutes: 4,
      },
    ],
    pairingNote: 'Top with crushed roasted peanuts, chili flakes, and a generous wedge of fresh lime.',
  },
  // ================= BEGINNER SERIES: BENGALI =================
  {
    id: 'bengali-aloo-bhorta',
    cuisine: 'bengali',
    originLabel: 'Bengal · Everyday Comfort',
    title: 'Aloo Bhorta',
    nativeName: 'আলু ভর্তা',
    description:
      'Silky mashed potatoes whipped by hand with crisp toasted dried red chilies, raw red onion, fresh cilantro, and pungent mustard oil.',
    prepMinutes: 10,
    cookMinutes: 15,
    servings: 3,
    difficulty: 'Beginner',
    tags: ['Quick', 'Vegan', 'Comfort Food', 'No-Fuss'],
    ingredients: [
      { id: 'bab-1', item: 'Russet or Yukon Gold potatoes, halved', amount: '3 medium (~450g)' },
      { id: 'bab-2', item: 'Dried red chilies', amount: '2 whole' },
      { id: 'bab-3', item: 'Red onion, very thinly sliced', amount: '1 small' },
      { id: 'bab-4', item: 'Cold-pressed mustard oil', amount: '2 tbsp' },
      { id: 'bab-5', item: 'Fresh cilantro, finely chopped', amount: '3 tbsp' },
      { id: 'bab-6', item: 'Flaky salt', amount: '1/2 tsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Boil & mash the potatoes smooth',
        instruction:
          'Boil halved potatoes in salted water for 14 minutes until fork-tender, drain thoroughly, peel warm, and mash until lump-free.',
        durationMinutes: 14,
      },
      {
        stepNumber: 2,
        title: 'Toast chilies in mustard oil',
        instruction:
          'Warm 1 tbsp mustard oil in a small pan and toast the dried red chilies for 45 seconds until dark crimson and crisp. Let cool slightly.',
        durationMinutes: 2,
        chefTip: 'Toasting chilies first adds smoky crunch without scorching the oil.',
      },
      {
        stepNumber: 3,
        title: 'Crush chilies, onion & salt',
        instruction:
          'Rub the crisp chilies with flaky salt and sliced red onion using a fork (or clean fingers) until the onion softens and releases juice.',
        durationMinutes: 2,
      },
      {
        stepNumber: 4,
        title: 'Fold in potatoes & raw mustard oil',
        instruction:
          'Mash the seasoned onion-chili base into warm potatoes with chopped cilantro and the remaining 1 tbsp raw mustard oil.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Serve warm beside steamed plain rice and a bowl of Patla Moshur Dal.',
  },
  {
    id: 'bengali-dim-bhuna',
    cuisine: 'bengali',
    originLabel: 'Bengal · Quick Weeknight',
    title: 'Dim Bhuna (Spiced Egg Curry)',
    nativeName: 'ডিম ভুনা',
    description:
      'Golden-seared boiled eggs nestled in a glossy, caramelized onion-tomato masala tempered with pantry spices in under 25 minutes.',
    prepMinutes: 8,
    cookMinutes: 15,
    servings: 3,
    difficulty: 'Beginner',
    tags: ['High-Protein', 'Weeknight', 'One-Pan', 'Gluten-Free'],
    ingredients: [
      { id: 'bdb-1', item: 'Hard-boiled eggs, peeled & lightly scored', amount: '4 large' },
      { id: 'bdb-2', item: 'Mustard or neutral cooking oil', amount: '2.5 tbsp' },
      { id: 'bdb-3', item: 'Red onions, thinly sliced', amount: '2 medium' },
      { id: 'bdb-4', item: 'Ginger-garlic paste', amount: '1 tsp' },
      { id: 'bdb-5', item: 'Turmeric, cumin & Kashmiri chili powder', amount: '1/2 tsp, 3/4 tsp, 1/2 tsp' },
      { id: 'bdb-6', item: 'Ripe tomato, finely chopped', amount: '1 small' },
      { id: 'bdb-7', item: 'Slit green chilies & fresh cilantro', amount: '2 chilies · 2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Blister the eggs lightly',
        instruction:
          'Toss scored boiled eggs with a pinch of turmeric and salt. Sear in warm oil for 2 minutes until lightly blistered and golden, then set aside.',
        durationMinutes: 3,
      },
      {
        stepNumber: 2,
        title: 'Caramelize sliced onions',
        instruction:
          'In the same pan, sauté sliced onions with a pinch of salt for 6 minutes until soft and deep golden brown.',
        durationMinutes: 6,
      },
      {
        stepNumber: 3,
        title: 'Bhuna tomato & spices',
        instruction:
          'Add ginger-garlic paste, remaining turmeric, cumin, chili powder, and chopped tomato. Cook 4 minutes with 2 tbsp water until oil separates cleanly.',
        durationMinutes: 4,
        chefTip: 'Scoring shallow slits in the eggs helps the masala cling without bursting the whites.',
      },
      {
        stepNumber: 4,
        title: 'Coat eggs & finish with chilies',
        instruction:
          'Pour in 1/3 cup warm water, return the seared eggs, simmer 3 minutes until thickened, and garnish with slit green chilies and cilantro.',
        durationMinutes: 3,
      },
    ],
    pairingNote: 'Spoon over steamed basmati rice, khichuri, or warm paratha.',
  },
  {
    id: 'bengali-patla-moshur-dal',
    cuisine: 'bengali',
    originLabel: 'Bengal · Daily Staple',
    title: 'Patla Moshur Dal (Tempered Red Lentils)',
    nativeName: 'পাতলা মসুর ডাল',
    description:
      'Light, soupy Bengali red lentil broth scented with slit green chilies and finished with crackling panch phoron and crispy golden garlic.',
    prepMinutes: 5,
    cookMinutes: 18,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Vegan', 'Budget-Friendly', 'Quick', 'Comfort Food'],
    ingredients: [
      { id: 'bpmd-1', item: 'Split red lentils (masoor dal), rinsed', amount: '1 cup' },
      { id: 'bpmd-2', item: 'Water', amount: '4.5 cups' },
      { id: 'bpmd-3', item: 'Ground turmeric & salt', amount: '1/2 tsp · 1 tsp' },
      { id: 'bpmd-4', item: 'Green chilies, slit lengthwise', amount: '2' },
      { id: 'bpmd-5', item: 'Mustard oil or ghee', amount: '1.5 tbsp' },
      { id: 'bpmd-6', item: 'Panch phoron (or black mustard & cumin seeds)', amount: '1/2 tsp' },
      { id: 'bpmd-7', item: 'Garlic cloves, thinly sliced + 1 dried red chili', amount: '4 cloves · 1 chili' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Simmer lentils until soft',
        instruction:
          'Combine rinsed lentils, 4.5 cups water, turmeric, salt, and 1 slit green chili in a pot. Bring to a boil, skim foam, and simmer 14 minutes until completely tender.',
        durationMinutes: 14,
      },
      {
        stepNumber: 2,
        title: 'Whisk smooth',
        instruction:
          'Use a wire whisk or wooden dal ghutni to swirl the lentils for 20 seconds into a silky, pourable broth. Add a splash of hot water if needed.',
        durationMinutes: 1,
      },
      {
        stepNumber: 3,
        title: 'Sizzle garlic & panch phoron baghar',
        instruction:
          'Heat mustard oil or ghee in a small tempering pan. Add panch phoron, dried red chili, and sliced garlic; fry 45 seconds until garlic turns golden.',
        durationMinutes: 2,
        chefTip: 'Pull the garlic off heat right as the edges turn pale gold so it finishes browning from residual heat.',
      },
      {
        stepNumber: 4,
        title: 'Pour tempering & cover briefly',
        instruction:
          'Pour the sizzling garlic oil directly into the hot dal, drop in the second green chili, and cover immediately for 1 minute to trap the aroma.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Serve with steamed white rice, Aloo Bhorta, and a squeeze of fresh lime (gandhoraj if available).',
  },
  // ================= BEGINNER SERIES: PAKISTANI =================
  {
    id: 'pakistani-anda-bhurji',
    cuisine: 'pakistani',
    originLabel: 'Pakistan · Breakfast Skillet',
    title: 'Dhaba-Style Anda Bhurji',
    nativeName: 'انڈا بھرجی',
    description:
      'Fluffy street-side Pakistani spiced scrambled eggs tossed with sizzling cumin, sweet onions, jammy tomatoes, green chili, and fresh cilantro.',
    prepMinutes: 7,
    cookMinutes: 8,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Breakfast', '15-Minute', 'High-Protein', 'Vegetarian'],
    ingredients: [
      { id: 'pab-1', item: 'Large eggs, lightly whisked with salt', amount: '4' },
      { id: 'pab-2', item: 'Butter or ghee', amount: '1.5 tbsp' },
      { id: 'pab-3', item: 'Whole cumin seeds (zeera)', amount: '1/2 tsp' },
      { id: 'pab-4', item: 'Onion & ripe tomato, finely diced', amount: '1 small · 1 medium' },
      { id: 'pab-5', item: 'Green chili & fresh ginger, minced', amount: '1 chili · 1/2 tsp' },
      { id: 'pab-6', item: 'Turmeric & red chili powder', amount: '1/4 tsp each' },
      { id: 'pab-7', item: 'Fresh cilantro leaves, chopped', amount: '2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Crackle cumin & soften onions',
        instruction:
          'Melt butter over medium heat, add cumin seeds for 15 seconds until nutty, then sauté diced onion for 3 minutes until translucent.',
        durationMinutes: 4,
      },
      {
        stepNumber: 2,
        title: 'Cook tomato masala',
        instruction:
          'Stir in ginger, green chili, diced tomato, turmeric, and red chili powder. Cook 2–3 minutes until tomatoes soften into a thick base.',
        durationMinutes: 3,
      },
      {
        stepNumber: 3,
        title: 'Fold eggs into tender curds',
        instruction:
          'Lower heat, pour in whisked eggs, and push gently with a spatula for 90 seconds until soft, moist curds form without drying out.',
        durationMinutes: 2,
        chefTip: 'Pull the pan off heat while eggs still look slightly glossy—residual warmth finishes them.',
      },
      {
        stepNumber: 4,
        title: 'Scatter cilantro & serve hot',
        instruction:
          'Fold in chopped cilantro and a pinch of cracked black pepper right before scooping onto warm plates.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Tear crisp paratha or buttered toast to scoop up the masala eggs alongside chai.',
  },
  {
    id: 'pakistani-zeera-aloo',
    cuisine: 'pakistani',
    originLabel: 'Punjab · 20-Min Skillet',
    title: 'Crispy Zeera Aloo (Cumin Potatoes)',
    nativeName: 'زیرہ آلو',
    description:
      'Golden-edged potato cubes coated in toasted cumin, coarsely cracked coriander, bright turmeric, and a tangy finish of fresh lemon.',
    prepMinutes: 8,
    cookMinutes: 15,
    servings: 3,
    difficulty: 'Beginner',
    tags: ['Vegan', 'Gluten-Free', 'Side Dish', 'Pantry'],
    ingredients: [
      { id: 'pza-1', item: 'Waxy potatoes, peeled & diced into 3/4-inch cubes', amount: '500g (~3 medium)' },
      { id: 'pza-2', item: 'Neutral oil or ghee', amount: '2 tbsp' },
      { id: 'pza-3', item: 'Whole cumin seeds', amount: '1.5 tsp' },
      { id: 'pza-4', item: 'Coarsely crushed coriander seeds & turmeric', amount: '1 tsp · 1/2 tsp' },
      { id: 'pza-5', item: 'Crushed red chili flakes & salt', amount: '1/2 tsp · 3/4 tsp' },
      { id: 'pza-6', item: 'Fresh lemon juice & chopped cilantro', amount: '1 tbsp · 2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Rinse & pat potatoes dry',
        instruction:
          'Rinse diced potatoes briefly to remove excess surface starch and pat completely dry with a clean kitchen towel.',
        durationMinutes: 3,
      },
      {
        stepNumber: 2,
        title: 'Bloom cumin & crushed coriander',
        instruction:
          'Heat oil in a wide skillet over medium heat. Add cumin and crushed coriander seeds for 20 seconds until fragrant and toasted.',
        durationMinutes: 1,
      },
      {
        stepNumber: 3,
        title: 'Crisp & steam-tenderize potatoes',
        instruction:
          'Toss potatoes with turmeric and salt. Sear uncovered 4 minutes, then cover on medium-low for 8 minutes, tossing twice until tender inside.',
        durationMinutes: 12,
        chefTip: 'Avoid adding water—covering traps just enough potato steam to cook through without turning soggy.',
      },
      {
        stepNumber: 4,
        title: 'Finish with chili & lemon',
        instruction:
          'Uncover for 2 minutes to re-crisp edges, sprinkle chili flakes, turn off heat, and toss with lemon juice and cilantro.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Delicious tucked inside warm chapatis or served alongside Tarka Masoor Daal.',
  },
  {
    id: 'pakistani-tarka-masoor-daal',
    cuisine: 'pakistani',
    originLabel: 'Lahore · Everyday Kitchen',
    title: 'Tarka Masoor Daal',
    nativeName: 'تڑکہ مسور دال',
    description:
      'Velvety ginger-garlic red lentils crowned with a sizzling desi ghee tempering of golden sliced garlic, cumin seeds, and whole dried red chilies.',
    prepMinutes: 5,
    cookMinutes: 18,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Comfort Food', 'Vegetarian', 'High-Fiber', 'Weeknight'],
    ingredients: [
      { id: 'ptmd-1', item: 'Split red masoor lentils, rinsed until water runs clear', amount: '1 cup' },
      { id: 'ptmd-2', item: 'Water', amount: '4 cups' },
      { id: 'ptmd-3', item: 'Grated ginger, minced garlic & turmeric', amount: '1 tsp · 1 tsp · 1/2 tsp' },
      { id: 'ptmd-4', item: 'Red chili powder & salt', amount: '1/2 tsp · 1 tsp' },
      { id: 'ptmd-5', item: 'Desi ghee or unsalted butter', amount: '2 tbsp' },
      { id: 'ptmd-6', item: 'Whole cumin seeds & sliced garlic cloves', amount: '1 tsp · 4 cloves' },
      { id: 'ptmd-7', item: 'Whole dried red chilies & fresh cilantro', amount: '2 chilies · 2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Simmer spiced lentils',
        instruction:
          'Bring rinsed lentils, 4 cups water, grated ginger, minced garlic, turmeric, chili powder, and salt to a boil. Reduce to medium-low and simmer 14 minutes until creamy.',
        durationMinutes: 14,
      },
      {
        stepNumber: 2,
        title: 'Swirl to a smooth consistency',
        instruction:
          'Stir briskly with a ladle or whisk so the lentils melt together cleanly without lumps, keeping heat very low.',
        durationMinutes: 1,
      },
      {
        stepNumber: 3,
        title: 'Prepare the sizzling tarka',
        instruction:
          'Melt ghee in a small skillet. Add sliced garlic first; after 30 seconds add cumin seeds and whole dried red chilies until garlic is golden.',
        durationMinutes: 2,
        chefTip: 'Adding cumin after garlic prevents small cumin seeds from burning before the garlic browns.',
      },
      {
        stepNumber: 4,
        title: 'Finish & serve',
        instruction:
          'Pour the bubbling ghee tarka over the daal, scatter fresh cilantro, and serve steaming hot.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Pair with cumin-flecked jeera rice or warm rotis and pickled onions.',
  },
  // ================= BEGINNER SERIES: BRITISH =================
  {
    id: 'british-beans-on-toast',
    cuisine: 'british',
    originLabel: 'Britain · Quick Supper',
    title: 'Cheesy Worcestershire Beans on Toast',
    description:
      'Elevated British classic: rich tomato beans simmered with butter, cracked black pepper, and Worcestershire sauce over crisp sourdough with melted mature Cheddar.',
    prepMinutes: 5,
    cookMinutes: 10,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['15-Minute', 'Comfort Food', 'Budget-Friendly', 'Supper'],
    ingredients: [
      { id: 'bbot-1', item: 'Baked beans in rich tomato sauce', amount: '1 can (400g)' },
      { id: 'bbot-2', item: 'Thick-sliced sourdough or crusty bread', amount: '2 large slices' },
      { id: 'bbot-3', item: 'Unsalted butter', amount: '1 tbsp' },
      { id: 'bbot-4', item: 'Worcestershire sauce', amount: '1.5 tsp' },
      { id: 'bbot-5', item: 'Extra-mature Cheddar cheese, coarsely grated', amount: '70g' },
      { id: 'bbot-6', item: 'Cracked black pepper & snipped chives', amount: '1/2 tsp · 1 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Simmer & thicken the beans',
        instruction:
          'Tip beans into a small saucepan with half the butter, Worcestershire sauce, and black pepper. Simmer gently 5 minutes until the sauce turns glossy and thick.',
        durationMinutes: 5,
      },
      {
        stepNumber: 2,
        title: 'Toast bread & melt cheese base',
        instruction:
          'Toast sourdough until deep golden and crisp so it stays sturdy, then lightly spread with the remaining butter.',
        durationMinutes: 3,
      },
      {
        stepNumber: 3,
        title: 'Swirl Cheddar into the beans',
        instruction:
          'Remove beans from heat and stir in half the grated Cheddar so the sauce becomes velvety and savory.',
        durationMinutes: 1,
        chefTip: 'Adding half the cheese off-heat melts it evenly without separating into strings.',
      },
      {
        stepNumber: 4,
        title: 'Pile high & finish',
        instruction:
          'Spoon cheesy beans over buttered toast, scatter the remaining Cheddar and snipped chives, and crack extra black pepper on top.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Optional fried egg or splash of HP brown sauce makes this an instant late-night favorite.',
  },
  {
    id: 'british-egg-cress-sandwich',
    cuisine: 'british',
    originLabel: 'Britain · Tea Room Classic',
    title: 'Classic Egg & Cress Tea Sandwiches',
    description:
      'Tender jammy-hard boiled eggs mashed with creamy mayonnaise, a sharp kiss of English mustard, and peppery fresh cress on pillowy bread.',
    prepMinutes: 8,
    cookMinutes: 10,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Lunch', 'Vegetarian', 'No-Bake', 'Tea Time'],
    ingredients: [
      { id: 'becs-1', item: 'Large eggs', amount: '4' },
      { id: 'becs-2', item: 'Whole-egg mayonnaise', amount: '2.5 tbsp' },
      { id: 'becs-3', item: 'English mustard', amount: '1/2 tsp' },
      { id: 'becs-4', item: 'Fresh mustard cress or peppery microgreens', amount: '1 generous handful' },
      { id: 'becs-5', item: 'Soft white or wholemeal sandwich bread', amount: '4 slices' },
      { id: 'becs-6', item: 'Softened butter, salt & black pepper', amount: '1 tbsp · pinch each' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Boil & ice-chill the eggs',
        instruction:
          'Lower eggs gently into simmering water, cook 9 minutes for creamy-set yolks, then plunge into cold water for 3 minutes before peeling.',
        durationMinutes: 10,
      },
      {
        stepNumber: 2,
        title: 'Mash with mayo & mustard',
        instruction:
          'Roughly mash peeled eggs with a fork—leaving cozy texture—and fold in mayonnaise, English mustard, salt, and pepper.',
        durationMinutes: 3,
        chefTip: 'Avoid over-pureeing in a blender; coarse fork-mashed texture gives proper British sandwich shop bite.',
      },
      {
        stepNumber: 3,
        title: 'Butter bread & layer cress',
        instruction:
          'Spread a thin film of softened butter on all slices (prevents sogginess), spoon on egg salad, and tuck fresh cress generously on top.',
        durationMinutes: 3,
      },
      {
        stepNumber: 4,
        title: 'Slice & serve',
        instruction:
          'Close sandwiches gently, trim crusts if going full afternoon-tea style, and slice diagonally into neat triangles.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Serve alongside crisp salted kettle chips and a freshly brewed pot of Earl Grey.',
  },
  {
    id: 'british-bubble-and-squeak',
    cuisine: 'british',
    originLabel: 'Britain · Skillet Hash',
    title: 'Crispy Pan Bubble & Squeak',
    description:
      'Buttery golden pan-fried cake of tender crushed potatoes, caramelized Savoy cabbage, and sweet spring onions seared crisp on both sides.',
    prepMinutes: 8,
    cookMinutes: 14,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Zero-Waste', 'Vegetarian', 'Comfort Food', 'Skillet'],
    ingredients: [
      { id: 'bbs-1', item: 'Cooked crushed or leftover mashed potatoes', amount: '350g (~1.5 cups)' },
      { id: 'bbs-2', item: 'Savoy cabbage or greens, finely shredded', amount: '1.5 cups packed' },
      { id: 'bbs-3', item: 'Unsalted butter + olive oil', amount: '1.5 tbsp + 1 tbsp' },
      { id: 'bbs-4', item: 'Spring onions, thinly sliced', amount: '3' },
      { id: 'bbs-5', item: 'Salt & coarsely cracked black pepper', amount: '1/2 tsp each' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Sauté cabbage & spring onions',
        instruction:
          'Melt half the butter with olive oil in an oven-safe or nonstick skillet. Fry cabbage and spring onions 4 minutes until wilted and lightly browned at the edges.',
        durationMinutes: 4,
      },
      {
        stepNumber: 2,
        title: 'Fold in potatoes',
        instruction:
          'Stir in the crushed or mashed potatoes, salt, and generous black pepper, pressing mixture together cleanly in the pan.',
        durationMinutes: 2,
      },
      {
        stepNumber: 3,
        title: 'Sear undisturbed for crispy crust',
        instruction:
          'Flatten into an even cake with a spatula and cook undisturbed over medium heat for 5 minutes until a deep golden crust forms underneath.',
        durationMinutes: 5,
        chefTip: 'Resisting the urge to stir lets potato starches caramelize into a crunchy, golden shell.',
      },
      {
        stepNumber: 4,
        title: 'Flip & crisp second side',
        instruction:
          'Slide cake onto a plate, melt remaining butter in the pan, invert back crust-side up, and cook 3 more minutes until sizzling crisp.',
        durationMinutes: 3,
      },
    ],
    pairingNote: 'Top each wedge with a runny fried egg or serve beside leftover Sunday roast slices.',
  },
  // ================= BEGINNER SERIES: TURKISH =================
  {
    id: 'turkish-cilbir-eggs',
    cuisine: 'turkish',
    originLabel: 'Turkey · 15-Min Breakfast',
    title: 'Çılbır (Garlic Yogurt Poached Eggs)',
    description:
      'Silky whipped garlic-yogurt bed crowned with tender poached eggs, foaming browned butter bloomed with Aleppo pepper, and fresh dill.',
    prepMinutes: 6,
    cookMinutes: 9,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Breakfast', 'High-Protein', '15-Minute', 'Vegetarian'],
    ingredients: [
      { id: 'tce-1', item: 'Thick Greek or strained yogurt (room temp)', amount: '1 cup' },
      { id: 'tce-2', item: 'Garlic clove, finely grated', amount: '1 small' },
      { id: 'tce-3', item: 'Fresh eggs', amount: '4' },
      { id: 'tce-4', item: 'Unsalted butter', amount: '2 tbsp' },
      { id: 'tce-5', item: 'Aleppo pepper (pul biber) & flaky salt', amount: '1 tsp · 1/2 tsp' },
      { id: 'tce-6', item: 'Fresh dill fronds, chopped', amount: '2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Whisk room-temp garlic yogurt',
        instruction:
          'Stir strained yogurt with grated garlic and a pinch of salt until smooth. Swirl generously across two warm shallow bowls.',
        durationMinutes: 2,
        chefTip: 'Letting yogurt sit out 10 minutes keeps the dish warm rather than icy when hot eggs land on top.',
      },
      {
        stepNumber: 2,
        title: 'Poach eggs gently',
        instruction:
          'Bring a wide pan of water with 1 tsp vinegar to a bare simmer (tiny bubbles, no rolling boil). Slip in eggs and poach 3 minutes until whites set and yolks stay runny.',
        durationMinutes: 4,
      },
      {
        stepNumber: 3,
        title: 'Bloom Aleppo pepper in foaming butter',
        instruction:
          'Melt butter in a small skillet until nutty and lightly foaming. Remove from heat and swirl in Aleppo pepper so the fat turns vibrant brick-red.',
        durationMinutes: 2,
      },
      {
        stepNumber: 4,
        title: 'Assemble & drizzle spiced butter',
        instruction:
          'Lift eggs with a slotted spoon onto a towel to blot water, nest onto the yogurt, and drizzle foaming chili butter and fresh dill over everything.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Serve immediately with warm crusty simit, pita, or sourdough to swipe the bowl clean.',
  },
  {
    id: 'turkish-cacik',
    cuisine: 'turkish',
    originLabel: 'Turkey · 10-Min Mezze',
    title: 'Chilled Cacık (Cucumber Herb Yogurt)',
    description:
      'Refreshing Turkish yogurt dip-soup studded with crisp diced cucumber, crushed garlic, dried mint, dill, and extra-virgin olive oil.',
    prepMinutes: 10,
    cookMinutes: 0,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['No-Cook', '10-Minute', 'Vegetarian', 'Mezze'],
    ingredients: [
      { id: 'tca-1', item: 'Crisp Persian or English cucumbers', amount: '2 medium' },
      { id: 'tca-2', item: 'Thick strained yogurt', amount: '1.5 cups' },
      { id: 'tca-3', item: 'Cold filtered water', amount: '1/3 cup' },
      { id: 'tca-4', item: 'Garlic clove, finely grated', amount: '1 small' },
      { id: 'tca-5', item: 'Dried mint & fresh dill chopped', amount: '1 tsp · 2 tbsp' },
      { id: 'tca-6', item: 'Extra-virgin olive oil & flaky salt', amount: '2 tbsp · 1/2 tsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Prep crisp cucumbers',
        instruction:
          'Finely dice (or coarsely grate and lightly squeeze) the cucumbers so every spoonful catches crisp texture.',
        durationMinutes: 4,
      },
      {
        stepNumber: 2,
        title: 'Whisk yogurt base silky',
        instruction:
          'Whisk strained yogurt with cold water, grated garlic, and salt until velvety—slightly thinner than tzatziki so it drapes like chilled soup.',
        durationMinutes: 2,
      },
      {
        stepNumber: 3,
        title: 'Fold in herbs & cucumber',
        instruction:
          'Stir in diced cucumbers and fresh dill; rub dried mint between your palms directly over the bowl to wake up its essential oils.',
        durationMinutes: 2,
        chefTip: 'Crushing dried mint between warm palms releases fragrant oils without extra cooking.',
      },
      {
        stepNumber: 4,
        title: 'Finish with olive oil',
        instruction:
          'Swirl generous extra-virgin olive oil across the surface and chill 10 minutes—or serve straight away with ice cubes if desired.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'The ultimate cooling partner to grilled Adana kebabs, pilav, or spicy börek.',
  },
  {
    id: 'turkish-kisir',
    cuisine: 'turkish',
    originLabel: 'Anatolia · Café Classic',
    title: 'Quick Kısır (Bulgur & Herb Salad)',
    description:
      'Bright, tangy Turkish bulgur salad tinted ruby-red with tomato-pepper paste and pomegranate molasses, bursting with parsley, mint, and crisp veggies.',
    prepMinutes: 15,
    cookMinutes: 5,
    servings: 4,
    difficulty: 'Beginner',
    tags: ['Vegan', 'Make-Ahead', 'Fresh', 'Meal Prep'],
    ingredients: [
      { id: 'tki-1', item: 'Fine bulgur wheat (köftelik bulgur)', amount: '1 cup' },
      { id: 'tki-2', item: 'Boiling water', amount: '1 cup' },
      { id: 'tki-3', item: 'Tomato or mild red pepper paste (salça)', amount: '1.5 tbsp' },
      { id: 'tki-4', item: 'Extra-virgin olive oil & pomegranate molasses', amount: '3 tbsp · 2 tbsp' },
      { id: 'tki-5', item: 'Fresh lemon juice & ground cumin', amount: '1 lemon · 1/2 tsp' },
      { id: 'tki-6', item: 'Parsley, mint & scallions, finely chopped', amount: '1 cup total' },
      { id: 'tki-7', item: 'Cucumber & firm tomatoes, finely diced', amount: '1 cup total' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Steam-hydrate fine bulgur',
        instruction:
          'Place fine bulgur in a large bowl, pour over 1 cup boiling water, cover tightly with a plate, and let steam 10 minutes until tender.',
        durationMinutes: 10,
      },
      {
        stepNumber: 2,
        title: 'Work in tomato-pepper paste & dressing',
        instruction:
          'Fluff bulgur with a fork, then stir thoroughly with tomato paste, olive oil, pomegranate molasses, lemon juice, cumin, and salt until evenly tinted.',
        durationMinutes: 3,
        chefTip: 'Warm bulgur absorbs tomato paste and citrus infinitely better than cold cooked grains.',
      },
      {
        stepNumber: 3,
        title: 'Fold in crisp vegetables & herbs',
        instruction:
          'Once cooled slightly, gently fold in diced cucumber, tomatoes, parsley, mint, and scallions.',
        durationMinutes: 3,
      },
      {
        stepNumber: 4,
        title: 'Taste & plate bright',
        instruction:
          'Adjust lemon or salt for punchy sweet-tart balance and serve spooned into crisp Romaine lettuce leaves.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Serve alongside chilled Cacık, pickled turnips, or grilled halloumi.',
  },
  // ================= BEGINNER SERIES: GLOBAL =================
  {
    id: 'global-aglio-e-olio',
    cuisine: 'global',
    originLabel: 'Italy · 15-Min Midnight Classic',
    title: 'Spaghetti Aglio e Olio',
    description:
      'Iconic Roman pantry pasta built on gently toasted garlic, chili flakes, fragrant parsley, and starchy pasta water emulsified into a glossy sauce.',
    prepMinutes: 5,
    cookMinutes: 12,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Italian', 'Vegan', '20-Minute', 'Pantry'],
    ingredients: [
      { id: 'gaeo-1', item: 'Good spaghetti', amount: '200g' },
      { id: 'gaeo-2', item: 'Extra-virgin olive oil', amount: '1/4 cup' },
      { id: 'gaeo-3', item: 'Garlic cloves, thinly sliced', amount: '5 cloves' },
      { id: 'gaeo-4', item: 'Crushed red pepper flakes', amount: '1/2 tsp' },
      { id: 'gaeo-5', item: 'Fresh flat-leaf parsley, finely chopped', amount: '1/3 cup' },
      { id: 'gaeo-6', item: 'Fine sea salt (for pasta water)', amount: '1 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Boil spaghetti in salted water',
        instruction:
          'Cook spaghetti in well-salted water until 1 minute shy of al dente, saving at least 1/2 cup starchy pasta water before draining.',
        durationMinutes: 9,
      },
      {
        stepNumber: 2,
        title: 'Gently infuse garlic & chili in olive oil',
        instruction:
          'Over low heat, warm sliced garlic and chili flakes in olive oil for 3 minutes until edges turn pale golden—never brown or bitter.',
        durationMinutes: 3,
        chefTip: 'Start garlic in cool oil over gentle heat so its sweetness infuses the oil without scorching.',
      },
      {
        stepNumber: 3,
        title: 'Emulsify with starchy pasta water',
        instruction:
          'Pour 1/3 cup starchy pasta water straight into the garlic oil to halt browning, then add pasta and toss vigorously over medium heat until glossy.',
        durationMinutes: 2,
      },
      {
        stepNumber: 4,
        title: 'Fold in parsley & serve immediately',
        instruction:
          'Kill the flame, toss through bright chopped parsley (and extra splash of pasta water if needed), and twirl into warm bowls.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Delicious pure as-is, or dusted lightly with toasted breadcrumbs (pangrattato).',
  },
  {
    id: 'global-japanese-egg-fried-rice',
    cuisine: 'global',
    originLabel: 'Japan · 12-Min Wok',
    title: 'Crispy Garlic Egg Fried Rice (Chāhan)',
    description:
      'Light, bouncy Japanese-style egg fried rice with savory toasted soy edge, sweet scallions, nutty sesame oil, and zero soggy clumps.',
    prepMinutes: 6,
    cookMinutes: 7,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Japanese', '15-Minute', 'Wok', 'Vegetarian'],
    ingredients: [
      { id: 'gjcr-1', item: 'Day-old chilled cooked short/medium-grain rice', amount: '2.5 cups' },
      { id: 'gjcr-2', item: 'Large eggs, lightly beaten', amount: '3' },
      { id: 'gjcr-3', item: 'Scallions, thinly sliced (whites & greens separated)', amount: '3' },
      { id: 'gjcr-4', item: 'Soy sauce', amount: '1.5 tbsp' },
      { id: 'gjcr-5', item: 'Neutral oil + toasted sesame oil', amount: '1.5 tbsp + 1 tsp' },
      { id: 'gjcr-6', item: 'Toasted white sesame seeds & black pepper', amount: '1 tsp · pinch' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Loosen chilled rice',
        instruction:
          'Use lightly damp fingers to break chilled cooked rice into individual, clump-free grains before turning on the stove.',
        durationMinutes: 2,
      },
      {
        stepNumber: 2,
        title: 'Flash-cook egg & scallion whites',
        instruction:
          'Heat neutral oil in a wok or wide skillet over high heat. Pour in beaten eggs and scallion whites, scrambling swiftly for 20 seconds while still moist.',
        durationMinutes: 1,
      },
      {
        stepNumber: 3,
        title: 'Toss & toast the rice',
        instruction:
          'Dump in loosened rice immediately and toss over high heat for 3 minutes until grains separate cleanly and pick up light smoky toast.',
        durationMinutes: 3,
        chefTip: 'Drizzling soy sauce onto the bare hot metal rim rather than directly on rice vaporizes moisture into smoky umami.',
      },
      {
        stepNumber: 4,
        title: 'Sizzle soy & finish with sesame',
        instruction:
          'Pour soy sauce around the hot pan edge, toss 30 seconds, remove from heat, and fold in scallion greens, sesame oil, black pepper, and sesame seeds.',
        durationMinutes: 1,
      },
    ],
    pairingNote: 'Serve hot alongside quick miso soup or crispy pan-seared tofu.',
  },
  {
    id: 'global-thai-cucumber-salad',
    cuisine: 'global',
    originLabel: 'Thailand · 10-Min Refresh',
    title: 'Thai Smash Cucumber & Peanut Salad',
    description:
      'Crunchy smashed cucumbers coated in bright lime-honey dressing with fragrant garlic, mild chili heat, fresh cilantro, and roasted peanuts.',
    prepMinutes: 10,
    cookMinutes: 0,
    servings: 2,
    difficulty: 'Beginner',
    tags: ['Thai', 'No-Cook', '10-Minute', 'Gluten-Free'],
    ingredients: [
      { id: 'gtcs-1', item: 'Crisp Persian or English cucumbers', amount: '2 medium' },
      { id: 'gtcs-2', item: 'Fresh lime juice', amount: '2 tbsp' },
      { id: 'gtcs-3', item: 'Fish sauce (or soy sauce for vegan)', amount: '1 tbsp' },
      { id: 'gtcs-4', item: 'Honey or brown sugar', amount: '2 tsp' },
      { id: 'gtcs-5', item: 'Garlic clove minced & mild red chili sliced', amount: '1 clove · 1 chili' },
      { id: 'gtcs-6', item: 'Roasted crushed peanuts & fresh cilantro', amount: '3 tbsp · 2 tbsp' },
    ],
    steps: [
      {
        stepNumber: 1,
        title: 'Smash & chop cucumbers',
        instruction:
          'Press cucumbers flat under the broad side of a chef’s knife until they crack slightly, then chop into rough, craggy bite-sized pieces.',
        durationMinutes: 3,
        chefTip: 'Craggy smashed surfaces hold sweet-tart dressing far better than smooth knife slices.',
      },
      {
        stepNumber: 2,
        title: 'Whisk sweet-sour-salty dressing',
        instruction:
          'Stir lime juice, fish sauce (or soy sauce), honey, minced garlic, and sliced red chili together until honey dissolves.',
        durationMinutes: 2,
      },
      {
        stepNumber: 3,
        title: 'Toss & chill briefly',
        instruction:
          'Toss smashed cucumbers vigorously with dressing and let sit 3 minutes so flavors soak into the edges.',
        durationMinutes: 3,
      },
      {
        stepNumber: 4,
        title: 'Top with peanuts & cilantro',
        instruction:
          'Transfer to a shallow plate (leaving excess liquid behind), scatter crushed roasted peanuts and cilantro leaves, and serve crunchy.',
        durationMinutes: 2,
      },
    ],
    pairingNote: 'Crisp balance alongside grilled chicken skewers, noodles, or Teriyaki Salmon.',
  },
];
