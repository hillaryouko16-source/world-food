import { UtensilsCrossed } from 'lucide-react';
import { PWAInstallButton } from './PWAControls.tsx';

interface WebsiteFooterProps {
  stats: {
    totalCatalogRecipes: number;
    countriesCount: number;
  };
  onNavigate: (path: string) => void;
}

export function WebsiteFooter({ stats, onNavigate }: WebsiteFooterProps) {
  return (
    <footer className="border-t border-[#E6DFD5] dark:border-[#2B2521] bg-[#F4EFE8] dark:bg-[#171412] mt-12 pb-24 md:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="font-display text-xl font-bold tracking-tight inline-flex items-center gap-2 text-[#1A1715] dark:text-[#F7F4F0]"
            >
              <UtensilsCrossed className="w-5 h-5 text-[#C84B31]" />
              <span>WorldPlate</span>
            </button>
            <p className="text-sm text-[#6E655E] dark:text-[#A89F96] max-w-sm leading-relaxed">
              An editorial global cookbook built for real home kitchens—featuring verified regional
              dishes, step-by-step photo tutorials, and ingredient scaling.
            </p>
            <div className="pt-1">
              <PWAInstallButton compact />
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold text-[#1A1715] dark:text-[#F7F4F0]">
              Explore Recipes
            </h3>
            <ul className="space-y-2 text-sm text-[#6E655E] dark:text-[#A89F96]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Most Famous Dishes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/explore')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Interactive World Map
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/search?mode=pantry')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Cook With Your Pantry
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/explore?maxTime=35')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Quick Under 35 Min
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#1A1715] dark:text-[#F7F4F0]">
              Kitchen Workspace
            </h3>
            <ul className="space-y-2 text-sm text-[#6E655E] dark:text-[#A89F96]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/saved')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Saved Cookbook &amp; Collections
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/saved')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Shopping List &amp; Meal Planner
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/profile')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Language, Units &amp; Dark Mode
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/profile')}
                  className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
                >
                  Import Recipes from Global APIs
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E6DFD5] dark:border-[#2B2521] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6E655E] dark:text-[#A89F96]">
          <span>© {new Date().getFullYear()} WorldPlate</span>
          <span className="font-mono-num">
            {stats.totalCatalogRecipes} dishes · {stats.countriesCount} countries
          </span>
        </div>
      </div>
    </footer>
  );
}
