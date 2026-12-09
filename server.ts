import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { recipeStore } from './src/server/recipeStore.ts';
import {
  generateAndCacheFoodPhoto,
  getCachedImagePath,
  translateRecipeContent,
} from './src/server/geminiMedia.ts';
import type { SortOption, SupportedLanguage } from './src/types/recipe.ts';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, stats: recipeStore.getStats() });
  });

  // Paginated, sortable, filterable recipe feed + full-text search
  app.get('/api/recipes', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const sort = typeof req.query.sort === 'string' ? (req.query.sort as SortOption) : 'famous';
    const country = typeof req.query.country === 'string' ? req.query.country : undefined;
    const region = typeof req.query.region === 'string' ? req.query.region : undefined;
    const cuisine = typeof req.query.cuisine === 'string' ? req.query.cuisine : undefined;
    const mealType = typeof req.query.mealType === 'string' ? req.query.mealType : undefined;
    const diet = typeof req.query.diet === 'string' ? req.query.diet : undefined;
    const maxTime = typeof req.query.maxTime === 'string' ? Number(req.query.maxTime) : undefined;
    const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 18;

    const result = recipeStore.queryRecipes({
      q,
      sort,
      country,
      region,
      cuisine,
      mealType,
      diet,
      maxTime,
      page,
      limit,
    });
    res.json(result);
  });

  // Ingredient / Pantry matcher ("what can I cook with chicken, rice, and tomato?")
  app.get('/api/recipes/pantry-match', (req, res) => {
    const raw = typeof req.query.ingredients === 'string' ? req.query.ingredients : '';
    const ingredients = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const matches = recipeStore.matchPantryIngredients(ingredients);
    res.json({ matches });
  });

  // Country summary for interactive world map
  app.get('/api/countries', (_req, res) => {
    res.json({ countries: recipeStore.getCountriesSummary(), stats: recipeStore.getStats() });
  });

  // Single recipe detail
  app.get('/api/recipes/:id', (req, res) => {
    const recipe = recipeStore.getById(req.params.id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json({ recipe });
  });

  // Add rating, review & optional "I cooked this" photo
  app.post('/api/recipes/:id/reviews', (req, res) => {
    const { author, rating, comment, cookedPhoto } = req.body || {};
    if (!rating || typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating between 1 and 5 is required.' });
    }
    if (!comment || typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({ error: 'Review comment is required.' });
    }
    let validatedPhoto: string | undefined;
    if (typeof cookedPhoto === 'string' && cookedPhoto.length > 0) {
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cookedPhoto) || cookedPhoto.length > 3_000_000) {
        return res.status(400).json({ error: 'Invalid or oversized image format.' });
      }
      validatedPhoto = cookedPhoto;
    }

    const updated = recipeStore.addReview(req.params.id, {
      author: typeof author === 'string' ? author : 'Home Cook',
      rating,
      comment,
      cookedPhoto: validatedPhoto,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json({ recipe: updated });
  });

  // Live API import pipelines
  app.post('/api/import/themealdb', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query : '';
      const result = await recipeStore.importFromTheMealDB(query);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'TheMealDB import failed';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/import/spoonacular', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query : 'pasta';
      const result = await recipeStore.importFromSpoonacular(query);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Spoonacular import failed';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/import/edamam', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query : 'curry';
      const result = await recipeStore.importFromEdamam(query);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Edamam import failed';
      res.status(502).json({ error: msg });
    }
  });

  // Gemini Auto-Photo generation & disk cache
  app.post('/api/images/generate', async (req, res) => {
    try {
      const { recipeId, stepNumber } = req.body || {};
      if (typeof recipeId !== 'string') {
        return res.status(400).json({ error: 'recipeId is required' });
      }
      const recipe = recipeStore.getById(recipeId);
      if (!recipe) {
        return res.status(404).json({ error: 'Recipe not found' });
      }
      const step =
        typeof stepNumber === 'number'
          ? recipe.steps.find((s) => s.stepNumber === stepNumber)
          : undefined;

      const result = await generateAndCacheFoodPhoto({
        recipeId: recipe.id,
        dishTitle: recipe.title,
        cuisine: recipe.cuisine,
        stepNumber: step?.stepNumber,
        stepInstruction: step?.instruction,
      });

      const updated = recipeStore.setRecipeImage(recipe.id, result.imageUrl, step?.stepNumber);
      res.json({ imageUrl: result.imageUrl, cached: result.cached, recipe: updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Image generation failed';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/images/cache/:filename', (req, res) => {
    const filePath = getCachedImagePath(req.params.filename);
    if (!filePath) {
      return res.status(404).send('Not found');
    }
    res.sendFile(filePath);
  });

  // On-demand Gemini translation for full recipe steps
  app.post('/api/recipes/:id/translate', async (req, res) => {
    try {
      const recipe = recipeStore.getById(req.params.id);
      if (!recipe) return res.status(404).json({ error: 'Recipe not found' });
      const lang = (req.body?.language as SupportedLanguage) || 'en';
      const translated = await translateRecipeContent(recipe, lang);
      res.json({ translation: translated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Translation failed';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WorldPlate server running on http://localhost:${PORT}`);
  });
}

startServer();
