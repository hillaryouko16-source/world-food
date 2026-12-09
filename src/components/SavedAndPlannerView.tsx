import { useState, type FormEvent } from 'react';
import { Calendar, Check, FolderPlus, HardDriveDownload, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { MealPlanEntry, Recipe, ShoppingListItem, UserCollection } from '../types/recipe.ts';
import type { UIStrings } from '../i18n/translations.ts';
import { RecipeCard } from './RecipeCard.tsx';

interface SavedAndPlannerViewProps {
  strings: UIStrings;
  allKnownRecipes: Recipe[];
  favorites: string[];
  collections: UserCollection[];
  offlineRecipes: Record<string, Recipe>;
  shoppingList: ShoppingListItem[];
  mealPlan: MealPlanEntry[];
  isPremium: boolean;
  onSelectRecipe: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
  onCreateCollection: (name: string) => void;
  onToggleShoppingItem: (id: string) => void;
  onAddCustomShoppingItem: (name: string) => void;
  onClearCheckedShopping: () => void;
  onSetMealPlanSlot: (day: string, slot: MealPlanEntry['slot'], recipeId: string) => void;
  onRemoveMealPlanSlot: (day: string, slot: MealPlanEntry['slot']) => void;
  onUpgradePremium: () => void;
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SLOTS: Array<MealPlanEntry['slot']> = ['Breakfast', 'Lunch', 'Dinner'];

export function SavedAndPlannerView({
  strings,
  allKnownRecipes,
  favorites,
  collections,
  offlineRecipes,
  shoppingList,
  mealPlan,
  isPremium,
  onSelectRecipe,
  onToggleFavorite,
  onCreateCollection,
  onToggleShoppingItem,
  onAddCustomShoppingItem,
  onClearCheckedShopping,
  onSetMealPlanSlot,
  onRemoveMealPlanSlot,
  onUpgradePremium,
}: SavedAndPlannerViewProps) {
  const [tab, setTab] = useState<'favorites' | 'collections' | 'shopping' | 'offline' | 'planner'>('favorites');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newShoppingItem, setNewShoppingItem] = useState('');

  const byId = new Map<string, Recipe>();
  for (const r of allKnownRecipes) byId.set(r.id, r);
  for (const r of Object.values(offlineRecipes)) byId.set(r.id, r);

  const favoriteRecipes = favorites.map((id) => byId.get(id)).filter(Boolean) as Recipe[];
  const offlineList = Object.values(offlineRecipes);

  const handleCreateCollection = (e: FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    onCreateCollection(newCollectionName);
    setNewCollectionName('');
  };

  const handleAddShopping = (e: FormEvent) => {
    e.preventDefault();
    if (!newShoppingItem.trim()) return;
    onAddCustomShoppingItem(newShoppingItem);
    setNewShoppingItem('');
  };

  // Group shopping list by category
  const groupedShopping = shoppingList.reduce<Record<string, ShoppingListItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold">Your Kitchen Library</h1>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE2] dark:bg-[#1E1B18] overflow-x-auto no-scrollbar max-w-full">
          {[
            { id: 'favorites', label: `Favorites (${favoriteRecipes.length})` },
            { id: 'collections', label: strings.collections },
            { id: 'shopping', label: `${strings.shoppingList} (${shoppingList.filter((i) => !i.checked).length})` },
            { id: 'offline', label: `${strings.offlineCookbook} (${offlineList.length})` },
            { id: 'planner', label: strings.mealPlanner },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                tab === t.id
                  ? 'bg-white dark:bg-[#2A2521] text-[#1A1715] dark:text-[#F7F4F0] shadow-sm'
                  : 'text-[#6E655E] dark:text-[#A89F96]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'favorites' && (
        favoriteRecipes.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-10 text-center">
            <p className="font-display text-lg font-semibold">No saved favorites yet</p>
            <p className="mt-1 text-sm text-[#6E655E] dark:text-[#A89F96]">
              Tap the heart icon on any recipe to bookmark it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {favoriteRecipes.map((r) => (
              <RecipeCard
                key={r.id}
                recipe={r}
                isFavorite={favorites.includes(r.id)}
                isOfflineSaved={!!offlineRecipes[r.id]}
                onSelect={onSelectRecipe}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )
      )}

      {tab === 'collections' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCollection} className="flex gap-2 max-w-md">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="New collection name (e.g. Sunday Pasta)"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[44px]"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#C84B31] text-white text-sm font-medium inline-flex items-center gap-1.5 min-h-[44px] whitespace-nowrap"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create</span>
            </button>
          </form>

          <div className="space-y-8">
            {collections.map((col) => {
              const items = col.recipeIds.map((id) => byId.get(id)).filter(Boolean) as Recipe[];
              return (
                <div key={col.id}>
                  <div className="flex items-baseline justify-between mb-3">
                    <h2 className="font-display text-xl font-semibold">{col.name}</h2>
                    <span className="text-xs font-mono-num text-[#6E655E] dark:text-[#A89F96]">
                      {items.length} recipes
                    </span>
                  </div>
                  {items.length === 0 ? (
                    <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                      Open any recipe and tap the folder icon to add dishes to {col.name}.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                      {items.map((r) => (
                        <RecipeCard
                          key={r.id}
                          recipe={r}
                          isFavorite={favorites.includes(r.id)}
                          isOfflineSaved={!!offlineRecipes[r.id]}
                          onSelect={onSelectRecipe}
                          onToggleFavorite={onToggleFavorite}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'shopping' && (
        <div className="max-w-2xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form onSubmit={handleAddShopping} className="flex flex-1 gap-2 min-w-[240px]">
              <input
                type="text"
                value={newShoppingItem}
                onChange={(e) => setNewShoppingItem(e.target.value)}
                placeholder="Add pantry item..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[44px]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#C84B31] text-white text-sm font-medium inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </form>
            {shoppingList.some((i) => i.checked) && (
              <button
                type="button"
                onClick={onClearCheckedShopping}
                className="px-3.5 py-2.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Checked</span>
              </button>
            )}
          </div>

          {shoppingList.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-10 text-center">
              <ShoppingBag className="w-8 h-8 mx-auto text-[#C84B31] mb-2" />
              <p className="font-display text-lg font-semibold">Your shopping list is empty</p>
              <p className="mt-1 text-sm text-[#6E655E] dark:text-[#A89F96]">
                Open any recipe and tap “Add to Shopping List” to generate aisle-grouped ingredients automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {Object.entries(groupedShopping).map(([category, items]) => (
                <div
                  key={category}
                  className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4"
                >
                  <h3 className="text-xs font-semibold text-[#C84B31] dark:text-[#E05D42] mb-2">
                    {category}
                  </h3>
                  <ul className="divide-y divide-[#F0EAE1] dark:divide-[#2A2420]">
                    {items.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => onToggleShoppingItem(item.id)}
                          className="w-full py-2.5 flex items-center justify-between gap-3 text-left min-h-[44px]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                item.checked
                                  ? 'bg-[#4A7C59] border-[#4A7C59] text-white'
                                  : 'border-[#C8C0B6] dark:border-[#4A423C]'
                              }`}
                            >
                              {item.checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-sm truncate ${
                                  item.checked
                                    ? 'line-through text-[#9E958C]'
                                    : 'text-[#1A1715] dark:text-[#F7F4F0]'
                                }`}
                              >
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#6E655E] dark:text-[#A89F96] truncate">
                                {item.recipeTitle}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono-num text-xs text-[#6E655E] dark:text-[#A89F96] shrink-0">
                            {item.amount}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'offline' && (
        offlineList.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-10 text-center">
            <HardDriveDownload className="w-8 h-8 mx-auto text-[#4A7C59] mb-2" />
            <p className="font-display text-lg font-semibold">No offline recipes cached yet</p>
            <p className="mt-1 text-sm text-[#6E655E] dark:text-[#A89F96]">
              Tap “Save Offline” on any recipe to keep full steps, ingredients, and nutrition available without internet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {offlineList.map((r) => (
              <RecipeCard
                key={r.id}
                recipe={r}
                isFavorite={favorites.includes(r.id)}
                isOfflineSaved={true}
                onSelect={onSelectRecipe}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )
      )}

      {tab === 'planner' && (
        <div className="space-y-4">
          {!isPremium && (
            <div className="rounded-2xl bg-[#F3EFEA] dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-[#C84B31]" />
                <div>
                  <p className="text-sm font-semibold">WorldPlate Plus Feature</p>
                  <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                    Enable WorldPlate Plus for unlimited weekly meal planning, offline sync, and ad-free reading.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onUpgradePremium}
                className="px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold min-h-[40px]"
              >
                Activate WorldPlate Plus
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DAYS.map((day) => (
              <div
                key={day}
                className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4 space-y-3"
              >
                <h3 className="font-display text-base font-semibold">{day}</h3>
                {SLOTS.map((slot) => {
                  const entry = mealPlan.find((m) => m.day === day && m.slot === slot);
                  const plannedRecipe = entry ? byId.get(entry.recipeId) : undefined;
                  return (
                    <div
                      key={slot}
                      className="p-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#ECE5DC] dark:border-[#2A2420]"
                    >
                      <p className="text-[11px] font-medium text-[#6E655E] dark:text-[#A89F96] mb-1">
                        {slot}
                      </p>
                      {plannedRecipe ? (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectRecipe(plannedRecipe)}
                            className="text-xs font-semibold text-left truncate hover:text-[#C84B31]"
                          >
                            {plannedRecipe.title}
                          </button>
                          <button
                            type="button"
                            aria-label="Remove planned meal"
                            onClick={() => onRemoveMealPlanSlot(day, slot)}
                            className="text-xs text-[#6E655E] hover:text-[#C84B31]"
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <select
                          aria-label={`Assign ${day} ${slot}`}
                          value=""
                          onChange={(e) => {
                            if (e.target.value) onSetMealPlanSlot(day, slot, e.target.value);
                          }}
                          className="w-full bg-transparent text-xs text-[#6E655E] dark:text-[#A89F96] focus:outline-none"
                        >
                          <option value="">+ Assign recipe</option>
                          {allKnownRecipes.slice(0, 25).map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.title}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
