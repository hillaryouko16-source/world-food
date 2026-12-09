import { useEffect, useState, type FormEvent } from 'react';
import { CloudDownload, Globe, Megaphone, Moon, ShieldCheck, Sun } from 'lucide-react';
import { LANGUAGE_OPTIONS, type UIStrings } from '../i18n/translations.ts';
import type { Recipe, SupportedLanguage, UnitSystem } from '../types/recipe.ts';
import {
  sanitizeAdKey,
  sanitizeAdOrigin,
  sanitizeAdScriptUrl,
  type AdsterraConfig,
} from '../hooks/useAdsterraConfig.ts';
import { PWAInstallButton } from './PWAControls.tsx';

interface ProfileViewProps {
  strings: UIStrings;
  darkMode: boolean;
  unitSystem: UnitSystem;
  language: SupportedLanguage;
  isPremium: boolean;
  stats: {
    totalCatalogRecipes: number;
    seededCount: number;
    importedCount: number;
    countriesCount: number;
  };
  adsterraConfig: AdsterraConfig;
  onSetDarkMode: (v: boolean) => void;
  onSetUnitSystem: (v: UnitSystem) => void;
  onSetLanguage: (v: SupportedLanguage) => void;
  onSetIsPremium: (v: boolean) => void;
  onUpdateAdsterra: (next: Partial<AdsterraConfig>) => void;
  onResetAdsterra: () => void;
  onImportedRecipes: (recipes: Recipe[]) => void;
}

