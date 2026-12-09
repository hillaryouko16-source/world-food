import { useEffect, useMemo, useRef } from 'react';
import {
  sanitizeAdKey,
  sanitizeAdOrigin,
  sanitizeAdScriptUrl,
  type AdsterraConfig,
} from '../hooks/useAdsterraConfig.ts';

type AdVariant = 'leaderboard' | 'rectangle' | 'native';

interface AdsterraBannerProps {
  variant: AdVariant;
  config: AdsterraConfig;
  isPremium: boolean;
  onConfigure?: () => void;
  onUpgradePlus?: () => void;
  className?: string;
}

function buildAtOptionsIframeDoc(key: string, width: number, height: number, host: string): string {
  const safeKey = sanitizeAdKey(key);
  const safeHost = sanitizeAdOrigin(host);
  const safeW = Math.max(50, Math.min(1200, Math.floor(width)));
  const safeH = Math.max(50, Math.min(600, Math.floor(height)));
  if (!safeKey) return '';

  const scriptSrc = `${safeHost}/${safeKey}/invoke.js`;
  return [
    '<!doctype html>',
    '<html><head><meta charset="utf-8">',
    '<style>html,body{margin:0;padding:0;overflow:hidden;background:transparent;display:flex;align-items:center;justify-content:center;}</style>',
    '</head><body>',
    `<script type="text/javascript">atOptions={'key':'${safeKey}','format':'iframe','height':${safeH},'width':${safeW},'params':{}};</script>`,
    `<script type="text/javascript" src="${scriptSrc}"></script>`,
    '</body></html>',
  ].join('');
}

function IsolatedBannerFrame({
  zoneKey,
  width,
  height,
  scriptHost,
  title,
}: {
  zoneKey: string;
  width: number;
  height: number;
  scriptHost: string;
  title: string;
}) {
  const srcDoc = useMemo(
    () => buildAtOptionsIframeDoc(zoneKey, width, height, scriptHost),
    [zoneKey, width, height, scriptHost]
  );

  if (!srcDoc) return null;

  return (
    <iframe
      title={title}
      srcDoc={srcDoc}
      width={width}
      height={height}
      loading="lazy"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
      className="border-0 overflow-hidden max-w-full"
    />
  );
}

