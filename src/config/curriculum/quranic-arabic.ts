export interface QuranicVocabWord {
  id: string;
  arabic: string;
  transliteration: string;
  root: string;
  meaning: string;
  frequency: number;
  partOfSpeech: 'Noun' | 'Verb' | 'Particle' | 'Attribute';
  exampleArabic: string;
  exampleTranslation: string;
}

export interface GrammarConcept {
  id: string;
  branch: 'Nahw' | 'Sarf';
  title: string;
  arabicTitle: string;
  summary: string;
  keyRules: string[];
  interactiveExamples: {
    arabic: string;
    transliteration: string;
    translation: string;
    breakdown: string;
  }[];
}

export interface TajweedRule {
  id: string;
  name: string;
  arabicName: string;
  category: 'Noon Saakinah' | 'Madd' | 'Qalqalah' | 'Idgham' | 'Ikhfa' | 'Waqf';
  letters?: string;
  summary: string;
  howToApply: string;
  exampleArabic: string;
  exampleTransliteration: string;
  exampleNote: string;
}

export const quranicVocabulary: QuranicVocabWord[] = [
  {
    id: 'allah',
    arabic: 'اللَّهُ',
    transliteration: 'Allāh',
    root: 'أ-ل-ه',
    meaning: 'God (The One True God)',
    frequency: 2699,
    partOfSpeech: 'Noun',
    exampleArabic: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    exampleTranslation: 'In the name of Allah, the Most Compassionate, Most Merciful.',
  },
  {
    id: 'rabb',
    arabic: 'رَبّ',
    transliteration: 'Rabb',
    root: 'ر-ب-ب',
    meaning: 'Lord, Sustainer, Nurturer',
    frequency: 975,
    partOfSpeech: 'Noun',
    exampleArabic: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    exampleTranslation: 'All praise belongs to Allah, Lord of all worlds.',
  },
  {
    id: 'qala',
    arabic: 'قَالَ',
    transliteration: 'Qāla',
    root: 'ق-و-ل',
    meaning: 'He said / spoke',
    frequency: 1722,
    partOfSpeech: 'Verb',
    exampleArabic: 'قَالَ رَبِّ اشْرَحْ لِي صَدْرِي',
    exampleTranslation: 'He said, "My Lord, expand for me my chest."',
  },
  {
    id: 'kana',
    arabic: 'كَانَ',
    transliteration: 'Kāna',
    root: 'ك-و-ن',
    meaning: 'He was / is (eternally)',
    frequency: 1358,
    partOfSpeech: 'Verb',
    exampleArabic: 'وَكَانَ اللَّهُ غَفُورًا رَّحِيمًا',
    exampleTranslation: 'And Allah is ever Forgiving and Merciful.',
  },
  {
    id: 'amana',
    arabic: 'آمَنَ',
    transliteration: 'Āmana',
    root: 'أ-م-ن',
    meaning: 'He believed / had faith',
    frequency: 879,
    partOfSpeech: 'Verb',
    exampleArabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا',
    exampleTranslation: 'O you who have believed...',
  },
  {
    id: 'alima',
    arabic: 'عَلِمَ',
    transliteration: 'ʿAlima',
    root: 'ع-ل-م',
    meaning: 'He knew / knowledge (ʿIlm)',
    frequency: 854,
    partOfSpeech: 'Verb',
    exampleArabic: 'وَعَلَّمَ آدَمَ الْأَسْمَاءَ كُلَّهَا',
    exampleTranslation: 'And He taught Adam the names — all of them.',
  },
  {
    id: 'ard',
    arabic: 'أَرْض',
    transliteration: 'Arḍ',
    root: 'أ-ر-ض',
    meaning: 'Earth, land, ground',
    frequency: 461,
    partOfSpeech: 'Noun',
    exampleArabic: 'خَلَقَ السَّمَاوَاتِ وَالْأَرْضَ',
    exampleTranslation: 'He created the heavens and the earth.',
  },
  {
    id: 'sama',
    arabic: 'سَمَاء',
    transliteration: 'Samāʾ',
    root: 'س-م-و',
    meaning: 'Sky, heaven',
    frequency: 310,
    partOfSpeech: 'Noun',
    exampleArabic: 'وَأَنزَلَ مِنَ السَّمَاءِ مَاءً',
    exampleTranslation: 'And He sent down rain from the sky.',
  },
  {
    id: 'rahma',
    arabic: 'رَحْمَة',
    transliteration: 'Raḥmah',
    root: 'ر-ح-م',
    meaning: 'Mercy, compassion',
    frequency: 339,
    partOfSpeech: 'Noun',
    exampleArabic: 'وَرَحْمَتِي وَسِعَتْ كُلَّ شَيْءٍ',
    exampleTranslation: 'My mercy encompasses all things.',
  },
  {
    id: 'huda',
    arabic: 'هُدًى',
    transliteration: 'Hudan',
    root: 'ه-د-ي',
    meaning: 'Guidance, direction',
    frequency: 316,
    partOfSpeech: 'Noun',
    exampleArabic: 'هُدًى لِّلْمُتَّقِينَ',
    exampleTranslation: 'A guidance for those conscious of Allah.',
  },
  {
    id: 'kitab',
    arabic: 'كِتَاب',
    transliteration: 'Kitāb',
    root: 'ك-ت-ب',
    meaning: 'Book, scripture, decree',
    frequency: 261,
    partOfSpeech: 'Noun',
    exampleArabic: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ',
    exampleTranslation: 'This is the Book about which there is no doubt.',
  },
  {
    id: 'ayah',
    arabic: 'آيَة',
    transliteration: 'Āyah',
    root: 'أ-ي-ي',
    meaning: 'Sign, miracle, verse',
    frequency: 382,
    partOfSpeech: 'Noun',
    exampleArabic: 'تِلْكَ آيَاتُ اللَّهِ نَتْلُوهَا عَلَيْكَ',
    exampleTranslation: 'Those are the signs of Allah We recite to you.',
  },
  {
    id: 'nas',
    arabic: 'نَاس',
    transliteration: 'Nās',
    root: 'أ-ن-س',
    meaning: 'Humankind, people',
    frequency: 241,
    partOfSpeech: 'Noun',
    exampleArabic: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    exampleTranslation: 'Say, "I seek refuge in the Lord of humankind."',
  },
  {
    id: 'nafs',
    arabic: 'نَفْس',
    transliteration: 'Nafs',
    root: 'ن-ف-س',
    meaning: 'Soul, self, person',
    frequency: 298,
    partOfSpeech: 'Noun',
    exampleArabic: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا',
    exampleTranslation: 'Allah does not burden a soul beyond its capacity.',
  },
  {
    id: 'qalb',
    arabic: 'قَلْب',
    transliteration: 'Qalb',
    root: 'ق-ل-ب',
    meaning: 'Heart, core',
    frequency: 132,
    partOfSpeech: 'Noun',
    exampleArabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    exampleTranslation: 'Verily, in the remembrance of Allah do hearts find rest.',
  },
  {
    id: 'dhikr',
    arabic: 'ذِكْر',
    transliteration: 'Dhikr',
    root: 'ذ-ك-ر',
    meaning: 'Remembrance, reminder',
    frequency: 292,
    partOfSpeech: 'Noun',
    exampleArabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ',
    exampleTranslation: 'So remember Me; I will remember you.',
  },
  {
    id: 'sabr',
    arabic: 'صَبْر',
    transliteration: 'Ṣabr',
    root: 'ص-ب-ر',
    meaning: 'Patience, steadfastness',
    frequency: 103,
    partOfSpeech: 'Noun',
    exampleArabic: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    exampleTranslation: 'Indeed, Allah is with the patient.',
  },
  {
    id: 'shukr',
    arabic: 'شُكْر',
    transliteration: 'Shukr',
    root: 'ش-ك-ر',
    meaning: 'Gratitude, thankfulness',
    frequency: 75,
    partOfSpeech: 'Noun',
    exampleArabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    exampleTranslation: 'If you are grateful, I will surely increase you.',
  },
  {
    id: 'haqq',
    arabic: 'حَقّ',
    transliteration: 'Ḥaqq',
    root: 'ح-ق-ق',
    meaning: 'Truth, right, reality',
    frequency: 287,
    partOfSpeech: 'Noun',
    exampleArabic: 'وَقُلْ جَاءَ الْحَقُّ',
    exampleTranslation: 'And say, "The truth has come."',
  },
  {
    id: 'nur',
    arabic: 'نُور',
    transliteration: 'Nūr',
    root: 'ن-و-ر',
    meaning: 'Light, illumination',
    frequency: 49,
    partOfSpeech: 'Noun',
    exampleArabic: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ',
    exampleTranslation: 'Allah is the Light of the heavens and the earth.',
  },
  {
    id: 'khalaqa',
    arabic: 'خَلَقَ',
    transliteration: 'Khalaqa',
    root: 'خ-ل-ق',
    meaning: 'He created',
    frequency: 261,
    partOfSpeech: 'Verb',
    exampleArabic: 'اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ',
    exampleTranslation: 'Recite in the name of your Lord who created.',
  },
  {
    id: 'anzala',
    arabic: 'أَنزَلَ',
    transliteration: 'Anzala',
    root: 'ن-ز-ل',
    meaning: 'He sent down / revealed',
    frequency: 293,
    partOfSpeech: 'Verb',
    exampleArabic: 'إِنَّا أَنزَلْنَاهُ فِي لَيْلَةِ الْقَدْرِ',
    exampleTranslation: 'Indeed, We sent it down during the Night of Decree.',
  },
  {
    id: 'amila',
    arabic: 'عَمِلَ',
    transliteration: 'ʿAmila',
    root: 'ع-م-ل',
    meaning: 'He worked / did deeds',
    frequency: 360,
    partOfSpeech: 'Verb',
    exampleArabic: 'وَعَمِلُوا الصَّالِحَاتِ',
    exampleTranslation: 'And did righteous deeds.',
  },
  {
    id: 'alim',
    arabic: 'عَلِيم',
    transliteration: 'ʿAlīm',
    root: 'ع-ل-م',
    meaning: 'All-Knowing',
    frequency: 162,
    partOfSpeech: 'Attribute',
    exampleArabic: 'إِنَّ اللَّهَ سَمِيعٌ عَلِيمٌ',
    exampleTranslation: 'Indeed, Allah is All-Hearing, All-Knowing.',
  },
];

