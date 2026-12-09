import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import type { Recipe, SupportedLanguage } from '../types/recipe.ts';

const IMAGE_CACHE_DIR = path.resolve(process.cwd(), 'data', 'image-cache');

if (!fs.existsSync(IMAGE_CACHE_DIR)) {
  fs.mkdirSync(IMAGE_CACHE_DIR, { recursive: true });
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getCachedImagePath(filename: string): string | null {
  const safeName = path.basename(filename);
  if (!/^[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp)$/.test(safeName)) {
    return null;
  }
  const resolved = path.resolve(IMAGE_CACHE_DIR, safeName);
  if (!resolved.startsWith(IMAGE_CACHE_DIR + path.sep)) {
    return null;
  }
  return fs.existsSync(resolved) ? resolved : null;
}

export async function generateAndCacheFoodPhoto(params: {
  recipeId: string;
  dishTitle: string;
  cuisine: string;
  stepNumber?: number;
  stepInstruction?: string;
}): Promise<{ imageUrl: string; cached: boolean }> {
  const safeId = params.recipeId.replace(/[^a-zA-Z0-9_-]/g, '');
  const suffix = params.stepNumber !== undefined ? `step-${params.stepNumber}` : 'hero';
  const filename = `${safeId}-${suffix}.png`;
  const targetPath = path.resolve(IMAGE_CACHE_DIR, filename);

  if (fs.existsSync(targetPath)) {
    return { imageUrl: `/api/images/cache/${filename}`, cached: true };
  }

  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured in Secrets.');
  }

  const prompt =
    params.stepNumber !== undefined && params.stepInstruction
      ? `Photorealistic overhead or 45-degree editorial cooking process photo for "${params.dishTitle}" (${params.cuisine}): ${params.stepInstruction}. Natural kitchen window daylight, real ceramic bowls and cookware on wood or stone counter, shallow depth of field, no text or watermarks.`
      : `Photorealistic editorial food magazine photograph of "${params.dishTitle}" (${params.cuisine} cuisine) served on an authentic stoneware plate, natural morning window light, 45-degree angle, real textures and garnishes, no text or watermarks.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: {
        parts: [{ text: prompt }],
      },
      config: {
        imageConfig: {
          aspectRatio: '4:3',
        },
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const buffer = Buffer.from(part.inlineData.data, 'base64');
        fs.writeFileSync(targetPath, buffer);
        return { imageUrl: `/api/images/cache/${filename}`, cached: false };
      }
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
      throw new Error(
        'On-demand Gemini photo generation requires a billing-enabled Gemini API key in Settings > Secrets.'
      );
    }
    throw err;
  }

  throw new Error('No image returned from Gemini image model.');
}

export async function translateRecipeContent(
  recipe: Recipe,
  targetLanguage: SupportedLanguage
): Promise<{
  title: string;
  subtitle: string;
  description: string;
  steps: Array<{ stepNumber: number; title: string; instruction: string }>;
}> {
  if (targetLanguage === 'en') {
    return {
      title: recipe.title,
      subtitle: recipe.subtitle,
      description: recipe.description,
      steps: recipe.steps.map((s) => ({
        stepNumber: s.stepNumber,
        title: s.title,
        instruction: s.instruction,
      })),
    };
  }

  const ai = getAiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY is not configured for on-demand recipe translation.');
  }

  const langNames: Record<SupportedLanguage, string> = {
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    ja: 'Japanese',
    ar: 'Arabic',
  };

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Translate this culinary recipe into natural ${langNames[targetLanguage]}. Keep culinary accuracy intact.\n\n${JSON.stringify({
      title: recipe.title,
      subtitle: recipe.subtitle,
      description: recipe.description,
      steps: recipe.steps.map((s) => ({
        stepNumber: s.stepNumber,
        title: s.title,
        instruction: s.instruction,
      })),
    })}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          description: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stepNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                instruction: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const jsonStr = (response.text ?? '{}').trim();
  return JSON.parse(jsonStr);
}
