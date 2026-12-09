import fs from 'fs';
import path from 'path';
import { getSeededRecipes } from './seedRecipes.ts';
import type {
  CountrySummary,
  DietType,
  IngredientItem,
  MealType,
  PantryMatchResult,
  Recipe,
  RecipeListResponse,
  RecipeReview,
  RecipeStep,
  SortOption,
} from '../types/recipe.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'worldplate-library.json');

interface PersistedLibrary {
  recipes: Recipe[];
  updatedAt: string;
}

const AREA_TO_COUNTRY: Record<string, { country: string; code: string; region: Recipe['region'] }> = {
  Italian: { country: 'Italy', code: 'IT', region: 'Europe' },
  Japanese: { country: 'Japan', code: 'JP', region: 'Asia' },
  Mexican: { country: 'Mexico', code: 'MX', region: 'Americas' },
  Indian: { country: 'India', code: 'IN', region: 'Asia' },
  Thai: { country: 'Thailand', code: 'TH', region: 'Asia' },
  French: { country: 'France', code: 'FR', region: 'Europe' },
  Spanish: { country: 'Spain', code: 'ES', region: 'Europe' },
  Chinese: { country: 'China', code: 'CN', region: 'Asia' },
  Vietnamese: { country: 'Vietnam', code: 'VN', region: 'Asia' },
  Moroccan: { country: 'Morocco', code: 'MA', region: 'Middle East & Africa' },
  Greek: { country: 'Greece', code: 'GR', region: 'Europe' },
  Turkish: { country: 'Turkey', code: 'TR', region: 'Middle East & Africa' },
  British: { country: 'United Kingdom', code: 'GB', region: 'Europe' },
  American: { country: 'United States', code: 'US', region: 'Americas' },
  Canadian: { country: 'Canada', code: 'CA', region: 'Americas' },
  Jamaican: { country: 'Jamaica', code: 'JM', region: 'Americas' },
  Kenyan: { country: 'Kenya', code: 'KE', region: 'Middle East & Africa' },
  Egyptian: { country: 'Egypt', code: 'EG', region: 'Middle East & Africa' },
  Malaysian: { country: 'Malaysia', code: 'MY', region: 'Asia' },
  Filipino: { country: 'Philippines', code: 'PH', region: 'Asia' },
  Polish: { country: 'Poland', code: 'PL', region: 'Europe' },
  Portuguese: { country: 'Portugal', code: 'PT', region: 'Europe' },
  Tunisian: { country: 'Tunisia', code: 'TN', region: 'Middle East & Africa' },
};

class RecipeStore {
  private recipes: Recipe[] = [];
  private byId = new Map<string, Recipe>();
  private invertedIndex = new Map<string, Set<string>>();

  constructor() {
    this.loadOrSeed();
  }

  private loadOrSeed() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    let photoManifest: Record<string, { heroImage?: string; steps?: Record<string, string> }> = {};
    const manifestPath = path.resolve(process.cwd(), 'src', 'server', 'photoManifest.json');
    if (fs.existsSync(manifestPath)) {
      try {
        photoManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      } catch {
        photoManifest = {};
      }
    }

    const seeded = getSeededRecipes().map((s) => {
      const m = photoManifest[s.id];
      if (!m) return s;
      return {
        ...s,
        heroImage: s.heroImage || m.heroImage,
        steps: s.steps.map((st) => ({
          ...st,
          image: st.image || m.steps?.[String(st.stepNumber)],
        })),
      };
    });