export const grammarConcepts: GrammarConcept[] = [
  {
    id: 'kalimah-types',
    branch: 'Nahw',
    title: 'The 3 Word Types (Aqsam al-Kalimah)',
    arabicTitle: 'أقسام الكلمة',
    summary:
      'Every Arabic word falls into one of three categories: Ism (noun/adjective), Fiʿl (verb), or Ḥarf (particle/preposition).',
    keyRules: [
      'Ism (اِسْم): Names a person, place, idea, or attribute — accepts الـ (Al-) and tanwīn (ـٌ ـً ـٍ).',
      'Fiʿl (فِعْل): Expresses an action tied to past, present/future, or command.',
      'Ḥarf (حَرْف): Connectors like فِي (in), مِنْ (from), وَ (and) that carry meaning alongside other words.',
    ],
    interactiveExamples: [
      {
        arabic: 'بِسْمِ اللَّهِ',
        transliteration: 'Bismi-llāh',
        translation: 'In the name of Allah',
        breakdown: 'بِـ (Ḥarf: preposition "in/with") + اسْمِ (Ism: "name") + اللَّهِ (Ism: "Allah")',
      },
      {
        arabic: 'نَعْبُدُ وَنَسْتَعِينُ',
        transliteration: 'Naʿbudu wa nastaʿīn',
        translation: 'We worship and we ask for help',
        breakdown: 'نَعْبُدُ (Fiʿl: present plural) + وَ (Ḥarf: "and") + نَسْتَعِينُ (Fiʿl: Form X verb)',
      },
    ],
  },
  {
    id: 'irab-cases',
    branch: 'Nahw',
    title: 'Case Endings (Al-Iʿrāb)',
    arabicTitle: 'الإعراب',
    summary:
      'The vowel ending on a noun reveals its grammatical role in the sentence — whether it is the doer, object, or follows a preposition.',
    keyRules: [
      'Rafʿ (رَفْع) — marked by Ḍammah (ـُ / ـٌ): usually the subject or doer (Fāʿil).',
      'Naṣb (نَصْب) — marked by Fatḥah (ـَ / ـً): usually the direct object (Mafʿūl bihi).',
      'Jarr (جَرّ) — marked by Kasrah (ـِ / ـٍ): follows prepositions (فِي، عَلَى، لِـ) or possession (Iḍāfah).',
    ],
    interactiveExamples: [
      {
        arabic: 'أَنزَلَ اللَّهُ الْكِتَابَ',
        transliteration: 'Anzala Allāhu al-kitāba',
        translation: 'Allah revealed the Book',
        breakdown: 'اللَّهُ ends in Ḍammah (Rafʿ = Doer) · الْكِتَابَ ends in Fatḥah (Naṣb = Object)',
      },
      {
        arabic: 'فِي كِتَابٍ مَّكْنُونٍ',
        transliteration: 'Fī kitābin maknūnin',
        translation: 'In a well-preserved Book',
        breakdown: 'فِي triggers Jarr (Kasrah tanwīn ـٍ) on كِتَابٍ and its adjective مَّكْنُونٍ',
      },
    ],
  },
  {
    id: 'trilateral-roots',
    branch: 'Sarf',
    title: 'Trilateral Root & Pattern System',
    arabicTitle: 'الميزان الصرفي',
    summary:
      'Arabic builds entire families of related words by slotting a 3-letter root (e.g., ف-ع-ل) into rhythmic vowel and prefix patterns.',
    keyRules: [
      'Root letters carry the core concept (e.g. س-ل-م = peace/safety/submission).',
      'Pattern فَاعِل (Fāʿil) = Doer (سَالِم / كَاتِب / عَالِم).',
      'Pattern مَفْعُول (Mafʿūl) = Receiver (مَكْتُوب = written, مَعْلُوم = known).',
    ],
    interactiveExamples: [
      {
        arabic: 'سَلَمَ ← سَلَام ← إِسْلَام ← مُسْلِم',
        transliteration: 'Salima → Salām → Islām → Muslim',
        translation: 'Be safe → Peace → Submission → One who submits',
        breakdown: 'All four words share the exact same 3-letter root س-ل-م (s-l-m).',
      },
      {
        arabic: 'غَفَرَ ← غَفُور ← غَفَّار ← اسْتَغْفَرَ',
        transliteration: 'Ghafara → Ghafūr → Ghaffār → Istaghfara',
        translation: 'Forgave → Ever-Forgiving → Oft-Forgiving → Sought forgiveness',
        breakdown: 'Root غ-ف-ر (gh-f-r): Form X (اسْتَـ) adds the meaning of "seeking".',
      },
    ],
  },
  {
    id: 'verb-forms',
    branch: 'Sarf',
    title: 'Essential Verb Forms (Awzān)',
    arabicTitle: 'أوزان الأفعال',
    summary:
      'Recognizing common verb templates (Forms I–X) immediately unlocks tense, agency, and nuance in Qur’anic verses.',
    keyRules: [
      'Form I (فَعَلَ): Base root action — عَلِمَ (he knew).',
      'Form II (فَعَّلَ): Intensive or teaching — عَلَّمَ (he taught).',
      'Form IV (أَفْعَلَ): Causative — أَنْزَلَ (he sent down).',
      'Form X (اسْتَفْعَلَ): Seeking/requesting — اسْتَغْفَرَ (he sought forgiveness).',
    ],
    interactiveExamples: [
      {
        arabic: 'عَلَّمَ الْإِنسَانَ مَا لَمْ يَعْلَمْ',
        transliteration: 'ʿAllama al-insāna mā lam yaʿlam',
        translation: 'Taught humankind that which they knew not',
        breakdown: 'عَلَّمَ (Form II: "taught") vs يَعْلَمْ (Form I present jussive: "knew")',
      },
    ],
  },
];

