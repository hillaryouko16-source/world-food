import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Clock,
  FolderPlus,
  HardDriveDownload,
  Heart,
  Languages,
  Minus,
  Play,
  Plus,
  Share2,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import type { Recipe, SupportedLanguage, UnitSystem, UserCollection } from '../types/recipe.ts';
import type { UIStrings } from '../i18n/translations.ts';
import type { AdsterraConfig } from '../hooks/useAdsterraConfig.ts';
import { AdsterraBanner } from './AdsterraAd.tsx';
import { DishVisual } from './DishVisual.tsx';

interface RecipeDetailViewProps {
  recipe: Recipe;
  strings: UIStrings;
  language: SupportedLanguage;
  unitSystem: UnitSystem;
  isFavorite: boolean;
  isOfflineSaved: boolean;
  collections: UserCollection[];
  onBack: () => void;
  onExploreCountry?: (country: string) => void;
  onStartTutorial: () => void;
  onToggleFavorite: (recipe: Recipe) => void;
  onToggleOffline: (recipe: Recipe) => void;
  onToggleCollection: (collectionId: string, recipeId: string) => void;
  onAddToShoppingList: (recipe: Recipe, multiplier: number, unitSystem: UnitSystem) => void;
  onUnitChange: (unit: UnitSystem) => void;
  onRecipeUpdated: (recipe: Recipe) => void;
  adsterraConfig?: AdsterraConfig;
  isPremium?: boolean;
  onConfigureAds?: () => void;
  onUpgradePlus?: () => void;
}

function formatScaledAmount(val: number): string {
  const rounded = Math.round(val * 4) / 4;
  const whole = Math.floor(rounded);
  const frac = rounded - whole;
  const fracMap: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
  const fracStr = fracMap[frac] || (frac > 0 ? `.${Math.round(frac * 10)}` : '');
  if (whole === 0 && fracStr) return fracStr;
  return `${whole}${fracStr}`;
}

async function compressPhotoFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 800;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
}

