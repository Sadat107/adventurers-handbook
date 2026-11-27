export type LanguageCode =
  | 'en'
  | 'bn'
  | 'ar'
  | 'ur'
  | 'hi'
  | 'ms'
  | 'id'
  | 'tr'
  | 'es'
  | 'fr'
  | 'de';

export interface AppLanguage {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const APP_LANGUAGES: AppLanguage[] = [
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bangla', dir: 'ltr' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', dir: 'ltr' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', dir: 'ltr' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', dir: 'ltr' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', dir: 'ltr' },
];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';
export const LANGUAGE_STORAGE_KEY = 'adventurers-handbook-language';

export interface TranslationDictionary {
  // Navigation
  'nav.home': string;
  'nav.skills': string;
  'nav.presence': string;
  'nav.board': string;
  'nav.addPin': string;
  'nav.createPlus': string;
  'nav.profile': string;
  'nav.settings': string;
  'nav.signIn': string;
  'nav.logOut': string;

  // Homepage
  'home.hubBadge': string;
  'home.goodMorning': string;
  'home.goodAfternoon': string;
  'home.goodEvening': string;
  'home.heroSubtitle': string;
  'home.browseSkills': string;
  'home.createPinOrNote': string;
  'home.skillBranchesStat': string;
  'home.modulesDoneStat': string;
  'home.overallMasteryStat': string;
  'home.communityFeedStat': string;
  'home.yourSkillBranches': string;
  'home.yourSkillBranchesDesc': string;
  'home.viewAllSkills': string;
  'home.recentHighlights': string;
  'home.recentHighlightsDesc': string;
  'home.openBoard': string;

  // Skills
  'skills.title': string;
  'skills.subtitle': string;

  // Board
  'board.title': string;
  'board.subtitle': string;
  'board.publicFeed': string;
  'board.saved': string;
  'board.myPinsLink': string;
  'board.addPinNote': string;
  'board.searchPlaceholder': string;
  'board.allSkills': string;

  // Profile
  'profile.title': string;
  'profile.subtitle': string;
  'profile.settingsBtn': string;
  'profile.presenceBtn': string;
  'profile.myPins': string;
  'profile.myPinsDesc': string;
  'profile.all': string;
  'profile.public': string;
  'profile.private': string;

  // Settings
  'settings.title': string;
  'settings.subtitle': string;
  'settings.backToProfile': string;
  'settings.accountTitle': string;
  'settings.accountDesc': string;
  'settings.displayName': string;
  'settings.username': string;
  'settings.email': string;
  'settings.identification': string;
  'settings.saveSettings': string;
  'settings.languageTitle': string;
  'settings.languageDesc': string;
  'settings.languageLabel': string;
  'settings.themeTitle': string;
  'settings.themeDesc': string;
  'settings.fontTitle': string;
  'settings.fontDesc': string;
  'settings.presenceTitle': string;
  'settings.presenceDesc': string;
  'settings.countryLabel': string;
  'settings.fiqhLabel': string;
  'settings.installTitle': string;
  'settings.installDesc': string;
  'settings.installBtn': string;
  'settings.aboutTitle': string;
  'settings.portfolioBtn': string;
  'settings.dangerTitle': string;
  'settings.deleteBtn': string;

