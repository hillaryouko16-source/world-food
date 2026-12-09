import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Bookmark,
  Compass,
  Flame,
  Globe2,
  Home,
  Play,
  Search,
  Sparkles,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations.ts';
import { OfflineBanner, PWAInstallButton } from './components/PWAControls.tsx';
import { useUserStore } from './hooks/useUserStore.ts';
import { useAdsterraConfig } from './hooks/useAdsterraConfig.ts';
import { AdsterraBanner, AdsterraSocialBar } from './components/AdsterraAd.tsx';
import { DishVisual } from './components/DishVisual.tsx';
import { RecipeCard } from './components/RecipeCard.tsx';
import { WorldMapExplorer } from './components/WorldMapExplorer.tsx';
import { RecipeDetailView } from './components/RecipeDetailView.tsx';
import { TutorialMode } from './components/TutorialMode.tsx';
import { SavedAndPlannerView } from './components/SavedAndPlannerView.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { WebsiteFooter } from './components/WebsiteFooter.tsx';
import type {
  CountrySummary,
  DietType,
  MealType,
  PantryMatchResult,
  Recipe,
  RecipeListResponse,
  SortOption,
} from './types/recipe.ts';

type NavTab = 'home' | 'explore' | 'search' | 'saved' | 'profile';

const DIET_OPTIONS: DietType[] = ['Vegan', 'Vegetarian', 'Halal', 'Gluten-Free', 'Keto', 'Dairy-Free'];
const MEAL_OPTIONS: MealType[] = ['Breakfast', 'Lunch', 'Dinner', 'Street Food', 'Dessert', 'Snack'];
const TIME_OPTIONS = [
  { label: 'Any Time', value: 0 },
  { label: 'Under 20m', value: 20 },
  { label: 'Under 35m', value: 35 },
  { label: 'Under 60m', value: 60 },
];
const COMMON_PANTRY = [
  'chicken',
  'rice',
  'tomato',
  'garlic',
  'onion',
  'egg',
  'beef',
  'pork',
  'prawns',
  'basil',
  'lime',
  'cheese',
  'flour',
  'noodles',
];

const FEATURED_KITCHENS = [
  {
    country: 'Italy',
    cuisine: 'Neapolitan & Regional Pasta',
    image: '/src/assets/images/hero_neapolitan_pizza_1796715955630.jpg',
    palette: ['#C84B31', '#E8D6B9'] as [string, string],
  },
  {
    country: 'Japan',
    cuisine: 'Ramen, Nigiri & Izakaya',
    image: '/src/assets/images/dish_tonkotsu_ramen_1796715954915.jpg',
    palette: ['#8C3B2B', '#E5D3B3'] as [string, string],
  },
  {
    country: 'Mexico',
    cuisine: 'Street Tacos & Moles',
    image: '/src/assets/images/dish_tacos_al_pastor_1796715955131.jpg',
    palette: ['#B5482A', '#E6C27A'] as [string, string],
  },
  {
    country: 'India',
    cuisine: 'Biryani, Curries & Tandoor',
    image: '/src/assets/images/dish_hyderabadi_biryani_1796715956002.jpg',
    palette: ['#C86D2D', '#F0DFB8'] as [string, string],
  },
];

interface ParsedLocation {
  tab: NavTab;
  recipeId: string | null;
  country: string;
  mealType: string;
  diet: string;
  maxTime: number;
  q: string;
  searchMode: 'text' | 'pantry';
}

function parseBrowserLocation(): ParsedLocation {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  const recipeMatch = path.match(/^\/recipe\/([^/]+)$/);
  if (recipeMatch) {
    return {
      tab: 'home',
      recipeId: decodeURIComponent(recipeMatch[1]),
      country: '',
      mealType: '',
      diet: '',
      maxTime: 0,
      q: '',
      searchMode: 'text',
    };
  }

  let tab: NavTab = 'home';
  if (path === '/explore') tab = 'explore';
  else if (path === '/search') tab = 'search';
  else if (path === '/saved') tab = 'saved';
  else if (path === '/profile') tab = 'profile';

  const maxTimeNum = Number(params.get('maxTime') || '0');
  return {
    tab,
    recipeId: null,
    country: params.get('country') || '',
    mealType: params.get('mealType') || '',
    diet: params.get('diet') || '',
    maxTime: Number.isFinite(maxTimeNum) && maxTimeNum > 0 ? maxTimeNum : 0,
    q: params.get('q') || '',
    searchMode: params.get('mode') === 'pantry' ? 'pantry' : 'text',
  };
}

