import type { CountrySummary } from '../types/recipe.ts';

interface WorldMapExplorerProps {
  countries: CountrySummary[];
  selectedCountry: string;
  onSelectCountry: (country: string) => void;
  allLabel: string;
}

const PIN_COORDINATES: Record<string, { x: number; y: number }> = {
  'United States': { x: 185, y: 122 },
  Canada: { x: 195, y: 86 },
  Mexico: { x: 175, y: 162 },
  Cuba: { x: 220, y: 166 },
  Jamaica: { x: 224, y: 176 },
  'Puerto Rico': { x: 242, y: 174 },
  Colombia: { x: 238, y: 206 },
  Peru: { x: 232, y: 244 },
  Brazil: { x: 292, y: 238 },
  Argentina: { x: 256, y: 300 },
  'United Kingdom': { x: 422, y: 92 },
  Portugal: { x: 406, y: 124 },
  Spain: { x: 418, y: 126 },
  France: { x: 438, y: 108 },
  Belgium: { x: 446, y: 96 },
  Germany: { x: 462, y: 98 },
  Switzerland: { x: 454, y: 112 },
  Italy: { x: 466, y: 124 },
  Austria: { x: 474, y: 108 },
  Poland: { x: 486, y: 96 },
  Sweden: { x: 478, y: 66 },
  Hungary: { x: 484, y: 112 },
  Ukraine: { x: 514, y: 100 },
  Greece: { x: 494, y: 134 },
  Turkey: { x: 522, y: 132 },
  Georgia: { x: 546, y: 122 },
  Lebanon: { x: 530, y: 148 },
  Egypt: { x: 514, y: 162 },
  Tunisia: { x: 460, y: 146 },
  Morocco: { x: 416, y: 148 },
  Nigeria: { x: 452, y: 196 },
  Ethiopia: { x: 536, y: 196 },
  Kenya: { x: 536, y: 224 },
  'South Africa': { x: 494, y: 292 },
  Pakistan: { x: 616, y: 152 },
  India: { x: 642, y: 172 },
  Thailand: { x: 696, y: 186 },
  Vietnam: { x: 714, y: 182 },
  Malaysia: { x: 704, y: 212 },
  Singapore: { x: 708, y: 222 },
  Indonesia: { x: 734, y: 236 },
  Philippines: { x: 754, y: 186 },
  China: { x: 706, y: 132 },
  Taiwan: { x: 750, y: 156 },
  'South Korea': { x: 762, y: 128 },
  Japan: { x: 792, y: 128 },
  Australia: { x: 774, y: 292 },
};

export function WorldMapExplorer({
  countries,
  selectedCountry,
  onSelectCountry,
  allLabel,
}: WorldMapExplorerProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#1C1917] border border-[#E6DFD5] dark:border-[#2B2521] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#1A1715] dark:text-[#F7F4F0]">
            Interactive Culinary World Map
          </h3>
          <p className="text-xs text-[#6E655E] dark:text-[#A89F96]">
            Tap any country pin to filter dishes by origin
          </p>
        </div>
        {selectedCountry && (
          <button
            type="button"
            onClick={() => onSelectCountry('')}
            className="px-3 py-1.5 rounded-lg bg-[#F3EFEA] dark:bg-[#26221F] text-xs font-medium text-[#1A1715] dark:text-[#F7F4F0] hover:bg-[#E7E0D7] dark:hover:bg-[#322C27] min-h-[36px]"
          >
            {allLabel}
          </button>
        )}
      </div>

      <div className="relative w-full overflow-hidden rounded-xl bg-[#F6F2EC] dark:bg-[#151210] border border-[#ECE5DC] dark:border-[#27221E]">
        <svg viewBox="0 0 900 380" className="w-full h-auto block" role="img" aria-label="Interactive world culinary map">
          {/* Subtle latitude/longitude grid */}
          <g stroke="currentColor" className="text-[#E4DDD2] dark:text-[#28221E]" strokeWidth="0.8">
            <line x1="0" y1="95" x2="900" y2="95" />
            <line x1="0" y1="190" x2="900" y2="190" />
            <line x1="0" y1="285" x2="900" y2="285" />
            <line x1="225" y1="0" x2="225" y2="380" />
            <line x1="450" y1="0" x2="450" y2="380" />
            <line x1="675" y1="0" x2="675" y2="380" />
          </g>

          {/* Simplified clean continent silhouettes */}
          <g className="fill-[#E5DDD1] dark:fill-[#2C2622] stroke-[#D4C9BA] dark:stroke-[#3D352F]" strokeWidth="1">
            {/* North America */}
            <path d="M92,52 L248,48 L272,88 L224,132 L212,166 L192,186 L156,162 L124,116 Z" />
            {/* South America */}
            <path d="M214,194 L276,204 L318,242 L286,304 L252,346 L232,292 L218,236 Z" />
            {/* Europe */}
            <path d="M396,72 L528,62 L542,116 L496,138 L442,134 L402,126 Z" />
            {/* Africa */}
            <path d="M402,146 L504,142 L554,186 L536,262 L494,316 L456,282 L442,216 L396,184 Z" />
            {/* Asia */}
            <path d="M532,64 L768,68 L804,124 L768,174 L708,216 L642,204 L596,174 L538,144 Z" />
            {/* Southeast Asia / Indonesia */}
            <path d="M686,216 L762,226 L758,246 L686,238 Z" />
            {/* Australia / Oceania */}
            <path d="M726,264 L824,262 L836,314 L778,332 L724,306 Z" />
          </g>

          {/* Interactive Country Pins */}
          {countries.map((c) => {
            const coords = PIN_COORDINATES[c.country];
            if (!coords) return null;
            const active = selectedCountry.toLowerCase() === c.country.toLowerCase();
            return (
              <g
                key={c.country}
                transform={`translate(${coords.x}, ${coords.y})`}
                onClick={() => onSelectCountry(active ? '' : c.country)}
                className="cursor-pointer"
              >
                <circle r={14} fill="transparent" />
                {active && (
                  <circle r={11} className="fill-[#C84B31]/25 dark:fill-[#E05D42]/30" />
                )}
                <circle
                  r={active ? 6.5 : 4.5}
                  className={
                    active
                      ? 'fill-[#C84B31] dark:fill-[#E05D42] stroke-white dark:stroke-[#12100E]'
                      : 'fill-[#6E655E] dark:fill-[#A89F96] hover:fill-[#C84B31] stroke-white dark:stroke-[#12100E]'
                  }
                  strokeWidth={1.5}
                />
                {active && (
                  <g transform="translate(0, -14)">
                    <rect
                      x={-48}
                      y={-18}
                      width={96}
                      height={18}
                      rx={4}
                      className="fill-[#1A1715] dark:fill-[#F7F4F0]"
                    />
                    <text
                      textAnchor="middle"
                      y={-6}
                      className="fill-[#FAF8F5] dark:fill-[#12100E] text-[9px] font-semibold"
                    >
                      {c.country} ({c.count})
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Scrollable Country Quick Buttons */}
      <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {countries.slice(0, 18).map((c) => {
          const active = selectedCountry.toLowerCase() === c.country.toLowerCase();
          return (
            <button
              key={c.country}
              type="button"
              onClick={() => onSelectCountry(active ? '' : c.country)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                active
                  ? 'bg-[#C84B31] text-white'
                  : 'bg-[#F3EFEA] dark:bg-[#26221F] text-[#1A1715] dark:text-[#F7F4F0] hover:bg-[#E7E0D7] dark:hover:bg-[#322C27]'
              }`}
            >
              {c.country} <span className="opacity-70 font-mono-num">({c.count})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