export function ProfileView({
  strings,
  darkMode,
  unitSystem,
  language,
  isPremium,
  stats,
  adsterraConfig,
  onSetDarkMode,
  onSetUnitSystem,
  onSetLanguage,
  onSetIsPremium,
  onUpdateAdsterra,
  onResetAdsterra,
  onImportedRecipes,
}: ProfileViewProps) {
  const [importQuery, setImportQuery] = useState('Moroccan');
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [adDraft, setAdDraft] = useState<AdsterraConfig>(adsterraConfig);
  const [adSaveStatus, setAdSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    setAdDraft(adsterraConfig);
  }, [adsterraConfig]);

  const handleSaveAdsterra = (e: FormEvent) => {
    e.preventDefault();
    const invalidFields: string[] = [];
    if (adDraft.leaderboardKey.trim() && !sanitizeAdKey(adDraft.leaderboardKey)) {
      invalidFields.push('728×90 Leaderboard Key');
    }
    if (adDraft.mobileBannerKey.trim() && !sanitizeAdKey(adDraft.mobileBannerKey)) {
      invalidFields.push('320×50 Mobile Key');
    }
    if (adDraft.rectangleKey.trim() && !sanitizeAdKey(adDraft.rectangleKey)) {
      invalidFields.push('300×250 Rectangle Key');
    }
    if (adDraft.nativeKey.trim() && !sanitizeAdKey(adDraft.nativeKey)) {
      invalidFields.push('Native Container Key');
    }
    if (adDraft.nativeScriptUrl.trim() && !sanitizeAdScriptUrl(adDraft.nativeScriptUrl)) {
      invalidFields.push('Native Script URL (must be HTTPS .js)');
    }
    if (adDraft.socialBarScriptUrl.trim() && !sanitizeAdScriptUrl(adDraft.socialBarScriptUrl)) {
      invalidFields.push('Social Bar Script URL (must be HTTPS .js)');
    }
    if (adDraft.scriptHost.trim() && !adDraft.scriptHost.trim().startsWith('https://') && !adDraft.scriptHost.trim().startsWith('//')) {
      invalidFields.push('Script Host (must start with https://)');
    }

    if (invalidFields.length > 0) {
      setAdSaveStatus(`Check formatting for: ${invalidFields.join(', ')}.`);
      return;
    }

    onUpdateAdsterra({
      scriptHost: sanitizeAdOrigin(adDraft.scriptHost),
      leaderboardKey: adDraft.leaderboardKey.trim(),
      mobileBannerKey: adDraft.mobileBannerKey.trim(),
      rectangleKey: adDraft.rectangleKey.trim(),
      nativeKey: adDraft.nativeKey.trim(),
      nativeScriptUrl: adDraft.nativeScriptUrl.trim(),
      socialBarScriptUrl: adDraft.socialBarScriptUrl.trim(),
    });
    setAdSaveStatus('Adsterra placements updated. Ads show whenever Free Tier is active.');
  };

  const runTheMealDBImport = async (e: FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await fetch('/api/import/themealdb', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: importQuery }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      const count = data.imported?.length || 0;
      if (count > 0) {
        onImportedRecipes(data.imported);
        setImportStatus(`Imported ${count} recipes with photos from TheMealDB. Catalog now has ${data.total} dishes.`);
      } else {
        setImportStatus('No new uncached dishes matched that term—try "Pasta", "Chicken", "Cake", or "Salmon".');
      }
    } catch (err: unknown) {
      setImportStatus(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const runSecondaryImport = async (provider: 'spoonacular' | 'edamam') => {
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await fetch(`/api/import/${provider}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: importQuery || 'curry' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `${provider} import failed`);
      if (!data.configured) {
        setImportStatus(
          `${provider === 'spoonacular' ? 'Spoonacular' : 'Edamam'} connector is ready—add API credentials in Settings > Secrets to import directly.`
        );
      } else {
        onImportedRecipes(data.imported || []);
        setImportStatus(`Imported ${(data.imported || []).length} recipes from ${provider}.`);
      }
    } catch (err: unknown) {
      setImportStatus(err instanceof Error ? err.message : 'Connector error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-12 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold">Kitchen Settings &amp; Sync</h1>
          <p className="text-xs text-[#6E655E] dark:text-[#A89F96] font-mono-num mt-1">
            {stats.totalCatalogRecipes} recipes · {stats.countriesCount} countries · {stats.importedCount} API-imported
          </p>
        </div>
        <PWAInstallButton />
      </div>

      {/* Monetization Tier Card */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#C84B31]" />
            <h2 className="font-display text-lg font-semibold">
              {isPremium ? strings.worldplatePlus : strings.freeTier}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#6E655E] dark:text-[#A89F96]">
            {isPremium
              ? 'Ad-free magazine layout, automatic offline cookbook sync, and full weekly meal planner active.'
              : 'Free tier includes light sponsored cards. Switch to WorldPlate Plus for ad-free cooking, offline sync, and meal planning.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSetIsPremium(!isPremium)}
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold min-h-[44px] whitespace-nowrap ${
            isPremium
              ? 'bg-[#F3EFEA] dark:bg-[#26221F] text-[#1A1715] dark:text-[#F7F4F0]'
              : 'bg-[#C84B31] text-white hover:bg-[#B03E26]'
          }`}
        >
          {isPremium ? 'Switch to Free Tier' : 'Enable WorldPlate Plus'}
        </button>
      </section>

      {/* Adsterra Ad Network Configuration */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Megaphone className="w-5 h-5 text-[#C84B31]" />
            <div>
              <h2 className="font-display text-lg font-semibold">Adsterra Placements</h2>
              <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                Paste your Adsterra zone keys or HTTPS invoke script URLs. Automatically hidden for WorldPlate Plus members.
              </p>
            </div>
          </div>
          {isPremium && (
            <span className="text-xs font-medium text-[#C84B31] dark:text-[#E05D42]">
              Paused (Plus Mode)
            </span>
          )}
        </div>

        <form onSubmit={handleSaveAdsterra} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Desktop Leaderboard Key (728×90)
              </span>
              <input
                type="text"
                value={adDraft.leaderboardKey}
                onChange={(e) => setAdDraft({ ...adDraft, leaderboardKey: e.target.value })}
                placeholder="e.g. 9a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Mobile Banner Key (320×50)
              </span>
              <input
                type="text"
                value={adDraft.mobileBannerKey}
                onChange={(e) => setAdDraft({ ...adDraft, mobileBannerKey: e.target.value })}
                placeholder="Optional separate 320×50 key"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Recipe Sidebar Key (300×250)
              </span>
              <input
                type="text"
                value={adDraft.rectangleKey}
                onChange={(e) => setAdDraft({ ...adDraft, rectangleKey: e.target.value })}
                placeholder="300×250 rectangle zone key"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Adsterra Invoke Host
              </span>
              <input
                type="url"
                value={adDraft.scriptHost}
                onChange={(e) => setAdDraft({ ...adDraft, scriptHost: e.target.value })}
                placeholder="https://www.highperformanceformat.com"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Native Banner Container Key
              </span>
              <input
                type="text"
                value={adDraft.nativeKey}
                onChange={(e) => setAdDraft({ ...adDraft, nativeKey: e.target.value })}
                placeholder="Key from id='container-<KEY>'"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
                Native Banner Script URL
              </span>
              <input
                type="url"
                value={adDraft.nativeScriptUrl}
                onChange={(e) => setAdDraft({ ...adDraft, nativeScriptUrl: e.target.value })}
                placeholder="https://pl.../invoke.js"
                className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#6E655E] dark:text-[#A89F96]">
              Social Bar Script URL (Optional Global Unit)
            </span>
            <input
              type="url"
              value={adDraft.socialBarScriptUrl}
              onChange={(e) => setAdDraft({ ...adDraft, socialBarScriptUrl: e.target.value })}
              placeholder="https://pl.../... .js"
              className="w-full px-3 py-2 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-xs font-mono-num min-h-[42px]"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#C84B31] text-white text-xs font-semibold hover:bg-[#B03E26] min-h-[40px]"
              >
                Save Adsterra Config
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAdsterra();
                  setAdSaveStatus('Reset to environment defaults.');
                }}
                className="px-3.5 py-2 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[40px]"
              >
                Reset
              </button>
            </div>
            {adSaveStatus && (
              <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">{adSaveStatus}</p>
            )}
          </div>
        </form>
      </section>

      {/* Preferences Grid */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] divide-y divide-[#F0EAE1] dark:divide-[#2A2420]">
        {/* Dark Mode */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold">{strings.darkMode}</h3>
            <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
              Warm paper daylight or low-glare kitchen dark mode
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSetDarkMode(!darkMode)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F3EFEA] dark:bg-[#26221F] text-xs font-semibold min-h-[42px]"
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#E5A93B]" /> : <Moon className="w-4 h-4" />}
            <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        {/* Measurement Units */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold">{strings.units}</h3>
            <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
              Default scaling units across recipes and shopping lists
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EFEA] dark:bg-[#26221F]">
            <button
              type="button"
              onClick={() => onSetUnitSystem('metric')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                unitSystem === 'metric'
                  ? 'bg-white dark:bg-[#1C1917] shadow-sm'
                  : 'text-[#6E655E] dark:text-[#A89F96]'
              }`}
            >
              Metric (g / ml)
            </button>
            <button
              type="button"
              onClick={() => onSetUnitSystem('imperial')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                unitSystem === 'imperial'
                  ? 'bg-white dark:bg-[#1C1917] shadow-sm'
                  : 'text-[#6E655E] dark:text-[#A89F96]'
              }`}
            >
              Imperial (oz / cups)
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Globe className="w-4 h-4 text-[#C84B31]" />
            <div>
              <h3 className="text-sm font-semibold">{strings.language}</h3>
              <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
                Interface localization &amp; on-demand recipe translation
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onSetLanguage(opt.code)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border min-h-[38px] ${
                  language === opt.code
                    ? 'bg-[#C84B31] border-[#C84B31] text-white'
                    : 'border-[#E6DFD5] dark:border-[#2B2521]'
                }`}
              >
                {opt.native}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Live API Recipe Import Pipeline */}
      <section className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <CloudDownload className="w-5 h-5 text-[#C84B31]" />
          <div>
            <h2 className="font-display text-lg font-semibold">{strings.importRecipes}</h2>
            <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
              Grow the global catalog live via TheMealDB, Spoonacular, and Edamam pipelines
            </p>
          </div>
        </div>

        <form onSubmit={runTheMealDBImport} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={importQuery}
            onChange={(e) => setImportQuery(e.target.value)}
            placeholder="Keyword (e.g. Pasta, Chicken, Curry, Cake)..."
            className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] dark:bg-[#141210] border border-[#E6DFD5] dark:border-[#2B2521] text-sm min-h-[44px]"
          />
          <button
            type="submit"
            disabled={importing}
            className="px-4 py-2.5 rounded-xl bg-[#C84B31] text-white text-xs font-semibold hover:bg-[#B03E26] disabled:opacity-50 min-h-[44px]"
          >
            {importing ? 'Importing...' : 'Import from TheMealDB'}
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => runSecondaryImport('spoonacular')}
            className="px-3.5 py-2.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[44px]"
          >
            Spoonacular
          </button>
          <button
            type="button"
            disabled={importing}
            onClick={() => runSecondaryImport('edamam')}
            className="px-3.5 py-2.5 rounded-xl border border-[#DED7CD] dark:border-[#332C27] text-xs font-medium min-h-[44px]"
          >
            Edamam
          </button>
        </form>

        {importStatus && (
          <p className="text-xs text-[#4A423D] dark:text-[#CFC7BD] bg-[#FAF8F5] dark:bg-[#141210] p-3 rounded-xl border border-[#ECE5DC] dark:border-[#2A2420]">
            {importStatus}
          </p>
        )}
      </section>
    </div>
  );
}
