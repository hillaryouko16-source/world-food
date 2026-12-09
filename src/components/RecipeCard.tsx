import { Heart, HardDriveDownload, Star } from 'lucide-react';
import type { Recipe } from '../types/recipe.ts';
import { DishVisual } from './DishVisual.tsx';

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  isOfflineSaved: boolean;
  onSelect: (recipe: Recipe) => void;
  onToggleFavorite: (recipe: Recipe) => void;
}

export function RecipeCard({
  recipe,
  isFavorite,
  isOfflineSaved,
  onSelect,
  onToggleFavorite,
}: RecipeCardProps) {
  return (
    <article
      onClick={() => onSelect(recipe)}
      className="group cursor-pointer rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative">
        <DishVisual
          src={recipe.heroImage}
          alt={recipe.title}
          title={recipe.title}
          subtitle={recipe.cuisine}
          palette={recipe.palette}
          aspectClass="aspect-[4/3]"
        />
        <button
          type="button"
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(recipe);
          }}
          className="absolute top-2.5 right-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white/85 dark:bg-[#12100E]/80 backdrop-blur-sm text-[#1A1715] dark:text-[#F7F4F0] hover:scale-105 transition-transform"
        >
          <Heart
            className={`w-4 h-4 ${
              isFavorite ? 'fill-[#C84B31] text-[#C84B31]' : ''
            }`}
          />
        </button>
      </div>

      <div className="p-4">
        {/* Zero-pill clean unboxed metadata line */}
        <div className="flex items-center gap-1.5 text-xs text-[#6E655E] dark:text-[#A89F96] truncate">
          <span className="font-medium text-[#C84B31] dark:text-[#E05D42]">{recipe.country}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{recipe.totalTime}m</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5 font-mono-num">
            <Star className="w-3 h-3 fill-[#D99B26] text-[#D99B26]" />
            {recipe.rating.toFixed(1)}
          </span>
          {isOfflineSaved && (
            <>
              <span aria-hidden="true">·</span>
              <HardDriveDownload className="w-3 h-3 text-[#4A7C59]" aria-label="Available offline" />
            </>
          )}
        </div>

        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#1A1715] dark:text-[#F7F4F0] line-clamp-1">
          {recipe.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#6E655E] dark:text-[#A89F96] line-clamp-2">
          {recipe.subtitle}
        </p>

        <div className="mt-3 pt-2.5 border-t border-[#F0EAE1] dark:border-[#2A2420] flex items-center justify-between text-xs text-[#6E655E] dark:text-[#A89F96]">
          <span>{recipe.difficulty}</span>
          <span className="font-mono-num">{recipe.nutrition.calories} kcal</span>
        </div>
      </div>
    </article>
  );
}
