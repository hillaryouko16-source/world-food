import { useCallback, useEffect, useState } from 'react';

export interface AdsterraConfig {
  scriptHost: string;
  leaderboardKey: string;
  mobileBannerKey: string;
  rectangleKey: string;
  nativeKey: string;
  nativeScriptUrl: string;
  socialBarScriptUrl: string;
}

const STORAGE_KEY = 'worldplate_adsterra_config_v1';
const DEFAULT_SCRIPT_HOST = 'https://www.highperformanceformat.com';

export function sanitizeAdKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Adsterra zone keys are hexadecimal / alphanumeric hashes (16-64 chars)
  return /^[a-zA-Z0-9_-]{8,64}$/.test(trimmed) ? trimmed : '';
}

export function sanitizeAdOrigin(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return DEFAULT_SCRIPT_HOST;
  const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return DEFAULT_SCRIPT_HOST;
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return DEFAULT_SCRIPT_HOST;
  }
}

export function sanitizeAdScriptUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:') return '';
    if (!parsed.pathname.endsWith('.js')) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function getEnvDefaults(): AdsterraConfig {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return {
    scriptHost: sanitizeAdOrigin(env.VITE_ADSTERRA_SCRIPT_HOST || DEFAULT_SCRIPT_HOST),
    leaderboardKey: sanitizeAdKey(env.VITE_ADSTERRA_LEADERBOARD_KEY || ''),
    mobileBannerKey: sanitizeAdKey(env.VITE_ADSTERRA_MOBILE_BANNER_KEY || ''),
    rectangleKey: sanitizeAdKey(env.VITE_ADSTERRA_RECTANGLE_KEY || ''),
    nativeKey: sanitizeAdKey(env.VITE_ADSTERRA_NATIVE_KEY || ''),
    nativeScriptUrl: sanitizeAdScriptUrl(env.VITE_ADSTERRA_NATIVE_SCRIPT || ''),
    socialBarScriptUrl: sanitizeAdScriptUrl(env.VITE_ADSTERRA_SOCIAL_BAR_SCRIPT || ''),
  };
}

function loadConfig(): AdsterraConfig {
  const defaults = getEnvDefaults();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AdsterraConfig>;
    return {
      scriptHost: sanitizeAdOrigin(parsed.scriptHost || defaults.scriptHost),
      leaderboardKey: sanitizeAdKey(parsed.leaderboardKey ?? defaults.leaderboardKey),
      mobileBannerKey: sanitizeAdKey(parsed.mobileBannerKey ?? defaults.mobileBannerKey),
      rectangleKey: sanitizeAdKey(parsed.rectangleKey ?? defaults.rectangleKey),
      nativeKey: sanitizeAdKey(parsed.nativeKey ?? defaults.nativeKey),
      nativeScriptUrl: sanitizeAdScriptUrl(parsed.nativeScriptUrl ?? defaults.nativeScriptUrl),
      socialBarScriptUrl: sanitizeAdScriptUrl(
        parsed.socialBarScriptUrl ?? defaults.socialBarScriptUrl
      ),
    };
  } catch {
    return defaults;
  }
}

export function useAdsterraConfig() {
  const [config, setConfig] = useState<AdsterraConfig>(loadConfig);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // ignore storage quota errors
    }
  }, [config]);

  const updateConfig = useCallback((next: Partial<AdsterraConfig>) => {
    setConfig((prev) => ({
      scriptHost:
        next.scriptHost !== undefined ? sanitizeAdOrigin(next.scriptHost) : prev.scriptHost,
      leaderboardKey:
        next.leaderboardKey !== undefined
          ? sanitizeAdKey(next.leaderboardKey)
          : prev.leaderboardKey,
      mobileBannerKey:
        next.mobileBannerKey !== undefined
          ? sanitizeAdKey(next.mobileBannerKey)
          : prev.mobileBannerKey,
      rectangleKey:
        next.rectangleKey !== undefined ? sanitizeAdKey(next.rectangleKey) : prev.rectangleKey,
      nativeKey: next.nativeKey !== undefined ? sanitizeAdKey(next.nativeKey) : prev.nativeKey,
      nativeScriptUrl:
        next.nativeScriptUrl !== undefined
          ? sanitizeAdScriptUrl(next.nativeScriptUrl)
          : prev.nativeScriptUrl,
      socialBarScriptUrl:
        next.socialBarScriptUrl !== undefined
          ? sanitizeAdScriptUrl(next.socialBarScriptUrl)
          : prev.socialBarScriptUrl,
    }));
  }, []);

  const resetConfig = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setConfig(getEnvDefaults());
  }, []);

  return { config, updateConfig, resetConfig };
}