export default function App() {
  const user = useUserStore();
  const adsterra = useAdsterraConfig();
  const strings = TRANSLATIONS[user.language];

  const initialLoc = parseBrowserLocation();
  const [activeTab, setActiveTab] = useState<NavTab>(initialLoc.tab);
  const [routeRecipeId, setRouteRecipeId] = useState<string | null>(initialLoc.recipeId);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [loadingDeepRecipe, setLoadingDeepRecipe] = useState(Boolean(initialLoc.recipeId));
  const [tutorialRecipe, setTutorialRecipe] = useState<Recipe | null>(null);

  // Hero inline website search bar
  const [heroSearchInput, setHeroSearchInput] = useState('');

  // Home / Explore feed state
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [stats, setStats] = useState({
    totalCatalogRecipes: 115,
    seededCount: 115,
    importedCount: 0,
    countriesCount: 42,
  });
  const [sort, setSort] = useState<SortOption>('famous');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Explore Filters
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [selectedCountry, setSelectedCountry] = useState(initialLoc.country);
  const [selectedMeal, setSelectedMeal] = useState(initialLoc.mealType);
  const [selectedDiet, setSelectedDiet] = useState(initialLoc.diet);
  const [maxTime, setMaxTime] = useState(initialLoc.maxTime);

  // Search & Pantry Matcher
  const [searchQuery, setSearchQuery] = useState(initialLoc.q);
  const [searchResults, setSearchResults] = useState<Recipe[]>([]);
  const [searching, setSearching] = useState(false);
  const [pantryInput, setPantryInput] = useState<string[]>(['chicken', 'rice', 'tomato']);
  const [customPantryWord, setCustomPantryWord] = useState('');
  const [pantryMatches, setPantryMatches] = useState<PantryMatchResult[]>([]);
  const [searchMode, setSearchMode] = useState<'text' | 'pantry'>(initialLoc.searchMode);

  // Infinite scroll sentinel
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const applyParsedLocation = useCallback((loc: ParsedLocation) => {
    setActiveTab(loc.tab);
    setRouteRecipeId(loc.recipeId);
    if (!loc.recipeId) {
      setSelectedRecipe(null);
      setLoadingDeepRecipe(false);
    }
    if (loc.tab === 'explore') {
      setSelectedCountry(loc.country);
      setSelectedMeal(loc.mealType);
      setSelectedDiet(loc.diet);
      setMaxTime(loc.maxTime);
    }
    if (loc.tab === 'search') {
      setSearchMode(loc.searchMode);
      if (loc.q) setSearchQuery(loc.q);
    }
  }, []);

  const navigateTo = useCallback(
    (path: string) => {
      if (window.location.pathname + window.location.search !== path) {
        window.history.pushState({}, '', path);
      }
      const parsed = parseBrowserLocation();
      applyParsedLocation(parsed);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [applyParsedLocation]
  );

  // Sync browser Back / Forward buttons
  useEffect(() => {
    const onPopState = () => {
      applyParsedLocation(parseBrowserLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyParsedLocation]);

  // Deep-link load for /recipe/:id
  useEffect(() => {
    if (!routeRecipeId) return;
    const fromLoaded =
      recipes.find((r) => r.id === routeRecipeId) || user.offlineRecipes[routeRecipeId];
    if (fromLoaded) {
      setSelectedRecipe(fromLoaded);
      setLoadingDeepRecipe(false);
      return;
    }

    let cancelled = false;
    setLoadingDeepRecipe(true);
    fetch(`/api/recipes/${encodeURIComponent(routeRecipeId)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Not found'))))
      .then((data) => {
        if (!cancelled && data.recipe) {
          setSelectedRecipe(data.recipe);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRouteRecipeId(null);
          window.history.replaceState({}, '', '/');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDeepRecipe(false);
      });

    return () => {
      cancelled = true;
    };
  }, [routeRecipeId, recipes, user.offlineRecipes]);

  // Dynamic browser page title
  useEffect(() => {
    if (selectedRecipe) {
      document.title = `${selectedRecipe.title} — WorldPlate`;
    } else if (activeTab === 'explore') {
      document.title = selectedCountry
        ? `${selectedCountry} Recipes — WorldPlate`
        : 'Explore by Country — WorldPlate';
    } else if (activeTab === 'search') {
      document.title = 'Search & Pantry Matcher — WorldPlate';
    } else if (activeTab === 'saved') {
      document.title = 'Saved Cookbook & Meal Planner — WorldPlate';
    } else if (activeTab === 'profile') {
      document.title = 'Preferences & Recipe Importers — WorldPlate';
    } else {
      document.title = 'WorldPlate — Global Recipe Library & Step-by-Step Kitchen Guide';
    }
  }, [selectedRecipe, activeTab, selectedCountry]);

  const fetchFeed = useCallback(
    async (targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const qs = new URLSearchParams({
          sort,
          page: String(targetPage),
          limit: '20',
        });
        if (activeTab === 'explore') {
          if (selectedCountry) qs.set('country', selectedCountry);
          if (selectedMeal) qs.set('mealType', selectedMeal);
          if (selectedDiet) qs.set('diet', selectedDiet);
          if (maxTime > 0) qs.set('maxTime', String(maxTime));
        }

        const res = await fetch(`/api/recipes?${qs.toString()}`);
        if (!res.ok) throw new Error('Network error');
        const data = (await res.json()) as RecipeListResponse;
        setRecipes((prev) => (append ? [...prev, ...data.recipes] : data.recipes));
        setHasMore(data.hasMore);
        setPage(data.page);
        if (data.stats) setStats(data.stats);
      } catch {
        // Offline fallback: show cached offline recipes
        const cached = Object.values(user.offlineRecipes);
        if (!append && cached.length > 0) {
          setRecipes(cached);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [sort, activeTab, selectedCountry, selectedMeal, selectedDiet, maxTime, user.offlineRecipes]
  );

  useEffect(() => {
    if (activeTab === 'home' || activeTab === 'explore') {
      fetchFeed(1, false);
    }
  }, [activeTab, sort, selectedCountry, selectedMeal, selectedDiet, maxTime, fetchFeed]);

  // Load countries for Interactive World Map
  useEffect(() => {
    fetch('/api/countries')
      .then((r) => r.json())
      .then((d) => {
        if (d.countries) setCountries(d.countries);
        if (d.stats) setStats(d.stats);
      })
      .catch(() => {});
  }, []);

  // Infinite scroll observer
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore || loading || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchFeed(page + 1, true);
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, page, fetchFeed]);

  // Full-text Search
  useEffect(() => {
    if (activeTab !== 'search' || searchMode !== 'text') return;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const qs = new URLSearchParams({ sort: 'famous', limit: '24' });
        if (searchQuery.trim()) qs.set('q', searchQuery.trim());
        const res = await fetch(`/api/recipes?${qs.toString()}`);
        const data = (await res.json()) as RecipeListResponse;
        setSearchResults(data.recipes);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [activeTab, searchMode, searchQuery]);

  // Pantry Ingredient Matcher
  useEffect(() => {
    if (activeTab !== 'search' || searchMode !== 'pantry') return;
    const run = async () => {
      if (pantryInput.length === 0) {
        setPantryMatches([]);
        return;
      }
      setSearching(true);
      try {
        const res = await fetch(
          `/api/recipes/pantry-match?ingredients=${encodeURIComponent(pantryInput.join(','))}`
        );
        const data = await res.json();
        setPantryMatches(data.matches || []);
      } catch {
        setPantryMatches([]);
      } finally {
        setSearching(false);
      }
    };
    run();
  }, [activeTab, searchMode, pantryInput]);

  const handleRecipeUpdated = (updated: Recipe) => {
    setRecipes((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    if (selectedRecipe?.id === updated.id) setSelectedRecipe(updated);
    if (tutorialRecipe?.id === updated.id) setTutorialRecipe(updated);
    if (user.offlineRecipes[updated.id]) {
      user.toggleOfflineSave(updated);
      user.toggleOfflineSave(updated);
    }
  };

  const openRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setRouteRecipeId(recipe.id);
    window.history.pushState({}, '', `/recipe/${encodeURIComponent(recipe.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHeroSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = heroSearchInput.trim();
    navigateTo(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const heroRecipe = recipes[0];

  const sortButtons: Array<{ id: SortOption; label: string }> = [
    { id: 'famous', label: strings.sortFamous },
    { id: 'trending', label: strings.sortTrending },
    { id: 'newest', label: strings.sortNewest },
    { id: 'quickest', label: strings.sortQuickest },
    { id: 'highest_rated', label: strings.sortRated },
  ];

  const navItems: Array<{ id: NavTab; path: string; label: string; icon: typeof Home }> = [
    { id: 'home', path: '/', label: strings.navHome, icon: Home },
    { id: 'explore', path: '/explore', label: strings.navExplore, icon: Compass },
    { id: 'search', path: '/search', label: strings.navSearch, icon: Search },
    { id: 'saved', path: '/saved', label: strings.navSaved, icon: Bookmark },
    { id: 'profile', path: '/profile', label: strings.navProfile, icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] dark:bg-[#12100E] text-[#1A1715] dark:text-[#F7F4F0]">
      <OfflineBanner />
      <AdsterraSocialBar
        isPremium={user.isPremium}
        scriptUrl={adsterra.config.socialBarScriptUrl}
      />

      {/* 3-Zone Editorial Website Top Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 border-b border-[#E6DFD5] dark:border-[#2B2521] bg-[#FAF8F5]/95 dark:bg-[#12100E]/95 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <UtensilsCrossed className="w-5 h-5 text-[#C84B31]" />
            <span>WorldPlate</span>
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary website navigation">
            {navItems.map((item) => {
              const active = !selectedRecipe && !routeRecipeId && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.path)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    active
                      ? 'border-[#C84B31] text-[#1A1715] dark:text-[#F7F4F0]'
                      : 'border-transparent text-[#6E655E] dark:text-[#A89F96] hover:text-[#1A1715] dark:hover:text-[#F7F4F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0 flex items-center">
            {heroRecipe ? (
              <button
                type="button"
                onClick={() => setTutorialRecipe(selectedRecipe || heroRecipe)}
                className="px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold hover:bg-[#B03E26] transition-colors whitespace-nowrap shrink-0 min-h-[40px] inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{strings.startCooking}</span>
              </button>
            ) : (
              <PWAInstallButton compact />
            )}
          </div>
        </div>
      </header>

      {/* Main Website Content */}
      <div className="flex-1">
        {loadingDeepRecipe ? (
          <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
            <div className="h-96 rounded-3xl bg-[#EFEAE2] dark:bg-[#1E1B18] animate-pulse" />
          </main>
        ) : selectedRecipe ? (
          <RecipeDetailView
            recipe={selectedRecipe}
            strings={strings}
            language={user.language}
            unitSystem={user.unitSystem}
            isFavorite={user.favorites.includes(selectedRecipe.id)}
            isOfflineSaved={!!user.offlineRecipes[selectedRecipe.id]}
            collections={user.collections}
            onBack={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                navigateTo('/');
              }
            }}
            onExploreCountry={(country) =>
              navigateTo(`/explore?country=${encodeURIComponent(country)}`)
            }
            onStartTutorial={() => setTutorialRecipe(selectedRecipe)}
            onToggleFavorite={user.toggleFavorite}
            onToggleOffline={user.toggleOfflineSave}
            onToggleCollection={user.toggleRecipeInCollection}
            onAddToShoppingList={user.addRecipeToShoppingList}
            onUnitChange={user.setUnitSystem}
            onRecipeUpdated={handleRecipeUpdated}
            adsterraConfig={adsterra.config}
            isPremium={user.isPremium}
            onConfigureAds={() => navigateTo('/profile')}
            onUpgradePlus={() => user.setIsPremium(true)}
          />
        ) : (
          <>
            {/* WEBSITE HOME */}
            {activeTab === 'home' && (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-12 space-y-12">
                {/* Magazine Hero Split with Inline Website Search & Cover Dish */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                  <div className="lg:col-span-5 flex flex-col justify-between gap-6 py-2">
                    <div className="space-y-4">
                      <p className="text-xs font-semibold text-[#C84B31] dark:text-[#E05D42] font-mono-num">
                        Global Culinary Atlas · {stats.countriesCount} Countries
                      </p>
                      <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight text-balance">
                        Cook authentic dishes from every kitchen on earth
                      </h1>
                      <p className="text-sm sm:text-base text-[#6E655E] dark:text-[#A89F96] leading-relaxed max-w-xl">
                        Browse {stats.totalCatalogRecipes}+ tested recipes with realistic step photos,
                        built-in kitchen timers, metric scaling, and regional cooking notes.
                      </p>

                      {/* Website Hero Search Form */}
                      <form onSubmit={handleHeroSearchSubmit} className="pt-1 flex gap-2">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-[#6E655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="search"
                            value={heroSearchInput}
                            onChange={(e) => setHeroSearchInput(e.target.value)}
                            placeholder="Search Neapolitan pizza, ramen, biryani..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[46px] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/40"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-4 py-2.5 rounded-xl bg-[#1A1715] dark:bg-[#F7F4F0] text-[#FAF8F5] dark:text-[#12100E] text-xs font-semibold hover:opacity-90 transition-opacity min-h-[46px] whitespace-nowrap shrink-0"
                        >
                          Search
                        </button>
                      </form>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {heroRecipe && (
                        <button
                          type="button"
                          onClick={() => setTutorialRecipe(heroRecipe)}
                          className="min-h-[48px] px-5 rounded-xl bg-[#C84B31] text-white text-sm font-semibold hover:bg-[#B03E26] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                        >
                          <Play className="w-4 h-4 fill-current" />
                          <span>Cook Today’s Feature</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigateTo('/explore')}
                        className="min-h-[48px] px-5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-sm font-medium hover:bg-[#F3EFEA] dark:hover:bg-[#26221F] inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                      >
                        <Globe2 className="w-4 h-4 text-[#C84B31]" />
                        <span>Browse World Map</span>
                      </button>
                    </div>
                  </div>

                  {/* Cover Photography Feature */}
                  {heroRecipe && (
                    <article
                      onClick={() => openRecipe(heroRecipe)}
                      className="lg:col-span-7 relative cursor-pointer group rounded-3xl overflow-hidden border border-[#E6DFD5] dark:border-[#2B2521] bg-white dark:bg-[#1C1917] min-h-[300px]"
                    >
                      <DishVisual
                        src={heroRecipe.heroImage}
                        alt={heroRecipe.title}
                        title={heroRecipe.title}
                        subtitle={heroRecipe.cuisine}
                        palette={heroRecipe.palette}
                        aspectClass="aspect-[16/10] lg:h-full"
                      />
                      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white">
                        <div className="flex items-center gap-2 text-xs text-white/85 font-mono-num">
                          <span>{strings.heroKicker}</span>
                          <span aria-hidden="true">·</span>
                          <span>{heroRecipe.country}</span>
                          <span aria-hidden="true">·</span>
                          <span>{heroRecipe.totalTime}m</span>
                          <span aria-hidden="true">·</span>
                          <span>{heroRecipe.rating.toFixed(1)} ★</span>
                        </div>
                        <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold leading-tight text-balance">
                          {heroRecipe.title}
                        </h2>
                        <p className="mt-1 text-xs sm:text-sm text-white/85 line-clamp-2 max-w-2xl">
                          {heroRecipe.subtitle}
                        </p>
                      </div>
                    </article>
                  )}
                </section>

                {/* Regional Culinary Spotlights */}
                <section className="space-y-4">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">Explore by Kitchen</h2>
                      <p className="text-xs sm:text-sm text-[#6E655E] dark:text-[#A89F96] mt-0.5">
                        Jump straight into signature regional traditions from around the globe.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('/explore')}
                      className="text-xs font-semibold text-[#C84B31] dark:text-[#E05D42] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>All {stats.countriesCount} countries</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {FEATURED_KITCHENS.map((k) => {
                      const matchCountry = countries.find(
                        (c) => c.country.toLowerCase() === k.country.toLowerCase()
                      );
                      return (
                        <button
                          key={k.country}
                          type="button"
                          onClick={() =>
                            navigateTo(`/explore?country=${encodeURIComponent(k.country)}`)
                          }
                          className="group text-left rounded-2xl overflow-hidden bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] transition-transform duration-200 hover:-translate-y-0.5"
                        >
                          <DishVisual
                            src={k.image}
                            alt={`${k.country} cuisine`}
                            title={k.country}
                            palette={k.palette}
                            aspectClass="aspect-[16/10]"
                          />
                          <div className="p-3.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-[#6E655E] dark:text-[#A89F96] font-mono-num">
                              <span className="font-semibold text-[#C84B31] dark:text-[#E05D42]">
                                {k.country}
                              </span>
                              {matchCountry && <span>{matchCountry.count} recipes</span>}
                            </div>
                            <p className="mt-1 text-sm font-medium text-[#1A1715] dark:text-[#F7F4F0] truncate">
                              {k.cuisine}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Library Scale & Ranking Controls */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-semibold">
                        {strings.heroHeadline}
                      </h2>
                      <p className="text-xs text-[#6E655E] dark:text-[#A89F96] font-mono-num mt-0.5">
                        Showing {recipes.length} of {stats.totalCatalogRecipes} dishes across{' '}
                        {stats.countriesCount} countries
                      </p>
                    </div>

                    {/* Sort Segmented Bar */}
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE2] dark:bg-[#1E1B18] overflow-x-auto no-scrollbar max-w-full">
                      {sortButtons.map((sb) => (
                        <button
                          key={sb.id}
                          type="button"
                          onClick={() => setSort(sb.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                            sort === sb.id
                              ? 'bg-white dark:bg-[#2A2521] text-[#1A1715] dark:text-[#F7F4F0] shadow-sm'
                              : 'text-[#6E655E] dark:text-[#A89F96]'
                          }`}
                        >
                          {sb.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Adsterra Leaderboard Banner (Free Tier) */}
                  <AdsterraBanner
                    variant="leaderboard"
                    config={adsterra.config}
                    isPremium={user.isPremium}
                    onConfigure={() => navigateTo('/profile')}
                    onUpgradePlus={() => user.setIsPremium(true)}
                  />

                  {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <div
                          key={n}
                          className="h-72 rounded-2xl bg-[#EFEAE2] dark:bg-[#1E1B18] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {recipes.map((r) => (
                        <RecipeCard
                          key={r.id}
                          recipe={r}
                          isFavorite={user.favorites.includes(r.id)}
                          isOfflineSaved={!!user.offlineRecipes[r.id]}
                          onSelect={openRecipe}
                          onToggleFavorite={user.toggleFavorite}
                        />
                      ))}
                    </div>
                  )}

                  {/* Infinite Scroll Sentinel */}
                  <div ref={loadMoreRef} className="py-4 text-center">
                    {loadingMore && (
                      <span className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                        Loading more global recipes...
                      </span>
                    )}
                    {!loadingMore && hasMore && (
                      <button
                        type="button"
                        onClick={() => fetchFeed(page + 1, true)}
                        className="px-5 py-2.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[44px]"
                      >
                        Load More Recipes
                      </button>
                    )}
                  </div>

                  {/* Adsterra In-Feed Native Banner (Free Tier) */}
                  <AdsterraBanner
                    variant="native"
                    config={adsterra.config}
                    isPremium={user.isPremium}
                    onConfigure={() => navigateTo('/profile')}
                    onUpgradePlus={() => user.setIsPremium(true)}
                  />
                </section>

                {/* Website Editorial Feature Pair */}
                <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-3xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-6 sm:p-8 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#C84B31] dark:text-[#E05D42]">
                        Interactive World Map
                      </p>
                      <h3 className="font-display text-2xl font-semibold">
                        Browse culinary traditions country by country
                      </h3>
                      <p className="text-sm text-[#6E655E] dark:text-[#A89F96] leading-relaxed">
                        Filter the catalog across {stats.countriesCount} countries by meal course,
                        dietary preferences like vegan or halal, and active cooking time.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => navigateTo('/explore')}
                        className="min-h-[44px] px-5 rounded-xl bg-[#F3EFEA] dark:bg-[#26221F] hover:bg-[#E8E1D8] dark:hover:bg-[#312B26] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <Compass className="w-4 h-4 text-[#C84B31]" />
                        <span>Open World Map</span>
                      </button>
                    </div>
                  </div>

                  <div className="rounded-3xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-6 sm:p-8 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-[#C84B31] dark:text-[#E05D42]">
                        Pantry Ingredient Matcher
                      </p>
                      <h3 className="font-display text-2xl font-semibold">
                        Cook dinner from ingredients already in your kitchen
                      </h3>
                      <p className="text-sm text-[#6E655E] dark:text-[#A89F96] leading-relaxed">
                        Select ingredients like chicken, rice, garlic, or tomatoes and see exact
                        percentage matches from global dishes right away.
                      </p>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => navigateTo('/search?mode=pantry')}
                        className="min-h-[44px] px-5 rounded-xl bg-[#F3EFEA] dark:bg-[#26221F] hover:bg-[#E8E1D8] dark:hover:bg-[#312B26] text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-[#C84B31]" />
                        <span>Match My Ingredients</span>
                      </button>
                    </div>
                  </div>
                </section>
              </main>
            )}

            {/* EXPLORE TAB (Interactive World Map + Multi-Facet Filters) */}
            {activeTab === 'explore' && (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                    {strings.exploreMapTitle}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#6E655E] dark:text-[#A89F96] mt-1">
                    Discover regional specialties by country, meal type, dietary profile, and cooking
                    time.
                  </p>
                </div>

                <WorldMapExplorer
                  countries={countries}
                  selectedCountry={selectedCountry}
                  onSelectCountry={setSelectedCountry}
                  allLabel={strings.allCountries}
                />

                {/* Filter Controls */}
                <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#6E655E] dark:text-[#A89F96] mr-1">
                      Meal:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedMeal('')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                        selectedMeal === ''
                          ? 'bg-[#C84B31] text-white'
                          : 'bg-[#F3EFEA] dark:bg-[#26221F]'
                      }`}
                    >
                      All
                    </button>
                    {MEAL_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedMeal(selectedMeal === m ? '' : m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                          selectedMeal === m
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#F3EFEA] dark:bg-[#26221F]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#6E655E] dark:text-[#A89F96] mr-1">
                      Diet:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedDiet('')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                        selectedDiet === ''
                          ? 'bg-[#C84B31] text-white'
                          : 'bg-[#F3EFEA] dark:bg-[#26221F]'
                      }`}
                    >
                      Any
                    </button>
                    {DIET_OPTIONS.map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDiet(selectedDiet === d ? '' : d)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                          selectedDiet === d
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#F3EFEA] dark:bg-[#26221F]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#6E655E] dark:text-[#A89F96] mr-1">
                      Time:
                    </span>
                    {TIME_OPTIONS.map((t) => (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => setMaxTime(t.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                          maxTime === t.value
                            ? 'bg-[#C84B31] text-white'
                            : 'bg-[#F3EFEA] dark:bg-[#26221F]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <AdsterraBanner
                  variant="leaderboard"
                  config={adsterra.config}
                  isPremium={user.isPremium}
                  onConfigure={() => navigateTo('/profile')}
                  onUpgradePlus={() => user.setIsPremium(true)}
                />

                {recipes.length === 0 && !loading ? (
                  <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-10 text-center">
                    <p className="font-display text-lg font-semibold">No dishes match those filters</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCountry('');
                        setSelectedMeal('');
                        setSelectedDiet('');
                        setMaxTime(0);
                      }}
                      className="mt-3 px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold min-h-[40px]"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                    {recipes.map((r) => (
                      <RecipeCard
                        key={r.id}
                        recipe={r}
                        isFavorite={user.favorites.includes(r.id)}
                        isOfflineSaved={!!user.offlineRecipes[r.id]}
                        onSelect={openRecipe}
                        onToggleFavorite={user.toggleFavorite}
                      />
                    ))}
                  </div>
                )}

                <div ref={loadMoreRef} className="py-4 text-center">
                  {hasMore && !loading && (
                    <button
                      type="button"
                      onClick={() => fetchFeed(page + 1, true)}
                      className="px-5 py-2.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[44px]"
                    >
                      Load More Recipes
                    </button>
                  )}
                </div>
              </main>
            )}

            {/* SEARCH TAB (Full-Text Search + Pantry Ingredient Matcher) */}
            {activeTab === 'search' && (
              <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold">
                    {strings.navSearch}
                  </h1>
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE2] dark:bg-[#1E1B18]">
                    <button
                      type="button"
                      onClick={() => setSearchMode('text')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium min-h-[36px] ${
                        searchMode === 'text'
                          ? 'bg-white dark:bg-[#2A2521] shadow-sm'
                          : 'text-[#6E655E] dark:text-[#A89F96]'
                      }`}
                    >
                      Recipe Search
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode('pantry')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium min-h-[36px] inline-flex items-center gap-1.5 ${
                        searchMode === 'pantry'
                          ? 'bg-white dark:bg-[#2A2521] shadow-sm'
                          : 'text-[#6E655E] dark:text-[#A89F96]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C84B31]" />
                      <span>By Ingredients</span>
                    </button>
                  </div>
                </div>

                {searchMode === 'text' ? (
                  <div className="space-y-6">
                    <div className="relative max-w-2xl">
                      <Search className="w-4 h-4 text-[#6E655E] absolute left-4 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={strings.searchPlaceholder}
                        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[48px] focus:outline-none focus:ring-2 focus:ring-[#C84B31]/40"
                      />
                    </div>

                    {searching ? (
                      <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                        Searching global catalog...
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                        {searchResults.map((r) => (
                          <RecipeCard
                            key={r.id}
                            recipe={r}
                            isFavorite={user.favorites.includes(r.id)}
                            isOfflineSaved={!!user.offlineRecipes[r.id]}
                            onSelect={openRecipe}
                            onToggleFavorite={user.toggleFavorite}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 space-y-4">
                      <div>
                        <h2 className="font-display text-lg font-semibold">{strings.pantryTitle}</h2>
                        <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                          {strings.pantrySubtitle}
                        </p>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const clean = customPantryWord.trim().toLowerCase();
                          if (clean && !pantryInput.includes(clean)) {
                            setPantryInput((prev) => [...prev, clean]);
                          }
                          setCustomPantryWord('');
                        }}
                        className="flex gap-2 max-w-md"
                      >
                        <input
                          type="text"
                          value={customPantryWord}
                          onChange={(e) => setCustomPantryWord(e.target.value)}
                          placeholder="Add ingredient (e.g. saffron, tofu, avocado)..."
                          className="flex-1 px-3.5 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[44px]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold min-h-[44px]"
                        >
                          Add
                        </button>
                      </form>

                      <div className="flex flex-wrap gap-2">
                        {Array.from(new Set([...COMMON_PANTRY, ...pantryInput])).map((item) => {
                          const active = pantryInput.includes(item);
                          return (
                            <button
                              key={item}
                              type="button"
                              onClick={() =>
                                setPantryInput((prev) =>
                                  active ? prev.filter((x) => x !== item) : [...prev, item]
                                )
                              }
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize min-h-[36px] transition-colors ${
                                active
                                  ? 'bg-[#C84B31] text-white'
                                  : 'bg-[#F3EFEA] dark:bg-[#26221F] text-[#1A1715] dark:text-[#F7F4F0]'
                              }`}
                            >
                              {item}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {pantryMatches.map((m) => (
                        <div key={m.recipe.id} className="space-y-2">
                          <RecipeCard
                            recipe={m.recipe}
                            isFavorite={user.favorites.includes(m.recipe.id)}
                            isOfflineSaved={!!user.offlineRecipes[m.recipe.id]}
                            onSelect={openRecipe}
                            onToggleFavorite={user.toggleFavorite}
                          />
                          <p className="px-1 text-xs text-[#4A7C59] dark:text-[#78B388] font-medium">
                            <Flame className="w-3 h-3 inline mr-1" />
                            Matches {m.matchedIngredients.length} ({m.matchPercentage}%):{' '}
                            {m.matchedIngredients.slice(0, 3).join(', ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <AdsterraBanner
                  variant="native"
                  config={adsterra.config}
                  isPremium={user.isPremium}
                  onConfigure={() => navigateTo('/profile')}
                  onUpgradePlus={() => user.setIsPremium(true)}
                />
              </main>
            )}

            {/* SAVED TAB */}
            {activeTab === 'saved' && (
              <SavedAndPlannerView
                strings={strings}
                allKnownRecipes={recipes}
                favorites={user.favorites}
                collections={user.collections}
                offlineRecipes={user.offlineRecipes}
                shoppingList={user.shoppingList}
                mealPlan={user.mealPlan}
                isPremium={user.isPremium}
                onSelectRecipe={openRecipe}
                onToggleFavorite={user.toggleFavorite}
                onCreateCollection={user.createCollection}
                onToggleShoppingItem={user.toggleShoppingItem}
                onAddCustomShoppingItem={user.addCustomShoppingItem}
                onClearCheckedShopping={user.clearCheckedShopping}
                onSetMealPlanSlot={user.setMealPlanSlot}
                onRemoveMealPlanSlot={user.removeMealPlanSlot}
                onUpgradePremium={() => user.setIsPremium(true)}
              />
            )}

            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <ProfileView
                strings={strings}
                darkMode={user.darkMode}
                unitSystem={user.unitSystem}
                language={user.language}
                isPremium={user.isPremium}
                stats={stats}
                adsterraConfig={adsterra.config}
                onSetDarkMode={user.setDarkMode}
                onSetUnitSystem={user.setUnitSystem}
                onSetLanguage={user.setLanguage}
                onSetIsPremium={user.setIsPremium}
                onUpdateAdsterra={adsterra.updateConfig}
                onResetAdsterra={adsterra.resetConfig}
                onImportedRecipes={(imported) => {
                  setRecipes((prev) => [...imported, ...prev]);
                  setStats((prev) => ({
                    ...prev,
                    totalCatalogRecipes: prev.totalCatalogRecipes + imported.length,
                    importedCount: prev.importedCount + imported.length,
                  }));
                }}
              />
            )}
          </>
        )}
      </div>

      {/* Website Footer */}
      <WebsiteFooter stats={stats} onNavigate={navigateTo} />

      {/* Mobile Bottom Navigation (for small screens) */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#1C1917]/95 backdrop-blur-md border-t border-[#E6DFD5] dark:border-[#2B2521]"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = !selectedRecipe && !routeRecipeId && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.path)}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] transition-colors ${
                  active
                    ? 'text-[#C84B31] dark:text-[#E05D42]'
                    : 'text-[#6E655E] dark:text-[#A89F96]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                <span className="text-[10px] font-medium mt-0.5 tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen Swipeable Cooking Tutorial */}
      {tutorialRecipe && (
        <TutorialMode
          recipe={tutorialRecipe}
          strings={strings}
          onClose={() => setTutorialRecipe(null)}
          onRecipeUpdated={handleRecipeUpdated}
        />
      )}
    </div>
  );
}