export function RecipeDetailView({
  recipe,
  strings,
  language,
  unitSystem,
  isFavorite,
  isOfflineSaved,
  collections,
  onBack,
  onExploreCountry,
  onStartTutorial,
  onToggleFavorite,
  onToggleOffline,
  onToggleCollection,
  onAddToShoppingList,
  onUnitChange,
  onRecipeUpdated,
  adsterraConfig,
  isPremium = false,
  onConfigureAds,
  onUpgradePlus,
}: RecipeDetailViewProps) {
  const [servings, setServings] = useState(recipe.servings);
  const [addedToList, setAddedToList] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showCollectionPicker, setShowCollectionPicker] = useState(false);
  const [generatingHero, setGeneratingHero] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Translation state
  const [translated, setTranslated] = useState<{
    title: string;
    subtitle: string;
    description: string;
    steps: Array<{ stepNumber: number; title: string; instruction: string }>;
  } | null>(null);
  const [translating, setTranslating] = useState(false);

  // Review + "I cooked this" photo upload state
  const [author, setAuthor] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [cookedPhoto, setCookedPhoto] = useState<string | undefined>(undefined);
  const [submittingReview, setSubmittingReview] = useState(false);

  const multiplier = servings / Math.max(1, recipe.servings);

  const handleGenerateHeroPhoto = async () => {
    setGeneratingHero(true);
    setGenError(null);
    try {
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipeId: recipe.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate dish photo');
      if (data.recipe) onRecipeUpdated(data.recipe);
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : 'Photo generation unavailable');
    } finally {
      setGeneratingHero(false);
    }
  };

  const handleTranslate = async () => {
    if (language === 'en') {
      setTranslated(null);
      return;
    }
    setTranslating(true);
    try {
      const res = await fetch(`/api/recipes/${recipe.id}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      });
      const data = await res.json();
      if (res.ok && data.translation) {
        setTranslated(data.translation);
      }
    } catch {
      // keep original text
    } finally {
      setTranslating(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoFile(file);
      setCookedPhoto(compressed);
    } catch {
      // ignore invalid image
    }
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/recipes/${recipe.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: author.trim() || 'Home Cook',
          rating,
          comment: comment.trim(),
          cookedPhoto,
        }),
      });
      const data = await res.json();
      if (res.ok && data.recipe) {
        onRecipeUpdated(data.recipe);
        setComment('');
        setAuthor('');
        setCookedPhoto(undefined);
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const displayTitle = translated?.title || recipe.title;
  const displaySubtitle = translated?.subtitle || recipe.subtitle;
  const displayDescription = translated?.description || recipe.description;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 pt-5">
      {/* Website Breadcrumb & Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 text-xs text-[#6E655E] dark:text-[#A89F96] min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-[#EFEAE2] dark:hover:bg-[#221E1B] text-sm font-medium text-[#1A1715] dark:text-[#F7F4F0] min-h-[40px] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span aria-hidden="true" className="hidden sm:inline">/</span>
          {onExploreCountry ? (
            <button
              type="button"
              onClick={() => onExploreCountry(recipe.country)}
              className="hidden sm:inline hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors truncate"
            >
              {recipe.country}
            </button>
          ) : (
            <span className="hidden sm:inline truncate">{recipe.country}</span>
          )}
          <span aria-hidden="true" className="hidden md:inline">/</span>
          <span className="hidden md:inline truncate max-w-[220px] text-[#1A1715] dark:text-[#F7F4F0] font-medium">
            {displayTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {language !== 'en' && (
            <button
              type="button"
              disabled={translating}
              onClick={handleTranslate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[40px]"
            >
              <Languages className="w-3.5 h-3.5 text-[#C84B31]" />
              <span>{translating ? 'Translating...' : 'Translate Recipe'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopiedLink(true);
                window.setTimeout(() => setCopiedLink(false), 2000);
              } catch {
                // clipboard blocked
              }
            }}
            aria-label="Copy shareable recipe link"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[40px] hover:bg-[#F3EFEA] dark:hover:bg-[#26221F]"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4A7C59]" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onToggleOffline(recipe)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium min-h-[40px] ${
              isOfflineSaved
                ? 'bg-[#4A7C59] border-[#4A7C59] text-white'
                : 'border-[#DED7CD] dark:border-[#332C27]'
            }`}
          >
            <HardDriveDownload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isOfflineSaved ? strings.savedOffline : strings.saveOffline}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowCollectionPicker((v) => !v)}
            aria-label="Save to collection"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[#DED7CD] dark:border-[#332C27]"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(recipe)}
            aria-label="Toggle favorite"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-[#DED7CD] dark:border-[#332C27]"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#C84B31] text-[#C84B31]' : ''}`} />
          </button>
        </div>
      </div>

      {/* Collection Picker Drawer */}
      {showCollectionPicker && (
        <div className="mb-5 p-4 rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521]">
          <p className="text-xs font-semibold text-[#6E655E] dark:text-[#A89F96] mb-2">
            Add to Collection
          </p>
          <div className="flex flex-wrap gap-2">
            {collections.map((col) => {
              const active = col.recipeIds.includes(recipe.id);
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onToggleCollection(col.id, recipe.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[38px] ${
                    active
                      ? 'bg-[#C84B31] border-[#C84B31] text-white'
                      : 'border-[#E6DFD5] dark:border-[#2B2521] hover:bg-[#F3EFEA] dark:hover:bg-[#26221F]'
                  }`}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 relative">
          <div className="rounded-3xl overflow-hidden border border-[#E6DFD5] dark:border-[#2B2521]">
            <DishVisual
              src={recipe.heroImage}
              alt={displayTitle}
              title={displayTitle}
              subtitle={`${recipe.country} · ${recipe.cuisine}`}
              palette={recipe.palette}
              aspectClass="aspect-[4/3] lg:aspect-[16/11]"
            />
          </div>
          {!recipe.heroImage && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={generatingHero}
                onClick={handleGenerateHeroPhoto}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-medium hover:bg-[#F3EFEA] dark:hover:bg-[#26221F] disabled:opacity-50 min-h-[40px]"
              >
                {generatingHero ? (
                  <Sparkles className="w-3.5 h-3.5 animate-spin text-[#C84B31]" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-[#C84B31]" />
                )}
                <span>{generatingHero ? 'Generating Photo...' : 'Auto-Generate Dish Photo'}</span>
              </button>
              {genError && <span className="text-xs text-[#B34028] dark:text-[#F08A75]">{genError}</span>}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E655E] dark:text-[#A89F96]">
              <span className="font-semibold text-[#C84B31] dark:text-[#E05D42]">{recipe.country}</span>
              <span aria-hidden="true">·</span>
              <span>{recipe.cuisine}</span>
              <span aria-hidden="true">·</span>
              <span>{recipe.mealType}</span>
              {recipe.diets.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{recipe.diets.join(', ')}</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold leading-tight text-balance">
              {displayTitle}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#6E655E] dark:text-[#A89F96] leading-relaxed">
              {displaySubtitle}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#3D3631] dark:text-[#D1C9C0]">
              {displayDescription}
            </p>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-4 gap-2 py-3.5 px-3 rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-center">
            <div>
              <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">{strings.prepTime}</p>
              <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.prepTime}m</p>
            </div>
            <div>
              <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">{strings.cookTime}</p>
              <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.cookTime}m</p>
            </div>
            <div>
              <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">{strings.calories}</p>
              <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.nutrition.calories}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">{strings.difficulty}</p>
              <p className="text-sm font-semibold mt-0.5">{recipe.difficulty}</p>
            </div>
          </div>

          {/* Primary Tutorial CTA */}
          <button
            type="button"
            onClick={onStartTutorial}
            className="w-full min-h-[52px] rounded-2xl bg-[#C84B31] text-white font-semibold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 hover:bg-[#B03E26] active:scale-[0.99] transition-all"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{strings.startCooking} ({recipe.steps.length} steps)</span>
          </button>
        </div>
      </div>

      {/* Ingredients + Nutrition + Steps Grid */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Ingredients Scaler & Nutrition */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl font-semibold">{strings.ingredients}</h2>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EFEA] dark:bg-[#26221F]">
                <button
                  type="button"
                  onClick={() => onUnitChange('metric')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    unitSystem === 'metric'
                      ? 'bg-white dark:bg-[#1C1917] text-[#1A1715] dark:text-[#F7F4F0] shadow-sm'
                      : 'text-[#6E655E] dark:text-[#A89F96]'
                  }`}
                >
                  Metric
                </button>
                <button
                  type="button"
                  onClick={() => onUnitChange('imperial')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    unitSystem === 'imperial'
                      ? 'bg-white dark:bg-[#1C1917] text-[#1A1715] dark:text-[#F7F4F0] shadow-sm'
                      : 'text-[#6E655E] dark:text-[#A89F96]'
                  }`}
                >
                  Imperial
                </button>
              </div>
            </div>

            {/* Servings Scaler */}
            <div className="flex items-center justify-between py-2.5 px-3 mb-4 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#ECE5DC] dark:border-[#2A2420]">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                {strings.servings}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease servings"
                  onClick={() => setServings((s) => Math.max(1, s - 1))}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono-num text-sm font-semibold w-8 text-center">
                  {servings}
                </span>
                <button
                  type="button"
                  aria-label="Increase servings"
                  onClick={() => setServings((s) => Math.min(24, s + 1))}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <ul className="divide-y divide-[#F0EAE1] dark:divide-[#2A2420]">
              {recipe.ingredients.map((ing, i) => {
                const rawAmt =
                  unitSystem === 'metric'
                    ? ing.metricAmount * multiplier
                    : ing.imperialAmount * multiplier;
                const unit = unitSystem === 'metric' ? ing.metricUnit : ing.imperialUnit;
                return (
                  <li key={`${ing.name}-${i}`} className="py-2.5 flex items-baseline justify-between gap-4 text-sm">
                    <span className="text-[#1A1715] dark:text-[#F7F4F0]">{ing.name}</span>
                    <span className="font-mono-num text-xs font-medium text-[#6E655E] dark:text-[#A89F96] whitespace-nowrap shrink-0">
                      {formatScaledAmount(rawAmt)} {unit}
                    </span>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => {
                onAddToShoppingList(recipe, multiplier, unitSystem);
                setAddedToList(true);
                window.setTimeout(() => setAddedToList(false), 2500);
              }}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#F3EFEA] dark:bg-[#26221F] hover:bg-[#E8E1D8] dark:hover:bg-[#312B26] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              {addedToList ? (
                <>
                  <Check className="w-4 h-4 text-[#4A7C59]" />
                  <span>Added to Shopping List</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 text-[#C84B31]" />
                  <span>{strings.addToShoppingList}</span>
                </>
              )}
            </button>
          </section>

          {/* Nutrition Breakdown */}
          <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5">
            <h3 className="font-display text-lg font-semibold mb-3">Nutrition per Serving</h3>
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210]">
                <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">Protein</p>
                <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.nutrition.protein}g</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210]">
                <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">Carbs</p>
                <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.nutrition.carbs}g</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210]">
                <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">Fat</p>
                <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.nutrition.fat}g</p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210]">
                <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96]">Fiber</p>
                <p className="font-mono-num text-sm font-semibold mt-0.5">{recipe.nutrition.fiber}g</p>
              </div>
            </div>
          </section>

          {/* Substitutions */}
          {recipe.substitutions.length > 0 && (
            <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5">
              <h3 className="font-display text-lg font-semibold mb-3">{strings.substitutions}</h3>
              <ul className="space-y-2.5 text-sm">
                {recipe.substitutions.map((sub, i) => (
                  <li key={i} className="flex flex-col gap-0.5 pb-2.5 border-b last:border-b-0 border-[#F0EAE1] dark:border-[#2A2420]">
                    <span className="font-medium">{sub.ingredient}</span>
                    <span className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                      Swap with {sub.substitute} ({sub.ratio})
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Sidebar 300x250 Adsterra Unit (Free Tier) */}
          {adsterraConfig && !isPremium && (
            <AdsterraBanner
              variant="rectangle"
              config={adsterraConfig}
              isPremium={isPremium}
              onConfigure={onConfigureAds}
              onUpgradePlus={onUpgradePlus}
            />
          )}
        </div>

        {/* Right Column: Steps, Tips, Reviews & "I Cooked This" */}
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold">{strings.steps}</h2>
              <button
                type="button"
                onClick={onStartTutorial}
                className="text-xs font-medium text-[#C84B31] dark:text-[#E05D42] hover:underline"
              >
                Open Full-Screen Tutorial
              </button>
            </div>
            <ol className="space-y-5">
              {recipe.steps.map((st, idx) => {
                const tStep = translated?.steps?.find((ts) => ts.stepNumber === st.stepNumber);
                const stepImg = st.image || (idx === recipe.steps.length - 1 ? recipe.heroImage : undefined);
                return (
                  <li key={st.stepNumber} className="flex flex-col sm:flex-row gap-4 pb-4 border-b last:border-b-0 border-[#F0EAE1] dark:border-[#2A2420]">
                    <div className="flex gap-3 flex-1">
                      <span className="font-mono-num text-xs font-semibold w-7 h-7 rounded-full bg-[#F3EFEA] dark:bg-[#26221F] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-sm sm:text-base">
                            {tStep?.title || st.title}
                          </h3>
                          {st.durationSeconds && (
                            <span className="inline-flex items-center gap-1 text-xs font-mono-num text-[#6E655E] dark:text-[#A89F96]">
                              <Clock className="w-3 h-3" />
                              {Math.round(st.durationSeconds / 60)}m
                            </span>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed text-[#4A423D] dark:text-[#CFC7BD]">
                          {tStep?.instruction || st.instruction}
                        </p>
                      </div>
                    </div>
                    {stepImg && (
                      <div className="sm:w-28 shrink-0 rounded-xl overflow-hidden border border-[#E6DFD5] dark:border-[#2B2521]">
                        <DishVisual
                          src={stepImg}
                          alt={tStep?.title || st.title}
                          title={tStep?.title || st.title}
                          palette={recipe.palette}
                          aspectClass="aspect-[4/3]"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>

          {recipe.chefTips.length > 0 && (
            <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 sm:p-6">
              <h3 className="font-display text-lg font-semibold mb-3">{strings.chefTips}</h3>
              <ul className="space-y-2 text-sm text-[#4A423D] dark:text-[#CFC7BD] list-disc pl-5">
                {recipe.chefTips.map((tip, i) => (
                  <li key={i} className="leading-relaxed">{tip}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Ratings, Reviews & "I Cooked This" Photo Upload */}
          <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-lg font-semibold">Community Cooks &amp; Reviews</h3>
                <p className="text-xs text-[#6E655E] dark:text-[#A89F96] font-mono-num">
                  {recipe.rating.toFixed(1)} average · {recipe.ratingCount.toLocaleString()} ratings
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-3 pb-6 border-b border-[#F0EAE1] dark:border-[#2A2420]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Your name"
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-sm"
                />
                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`${n} stars`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          n <= rating ? 'fill-[#D99B26] text-[#D99B26]' : 'text-[#C8C0B6]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share how it turned out or any adjustments you made..."
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium hover:bg-[#F3EFEA] dark:hover:bg-[#26221F] min-h-[40px]">
                  <Camera className="w-4 h-4 text-[#C84B31]" />
                  <span>{cookedPhoto ? 'Photo Ready' : 'Upload "I Cooked This" Photo'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>

                <button
                  type="submit"
                  disabled={submittingReview || !comment.trim()}
                  className="px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold hover:bg-[#B03E26] disabled:opacity-40 min-h-[40px]"
                >
                  {submittingReview ? 'Posting...' : 'Post Review'}
                </button>
              </div>
              {cookedPhoto && (
                <img
                  src={cookedPhoto}
                  alt="Preview of your cooked dish"
                  className="h-24 w-32 object-cover rounded-xl border border-[#E6DFD5] dark:border-[#2B2521]"
                />
              )}
            </form>

            <div className="mt-5 space-y-4">
              {recipe.reviews.length === 0 ? (
                <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                  Be the first to cook this dish and share a photo.
                </p>
              ) : (
                recipe.reviews.map((rev) => (
                  <div key={rev.id} className="flex gap-3 pb-4 border-b last:border-b-0 border-[#F0EAE1] dark:border-[#2A2420]">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold">{rev.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono-num">
                          <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
                          {rev.rating}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#4A423D] dark:text-[#CFC7BD]">{rev.comment}</p>
                    </div>
                    {rev.cookedPhoto && (
                      <img
                        src={rev.cookedPhoto}
                        alt={`Cooked by ${rev.author}`}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#E6DFD5] dark:border-[#2B2521]"
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
