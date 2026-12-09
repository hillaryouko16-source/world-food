import { useEffect, useState } from 'react';
import { LANGUAGE_OPTIONS } from '../i18n/translations.ts';
import type {
  MealPlanEntry,
  Recipe,
  ShoppingListItem,
  SupportedLanguage,
  UnitSystem,
  UserCollection,
} from '../types/recipe.ts';

const STORAGE_KEY = 'worldplate_user_state_v1';

interface UserState {
  favorites: string[];
  collections: UserCollection[];
  offlineRecipes: Record<string, Recipe>;
  shoppingList: ShoppingListItem[];
  mealPlan: MealPlanEntry[];
  darkMode: boolean;
  unitSystem: UnitSystem;
  language: SupportedLanguage;
  isPremium: boolean;
}

const DEFAULT_STATE: UserState = {
  favorites: ['wp-1', 'wp-2', 'wp-3'],
  collections: [
    { id: 'col-weeknight', name: 'Weeknight Favorites', recipeIds: ['wp-5', 'wp-3'] },
    { id: 'col-weekend', name: 'Weekend Culinary Projects', recipeIds: ['wp-1', 'wp-4', 'wp-6'] },
  ],
  offlineRecipes: {},
  shoppingList: [],
  mealPlan: [
    { day: 'Mon', slot: 'Dinner', recipeId: 'wp-5' },
    { day: 'Wed', slot: 'Dinner', recipeId: 'wp-3' },
    { day: 'Sat', slot: 'Breakfast', recipeId: 'wp-6' },
  ],
  darkMode: false,
  unitSystem: 'metric',
  language: 'en',
  isPremium: false,
};

function loadInitialState(): UserState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      collections: parsed.collections?.length ? parsed.collections : DEFAULT_STATE.collections,
      offlineRecipes: parsed.offlineRecipes || {},
      shoppingList: parsed.shoppingList || [],
      mealPlan: parsed.mealPlan || DEFAULT_STATE.mealPlan,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useUserStore() {
  const [state, setState] = useState<UserState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota issues
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  useEffect(() => {
    const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === state.language);
    document.documentElement.dir = langMeta?.dir || 'ltr';
    document.documentElement.lang = state.language;
  }, [state.language]);

  const toggleFavorite = (recipe: Recipe) => {
    setState((prev) => {
      const exists = prev.favorites.includes(recipe.id);
      const favorites = exists
        ? prev.favorites.filter((id) => id !== recipe.id)
        : [recipe.id, ...prev.favorites];
      // Also cache favorite offline automatically for Premium or keep metadata
      const offlineRecipes = { ...prev.offlineRecipes };
      if (!exists && prev.isPremium) {
        offlineRecipes[recipe.id] = recipe;
      }
      return { ...prev, favorites, offlineRecipes };
    });
  };

  const toggleOfflineSave = (recipe: Recipe) => {
    setState((prev) => {
      const next = { ...prev.offlineRecipes };
      if (next[recipe.id]) {
        delete next[recipe.id];
      } else {
        next[recipe.id] = recipe;
      }
      return { ...prev, offlineRecipes: next };
    });
  };

  const createCollection = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      collections: [
        ...prev.collections,
        { id: `col-${Date.now()}`, name: clean, recipeIds: [] },
      ],
    }));
  };

  const toggleRecipeInCollection = (collectionId: string, recipeId: string) => {
    setState((prev) => ({
      ...prev,
      collections: prev.collections.map((c) => {
        if (c.id !== collectionId) return c;
        const has = c.recipeIds.includes(recipeId);
        return {
          ...c,
          recipeIds: has
            ? c.recipeIds.filter((id) => id !== recipeId)
            : [...c.recipeIds, recipeId],
        };
      }),
    }));
  };

  const addRecipeToShoppingList = (recipe: Recipe, servingsMultiplier = 1, units: UnitSystem = state.unitSystem) => {
    setState((prev) => {
      const existingKeys = new Set(
        prev.shoppingList.map((item) => `${item.name.toLowerCase()}::${item.recipeTitle}`)
      );
      const newItems: ShoppingListItem[] = [];
      for (const ing of recipe.ingredients) {
        const key = `${ing.name.toLowerCase()}::${recipe.title}`;
        if (existingKeys.has(key)) continue;
        const amt =
          units === 'metric'
            ? `${Math.round(ing.metricAmount * servingsMultiplier * 10) / 10} ${ing.metricUnit}`
            : `${Math.round(ing.imperialAmount * servingsMultiplier * 10) / 10} ${ing.imperialUnit}`;
        newItems.push({
          id: `sl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: ing.name,
          amount: amt,
          category: ing.category,
          recipeTitle: recipe.title,
          checked: false,
        });
      }
      return { ...prev, shoppingList: [...newItems, ...prev.shoppingList] };
    });
  };

  const toggleShoppingItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const addCustomShoppingItem = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => ({
      ...prev,
      shoppingList: [
        {
          id: `sl-${Date.now()}`,
          name: clean,
          amount: '1 item',
          category: 'Pantry & Spices',
          recipeTitle: 'Custom',
          checked: false,
        },
        ...prev.shoppingList,
      ],
    }));
  };

  const clearCheckedShopping = () => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((i) => !i.checked),
    }));
  };

  const setMealPlanSlot = (day: string, slot: MealPlanEntry['slot'], recipeId: string) => {
    setState((prev) => {
      const filtered = prev.mealPlan.filter((m) => !(m.day === day && m.slot === slot));
      return { ...prev, mealPlan: [...filtered, { day, slot, recipeId }] };
    });
  };

  const removeMealPlanSlot = (day: string, slot: MealPlanEntry['slot']) => {
    setState((prev) => ({
      ...prev,
      mealPlan: prev.mealPlan.filter((m) => !(m.day === day && m.slot === slot)),
    }));
  };

  return {
    ...state,
    toggleFavorite,
    toggleOfflineSave,
    createCollection,
    toggleRecipeInCollection,
    addRecipeToShoppingList,
    toggleShoppingItem,
    addCustomShoppingItem,
    clearCheckedShopping,
    setMealPlanSlot,
    removeMealPlanSlot,
    setDarkMode: (darkMode: boolean) => setState((prev) => ({ ...prev, darkMode })),
    setUnitSystem: (unitSystem: UnitSystem) => setState((prev) => ({ ...prev, unitSystem })),
    setLanguage: (language: SupportedLanguage) => setState((prev) => ({ ...prev, language })),
    setIsPremium: (isPremium: boolean) => setState((prev) => ({ ...prev, isPremium })),
  };
}