  // Presence
  'presence.title': string;
  'presence.subtitle': string;
  'presence.gregorianDate': string;
  'presence.hijriDate': string;
  'presence.prayerTimesTitle': string;
  'presence.fiqhLabel': string;
  'presence.countryLabel': string;
  'presence.nextWaqt': string;
  'presence.currentWaqt': string;
  'presence.compassTitle': string;
  'presence.modeHybrid': string;
  'presence.modeCardinal': string;
  'presence.modeQibla': string;
  'presence.enableCompass': string;
  'presence.useMyLocation': string;
  'presence.qiblaBearing': string;
  'presence.alignedQibla': string;
  'presence.desktopFallback': string;
  'presence.fajr': string;
  'presence.dhuhr': string;
  'presence.asr': string;
  'presence.maghrib': string;
  'presence.isha': string;
}

const en: TranslationDictionary = {
  'nav.home': 'Home',
  'nav.skills': 'Skills',
  'nav.presence': 'Presence',
  'nav.board': 'Board',
  'nav.addPin': 'Add Pin',
  'nav.createPlus': 'Create +',
  'nav.profile': 'Profile',
  'nav.settings': 'Settings',
  'nav.signIn': 'Sign In',
  'nav.logOut': 'Log Out',

  'home.hubBadge': 'Dynamic Skill Hub',
  'home.goodMorning': 'Good morning',
  'home.goodAfternoon': 'Good afternoon',
  'home.goodEvening': 'Good evening',
  'home.heroSubtitle':
    "Continue mastering Calligraphy, Qur'anic Arabic, Strength & Conditioning, Culinary Arts, and Painting & Sketching — all in one personal handbook.",
  'home.browseSkills': 'Browse All Skills',
  'home.createPinOrNote': 'Create Pin or Note',
  'home.skillBranchesStat': 'Skill Branches',
  'home.modulesDoneStat': 'Modules Done',
  'home.overallMasteryStat': 'Overall Mastery',
  'home.communityFeedStat': 'Community Feed',
  'home.yourSkillBranches': 'Your Skill Branches',
  'home.yourSkillBranchesDesc':
    'Choose a discipline to launch interactive tools, drills, and tracked modules.',
  'home.viewAllSkills': 'View All Skills',
  'home.recentHighlights': 'Recent Community Highlights',
  'home.recentHighlightsDesc':
    "Latest public pins, notes, and recipes shared across Adventurer's HandBook.",
  'home.openBoard': 'Open Board',

  'skills.title': 'All Skill Branches',
  'skills.subtitle':
    'Every discipline comes with interactive tools, structured modules, and community inspiration tailored to your pace.',

  'board.title': 'Community Inspiration Board',
  'board.subtitle':
    'Browse public pins, study notes, and blueprints shared by the community.',
  'board.publicFeed': 'Public Feed',
  'board.saved': 'Saved',
  'board.myPinsLink': 'My Private & Public Pins',
  'board.addPinNote': 'Add Pin / Note',
  'board.searchPlaceholder': 'Search titles, notes, #tags...',
  'board.allSkills': 'All Skills',

  'profile.title': 'Personal Hub',
  'profile.subtitle':
    'Your profile overview, daily focus clock, checklist, and public & private pins.',
  'profile.settingsBtn': 'Profile Settings',
  'profile.presenceBtn': 'Open Presence',
  'profile.myPins': 'My Pins',
  'profile.myPinsDesc':
    'All pins, notes, and hybrids created by you — including private entries hidden from the public Board.',
  'profile.all': 'All',
  'profile.public': 'Public',
  'profile.private': 'Private',

  'settings.title': 'Profile Settings',
  'settings.subtitle':
    'Customize your identity, language, theme palette, typography, and Presence defaults.',
  'settings.backToProfile': 'Back to Personal Hub',
  'settings.accountTitle': 'Account & Identification',
  'settings.accountDesc':
    'Your Identification controls gender-tailored tracks and cycle visibility inside the Workout branch.',
  'settings.displayName': 'Display Name',
  'settings.username': 'Username',
  'settings.email': 'Email Address',
  'settings.identification': 'Identification',
  'settings.saveSettings': 'Save Settings',
  'settings.languageTitle': 'Language',
  'settings.languageDesc':
    'Select a single display language for navigation, headings, and app controls.',
  'settings.languageLabel': 'App Language',
  'settings.themeTitle': 'Theme Palette',
  'settings.themeDesc':
    'Switch themes with instant live preview and automatic local & database sync.',
  'settings.fontTitle': 'Typography & Font Settings',
  'settings.fontDesc':
    'Adjust global text scale, pick a built-in typeface, or load any Google Font or stylesheet URL.',
  'settings.presenceTitle': 'Presence Preferences (Optional)',
  'settings.presenceDesc':
    'Optionally tailor Hijri crescent calibration and prayer calculation method. Defaults silently to Southeast Asia and Hanafi.',
  'settings.countryLabel': 'Country / Region',
  'settings.fiqhLabel': 'Fiqh School',
  'settings.installTitle': 'Install App',
  'settings.installDesc':
    "Install Adventurer's HandBook on your home screen for full-screen launch and offline support.",
  'settings.installBtn': 'Install App',
  'settings.aboutTitle': "About Adventurer's HandBook",
  'settings.portfolioBtn': 'Visit Creator Portfolio',
  'settings.dangerTitle': 'Danger Zone — Delete Account',
  'settings.deleteBtn': 'Delete Account',

  'presence.title': 'Presence',
  'presence.subtitle':
    'Daily Hijri calendar, astronomical prayer times, and switchable hybrid Qibla compass.',
  'presence.gregorianDate': 'Gregorian Date',
  'presence.hijriDate': 'Islamic (Hijri) Date',
  'presence.prayerTimesTitle': 'Daily Prayer Waqts',
  'presence.fiqhLabel': 'Fiqh School',
  'presence.countryLabel': 'Region',
  'presence.nextWaqt': 'Next Waqt',
  'presence.currentWaqt': 'Current Waqt',
  'presence.compassTitle': 'Hybrid Qibla & Cardinal Compass',
  'presence.modeHybrid': 'Hybrid',
  'presence.modeCardinal': 'Cardinal',
  'presence.modeQibla': 'Qibla',
  'presence.enableCompass': 'Enable Compass',
  'presence.useMyLocation': 'Use My Location',
  'presence.qiblaBearing': 'Qibla Bearing',
  'presence.alignedQibla': 'Aligned with Qibla',
  'presence.desktopFallback': 'Static directional reference (no live compass sensor detected)',
  'presence.fajr': 'Fajr',
  'presence.dhuhr': 'Dhuhr',
  'presence.asr': 'Asr',
  'presence.maghrib': 'Maghrib',
  'presence.isha': 'Isha',
};

const bn: TranslationDictionary = {
  'nav.home': 'হোম',
  'nav.skills': 'দক্ষতা',
  'nav.presence': 'উপস্থিতি',
  'nav.board': 'বোর্ড',
  'nav.addPin': 'পিন যোগ করুন',
  'nav.createPlus': 'তৈরি +',
  'nav.profile': 'প্রোফাইল',
  'nav.settings': 'সেটিংস',
  'nav.signIn': 'সাইন ইন',
  'nav.logOut': 'লগ আউট',

  'home.hubBadge': 'গতিশীল দক্ষতা হাব',
  'home.goodMorning': 'সুপ্রভাত',
  'home.goodAfternoon': 'শুভ অপরাহ্ণ',
  'home.goodEvening': 'শুভ সন্ধ্যা',
  'home.heroSubtitle':
    'ক্যালিগ্রাফি, কুরআনিক আরবি, ওয়ার্কআউট, রন্ধনশিল্প এবং অঙ্কন ও স্কেচিং অনুশীলন চালিয়ে যান — সবই এক ব্যক্তিগত হ্যান্ডবুকে।',
  'home.browseSkills': 'সব দক্ষতা দেখুন',
  'home.createPinOrNote': 'পিন বা নোট তৈরি করুন',
  'home.skillBranchesStat': 'দক্ষতার শাখা',
  'home.modulesDoneStat': 'সম্পন্ন মডিউল',
  'home.overallMasteryStat': 'সামগ্রিক দক্ষতা',
  'home.communityFeedStat': 'কমিউনিটি ফিড',
  'home.yourSkillBranches': 'আপনার দক্ষতার শাখাসমূহ',
  'home.yourSkillBranchesDesc':
    'ইন্টারেক্টিভ টুলস, অনুশীলন এবং মডিউল শুরু করতে একটি শাখা বেছে নিন।',
  'home.viewAllSkills': 'সব দক্ষতা',
  'home.recentHighlights': 'সাম্প্রতিক কমিউনিটি পোস্ট',
  'home.recentHighlightsDesc':
    'অ্যাডভেঞ্চারার্স হ্যান্ডবুকে শেয়ার করা সাম্প্রতিক পাবলিক পিন, নোট ও রেসিপি।',
  'home.openBoard': 'বোর্ড খুলুন',

  'skills.title': 'সকল দক্ষতার শাখা',
  'skills.subtitle':
    'প্রতিটি শাখায় রয়েছে ইন্টারেক্টিভ টুলস, সুশৃঙ্খল মডিউল এবং কমিউনিটি অনুপ্রেরণা।',

  'board.title': 'কমিউনিটি অনুপ্রেরণা বোর্ড',
  'board.subtitle':
    'সবার সাথে শেয়ার করা পাবলিক পিন, স্টাডি নোট এবং ব্লুপ্রিন্ট দেখুন।',
  'board.publicFeed': 'পাবলিক ফিড',
  'board.saved': 'সংরক্ষিত',
  'board.myPinsLink': 'আমার প্রাইভেট ও পাবলিক পিন',
  'board.addPinNote': 'পিন / নোট যোগ করুন',
  'board.searchPlaceholder': 'শিরোনাম, নোট, #ট্যাগ খুঁজুন...',
  'board.allSkills': 'সকল দক্ষতা',

  'profile.title': 'ব্যক্তিগত হাব',
  'profile.subtitle':
    'আপনার প্রোফাইল সারসংক্ষেপ, দৈনিক ঘড়ি, চেকলিস্ট এবং পাবলিক ও প্রাইভেট পিন।',
  'profile.settingsBtn': 'প্রোফাইল সেটিংস',
  'profile.presenceBtn': 'উপস্থিতি খুলুন',
  'profile.myPins': 'আমার পিনসমূহ',
  'profile.myPinsDesc':
    'আপনার তৈরি সকল পিন, নোট এবং হাইব্রিড — পাবলিক বোর্ড থেকে লুকানো প্রাইভেট পিনসহ।',
  'profile.all': 'সব',
  'profile.public': 'পাবলিক',
  'profile.private': 'প্রাইভেট',

  'settings.title': 'প্রোফাইল সেটিংস',
  'settings.subtitle':
    'আপনার পরিচয়, ভাষা, থিম, ফন্ট এবং উপস্থিতি পছন্দসমূহ কাস্টমাইজ করুন।',
  'settings.backToProfile': 'ব্যক্তিগত হাবে ফিরুন',
  'settings.accountTitle': 'অ্যাকাউন্ট ও পরিচয়',
  'settings.accountDesc':
    'আপনার পরিচয় ওয়ার্কআউট শাখায় প্রোগ্রাম ও সাইকেল ক্যালেন্ডারের দৃশ্যমানতা নির্ধারণ করে।',
  'settings.displayName': 'প্রদর্শন নাম',
  'settings.username': 'ইউজারনেম',
  'settings.email': 'ইমেইল ঠিকানা',
  'settings.identification': 'পরিচয়',
  'settings.saveSettings': 'সেটিংস সংরক্ষণ করুন',
  'settings.languageTitle': 'ভাষা',
  'settings.languageDesc':
    'নেভিগেশন, শিরোনাম এবং অ্যাপ কন্ট্রোলের জন্য একটি একক ভাষা নির্বাচন করুন।',
  'settings.languageLabel': 'অ্যাপের ভাষা',
  'settings.themeTitle': 'থিম প্যালেট',
  'settings.themeDesc':
    'তাৎক্ষণিক লাইভ প্রিভিউসহ পছন্দের থিম বেছে নিন।',
  'settings.fontTitle': 'টাইপোগ্রাফি ও ফন্ট সেটিংস',
  'settings.fontDesc':
    'টেক্সটের আকার পরিবর্তন করুন, বিল্ট-ইন ফন্ট বেছে নিন অথবা গুগল ফন্ট লোড করুন।',
  'settings.presenceTitle': 'উপস্থিতি পছন্দসমূহ (ঐচ্ছিক)',
  'settings.presenceDesc':
    'ঐচ্ছিকভাবে হিজরি তারিখ এবং নামাজের হিসাবের ফিকহ মাযহাব নির্বাচন করুন। ডিফল্ট: দক্ষিণ-পূর্ব এশিয়া ও হানাফি।',
  'settings.countryLabel': 'দেশ / অঞ্চল',
  'settings.fiqhLabel': 'ফিকহ মাযহাব',
  'settings.installTitle': 'অ্যাপ ইনস্টল করুন',
  'settings.installDesc':
    'ফুল-স্ক্রিন লঞ্চ ও অফলাইন সাপোর্টের জন্য আপনার হোম স্ক্রিনে ইনস্টল করুন।',
  'settings.installBtn': 'অ্যাপ ইনস্টল করুন',
  'settings.aboutTitle': 'অ্যাডভেঞ্চারার্স হ্যান্ডবুক সম্পর্কে',
  'settings.portfolioBtn': 'নির্মাতার পোর্টফোলিও দেখুন',
  'settings.dangerTitle': 'বিপদ অঞ্চল — অ্যাকাউন্ট মুছুন',
  'settings.deleteBtn': 'অ্যাকাউন্ট মুছে ফেলুন',

  'presence.title': 'উপস্থিতি',
  'presence.subtitle':
    'দৈনিক হিজরি ক্যালেন্ডার, নামাজের সময়সূচি এবং হাইব্রিড কিবলা কম্পাস।',
  'presence.gregorianDate': 'গ্রেগরীয় তারিখ',
  'presence.hijriDate': 'ইসলামিক (হিজরি) তারিখ',
  'presence.prayerTimesTitle': 'দৈনিক নামাজের ওয়াক্ত',
  'presence.fiqhLabel': 'ফিকহ মাযহাব',
  'presence.countryLabel': 'অঞ্চল',
  'presence.nextWaqt': 'পরবর্তী ওয়াক্ত',
  'presence.currentWaqt': 'চলমান ওয়াক্ত',
  'presence.compassTitle': 'হাইব্রিড কিবলা ও দিকনির্দেশক কম্পাস',
  'presence.modeHybrid': 'হাইব্রিড',
  'presence.modeCardinal': 'দিকনির্দেশক',
  'presence.modeQibla': 'কিবলা',
  'presence.enableCompass': 'কম্পাস চালু করুন',
  'presence.useMyLocation': 'আমার অবস্থান ব্যবহার করুন',
  'presence.qiblaBearing': 'কিবলার দিক',
  'presence.alignedQibla': 'কিবলার সাথে সামঞ্জস্যপূর্ণ',
  'presence.desktopFallback': 'স্থির দিকনির্দেশনা (লাইভ কম্পাস সেন্সর পাওয়া যায়নি)',
  'presence.fajr': 'ফজর',
  'presence.dhuhr': 'যোহর',
  'presence.asr': 'আসর',
  'presence.maghrib': 'মাগরিব',
  'presence.isha': 'এশা',
};

const partialTranslations: Record<Exclude<LanguageCode, 'en' | 'bn'>, Partial<TranslationDictionary>> = {
  ar: {
    'nav.home': 'الرئيسية',
    'nav.skills': 'المهارات',
    'nav.presence': 'الحضور',
    'nav.board': 'اللوحة',
    'nav.addPin': 'إضافة تثبيت',
    'nav.createPlus': 'إنشاء +',
    'nav.profile': 'الملف الشخصي',
    'nav.settings': 'الإعدادات',
    'nav.signIn': 'تسجيل الدخول',
    'nav.logOut': 'تسجيل الخروج',
    'home.goodMorning': 'صباح الخير',
    'home.goodAfternoon': 'مساء الخير',
    'home.goodEvening': 'مساء النور',
    'home.browseSkills': 'تصفح المهارات',
    'home.yourSkillBranches': 'فروع المهارات',
    'skills.title': 'جميع فروع المهارات',
    'board.title': 'لوحة الإلهام المجتمعية',
    'board.publicFeed': 'المنشورات العامة',
    'board.saved': 'المحفوظات',
    'profile.title': 'المركز الشخصي',
    'profile.settingsBtn': 'إعدادات الملف الشخصي',
    'profile.myPins': 'تثبيتاتي',
    'settings.title': 'إعدادات الملف الشخصي',
    'settings.languageTitle': 'اللغة',
    'settings.languageLabel': 'لغة التطبيق',
    'settings.saveSettings': 'حفظ الإعدادات',
    'settings.installTitle': 'تثبيت التطبيق',
    'settings.installBtn': 'تثبيت التطبيق',
    'settings.deleteBtn': 'حذف الحساب',
    'presence.title': 'الحضور',
    'presence.gregorianDate': 'التاريخ الميلادي',
    'presence.hijriDate': 'التاريخ الهجري',
    'presence.prayerTimesTitle': 'أوقات الصلاة اليومية',
    'presence.compassTitle': 'بوصلة القبلة الهجينة',
    'presence.modeHybrid': 'هجينة',
    'presence.modeCardinal': 'الجهات',
    'presence.modeQibla': 'القبلة',
    'presence.fajr': 'الفجر',
    'presence.dhuhr': 'الظهر',
    'presence.asr': 'العصر',
    'presence.maghrib': 'المغرب',
    'presence.isha': 'العشاء',
  },
  ur: {
    'nav.home': 'ہوم',
    'nav.skills': 'مہارتیں',
    'nav.presence': 'حاضری',
    'nav.board': 'بورڈ',
    'nav.addPin': 'پن شامل کریں',
    'nav.createPlus': 'نیا +',
    'nav.profile': 'پروفائل',
    'nav.settings': 'ترتیبات',
    'nav.signIn': 'سائن ان',
    'nav.logOut': 'لاگ آؤٹ',
    'home.goodMorning': 'صبح بخیر',
    'home.goodAfternoon': 'سہ پہر بخیر',
    'home.goodEvening': 'شام بخیر',
    'skills.title': 'تمام مہارتیں',
    'board.title': 'کمیونٹی بورڈ',
    'profile.title': 'ذاتی مرکز',
    'profile.settingsBtn': 'پروفائل ترتیبات',
    'profile.myPins': 'میرے پنز',
    'settings.title': 'پروفائل ترتیبات',
    'settings.languageTitle': 'زبان',
    'settings.languageLabel': 'ایپ کی زبان',
    'settings.saveSettings': 'ترتیبات محفوظ کریں',
    'settings.installTitle': 'ایپ انسٹال کریں',
    'settings.installBtn': 'ایپ انسٹال کریں',
    'presence.title': 'حاضری',
    'presence.gregorianDate': 'عیسوی تاریخ',
    'presence.hijriDate': 'ہجری تاریخ',
    'presence.prayerTimesTitle': 'نماز کے اوقات',
    'presence.compassTitle': 'ہائبرڈ قبلہ کمپاس',
    'presence.modeHybrid': 'ہائبرڈ',
    'presence.modeCardinal': 'سمت',
    'presence.modeQibla': 'قبلہ',
    'presence.fajr': 'فجر',
    'presence.dhuhr': 'ظہر',
    'presence.asr': 'عصر',
    'presence.maghrib': 'مغرب',
    'presence.isha': 'عشاء',
  },
  hi: {
    'nav.home': 'होम',
    'nav.skills': 'कौशल',
    'nav.presence': 'उपस्थिति',
    'nav.board': 'बोर्ड',
    'nav.addPin': 'पिन जोड़ें',
    'nav.createPlus': 'बनाएँ +',
    'nav.profile': 'प्रोफ़ाइल',
    'nav.settings': 'सेटिंग्स',
    'nav.signIn': 'साइन इन',
    'nav.logOut': 'लॉग आउट',
    'home.goodMorning': 'सुप्रभात',
    'home.goodAfternoon': 'शुभ दोपहर',
    'home.goodEvening': 'शुभ संध्या',
    'skills.title': 'सभी कौशल शाखाएँ',
    'board.title': 'समुदाय प्रेरणा बोर्ड',
    'profile.title': 'व्यक्तिगत केंद्र',
    'profile.settingsBtn': 'प्रोफ़ाइल सेटिंग्स',
    'profile.myPins': 'मेरे पिन',
    'settings.title': 'प्रोफ़ाइल सेटिंग्स',
    'settings.languageTitle': 'भाषा',
    'settings.languageLabel': 'ऐप भाषा',
    'settings.saveSettings': 'सेटिंग्स सहेजें',
    'settings.installTitle': 'ऐप इंस्टॉल करें',
    'settings.installBtn': 'ऐप इंस्टॉल करें',
    'presence.title': 'उपस्थिति',
    'presence.prayerTimesTitle': 'दैनिक प्रार्थना समय',
    'presence.compassTitle': 'हाइब्रिड किबला कम्पास',
    'presence.fajr': 'फ़ज्र',
    'presence.dhuhr': 'ज़ुहर',
    'presence.asr': 'असर',
    'presence.maghrib': 'मग़रिब',
    'presence.isha': 'ईशा',
  },
  ms: {
    'nav.home': 'Utama',
    'nav.skills': 'Kemahiran',
    'nav.presence': 'Kehadiran',
    'nav.board': 'Papan',
    'nav.addPin': 'Tambah Pin',
    'nav.createPlus': 'Cipta +',
    'nav.profile': 'Profil',
    'nav.settings': 'Tetapan',
    'nav.signIn': 'Log Masuk',
    'nav.logOut': 'Log Keluar',
    'home.goodMorning': 'Selamat pagi',
    'home.goodAfternoon': 'Selamat petang',
    'home.goodEvening': 'Selamat malam',
    'skills.title': 'Semua Cabang Kemahiran',
    'board.title': 'Papan Inspirasi Komuniti',
    'profile.title': 'Hab Peribadi',
    'profile.settingsBtn': 'Tetapan Profil',
    'profile.myPins': 'Pin Saya',
    'settings.title': 'Tetapan Profil',
    'settings.languageTitle': 'Bahasa',
    'settings.languageLabel': 'Bahasa Aplikasi',
    'settings.saveSettings': 'Simpan Tetapan',
    'settings.installTitle': 'Pasang Aplikasi',
    'settings.installBtn': 'Pasang Aplikasi',
    'presence.title': 'Kehadiran',
    'presence.gregorianDate': 'Tarikh Masihi',
    'presence.hijriDate': 'Tarikh Hijrah',
    'presence.prayerTimesTitle': 'Waktu Solat Harian',
    'presence.compassTitle': 'Kompas Kiblat Hibrid',
    'presence.modeHybrid': 'Hibrid',
    'presence.modeCardinal': 'Arah Mata Angin',
    'presence.modeQibla': 'Kiblat',
    'presence.fajr': 'Subuh',
    'presence.dhuhr': 'Zohor',
    'presence.asr': 'Asar',
    'presence.maghrib': 'Maghrib',
    'presence.isha': 'Isyak',
  },
  id: {
    'nav.home': 'Beranda',
    'nav.skills': 'Keahlian',
    'nav.presence': 'Kehadiran',
    'nav.board': 'Papan',
    'nav.addPin': 'Tambah Pin',
    'nav.createPlus': 'Buat +',
    'nav.profile': 'Profil',
    'nav.settings': 'Pengaturan',
    'nav.signIn': 'Masuk',
    'nav.logOut': 'Keluar',
    'home.goodMorning': 'Selamat pagi',
    'home.goodAfternoon': 'Selamat siang',
    'home.goodEvening': 'Selamat malam',
    'skills.title': 'Semua Cabang Keahlian',
    'board.title': 'Papan Inspirasi Komunitas',
    'profile.title': 'Pusat Pribadi',
    'profile.settingsBtn': 'Pengaturan Profil',
    'profile.myPins': 'Pin Saya',
    'settings.title': 'Pengaturan Profil',
    'settings.languageTitle': 'Bahasa',
    'settings.languageLabel': 'Bahasa Aplikasi',
    'settings.saveSettings': 'Simpan Pengaturan',
    'settings.installTitle': 'Pasang Aplikasi',
    'settings.installBtn': 'Pasang Aplikasi',
    'presence.title': 'Kehadiran',
    'presence.gregorianDate': 'Tanggal Masehi',
    'presence.hijriDate': 'Tanggal Hijriah',
    'presence.prayerTimesTitle': 'Jadwal Shalat Harian',
    'presence.compassTitle': 'Kompas Kiblat Hibrida',
    'presence.modeHybrid': 'Hibrida',
    'presence.modeCardinal': 'Kardinal',
    'presence.modeQibla': 'Kiblat',
    'presence.fajr': 'Subuh',
    'presence.dhuhr': 'Dzuhur',
    'presence.asr': 'Ashar',
    'presence.maghrib': 'Maghrib',
    'presence.isha': 'Isya',
  },
  tr: {
    'nav.home': 'Ana Sayfa',
    'nav.skills': 'Beceriler',
    'nav.presence': 'Huzur',
    'nav.board': 'Pano',
    'nav.addPin': 'Pin Ekle',
    'nav.createPlus': 'Oluştur +',
    'nav.profile': 'Profil',
    'nav.settings': 'Ayarlar',
    'nav.signIn': 'Giriş Yap',
    'nav.logOut': 'Çıkış Yap',
    'home.goodMorning': 'Günaydın',
    'home.goodAfternoon': 'İyi günler',
    'home.goodEvening': 'İyi akşamlar',
    'skills.title': 'Tüm Beceri Dalları',
    'board.title': 'Topluluk İlham Panosu',
    'profile.title': 'Kişisel Merkez',
    'profile.settingsBtn': 'Profil Ayarları',
    'profile.myPins': 'Pinlerim',
    'settings.title': 'Profil Ayarları',
    'settings.languageTitle': 'Dil',
    'settings.languageLabel': 'Uygulama Dili',
    'settings.saveSettings': 'Ayarları Kaydet',
    'settings.installTitle': 'Uygulamayı Yükle',
    'settings.installBtn': 'Uygulamayı Yükle',
    'presence.title': 'Huzur',
    'presence.gregorianDate': 'Miladi Tarih',
    'presence.hijriDate': 'Hicri Tarih',
    'presence.prayerTimesTitle': 'Günlük Namaz Vakitleri',
    'presence.compassTitle': 'Hibrit Kıble Pusulası',
    'presence.modeHybrid': 'Hibrit',
    'presence.modeCardinal': 'Ana Yönler',
    'presence.modeQibla': 'Kıble',
    'presence.fajr': 'İmsak',
    'presence.dhuhr': 'Öğle',
    'presence.asr': 'İkindi',
    'presence.maghrib': 'Akşam',
    'presence.isha': 'Yatsı',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.skills': 'Habilidades',
    'nav.presence': 'Presencia',
    'nav.board': 'Tablero',
    'nav.addPin': 'Añadir Pin',
    'nav.createPlus': 'Crear +',
    'nav.profile': 'Perfil',
    'nav.settings': 'Ajustes',
    'nav.signIn': 'Iniciar Sesión',
    'nav.logOut': 'Cerrar Sesión',
    'home.goodMorning': 'Buenos días',
    'home.goodAfternoon': 'Buenas tardes',
    'home.goodEvening': 'Buenas noches',
    'skills.title': 'Todas las Habilidades',
    'board.title': 'Tablero Comunitario',
    'profile.title': 'Centro Personal',
    'profile.settingsBtn': 'Ajustes del Perfil',
    'profile.myPins': 'Mis Pines',
    'settings.title': 'Ajustes del Perfil',
    'settings.languageTitle': 'Idioma',
    'settings.languageLabel': 'Idioma de la App',
    'settings.saveSettings': 'Guardar Ajustes',
    'settings.installTitle': 'Instalar App',
    'settings.installBtn': 'Instalar App',
    'presence.title': 'Presencia',
    'presence.gregorianDate': 'Fecha Gregoriana',
    'presence.hijriDate': 'Fecha Islámica (Hégira)',
    'presence.prayerTimesTitle': 'Horarios de Oración',
    'presence.compassTitle': 'Brújula Híbrida de Alquibla',
    'presence.modeHybrid': 'Híbrida',
    'presence.modeCardinal': 'Cardinal',
    'presence.modeQibla': 'Alquibla',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.skills': 'Compétences',
    'nav.presence': 'Présence',
    'nav.board': 'Tableau',
    'nav.addPin': 'Ajouter Épingle',
    'nav.createPlus': 'Créer +',
    'nav.profile': 'Profil',
    'nav.settings': 'Paramètres',
    'nav.signIn': 'Se connecter',
    'nav.logOut': 'Se déconnecter',
    'home.goodMorning': 'Bonjour',
    'home.goodAfternoon': 'Bon après-midi',
    'home.goodEvening': 'Bonsoir',
    'skills.title': 'Toutes les Compétences',
    'board.title': 'Tableau Communautaire',
    'profile.title': 'Espace Personnel',
    'profile.settingsBtn': 'Paramètres du Profil',
    'profile.myPins': 'Mes Épingles',
    'settings.title': 'Paramètres du Profil',
    'settings.languageTitle': 'Langue',
    'settings.languageLabel': "Langue de l'application",
    'settings.saveSettings': 'Enregistrer',
    'settings.installTitle': "Installer l'application",
    'settings.installBtn': "Installer l'application",
    'presence.title': 'Présence',
    'presence.gregorianDate': 'Date Grégorienne',
    'presence.hijriDate': 'Date Hégirienne',
    'presence.prayerTimesTitle': 'Horaires de Prière',
    'presence.compassTitle': 'Boussole Hybride Qibla',
    'presence.modeHybrid': 'Hybride',
    'presence.modeCardinal': 'Cardinale',
    'presence.modeQibla': 'Qibla',
  },
  de: {
    'nav.home': 'Start',
    'nav.skills': 'Fähigkeiten',
    'nav.presence': 'Präsenz',
    'nav.board': 'Pinnwand',
    'nav.addPin': 'Pin hinzufügen',
    'nav.createPlus': 'Neu +',
    'nav.profile': 'Profil',
    'nav.settings': 'Einstellungen',
    'nav.signIn': 'Anmelden',
    'nav.logOut': 'Abmelden',
    'home.goodMorning': 'Guten Morgen',
    'home.goodAfternoon': 'Guten Tag',
    'home.goodEvening': 'Guten Abend',
    'skills.title': 'Alle Fähigkeiten',
    'board.title': 'Community-Pinnwand',
    'profile.title': 'Persönlicher Bereich',
    'profile.settingsBtn': 'Profileinstellungen',
    'profile.myPins': 'Meine Pins',
    'settings.title': 'Profileinstellungen',
    'settings.languageTitle': 'Sprache',
    'settings.languageLabel': 'App-Sprache',
    'settings.saveSettings': 'Einstellungen speichern',
    'settings.installTitle': 'App installieren',
    'settings.installBtn': 'App installieren',
    'presence.title': 'Präsenz',
    'presence.gregorianDate': 'Gregorianisches Datum',
    'presence.hijriDate': 'Islamisches Datum (Hidschra)',
    'presence.prayerTimesTitle': 'Tägliche Gebetszeiten',
    'presence.compassTitle': 'Hybrider Qibla-Kompass',
    'presence.modeHybrid': 'Hybrid',
    'presence.modeCardinal': 'Himmelsrichtungen',
    'presence.modeQibla': 'Qibla',
  },
};

export type TranslationKey = keyof TranslationDictionary;

export function getTranslations(lang: LanguageCode): TranslationDictionary {
  if (lang === 'en') return en;
  if (lang === 'bn') return bn;
  return { ...en, ...partialTranslations[lang] };
}

export function normalizeLanguageCode(value: unknown): LanguageCode {
  if (typeof value === 'string' && APP_LANGUAGES.some(l => l.code === value)) {
    return value as LanguageCode;
  }
  return DEFAULT_LANGUAGE;
}