    if (fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedLibrary;
        const imported = (parsed.recipes || []).filter((r) => r.source !== 'seeded');
        const savedById = new Map((parsed.recipes || []).map((r) => [r.id, r]));
        const mergedSeeded = seeded.map((s) => {
          const prev = savedById.get(s.id);
          if (!prev) return s;
          return {
            ...s,
            heroImage: s.heroImage || prev.heroImage,
            steps: s.steps.map((st, idx) => ({
              ...st,
              image: st.image || prev.steps?.[idx]?.image,
            })),
            reviews: prev.reviews?.length ? prev.reviews : s.reviews,
            rating: prev.ratingCount ? prev.rating : s.rating,
            ratingCount: prev.ratingCount || s.ratingCount,
          };
        });
        this.recipes = [...mergedSeeded, ...imported];
        this.persist();
      } catch {
        this.recipes = seeded;
      }
    } else {
      this.recipes = seeded;
      this.persist();
    }
    this.rebuildIndexes();
  }

  private persist() {
    try {
      const payload: PersistedLibrary = {
        recipes: this.recipes,
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(payload, null, 2));
    } catch (err) {
      console.error('Failed to persist recipe store:', err);
    }
  }

  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
  }

  private rebuildIndexes() {
    this.byId.clear();
    this.invertedIndex.clear();
    for (const r of this.recipes) {
      this.byId.set(r.id, r);
      const tokens = new Set([
        ...this.tokenize(r.title),
        ...this.tokenize(r.subtitle),
        ...this.tokenize(r.country),
        ...this.tokenize(r.cuisine),
        ...this.tokenize(r.mealType),
        ...r.diets.flatMap((d) => this.tokenize(d)),
        ...r.ingredients.flatMap((i) => this.tokenize(i.name)),
      ]);
      for (const tok of tokens) {
        let bucket = this.invertedIndex.get(tok);
        if (!bucket) {
          bucket = new Set();
          this.invertedIndex.set(tok, bucket);
        }
        bucket.add(r.id);
      }
    }
  }

  public getStats() {
    const countries = new Set(this.recipes.map((r) => r.country));
    const seededCount = this.recipes.filter((r) => r.source === 'seeded').length;
    const importedCount = this.recipes.length - seededCount;
    return {
      totalCatalogRecipes: this.recipes.length,
      seededCount,
      importedCount,
      countriesCount: countries.size,
    };
  }

  public queryRecipes(params: {
    q?: string;
    sort?: SortOption;
    country?: string;
    region?: string;
    cuisine?: string;
    mealType?: string;
    diet?: string;
    maxTime?: number;
    page?: number;
    limit?: number;
  }): RecipeListResponse {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(48, Math.max(6, params.limit || 18));
    const sort: SortOption = params.sort || 'famous';

    let candidateIds: Set<string> | null = null;
    if (params.q && params.q.trim()) {
      const qTokens = this.tokenize(params.q);
      for (const tok of qTokens) {
        const matched = new Set<string>();
        for (const [indexToken, ids] of this.invertedIndex.entries()) {
          if (indexToken.includes(tok)) {
            for (const id of ids) matched.add(id);
          }
        }
        if (candidateIds === null) {
          candidateIds = matched;
        } else {
          const prevIds: Set<string> = candidateIds;
          candidateIds = new Set([...prevIds].filter((id) => matched.has(id)));
        }
      }
    }

    let list =
      candidateIds !== null
        ? ([...candidateIds].map((id) => this.byId.get(id)).filter(Boolean) as Recipe[])
        : [...this.recipes];

    if (params.country) {
      const c = params.country.toLowerCase();
      list = list.filter((r) => r.country.toLowerCase() === c);
    }
    if (params.region) {
      const reg = params.region.toLowerCase();
      list = list.filter((r) => r.region.toLowerCase() === reg);
    }
    if (params.cuisine) {
      const cu = params.cuisine.toLowerCase();
      list = list.filter((r) => r.cuisine.toLowerCase() === cu);
    }
    if (params.mealType) {
      const mt = params.mealType.toLowerCase();
      list = list.filter((r) => r.mealType.toLowerCase() === mt);
    }
    if (params.diet) {
      const dt = params.diet.toLowerCase();
      list = list.filter((r) => r.diets.some((d) => d.toLowerCase() === dt));
    }
    if (params.maxTime && params.maxTime > 0) {
      list = list.filter((r) => r.totalTime <= params.maxTime!);
    }

    list.sort((a, b) => {
      switch (sort) {
        case 'trending':
          return b.trendingScore - a.trendingScore;
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'quickest':
          return a.totalTime - b.totalTime;
        case 'highest_rated':
          return b.rating - a.rating || b.ratingCount - a.ratingCount;
        case 'famous':
        default:
          return b.popularityScore - a.popularityScore;
      }
    });

    const total = list.length;
    const start = (page - 1) * limit;
    const paged = list.slice(start, start + limit);

    return {
      recipes: paged,
      total,
      page,
      limit,
      hasMore: start + limit < total,
      stats: this.getStats(),
    };
  }

  public matchPantryIngredients(ingredientsInput: string[]): PantryMatchResult[] {
    const cleanPantry = ingredientsInput
      .map((i) => i.trim().toLowerCase())
      .filter((i) => i.length >= 2);
    if (cleanPantry.length === 0) return [];

    const results: PantryMatchResult[] = [];
    for (const recipe of this.recipes) {
      const matched: string[] = [];
      const missing: string[] = [];

      for (const ing of recipe.ingredients) {
        const ingLower = ing.name.toLowerCase();
        const isMatched = cleanPantry.some((p) => ingLower.includes(p) || p.includes(ingLower));
        if (isMatched) {
          matched.push(ing.name);
        } else {
          missing.push(ing.name);
        }
      }

      if (matched.length > 0) {
        const matchPercentage = Math.round((matched.length / Math.max(1, recipe.ingredients.length)) * 100);
        results.push({
          recipe,
          matchedIngredients: matched,
          missingIngredients: missing,
          matchPercentage,
        });
      }
    }

    return results
      .sort((a, b) => b.matchedIngredients.length - a.matchedIngredients.length || b.matchPercentage - a.matchPercentage)
      .slice(0, 24);
  }

  public getById(id: string): Recipe | undefined {
    return this.byId.get(id);
  }

  public getCountriesSummary(): CountrySummary[] {
    const map = new Map<string, { country: string; code: string; region: string; count: number; topDish: string; topScore: number }>();
    for (const r of this.recipes) {
      const existing = map.get(r.country);
      if (!existing) {
        map.set(r.country, {
          country: r.country,
          code: r.countryCode,
          region: r.region,
          count: 1,
          topDish: r.title,
          topScore: r.popularityScore,
        });
      } else {
        existing.count += 1;
        if (r.popularityScore > existing.topScore) {
          existing.topScore = r.popularityScore;
          existing.topDish = r.title;
        }
      }
    }
    return [...map.values()]
      .map((v) => ({
        country: v.country,
        countryCode: v.code,
        region: v.region,
        count: v.count,
        topDish: v.topDish,
      }))
      .sort((a, b) => b.count - a.count);
  }

  public addReview(
    recipeId: string,
    payload: { author: string; rating: number; comment: string; cookedPhoto?: string }
  ): Recipe | undefined {
    const recipe = this.byId.get(recipeId);
    if (!recipe) return undefined;

    const review: RecipeReview = {
      id: `rev-${Date.now()}`,
      author: payload.author.trim().slice(0, 50) || 'Home Cook',
      rating: Math.min(5, Math.max(1, Math.round(payload.rating))),
      comment: payload.comment.trim().slice(0, 600),
      cookedPhoto: payload.cookedPhoto,
      createdAt: new Date().toISOString(),
    };

    recipe.reviews = [review, ...(recipe.reviews || [])];
    const totalPoints = recipe.rating * recipe.ratingCount + review.rating;
    recipe.ratingCount += 1;
    recipe.rating = Number((totalPoints / recipe.ratingCount).toFixed(1));
    this.persist();
    return recipe;
  }

  public setRecipeImage(recipeId: string, imageUrl: string, stepNumber?: number): Recipe | undefined {
    const recipe = this.byId.get(recipeId);
    if (!recipe) return undefined;
    if (stepNumber !== undefined) {
      const step = recipe.steps.find((s) => s.stepNumber === stepNumber);
      if (step) step.image = imageUrl;
    } else {
      recipe.heroImage = imageUrl;
    }
    this.persist();
    return recipe;
  }

  public async importFromTheMealDB(query: string): Promise<{ imported: Recipe[]; total: number }> {
    const cleanQuery = query.trim();
    const url = cleanQuery
      ? `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(cleanQuery)}`
      : `https://www.themealdb.com/api/json/v1/1/search.php?f=b`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`TheMealDB responded with ${res.status}`);
    }
    const data = (await res.json()) as { meals?: Array<Record<string, string | null>> | null };
    const meals = data.meals || [];
    const newlyImported: Recipe[] = [];

    for (const meal of meals.slice(0, 12)) {
      const id = `tmdb-${meal.idMeal}`;
      if (this.byId.has(id)) continue;

      const area = meal.strArea || 'International';
      const geo = AREA_TO_COUNTRY[area] || { country: area, code: 'GL', region: 'Europe' as const };
      const rawIngredients: IngredientItem[] = [];
      for (let i = 1; i <= 20; i++) {
        const name = (meal[`strIngredient${i}`] || '').trim();
        const measure = (meal[`strMeasure${i}`] || '').trim();
        if (!name) continue;
        const parsedNum = parseFloat(measure) || 1;
        rawIngredients.push({
          name,
          metricAmount: Math.round(parsedNum * 10) / 10,
          metricUnit: measure.replace(/[0-9./\s]+/, '').trim() || 'portion',
          imperialAmount: Math.round(parsedNum * 10) / 10,
          imperialUnit: measure.replace(/[0-9./\s]+/, '').trim() || 'portion',
          category: 'Pantry & Spices',
          note: measure || undefined,
        });
      }

      const rawSteps = (meal.strInstructions || '')
        .split(/\r?\n+/)
        .map((line) => line.trim())
        .filter((line) => line.length > 15)
        .slice(0, 8);

      const steps: RecipeStep[] = (rawSteps.length ? rawSteps : ['Prepare ingredients and cook according to traditional technique.']).map(
        (instruction, idx) => ({
          stepNumber: idx + 1,
          title: `Step ${idx + 1}`,
          instruction,
          durationSeconds: idx === 0 ? 240 : 420,
        })
      );

      const categoryMap: Record<string, MealType> = {
        Breakfast: 'Breakfast',
        Dessert: 'Dessert',
        Starter: 'Snack',
        Side: 'Snack',
        Vegan: 'Dinner',
        Vegetarian: 'Dinner',
      };
      const diets: DietType[] = [];
      if (meal.strCategory === 'Vegan') diets.push('Vegan', 'Vegetarian', 'Dairy-Free');
      if (meal.strCategory === 'Vegetarian') diets.push('Vegetarian');

      let cachedHero = meal.strMealThumb || undefined;
      if (meal.strMealThumb) {
        try {
          const cacheDir = path.resolve(DATA_DIR, 'image-cache');
          fs.mkdirSync(cacheDir, { recursive: true });
          const fname = `meal-${meal.idMeal}.jpg`;
          const dest = path.join(cacheDir, fname);
          if (!fs.existsSync(dest)) {
            const imgRes = await fetch(meal.strMealThumb);
            if (imgRes.ok) {
              const buf = Buffer.from(await imgRes.arrayBuffer());
              if (buf.length > 2000) fs.writeFileSync(dest, buf);
            }
          }
          if (fs.existsSync(dest)) {
            cachedHero = `/api/images/cache/${fname}`;
          }
        } catch {
          // fallback to API URL
        }
      }

      const stepsWithImages = steps.map((st, sIdx) => ({
        ...st,
        image:
          sIdx === steps.length - 1
            ? cachedHero
            : `/api/images/cache/prep-step-${(sIdx % 12) + 1}.png`,
      }));

      const recipe: Recipe = {
        id,
        slug: `${(meal.strMeal || 'dish').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${meal.idMeal}`,
        title: meal.strMeal || 'Imported Global Dish',
        subtitle: `${area} ${meal.strCategory || 'Specialty'} imported from TheMealDB`,
        country: geo.country,
        countryCode: geo.code,
        region: geo.region,
        cuisine: area,
        mealType: categoryMap[meal.strCategory || ''] || 'Dinner',
        diets,
        prepTime: 20,
        cookTime: 30,
        totalTime: 50,
        servings: 4,
        difficulty: 'Medium',
        nutrition: { calories: 540, protein: 28, carbs: 52, fat: 22, fiber: 5 },
        popularityScore: 680 + newlyImported.length,
        trendingScore: 780,
        rating: 4.7,
        ratingCount: 120,
        createdAt: new Date().toISOString(),
        heroImage: cachedHero,
        description: `${meal.strMeal} is a traditional ${area} dish sourced live from TheMealDB culinary archive.`,
        chefTips: ['Adjust seasoning to taste before serving.'],
        substitutions: [],
        ingredients: rawIngredients,
        steps: stepsWithImages,
        reviews: [],
        source: 'themealdb',
        palette: ['#C84B31', '#E3B261'],
      };

      this.recipes.unshift(recipe);
      newlyImported.push(recipe);
    }

    if (newlyImported.length > 0) {
      this.rebuildIndexes();
      this.persist();
    }

    return { imported: newlyImported, total: this.recipes.length };
  }

  public async importFromSpoonacular(query: string): Promise<{ imported: Recipe[]; configured: boolean }> {
    const apiKey = process.env.SPOONACULAR_API_KEY;
    if (!apiKey) {
      return { imported: [], configured: false };
    }
    const url = `https://api.spoonacular.com/recipes/complexSearch?query=${encodeURIComponent(query)}&addRecipeInformation=true&fillIngredients=true&number=6&apiKey=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Spoonacular responded with ${res.status}`);
    }
    const data = (await res.json()) as { results?: Array<Record<string, unknown>> };
    const imported: Recipe[] = [];
    for (const item of data.results || []) {
      const id = `sp-${item.id}`;
      if (this.byId.has(id)) continue;
      const cuisines = (item.cuisines as string[]) || [];
      const cuisine = cuisines[0] || 'International';
      const title = String(item.title || 'Spoonacular Dish');
      const recipe: Recipe = {
        id,
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.id}`,
        title,
        subtitle: `${cuisine} specialty imported from Spoonacular`,
        country: cuisine === 'Italian' ? 'Italy' : cuisine === 'Mexican' ? 'Mexico' : 'International',
        countryCode: 'GL',
        region: 'Europe',
        cuisine,
        mealType: 'Dinner',
        diets: [],
        prepTime: 15,
        cookTime: Number(item.readyInMinutes || 30),
        totalTime: Number(item.readyInMinutes || 45),
        servings: Number(item.servings || 4),
        difficulty: 'Medium',
        nutrition: { calories: 520, protein: 24, carbs: 50, fat: 22, fiber: 4 },
        popularityScore: 700,
        trendingScore: 760,
        rating: 4.7,
        ratingCount: 95,
        createdAt: new Date().toISOString(),
        heroImage: typeof item.image === 'string' ? item.image : undefined,
        description: String(item.summary || '').replace(/<[^>]+>/g, '').slice(0, 260),
        chefTips: ['Taste and balance salt and acidity before plating.'],
        substitutions: [],
        ingredients: ((item.extendedIngredients as Array<Record<string, unknown>>) || []).map((ing) => ({
          name: String(ing.name || 'Ingredient'),
          metricAmount: Number(ing.amount || 100),
          metricUnit: String(ing.unit || 'g'),
          imperialAmount: Number(ing.amount || 3.5),
          imperialUnit: String(ing.unit || 'oz'),
          category: 'Pantry & Spices',
        })),
        steps: [
          { stepNumber: 1, title: 'Prepare Ingredients', instruction: 'Measure and prep all ingredients before cooking.', durationSeconds: 240 },
          { stepNumber: 2, title: 'Cook & Plate', instruction: 'Follow standard culinary sequence and serve hot.', durationSeconds: 600 },
        ],
        reviews: [],
        source: 'spoonacular',
        palette: ['#3B6B5C', '#D8A35D'],
      };
      this.recipes.unshift(recipe);
      imported.push(recipe);
    }
    if (imported.length > 0) {
      this.rebuildIndexes();
      this.persist();
    }
    return { imported, configured: true };
  }

  public async importFromEdamam(query: string): Promise<{ imported: Recipe[]; configured: boolean }> {
    const appId = process.env.EDAMAM_APP_ID;
    const appKey = process.env.EDAMAM_APP_KEY;
    if (!appId || !appKey) {
      return { imported: [], configured: false };
    }
    const url = `https://api.edamam.com/api/recipes/v2?type=public&q=${encodeURIComponent(query)}&app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Edamam responded with ${res.status}`);
    }
    const data = (await res.json()) as { hits?: Array<{ recipe: Record<string, unknown> }> };
    const imported: Recipe[] = [];
    for (const hit of (data.hits || []).slice(0, 6)) {
      const r = hit.recipe;
      const uri = String(r.uri || Date.now());
      const shortHash = uri.split('#recipe_')[1] || String(Date.now());
      const id = `ed-${shortHash}`;
      if (this.byId.has(id)) continue;
      const title = String(r.label || 'Edamam Dish');
      const cuisine = ((r.cuisineType as string[]) || ['International'])[0];
      const recipe: Recipe = {
        id,
        slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${shortHash.slice(0, 6)}`,
        title,
        subtitle: `${cuisine} dish imported from Edamam`,
        country: 'International',
        countryCode: 'GL',
        region: 'Americas',
        cuisine,
        mealType: 'Dinner',
        diets: [],
        prepTime: 15,
        cookTime: Number(r.totalTime || 30),
        totalTime: Number(r.totalTime || 45),
        servings: Number(r.yield || 4),
        difficulty: 'Medium',
        nutrition: {
          calories: Math.round(Number(r.calories || 1600) / Math.max(1, Number(r.yield || 4))),
          protein: 25,
          carbs: 48,
          fat: 20,
          fiber: 5,
        },
        popularityScore: 690,
        trendingScore: 750,
        rating: 4.6,
        ratingCount: 80,
        createdAt: new Date().toISOString(),
        heroImage: typeof r.image === 'string' ? r.image : undefined,
        description: `${title} imported via Edamam Recipe Search API.`,
        chefTips: [],
        substitutions: [],
        ingredients: ((r.ingredientLines as string[]) || []).map((line) => ({
          name: line,
          metricAmount: 1,
          metricUnit: 'portion',
          imperialAmount: 1,
          imperialUnit: 'portion',
          category: 'Pantry & Spices',
        })),
        steps: [
          { stepNumber: 1, title: 'Prepare & Cook', instruction: 'Prepare ingredients and cook until tender and aromatic.', durationSeconds: 600 },
        ],
        reviews: [],
        source: 'edamam',
        palette: ['#9A4B1E', '#E3A83B'],
      };
      this.recipes.unshift(recipe);
      imported.push(recipe);
    }
    if (imported.length > 0) {
      this.rebuildIndexes();
      this.persist();
    }
    return { imported, configured: true };
  }
}

export const recipeStore = new RecipeStore();
