'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  RefreshCw,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { getSkill } from '@/config/skills';
import {
  grammarConcepts,
  quranicVocabulary,
  QuranicVocabWord,
  tajweedRules,
  TajweedRule,
} from '@/config/curriculum/quranic-arabic';
import { toggleModuleComplete } from '@/lib/db/skillProgress';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { ProgressTracker } from '@/components/skills/ProgressTracker';
import { RelatedCommunityPosts } from '@/components/skills/RelatedCommunityPosts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

type BranchTab = 'vocabulary' | 'grammar' | 'tajweed' | 'flashcards';
type CardStatus = 'known' | 'review';
type DeckFilter = 'all' | 'review' | 'known';

export function QuranicArabicBranch() {
  const skill = getSkill('quranic-arabic')!;
  const { user } = useAuth();
  const { addToast } = useToastContext();
  const userKey = user?.id ?? 'guest';
  const flashcardStorageKey = `handbook-quranic-flashcards-${userKey}`;

  // Navigation tab
  const [activeTab, setActiveTab] = useState<BranchTab>('vocabulary');

  // Vocabulary search & filter
  const [vocabSearch, setVocabSearch] = useState('');
  const [posFilter, setPosFilter] = useState<'All' | QuranicVocabWord['partOfSpeech']>('All');

  // Grammar filter
  const [grammarBranch, setGrammarBranch] = useState<'All' | 'Nahw' | 'Sarf'>('All');

  // Tajweed category filter
  const [tajweedCategory, setTajweedCategory] = useState<'All' | TajweedRule['category']>('All');

  // Flashcard state
  const [cardStatuses, setCardStatuses] = useState<Record<string, CardStatus>>({});
  const [deckFilter, setDeckFilter] = useState<DeckFilter>('all');
  const [deckOrder, setDeckOrder] = useState<string[]>(() => quranicVocabulary.map(w => w.id));
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [progressRefreshKey, setProgressRefreshKey] = useState(0);

  // Load persisted flashcard review states per user
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(flashcardStorageKey);
      setCardStatuses(raw ? JSON.parse(raw) : {});
    } catch {
      setCardStatuses({});
    }
  }, [flashcardStorageKey]);

  const filteredVocab = useMemo(() => {
    const q = vocabSearch.trim().toLowerCase();
    return quranicVocabulary.filter(w => {
      if (posFilter !== 'All' && w.partOfSpeech !== posFilter) return false;
      if (!q) return true;
      return (
        w.arabic.includes(q) ||
        w.transliteration.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.root.includes(q)
      );
    });
  }, [vocabSearch, posFilter]);

  const filteredGrammar = useMemo(
    () =>
      grammarBranch === 'All'
        ? grammarConcepts
        : grammarConcepts.filter(c => c.branch === grammarBranch),
    [grammarBranch],
  );

  const filteredTajweed = useMemo(
    () =>
      tajweedCategory === 'All'
        ? tajweedRules
        : tajweedRules.filter(r => r.category === tajweedCategory),
    [tajweedCategory],
  );

  const flashcardDeck = useMemo(() => {
    const wordMap = new Map(quranicVocabulary.map(w => [w.id, w]));
    return deckOrder
      .map(id => wordMap.get(id))
      .filter((w): w is QuranicVocabWord => Boolean(w))
      .filter(w => {
        const status = cardStatuses[w.id];
        if (deckFilter === 'known') return status === 'known';
        if (deckFilter === 'review') return status !== 'known';
        return true;
      });
  }, [deckOrder, deckFilter, cardStatuses]);

  const safeIndex = flashcardDeck.length > 0 ? cardIndex % flashcardDeck.length : 0;
  const activeCard = flashcardDeck[safeIndex];

  const knownCount = useMemo(
    () => quranicVocabulary.filter(w => cardStatuses[w.id] === 'known').length,
    [cardStatuses],
  );
  const reviewCount = useMemo(
    () => quranicVocabulary.filter(w => cardStatuses[w.id] === 'review').length,
    [cardStatuses],
  );

  const markFlashcard = async (wordId: string, status: CardStatus) => {
    const nextStatuses = { ...cardStatuses, [wordId]: status };
    setCardStatuses(nextStatuses);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(flashcardStorageKey, JSON.stringify(nextStatuses));
    }

    setIsFlipped(false);
    if (flashcardDeck.length > 1) {
      setCardIndex(prev => (prev + 1) % flashcardDeck.length);
    }

    // Sync 'flashcard-review' module when at least 10 words are mastered or reviewed
    const totalTouched = Object.keys(nextStatuses).length;
    const totalKnown = Object.values(nextStatuses).filter(v => v === 'known').length;
    if (user?.id && (totalKnown >= 10 || totalTouched >= quranicVocabulary.length)) {
      const { error } = await toggleModuleComplete(
        user.id,
        'quranic-arabic',
        'flashcard-review',
        true,
        `Mastered ${totalKnown}/${quranicVocabulary.length} core Qur'anic words in Flashcard Review.`,
      );
      if (!error) {
        setProgressRefreshKey(k => k + 1);
      }
    }
  };

  const handleCompleteReviewModule = async () => {
    if (!user?.id) {
      addToast('info', 'Sign in to save progress', 'Sign in to sync flashcard mastery.');
      return;
    }
    const { error } = await toggleModuleComplete(
      user.id,
      'quranic-arabic',
      'flashcard-review',
      true,
      `Reviewed flashcards (${knownCount} mastered, ${reviewCount} queued for review).`,
    );
    if (error) {
      addToast('error', 'Failed to update progress', error.message);
      return;
    }
    setProgressRefreshKey(k => k + 1);
    addToast('success', 'Flashcard Review marked complete!', 'MashAllah — keep revisiting your review deck.');
  };

  const shuffleDeck = () => {
    const copy = [...deckOrder];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeckOrder(copy);
    setCardIndex(0);
    setIsFlipped(false);
  };

  const tabs: { id: BranchTab; label: string; count?: string }[] = [
    { id: 'vocabulary', label: 'Core Vocabulary', count: `${quranicVocabulary.length}` },
    { id: 'grammar', label: 'Nahw & Sarf Grammar', count: `${grammarConcepts.length}` },
    { id: 'tajweed', label: 'Tajweed Foundations', count: `${tajweedRules.length}` },
    { id: 'flashcards', label: 'Flashcard Review', count: `${knownCount}/${quranicVocabulary.length}` },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-emerald-50 via-teal-50/75 to-surface p-6 sm:p-8 dark:from-emerald-950/60 dark:via-teal-950/35 dark:to-surface">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">
                <BookOpen className="h-3.5 w-3.5" />
                Qur&apos;anic Arabic Studio
              </Badge>
              <Badge variant="outline">Vocabulary · Nahw &amp; Sarf · Tajweed</Badge>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
                {skill.title}
              </h1>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-2xl text-emerald-700 dark:text-emerald-400"
              >
                لِسَانٌ عَرَبِيٌّ مُّبِينٌ
              </span>
            </div>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {skill.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Words Mastered</p>
              <p className="mt-0.5 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {knownCount}/{quranicVocabulary.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Needs Review</p>
              <p className="mt-0.5 text-xl font-bold text-amber-600 dark:text-amber-400">
                {reviewCount}
              </p>
            </div>
          </div>
        </div>

        {/* Section Switcher Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 border-t border-border/60 pt-5">
          {tabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm',
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'border border-border bg-surface/90 text-text-muted hover:text-text',
              )}
            >
              <span>{tab.label}</span>
              {tab.count && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px]',
                    activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-border/60 text-text',
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Tab 1: Core Qur'anic Vocabulary */}
      {activeTab === 'vocabulary' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                type="search"
                value={vocabSearch}
                onChange={e => setVocabSearch(e.target.value)}
                placeholder="Search Arabic, transliteration, root, or meaning..."
                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-text focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Noun', 'Verb', 'Attribute', 'Particle'] as const).map(pos => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                    posFilter === pos
                      ? 'bg-primary text-white'
                      : 'border border-border bg-surface text-text-muted hover:text-text',
                  )}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVocab.map(word => {
              const status = cardStatuses[word.id];
              return (
                <Card key={word.id} hoverable className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="outline" size="sm">
                        {word.partOfSpeech}
                      </Badge>
                      <div className="flex items-center gap-1.5">
                        {status === 'known' && (
                          <Badge variant="success" size="sm">
                            <CheckCircle2 className="h-3 w-3" />
                            Known
                          </Badge>
                        )}
                        <Badge variant="primary" size="sm">
                          {word.frequency}× in Qur&apos;an
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-bg/60 px-4 py-3">
                      <div>
                        <p className="text-base font-bold text-text">{word.meaning}</p>
                        <p className="text-xs italic text-text-muted">{word.transliteration}</p>
                      </div>
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-3xl font-bold text-emerald-700 dark:text-emerald-400"
                      >
                        {word.arabic}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
                      <span>3-Letter Root:</span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-base font-semibold text-text"
                      >
                        {word.root}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 border-t border-border pt-3">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-lg text-text"
                    >
                      {word.exampleArabic}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-text-muted">
                      {word.exampleTranslation}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Tab 2: Essential Grammar (Nahw & Sarf) */}
      {activeTab === 'grammar' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-text">Essential Grammar (Nahw &amp; Sarf)</h2>
              <p className="text-sm text-text-muted">
                Sentence syntax (النحو) and root word morphology (الصرف) with Qur&apos;anic examples.
              </p>
            </div>
            <div className="flex gap-1.5">
              {(['All', 'Nahw', 'Sarf'] as const).map(branch => (
                <button
                  key={branch}
                  type="button"
                  onClick={() => setGrammarBranch(branch)}
                  className={cn(
                    'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    grammarBranch === branch
                      ? 'bg-primary text-white'
                      : 'border border-border bg-surface text-text-muted hover:text-text',
                  )}
                >
                  {branch}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {filteredGrammar.map(concept => (
              <Card key={concept.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant={concept.branch === 'Nahw' ? 'primary' : 'accent'} size="sm">
                        {concept.branch}
                      </Badge>
                      <CardTitle className="mt-2">{concept.title}</CardTitle>
                    </div>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl font-bold text-primary"
                    >
                      {concept.arabicTitle}
                    </span>
                  </div>
                  <CardDescription>{concept.summary}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-1.5 text-xs leading-relaxed text-text-muted">
                    {concept.keyRules.map((rule, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                      Interactive Verse Breakdowns
                    </h4>
                    {concept.interactiveExamples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-border bg-bg/60 p-3.5 space-y-1.5"
                      >
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-right text-xl text-text"
                        >
                          {ex.arabic}
                        </p>
                        <p className="text-xs font-medium text-primary">
                          {ex.transliteration} — &ldquo;{ex.translation}&rdquo;
                        </p>
                        <p className="rounded-lg bg-surface px-2.5 py-1.5 text-xs text-text-muted border border-border/60">
                          {ex.breakdown}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Tab 3: Tajweed Foundations */}
      {activeTab === 'tajweed' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-text">Tajweed Foundations</h2>
              <p className="text-sm text-text-muted">
                Core rules of articulation, nasal resonance, elongation, and stopping etiquette.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Noon Saakinah', 'Idgham', 'Ikhfa', 'Qalqalah', 'Madd', 'Waqf'] as const).map(
                cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTajweedCategory(cat)}
                    className={cn(
                      'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                      tajweedCategory === cat
                        ? 'bg-primary text-white'
                        : 'border border-border bg-surface text-text-muted hover:text-text',
                    )}
                  >
                    {cat}
                  </button>
                ),
              )}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {filteredTajweed.map(rule => (
              <Card key={rule.id} hoverable>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant="success" size="sm">
                        <Volume2 className="h-3 w-3" />
                        {rule.category}
                      </Badge>
                      <CardTitle className="mt-2">{rule.name}</CardTitle>
                    </div>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl font-bold text-emerald-700 dark:text-emerald-400"
                    >
                      {rule.arabicName}
                    </span>
                  </div>
                  <CardDescription>{rule.summary}</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {rule.letters && (
                    <div className="rounded-xl border border-border bg-bg/60 px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-text-muted">Key Letters / Marks: </span>
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-base font-semibold text-text"
                      >
                        {rule.letters}
                      </span>
                    </div>
                  )}

                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-text">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      How to apply:{' '}
                    </span>
                    {rule.howToApply}
                  </div>

                  <div className="rounded-xl border border-border bg-surface p-3.5">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-xl text-text"
                    >
                      {rule.exampleArabic}
                    </p>
                    <p className="mt-1 text-xs font-medium text-primary">
                      {rule.exampleTransliteration}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">{rule.exampleNote}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Tab 4: Interactive Flashcard Review Mode */}
      {activeTab === 'flashcards' && (
        <section className="space-y-5">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Layers className="h-5 w-5 text-primary" />
                    Interactive Vocabulary Flashcards
                  </CardTitle>
                  <CardDescription className="mt-1">
                    Click the card to reveal transliteration, 3-letter root, and Qur&apos;anic meaning.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Shuffle className="h-4 w-4" />}
                    onClick={shuffleDeck}
                  >
                    Shuffle
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={handleCompleteReviewModule}
                  >
                    Sync Review Progress
                  </Button>
                </div>
              </div>

              {/* Filter & Progress */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${quranicVocabulary.length})` },
                      {
                        id: 'review',
                        label: `Needs Review (${quranicVocabulary.length - knownCount})`,
                      },
                      { id: 'known', label: `Known (${knownCount})` },
                    ] as const
                  ).map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setDeckFilter(f.id);
                        setCardIndex(0);
                        setIsFlipped(false);
                      }}
                      className={cn(
                        'rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                        deckFilter === f.id
                          ? 'bg-primary text-white'
                          : 'border border-border bg-bg text-text-muted hover:text-text',
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs font-medium text-text-muted">
                  Card {flashcardDeck.length > 0 ? safeIndex + 1 : 0} of {flashcardDeck.length}
                </span>
              </div>
            </CardHeader>

            <CardContent>
              {!activeCard ? (
                <div className="rounded-2xl border border-dashed border-border py-12 text-center">
                  <Sparkles className="mx-auto h-8 w-8 text-emerald-500" />
                  <p className="mt-3 text-base font-semibold text-text">
                    {deckFilter === 'review'
                      ? 'MashAllah! Every word in this deck is marked Known.'
                      : 'No cards match this filter yet.'}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-4"
                    onClick={() => {
                      setDeckFilter('all');
                      setCardIndex(0);
                    }}
                  >
                    Show All Cards
                  </Button>
                </div>
              ) : (
                <div className="mx-auto max-w-xl space-y-5">
                  {/* Flip Card Container */}
                  <div style={{ perspective: '1200px' }}>
                    <motion.div
                      role="button"
                      tabIndex={0}
                      onClick={() => setIsFlipped(f => !f)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setIsFlipped(f => !f);
                        }
                      }}
                      animate={{ rotateY: isFlipped ? 180 : 0 }}
                      transition={{ duration: 0.45, ease: 'easeInOut' }}
                      style={{ transformStyle: 'preserve-3d' }}
                      className="relative min-h-[290px] w-full cursor-pointer rounded-3xl border border-border bg-gradient-to-br from-emerald-50/80 via-surface to-teal-50/60 shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:from-emerald-950/50 dark:via-surface dark:to-teal-950/30"
                    >
                      {/* Front Face */}
                      <div
                        style={{ backfaceVisibility: 'hidden' }}
                        className="absolute inset-0 flex flex-col items-center justify-between p-6 text-center"
                      >
                        <div className="flex w-full items-center justify-between">
                          <Badge variant="outline" size="sm">
                            {activeCard.partOfSpeech}
                          </Badge>
                          <Badge
                            variant={cardStatuses[activeCard.id] === 'known' ? 'success' : 'warning'}
                            size="sm"
                          >
                            {cardStatuses[activeCard.id] === 'known' ? 'Known' : 'Review'}
                          </Badge>
                        </div>

                        <div className="space-y-3">
                          <p
                            dir="rtl"
                            lang="ar"
                            className="font-arabic text-6xl font-bold text-text sm:text-7xl"
                          >
                            {activeCard.arabic}
                          </p>
                          <p className="text-xs text-text-muted">
                            Tap card to reveal root, transliteration &amp; meaning
                          </p>
                        </div>

                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                          <RotateCw className="h-3.5 w-3.5" />
                          Flip Card
                        </div>
                      </div>

                      {/* Back Face */}
                      <div
                        style={{
                          backfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)',
                        }}
                        className="absolute inset-0 flex flex-col justify-between p-6 text-center"
                      >
                        <div className="flex w-full items-center justify-between">
                          <Badge variant="primary" size="sm">
                            {activeCard.frequency}× in Qur&apos;an
                          </Badge>
                          <span
                            dir="rtl"
                            lang="ar"
                            className="font-arabic text-base font-semibold text-text-muted"
                          >
                            Root: {activeCard.root}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <p className="text-2xl font-bold text-text">{activeCard.meaning}</p>
                          <p className="text-sm font-medium italic text-primary">
                            {activeCard.transliteration}
                          </p>
                          <div className="mx-auto mt-3 max-w-md rounded-xl border border-border bg-bg/70 p-3">
                            <p
                              dir="rtl"
                              lang="ar"
                              className="font-arabic text-lg text-text"
                            >
                              {activeCard.exampleArabic}
                            </p>
                            <p className="mt-1 text-xs text-text-muted">
                              {activeCard.exampleTranslation}
                            </p>
                          </div>
                        </div>

                        <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-text-muted">
                          <RotateCw className="h-3.5 w-3.5" />
                          Tap to flip back
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<ChevronLeft className="h-4 w-4" />}
                      onClick={() => {
                        setIsFlipped(false);
                        setCardIndex(
                          prev => (prev - 1 + flashcardDeck.length) % flashcardDeck.length,
                        );
                      }}
                    >
                      Prev
                    </Button>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<RefreshCw className="h-4 w-4 text-amber-500" />}
                        onClick={() => markFlashcard(activeCard.id, 'review')}
                      >
                        Needs Review
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => markFlashcard(activeCard.id, 'known')}
                      >
                        Mark Known
                      </Button>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      rightIcon={<ChevronRight className="h-4 w-4" />}
                      onClick={() => {
                        setIsFlipped(false);
                        setCardIndex(prev => (prev + 1) % flashcardDeck.length);
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      )}

      {/* Progress Tracker */}
      <ProgressTracker
        skillSlug="quranic-arabic"
        skillTitle={skill.title}
        modules={skill.modules}
        externalRefreshKey={progressRefreshKey}
      />

      {/* Related Community Posts */}
      <RelatedCommunityPosts skillSlug="quranic-arabic" skillTitle={skill.title} />
    </div>
  );
}
