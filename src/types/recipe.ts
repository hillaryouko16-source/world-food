export type SortOption = 'famous' | 'trending' | 'newest' | 'quickest' | 'highest_rated';

export type MealType = 'Breakfast' | 'Lunch' | 'Dinner' | 'Dessert' | 'Street Food' | 'Snack';

export type DietType = 'Vegan' | 'Vegetarian' | 'Halal' | 'Gluten-Free' | 'Keto' | 'Dairy-Free';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Chef';

export type UnitSystem = 'metric' | 'imperial';

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'ja' | 'ar';

export interface IngredientItem {
  name: string;
  metricAmount: number;
  metricUnit: string;
  imperialAmount: number;
  imperialUnit: string;
  category: 'Produce' | 'Proteins' | 'Dairy & Eggs' | 'Pantry & Spices' | 'Bakery & Grains';
  note?: string;
}

export interface RecipeStep {
  stepNumber: number;
  title: string;
  instruction: string;
  durationSeconds?: number;
  image?: string;
  tip?: string;
}

export interface SubstitutionItem {
  ingredient: string;
  substitute: string;
  ratio: string;
}

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface RecipeReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  cookedPhoto?: string;
  createdAt: string;
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  country: string;
  countryCode: string;
  region: 'Europe' | 'Asia' | 'Americas' | 'Middle East & Africa' | 'Oceania';
  cuisine: string;
  mealType: MealType;
  diets: DietType[];
  prepTime: number; // minutes
  cookTime: number; // minutes
  totalTime: number; // minutes
  servings: number;
  difficulty: DifficultyLevel;
  nutrition: NutritionInfo;
  popularityScore: number; // 1 - 1000+ (Most Famous default sort)
  trendingScore: number;
  rating: number;
  ratingCount: number;
  createdAt: string;
  heroImage?: string;
  videoPreviewNote?: string;
  description: string;
  chefTips: string[];
  substitutions: SubstitutionItem[];
  ingredients: IngredientItem[];
  steps: RecipeStep[];
  reviews: RecipeReview[];
  source: 'seeded' | 'themealdb' | 'spoonacular' | 'edamam' | 'community';
  palette: [string, string]; // editorial plate visual tone
}

export interface RecipeListResponse {
  recipes: Recipe[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
  stats: {
    totalCatalogRecipes: number;
    seededCount: number;
    importedCount: number;
    countriesCount: number;
  };
}

export interface PantryMatchResult {
  recipe: Recipe;
  matchedIngredients: string[];
  missingIngredients: string[];
  matchPercentage: number;
}

export interface CountrySummary {
  country: string;
  countryCode: string;
  region: string;
  count: number;
  topDish: string;
}

export interface ShoppingListItem {
  id: string;
  name: string;
  amount: string;
  category: IngredientItem['category'];
  recipeTitle: string;
  checked: boolean;
}

export interface UserCollection {
  id: string;
  name: string;
  recipeIds: string[];
}

export interface MealPlanEntry {
  day: string; // Mon..Sun
  slot: 'Breakfast' | 'Lunch' | 'Dinner';
  recipeId: string;
}