export const tajweedRules: TajweedRule[] = [
  {
    id: 'noon-saakinah-izhar',
    name: 'Noon Saakinah — Iẓhār (Clear Pronunciation)',
    arabicName: 'إظهار',
    category: 'Noon Saakinah',
    letters: 'ء هـ ع ح غ خ',
    summary:
      'When a vowelless Noon (نْ) or Tanwīn (ـً ـٍ ـٌ) is followed by one of the 6 throat letters, pronounce the Noon clearly without nasal prolongation.',
    howToApply: 'Touch the tip of the tongue cleanly to the upper gum ridge without extra ghunnah.',
    exampleArabic: 'مَنْ آمَنَ · عَلِيمٌ حَكِيمٌ',
    exampleTransliteration: 'Man āmana · ʿAlīmun ḥakīm',
    exampleNote: 'Noon in مَنْ is followed by Hamza (ء), so it is pronounced crisply.',
  },
  {
    id: 'idgham',
    name: 'Idghām (Merging)',
    arabicName: 'إدغام',
    category: 'Idgham',
    letters: 'ي ر م ل و ن (يَرْمَلُون)',
    summary:
      'Merges Noon Saakinah or Tanwīn seamlessly into the following letter from يَرْمَلُون. With غُنَّة (nasal 2 counts) for ي ن م و, and without ghunnah for ل ر.',
    howToApply: 'Hold the nasal sound for 2 counts on ي ن م و; skip the Noon cleanly into ل or ر.',
    exampleArabic: 'مَن يَقُولُ · غَفُورٌ رَّحِيمٌ',
    exampleTransliteration: 'May-yaqūlu · Ghafūrur-raḥīm',
    exampleNote: 'Tanwīn before ر merges completely without nasalization.',
  },
  {
    id: 'ikhfa',
    name: 'Ikhfāʾ (Soft Concealment)',
    arabicName: 'إخفاء',
    category: 'Ikhfa',
    letters: '15 letters (ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك)',
    summary:
      'A gentle nasal bridge (2 counts) between Iẓhār and Idghām where the tongue hovers near the next letter’s articulation point without fully touching.',
    howToApply: 'Maintain a 2-count nasal resonance while preparing the mouth for the upcoming letter.',
    exampleArabic: 'مِن شَرِّ · كُنتُمْ',
    exampleTransliteration: 'Min sharri · Kuntum',
    exampleNote: 'Keep the tongue slightly hovering near ش or ت while holding the ghunnah.',
  },
  {
    id: 'qalqalah',
    name: 'Qalqalah (Echoing Bounce)',
    arabicName: 'قلقلة',
    category: 'Qalqalah',
    letters: 'ق ط ب ج د (قُطْبُ جَدّ)',
    summary:
      'Produces a crisp echoing release when any of the 5 Qalqalah letters carries a Sukūn (ْ) or when stopping upon it.',
    howToApply: 'Release the blocked airflow immediately without adding a full Fatḥah or Kasrah vowel.',
    exampleArabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ · وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
    exampleTransliteration: 'Qul huwa Allāhu aḥad · ...idhā waqab',
    exampleNote: 'Stronger bounce (Qalqalah Kubrā) when stopping at the end of an āyah.',
  },
  {
    id: 'madd',
    name: 'Madd (Natural & Secondary Elongation)',
    arabicName: 'المد',
    category: 'Madd',
    letters: 'ا و ي (Alif after Fatḥah, Waw after Ḍammah, Ya after Kasrah)',
    summary:
      'Lengthens vowel sounds smoothly for 2 counts (Madd Ṭabīʿī) or 4–6 counts when followed by Hamza (ء) or Sukūn.',
    howToApply: 'Count steady beats (ḥarakāt) evenly without wavering pitch or cutting vowels short.',
    exampleArabic: 'قَالُوا · جَاءَ نَصْرُ اللَّهِ · وَلَا الضَّالِّينَ',
    exampleTransliteration: 'Qālū (2) · Jāʾa (4–5) · Wa lā aḍ-ḍāllīn (6)',
    exampleNote: 'Madd Lāzim (6 counts) occurs in الضَّالِّينَ before the doubled Lām.',
  },
  {
    id: 'waqf',
    name: 'Waqf (Stopping Symbols & Etiquette)',
    arabicName: 'الوقف',
    category: 'Waqf',
    letters: 'مـ (Must stop) · لا (Do not stop) · ج (Permissible) · قلى (Prefer stop) · صلى (Prefer continue)',
    summary:
      'Muṣḥaf pause symbols preserve complete meaning so verses are never broken mid-thought.',
    howToApply: 'When stopping, drop the final short vowel into a Sukūn (except double Fatḥah ـً, which becomes Alif).',
    exampleArabic: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ',
    exampleTransliteration: 'Stop on one of the paired ۛ symbols, not both',
    exampleNote: 'Paired three-dot markers (Muʿānaqah) invite pausing at either spot.',
  },
];
