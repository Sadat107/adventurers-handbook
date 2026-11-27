'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  Flame,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Users,
  Utensils,
} from 'lucide-react';
import { PageShell } from '@/components/layout/PageShell';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ProgressTracker } from '@/components/skills/ProgressTracker';
import { RelatedCommunityPosts } from '@/components/skills/RelatedCommunityPosts';
import { useAuth } from '@/lib/hooks/useAuth';
import { getSkillProgress, toggleModuleComplete } from '@/lib/db/skillProgress';
import { getSkill } from '@/config/skills';
import {
  CULINARY_RECIPES,
  CUISINE_GUIDES,
  CuisineId,
  Recipe,
} from '@/config/curriculum/culinary';
import { cn } from '@/lib/utils';

type CulinaryTab = CuisineId | 'favorites';
type ServingMultiplier = 1 | 2 | 4;

const SERVING_MULTIPLIERS: ServingMultiplier[] = [1, 2, 4];

const TAB_CONFIG: { id: CulinaryTab; label: string }[] = [
  { id: 'bengali', label: 'Bengali' },
  { id: 'pakistani', label: 'Pakistani' },
  { id: 'british', label: 'British' },
  { id: 'turkish', label: 'Turkish' },
  { id: 'global', label: 'Global' },
  { id: 'favorites', label: 'Saved Favorites' },
];

const UNICODE_FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

function parseQuantityToken(token: string): { value: number; isFraction: boolean } | null {
  const trimmed = token.trim();
  if (!trimmed) return null;

  const mixedUnicode = trimmed.match(/^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/);
  if (mixedUnicode) {
    return {
      value: Number(mixedUnicode[1]) + (UNICODE_FRACTIONS[mixedUnicode[2]] ?? 0),
      isFraction: true,
    };
  }

  if (trimmed in UNICODE_FRACTIONS) {
    return { value: UNICODE_FRACTIONS[trimmed], isFraction: true };
  }

  const mixedFraction = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedFraction) {
    const den = Number(mixedFraction[3]);
    if (den === 0) return null;
    return {
      value: Number(mixedFraction[1]) + Number(mixedFraction[2]) / den,
      isFraction: true,
    };
  }

  const simpleFraction = trimmed.match(/^(\d+)\/(\d+)$/);
  if (simpleFraction) {
    const den = Number(simpleFraction[2]);
    if (den === 0) return null;
    return { value: Number(simpleFraction[1]) / den, isFraction: true };
  }

  const num = Number(trimmed);
  if (!Number.isFinite(num)) return null;
  return { value: num, isFraction: false };
}

function formatScaledValue(value: number, preferFraction: boolean): string {
  const roundedInt = Math.round(value);
  if (Math.abs(value - roundedInt) < 0.01) {
    return String(roundedInt);
  }

  if (preferFraction) {
    const whole = Math.floor(value + 0.001);
    const rem = value - whole;
    for (const den of [2, 3, 4, 8]) {
      const num = Math.round(rem * den);
      if (num > 0 && num < den && Math.abs(rem - num / den) < 0.015) {
        return whole > 0 ? `${whole} ${num}/${den}` : `${num}/${den}`;
      }
    }
  }

  return String(Number(value.toFixed(2)));
}

function scaleIngredientAmount(amount: string, multiplier: ServingMultiplier): string {
  if (multiplier === 1) return amount;
  if (/^(to taste|to garnish|a pinch|pinch|as needed|optional)$/i.test(amount.trim())) {
    return amount;
  }

  const parts = amount.split(/(\([^)]*\beach\b[^)]*\))/gi);
  return parts
    .map(part => {
      if (/^\([^)]*\beach\b[^)]*\)$/i.test(part)) return part;
      return part.replace(
        /(?<![a-zA-Z_])(\d+\s+\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\/\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])(?!["″]|-inch\b)/g,
        match => {
          const parsed = parseQuantityToken(match);
          if (!parsed) return match;
          return formatScaledValue(parsed.value * multiplier, parsed.isFraction);
        },
      );
    })
    .join('');
}

function formatStepTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CulinaryBranch() {
  const { user } = useAuth();
  const skill = getSkill('culinary');

  const [activeTab, setActiveTab] = useState<CulinaryTab>('bengali');
  const [guideExpanded, setGuideExpanded] = useState<boolean>(true);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(CULINARY_RECIPES[0].id);

  // Saved Favorites (localStorage + skill_progress 'favorites' notes sync)
  const favStorageKey = `handbook-culinary-favorites-${user?.id ?? 'guest'}`;
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [progressRefreshKey, setProgressRefreshKey] = useState<number>(0);

  useEffect(() => {
    let active = true;

    const loadFavorites = async () => {
      let localFavs: string[] = [];
      if (typeof window !== 'undefined') {
        try {
          const raw = window.localStorage.getItem(favStorageKey);
          if (raw) localFavs = JSON.parse(raw) as string[];
        } catch {
          localFavs = [];
        }
      }

      if (user?.id) {
        try {
          const progress = await getSkillProgress(user.id, 'culinary');
          const favRecord = progress.find(p => p.module_id === 'favorites');
          if (favRecord?.notes) {
            const parsed = JSON.parse(favRecord.notes) as string[];
            if (Array.isArray(parsed)) {
              const merged = Array.from(new Set([...parsed, ...localFavs]));
              if (active) setFavoriteIds(merged);
              if (typeof window !== 'undefined') {
                window.localStorage.setItem(favStorageKey, JSON.stringify(merged));
              }
              return;
            }
          }
        } catch {
          // fall back to local favorites if remote/JSON unavailable
        }
      }

      if (active) setFavoriteIds(localFavs);
    };

    loadFavorites();
    return () => {
      active = false;
    };
  }, [user?.id, favStorageKey]);

  const toggleFavorite = async (recipeId: string) => {
    const isFav = favoriteIds.includes(recipeId);
    const next = isFav
      ? favoriteIds.filter(id => id !== recipeId)
      : [...favoriteIds, recipeId];

    setFavoriteIds(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(favStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }

    if (user?.id) {
      await toggleModuleComplete(
        user.id,
        'culinary',
        'favorites',
        next.length > 0,
        JSON.stringify(next),
      );
      setProgressRefreshKey(k => k + 1);
    }
  };

  // Filtered recipes per tab
  const visibleRecipes = useMemo<Recipe[]>(() => {
    if (activeTab === 'favorites') {
      return CULINARY_RECIPES.filter(r => favoriteIds.includes(r.id));
    }
    return CULINARY_RECIPES.filter(r => r.cuisine === activeTab);
  }, [activeTab, favoriteIds]);

  useEffect(() => {
    if (visibleRecipes.length > 0 && !visibleRecipes.some(r => r.id === selectedRecipeId)) {
      setSelectedRecipeId(visibleRecipes[0].id);
    }
  }, [visibleRecipes, selectedRecipeId]);

  const activeRecipe = useMemo<Recipe | null>(
    () => visibleRecipes.find(r => r.id === selectedRecipeId) ?? visibleRecipes[0] ?? null,
    [visibleRecipes, selectedRecipeId],
  );

  // Interactive ingredient checklist persisted in localStorage
  const ingredientStorageKey = `handbook-culinary-ingredients-${user?.id ?? 'guest'}`;
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(ingredientStorageKey);
      setCheckedIngredients(raw ? (JSON.parse(raw) as Record<string, boolean>) : {});
    } catch {
      setCheckedIngredients({});
    }
  }, [ingredientStorageKey]);

  const persistIngredients = (next: Record<string, boolean>) => {
    setCheckedIngredients(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(ingredientStorageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
  };

  const toggleIngredient = (id: string) => {
    persistIngredients({ ...checkedIngredients, [id]: !checkedIngredients[id] });
  };

  const resetRecipeIngredients = (recipe: Recipe) => {
    const next = { ...checkedIngredients };
    for (const ing of recipe.ingredients) delete next[ing.id];
    persistIngredients(next);
  };

  // Step-by-step cooking mode + step countdown helper + serving multiplier
  const [cookingMode, setCookingMode] = useState<'step-by-step' | 'overview'>('step-by-step');
  const [servingMultiplier, setServingMultiplier] = useState<ServingMultiplier>(1);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [completedCooking, setCompletedCooking] = useState<boolean>(false);

  const [stepSecondsLeft, setStepSecondsLeft] = useState<number>(0);
  const [stepTimerRunning, setStepTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    setCurrentStepIdx(0);
    setCompletedCooking(false);
    setStepTimerRunning(false);
    const firstDur = activeRecipe?.steps[0]?.durationMinutes;
    setStepSecondsLeft(firstDur ? firstDur * 60 : 0);
  }, [activeRecipe?.id]);

  const activeStep = activeRecipe?.steps[currentStepIdx] ?? null;

  useEffect(() => {
    setStepTimerRunning(false);
    setStepSecondsLeft(activeStep?.durationMinutes ? activeStep.durationMinutes * 60 : 0);
  }, [currentStepIdx, activeStep?.durationMinutes]);

  useEffect(() => {
    if (!stepTimerRunning) return;
    const id = window.setInterval(() => {
      setStepSecondsLeft(prev => {
        if (prev > 1) return prev - 1;
        setStepTimerRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stepTimerRunning]);

  const activeGuide = activeTab !== 'favorites' ? CUISINE_GUIDES[activeTab] : null;

  return (
    <PageShell>
      <div className="space-y-6">
        {/* Header + Cuisine Filter Tabs */}
        <Card className="overflow-hidden border-primary/20 bg-gradient-to-br from-surface via-surface to-accent/5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="accent" size="md">
                  <ChefHat className="h-3.5 w-3.5" />
                  {skill?.title ?? 'Culinary Arts'}
                </Badge>
                <Badge variant="outline" size="sm">
                  {CULINARY_RECIPES.length} Authentic Recipes
                </Badge>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-text sm:text-3xl">
                World Kitchen &amp; Technique Atelier
              </h1>
              <p className="max-w-2xl text-sm text-text-muted">
                {skill?.description ??
                  'Explore regional spice craft, classic techniques, interactive ingredient mise-en-place, and guided cooking mode.'}
              </p>
            </div>

            {/* Filterable Cuisine Tabs */}
            <div
              role="tablist"
              aria-label="Cuisine category tabs"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-bg p-1"
            >
              {TAB_CONFIG.map(tab => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
                      selected
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-text-muted hover:bg-surface hover:text-text',
                    )}
                  >
                    {tab.id === 'favorites' && <Bookmark className="h-3.5 w-3.5" />}
                    {tab.label}
                    {tab.id === 'favorites' && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.2 text-[10px] font-semibold',
                          selected ? 'bg-white/20 text-white' : 'bg-border text-text',
                        )}
                      >
                        {favoriteIds.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Authentic Technique & Spice Guide Banner per Cuisine */}
        {activeGuide && (
          <Card className="border-amber-500/25 bg-amber-500/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="warning" size="sm">
                    <Sparkles className="h-3 w-3" /> Technique &amp; Spice Guide
                  </Badge>
                  <span className="text-sm font-semibold text-text">{activeGuide.label}</span>
                </div>
                <p className="text-xs text-text-muted">{activeGuide.tagline}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setGuideExpanded(e => !e)}
                rightIcon={
                  guideExpanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )
                }
              >
                {guideExpanded ? 'Hide Guide' : 'Show Guide'}
              </Button>
            </div>

            {guideExpanded && (
              <div className="mt-4 space-y-4 border-t border-amber-500/20 pt-4">
                <p className="text-xs leading-relaxed text-text">{activeGuide.bannerSummary}</p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-border bg-surface p-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Key Spices &amp; Pantry
                    </h3>
                    <div className="space-y-2">
                      {activeGuide.keySpicesAndPantry.map(item => (
                        <div key={item.name} className="text-xs">
                          <span className="font-semibold text-text">{item.name}: </span>
                          <span className="text-text-muted">{item.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-border bg-surface p-3.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                      Signature Techniques
                    </h3>
                    <div className="space-y-2">
                      {activeGuide.signatureTechniques.map(tech => (
                        <div key={tech.title} className="text-xs">
                          <span className="font-semibold text-text">{tech.title}: </span>
                          <span className="text-text-muted">{tech.detail}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Recipe List + Interactive Cooking Workspace */}
        {visibleRecipes.length === 0 ? (
          <Card className="py-12 text-center">
            <Bookmark className="mx-auto h-10 w-10 text-text-muted/60" />
            <h2 className="mt-3 text-lg font-semibold text-text">No Saved Recipes Yet</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">
              Browse Bengali, Pakistani, British, Turkish, or Global recipes and click the bookmark button to save your favorites here.
            </p>
            <Button
              className="mt-4"
              variant="primary"
              size="sm"
              onClick={() => setActiveTab('bengali')}
            >
              Explore Recipes
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Recipe Selector List */}
            <div className="space-y-3 lg:col-span-4">
              {visibleRecipes.map(recipe => {
                const isSelected = activeRecipe?.id === recipe.id;
                const isFav = favoriteIds.includes(recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className={cn(
                      'rounded-2xl border p-4 transition-all',
                      isSelected
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border bg-surface hover:border-primary/40',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedRecipeId(recipe.id)}
                        className="flex-1 text-left"
                      >
                        <span className="text-[11px] font-medium text-primary">
                          {recipe.originLabel}
                        </span>
                        <h3 className="mt-0.5 text-base font-semibold text-text">
                          {recipe.title}
                        </h3>
                        {recipe.nativeName && (
                          <p className="text-xs text-text-muted">{recipe.nativeName}</p>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label={isFav ? `Remove ${recipe.title} from favorites` : `Save ${recipe.title} to favorites`}
                        onClick={() => toggleFavorite(recipe.id)}
                        className={cn(
                          'rounded-lg p-1.5 transition-colors',
                          isFav
                            ? 'bg-rose-500/15 text-rose-500'
                            : 'text-text-muted hover:bg-border/40 hover:text-text',
                        )}
                      >
                        <Bookmark className={cn('h-4 w-4', isFav && 'fill-current')} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedRecipeId(recipe.id)}
                      className="mt-2.5 flex w-full flex-wrap items-center gap-2 text-left text-xs text-text-muted"
                    >
                      <Badge variant="outline" size="sm">
                        <Clock className="h-3 w-3" /> {recipe.prepMinutes + recipe.cookMinutes}m
                      </Badge>
                      <Badge
                        variant={
                          recipe.difficulty === 'Beginner'
                            ? 'success'
                            : recipe.difficulty === 'Intermediate'
                              ? 'warning'
                              : 'danger'
                        }
                        size="sm"
                      >
                        {recipe.difficulty}
                      </Badge>
                      <span>Serves {recipe.servings}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Active Recipe Workspace */}
            <div className="space-y-6 lg:col-span-8">
              {activeRecipe && (
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="primary" size="sm">
                            {activeRecipe.originLabel}
                          </Badge>
                          <Badge
                            variant={
                              activeRecipe.difficulty === 'Beginner'
                                ? 'success'
                                : activeRecipe.difficulty === 'Intermediate'
                                  ? 'warning'
                                  : 'danger'
                            }
                            size="sm"
                          >
                            <Flame className="h-3 w-3" /> {activeRecipe.difficulty}
                          </Badge>
                          <Badge variant={servingMultiplier > 1 ? 'accent' : 'outline'} size="sm">
                            <Users className="h-3 w-3" /> Serves {activeRecipe.servings * servingMultiplier}
                          </Badge>
                        </div>

                        <CardTitle className="text-xl sm:text-2xl">
                          {activeRecipe.title}{' '}
                          {activeRecipe.nativeName && (
                            <span className="text-base font-normal text-text-muted">
                              ({activeRecipe.nativeName})
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>{activeRecipe.description}</CardDescription>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          role="group"
                          aria-label="Serving multiplier"
                          className="inline-flex items-center rounded-xl border border-border bg-bg p-1"
                        >
                          <span className="px-2 text-[11px] font-medium text-text-muted">
                            Scale
                          </span>
                          {SERVING_MULTIPLIERS.map(mult => (
                            <button
                              key={mult}
                              type="button"
                              aria-pressed={servingMultiplier === mult}
                              onClick={() => setServingMultiplier(mult)}
                              className={cn(
                                'rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums transition-all',
                                servingMultiplier === mult
                                  ? 'bg-primary text-white shadow-sm'
                                  : 'text-text-muted hover:bg-surface hover:text-text',
                              )}
                            >
                              {mult}x
                            </button>
                          ))}
                        </div>

                        <Button
                          variant={favoriteIds.includes(activeRecipe.id) ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => toggleFavorite(activeRecipe.id)}
                          leftIcon={
                            <Bookmark
                              className={cn(
                                'h-3.5 w-3.5',
                                favoriteIds.includes(activeRecipe.id) && 'fill-current',
                              )}
                            />
                          }
                        >
                          {favoriteIds.includes(activeRecipe.id) ? 'Saved' : 'Save Recipe'}
                        </Button>
                      </div>
                    </div>

                    {/* Prep / Cook Time Strip */}
                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-border bg-bg p-3 text-center text-xs">
                      <div>
                        <span className="text-text-muted">Prep Time</span>
                        <p className="mt-0.5 font-semibold text-text">{activeRecipe.prepMinutes} min</p>
                      </div>
                      <div className="border-x border-border">
                        <span className="text-text-muted">Cook Time</span>
                        <p className="mt-0.5 font-semibold text-text">{activeRecipe.cookMinutes} min</p>
                      </div>
                      <div>
                        <span className="text-text-muted">Total</span>
                        <p className="mt-0.5 font-semibold text-primary">
                          {activeRecipe.prepMinutes + activeRecipe.cookMinutes} min
                        </p>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {/* Interactive Ingredient Mise-en-Place Checklist */}
                    <div className="rounded-2xl border border-border bg-bg p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-semibold text-text">
                          <ListChecks className="h-4 w-4 text-primary" />
                          Ingredients Checklist (
                          {activeRecipe.ingredients.filter(i => checkedIngredients[i.id]).length}/
                          {activeRecipe.ingredients.length})
                        </h3>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => resetRecipeIngredients(activeRecipe)}
                          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                          Reset
                        </Button>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {activeRecipe.ingredients.map(ing => {
                          const checked = Boolean(checkedIngredients[ing.id]);
                          return (
                            <button
                              key={ing.id}
                              type="button"
                              onClick={() => toggleIngredient(ing.id)}
                              className={cn(
                                'flex items-start gap-2.5 rounded-xl border p-2.5 text-left text-xs transition-all',
                                checked
                                  ? 'border-emerald-500/40 bg-emerald-500/10'
                                  : 'border-border bg-surface hover:border-primary/40',
                              )}
                            >
                              {checked ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                              ) : (
                                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-text-muted" />
                              )}
                              <div>
                                <p
                                  className={cn(
                                    'font-medium',
                                    checked ? 'line-through text-text-muted' : 'text-text',
                                  )}
                                >
                                  <span className="font-semibold text-primary">
                                    {scaleIngredientAmount(ing.amount, servingMultiplier)}
                                  </span>{' '}
                                  {ing.item}
                                </p>
                                {ing.note && (
                                  <p className="mt-0.5 text-[11px] text-text-muted">{ing.note}</p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step-by-Step Cooking Mode */}
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="flex items-center gap-2 text-sm font-semibold text-text">
                            <Utensils className="h-4 w-4 text-primary" />
                            Cooking Method
                          </h3>
                          <Badge variant={servingMultiplier > 1 ? 'accent' : 'outline'} size="sm">
                            <Users className="h-3 w-3" /> Serves{' '}
                            {activeRecipe.servings * servingMultiplier}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <div
                            role="group"
                            aria-label="Cooking mode serving multiplier"
                            className="inline-flex items-center rounded-xl border border-border bg-bg p-1"
                          >
                            {SERVING_MULTIPLIERS.map(mult => (
                              <button
                                key={mult}
                                type="button"
                                aria-pressed={servingMultiplier === mult}
                                onClick={() => setServingMultiplier(mult)}
                                className={cn(
                                  'rounded-lg px-2 py-1 text-xs font-semibold tabular-nums transition-colors',
                                  servingMultiplier === mult
                                    ? 'bg-primary text-white'
                                    : 'text-text-muted hover:text-text',
                                )}
                              >
                                {mult}x
                              </button>
                            ))}
                          </div>
                          <div className="inline-flex rounded-xl border border-border bg-bg p-1">
                            <button
                              type="button"
                              onClick={() => setCookingMode('step-by-step')}
                              className={cn(
                                'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                                cookingMode === 'step-by-step'
                                  ? 'bg-primary text-white'
                                  : 'text-text-muted hover:text-text',
                              )}
                            >
                              Step-by-Step Mode
                            </button>
                            <button
                              type="button"
                              onClick={() => setCookingMode('overview')}
                              className={cn(
                                'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                                cookingMode === 'overview'
                                  ? 'bg-primary text-white'
                                  : 'text-text-muted hover:text-text',
                              )}
                            >
                              All Steps
                            </button>
                          </div>
                        </div>
                      </div>

                      {cookingMode === 'step-by-step' && activeStep ? (
                        <div className="space-y-4 rounded-2xl border border-primary/25 bg-surface p-5">
                          {/* Step Progress Bar */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-primary">
                                Step {currentStepIdx + 1} of {activeRecipe.steps.length}
                              </span>
                              <span className="text-text-muted">
                                {Math.round(
                                  ((currentStepIdx + 1) / activeRecipe.steps.length) * 100,
                                )}
                                % through recipe
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                              <div
                                className="h-full rounded-full bg-primary transition-all duration-300"
                                style={{
                                  width: `${((currentStepIdx + 1) / activeRecipe.steps.length) * 100}%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <h4 className="text-lg font-semibold text-text">{activeStep.title}</h4>
                            <p className="text-sm leading-relaxed text-text">
                              {activeStep.instruction}
                            </p>
                          </div>

                          {activeStep.chefTip && (
                            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-text">
                              <span className="font-semibold text-amber-600 dark:text-amber-400">
                                Chef Tip:{' '}
                              </span>
                              {activeStep.chefTip}
                            </div>
                          )}

                          {/* Optional Visual Step Timer */}
                          {activeStep.durationMinutes && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-bg p-3">
                              <div className="flex items-center gap-2 text-xs">
                                <Timer className="h-4 w-4 text-primary" />
                                <span className="text-text-muted">Step Timer:</span>
                                <span className="text-base font-bold tabular-nums text-text">
                                  {formatStepTimer(stepSecondsLeft)}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button
                                  variant={stepTimerRunning ? 'secondary' : 'primary'}
                                  size="sm"
                                  onClick={() => setStepTimerRunning(r => !r)}
                                  leftIcon={
                                    stepTimerRunning ? (
                                      <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                      <Play className="h-3.5 w-3.5" />
                                    )
                                  }
                                >
                                  {stepTimerRunning ? 'Pause' : 'Start Timer'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setStepTimerRunning(false);
                                    setStepSecondsLeft((activeStep.durationMinutes ?? 1) * 60);
                                  }}
                                >
                                  Reset
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Step Navigation */}
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={currentStepIdx === 0}
                              onClick={() => {
                                setCompletedCooking(false);
                                setCurrentStepIdx(i => Math.max(0, i - 1));
                              }}
                              leftIcon={<ChevronLeft className="h-4 w-4" />}
                            >
                              Previous Step
                            </Button>

                            {currentStepIdx < activeRecipe.steps.length - 1 ? (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setCurrentStepIdx(i => i + 1)}
                                rightIcon={<ChevronRight className="h-4 w-4" />}
                              >
                                Next Step
                              </Button>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setCompletedCooking(true)}
                                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                              >
                                {completedCooking ? 'Dish Completed!' : 'Complete Dish'}
                              </Button>
                            )}
                          </div>

                          {completedCooking && (
                            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                              <span className="font-semibold">Serving &amp; Pairing: </span>
                              {activeRecipe.pairingNote}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {activeRecipe.steps.map((step, idx) => (
                            <div
                              key={step.stepNumber}
                              className="rounded-xl border border-border bg-bg p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-text">
                                  {idx + 1}. {step.title}
                                </span>
                                {step.durationMinutes && (
                                  <Badge variant="outline" size="sm">
                                    ~{step.durationMinutes} min
                                  </Badge>
                                )}
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-text-muted">
                                {step.instruction}
                              </p>
                              {step.chefTip && (
                                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                                  Tip: {step.chefTip}
                                </p>
                              )}
                            </div>
                          ))}
                          <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs text-text">
                            <span className="font-semibold">Serving Note: </span>
                            {activeRecipe.pairingNote}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {/* Shared Skill Progress Tracker & Community Feed */}
        <div className="space-y-6">
          <ProgressTracker
            skillSlug="culinary"
            skillTitle={skill?.title ?? 'Culinary Arts'}
            modules={skill?.modules ?? []}
            externalRefreshKey={progressRefreshKey}
          />
          <RelatedCommunityPosts
            skillSlug="culinary"
            skillTitle={skill?.title ?? 'Culinary Arts'}
          />
        </div>
      </div>
    </PageShell>
  );
}
export default CulinaryBranch;