export function AdsterraBanner({
  variant,
  config,
  isPremium,
  onConfigure,
  onUpgradePlus,
  className = '',
}: AdsterraBannerProps) {
  const nativeHostRef = useRef<HTMLDivElement | null>(null);
  const safeNativeKey = sanitizeAdKey(config.nativeKey);
  const safeNativeScript = sanitizeAdScriptUrl(config.nativeScriptUrl);

  useEffect(() => {
    if (isPremium || variant !== 'native' || !safeNativeKey || !safeNativeScript) return;
    const container = nativeHostRef.current;
    if (!container) return;

    container.replaceChildren();
    const mountDiv = document.createElement('div');
    mountDiv.id = `container-${safeNativeKey}`;
    container.appendChild(mountDiv);

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.src = safeNativeScript;
    container.appendChild(script);

    return () => {
      container.replaceChildren();
    };
  }, [isPremium, variant, safeNativeKey, safeNativeScript]);

  if (isPremium) return null;

  if (variant === 'leaderboard') {
    const desktopKey = sanitizeAdKey(config.leaderboardKey);
    const mobileKey = sanitizeAdKey(config.mobileBannerKey) || desktopKey;
    const hasConfigured = Boolean(desktopKey || mobileKey);

    return (
      <aside
        aria-label="Sponsored advertisement"
        className={`rounded-2xl bg-[#F4EFE8] dark:bg-[#191614] border border-[#E6DFD5] dark:border-[#2B2521] px-4 py-3 flex flex-col items-center justify-center gap-2 ${className}`}
      >
        <div className="w-full flex items-center justify-between text-[11px] text-[#6E655E] dark:text-[#A89F96]">
          <span>Advertisement</span>
          <div className="flex items-center gap-3">
            {onConfigure && (
              <button
                type="button"
                onClick={onConfigure}
                className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
              >
                {hasConfigured ? 'Adsterra Settings' : 'Connect Adsterra Key'}
              </button>
            )}
            {onUpgradePlus && (
              <button
                type="button"
                onClick={onUpgradePlus}
                className="font-semibold text-[#C84B31] dark:text-[#E05D42] hover:underline"
              >
                Go Ad-Free
              </button>
            )}
          </div>
        </div>

        {hasConfigured ? (
          <>
            {desktopKey && (
              <div className="hidden md:flex justify-center w-full overflow-hidden">
                <IsolatedBannerFrame
                  zoneKey={desktopKey}
                  width={728}
                  height={90}
                  scriptHost={config.scriptHost}
                  title="Adsterra Leaderboard 728x90"
                />
              </div>
            )}
            {mobileKey && (
              <div className="flex md:hidden justify-center w-full overflow-hidden">
                <IsolatedBannerFrame
                  zoneKey={mobileKey}
                  width={320}
                  height={50}
                  scriptHost={config.scriptHost}
                  title="Adsterra Mobile Banner 320x50"
                />
              </div>
            )}
          </>
        ) : (
          <div className="w-full max-w-[728px] min-h-[54px] md:min-h-[84px] rounded-xl border border-dashed border-[#D8CFC3] dark:border-[#342D28] bg-[#FAF8F5] dark:bg-[#141210] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E655E] dark:text-[#A89F96]">
            <span>
              Adsterra 728×90 Leaderboard / 320×50 Mobile Banner slot ready
            </span>
            {onConfigure && (
              <button
                type="button"
                onClick={onConfigure}
                className="font-semibold text-[#1A1715] dark:text-[#F7F4F0] hover:text-[#C84B31] dark:hover:text-[#E05D42] underline underline-offset-2"
              >
                Add Zone Key
              </button>
            )}
          </div>
        )}
      </aside>
    );
  }

  if (variant === 'rectangle') {
    const rectKey = sanitizeAdKey(config.rectangleKey);
    return (
      <aside
        aria-label="Sponsored sidebar advertisement"
        className={`rounded-2xl bg-[#F4EFE8] dark:bg-[#191614] border border-[#E6DFD5] dark:border-[#2B2521] p-4 flex flex-col items-center gap-2.5 ${className}`}
      >
        <div className="w-full flex items-center justify-between text-[11px] text-[#6E655E] dark:text-[#A89F96]">
          <span>Advertisement</span>
          {onUpgradePlus && (
            <button
              type="button"
              onClick={onUpgradePlus}
              className="font-semibold text-[#C84B31] dark:text-[#E05D42] hover:underline"
            >
              Remove Ads
            </button>
          )}
        </div>

        {rectKey ? (
          <div className="flex justify-center w-full overflow-hidden">
            <IsolatedBannerFrame
              zoneKey={rectKey}
              width={300}
              height={250}
              scriptHost={config.scriptHost}
              title="Adsterra Medium Rectangle 300x250"
            />
          </div>
        ) : (
          <div className="w-full max-w-[300px] h-[220px] rounded-xl border border-dashed border-[#D8CFC3] dark:border-[#342D28] bg-[#FAF8F5] dark:bg-[#141210] p-4 flex flex-col items-center justify-center text-center gap-2 text-xs text-[#6E655E] dark:text-[#A89F96]">
            <p className="font-medium text-[#1A1715] dark:text-[#F7F4F0]">
              Adsterra 300×250 Slot
            </p>
            <p className="leading-relaxed">
              Paste your 300×250 Rectangle Zone Key in Settings to serve live ads here.
            </p>
            {onConfigure && (
              <button
                type="button"
                onClick={onConfigure}
                className="mt-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1C1917] border border-[#DED7CD] dark:border-[#332C27] font-semibold text-[#1A1715] dark:text-[#F7F4F0] hover:border-[#C84B31]"
              >
                Configure Adsterra
              </button>
            )}
          </div>
        )}
      </aside>
    );
  }

  // variant === 'native'
  const hasNative = Boolean(safeNativeKey && safeNativeScript);
  return (
    <aside
      aria-label="Sponsored native banner"
      className={`rounded-2xl bg-[#F4EFE8] dark:bg-[#191614] border border-[#E6DFD5] dark:border-[#2B2521] p-4 sm:p-5 space-y-3 ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] text-[#6E655E] dark:text-[#A89F96]">
        <span>Sponsored · Native Banner</span>
        <div className="flex items-center gap-3">
          {onConfigure && (
            <button
              type="button"
              onClick={onConfigure}
              className="hover:text-[#C84B31] dark:hover:text-[#E05D42] transition-colors"
            >
              {hasNative ? 'Manage Adsterra' : 'Configure Native Unit'}
            </button>
          )}
          {onUpgradePlus && (
            <button
              type="button"
              onClick={onUpgradePlus}
              className="font-semibold text-[#C84B31] dark:text-[#E05D42] hover:underline"
            >
              Go Ad-Free
            </button>
          )}
        </div>
      </div>

      {hasNative ? (
        <div ref={nativeHostRef} className="w-full min-h-[110px]" />
      ) : (
        <div className="rounded-xl border border-dashed border-[#D8CFC3] dark:border-[#342D28] bg-[#FAF8F5] dark:bg-[#141210] px-4 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6E655E] dark:text-[#A89F96]">
          <div className="space-y-0.5">
            <p className="font-semibold text-[#1A1715] dark:text-[#F7F4F0]">
              Adsterra In-Feed Native Banner
            </p>
            <p>
              Connect your Adsterra Native Banner container key and invoke script URL in Settings to
              blend native sponsored tiles into the catalog.
            </p>
          </div>
          {onConfigure && (
            <button
              type="button"
              onClick={onConfigure}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1C1917] border border-[#DED7CD] dark:border-[#332C27] font-semibold text-[#1A1715] dark:text-[#F7F4F0] hover:border-[#C84B31] whitespace-nowrap"
            >
              Connect Native Unit
            </button>
          )}
        </div>
      )}
    </aside>
  );
}

export function AdsterraSocialBar({
  isPremium,
  scriptUrl,
}: {
  isPremium: boolean;
  scriptUrl: string;
}) {
  const safeUrl = sanitizeAdScriptUrl(scriptUrl);

  useEffect(() => {
    if (isPremium || !safeUrl) return;

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.async = true;
    script.src = safeUrl;
    script.setAttribute('data-worldplate-adsterra', 'social-bar');
    document.body.appendChild(script);

    return () => {
      script.remove();
    };
  }, [isPremium, safeUrl]);

  return null;
}
