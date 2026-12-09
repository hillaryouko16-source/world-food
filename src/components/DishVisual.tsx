import { useEffect, useState } from 'react';

interface DishVisualProps {
  src?: string;
  alt: string;
  title: string;
  subtitle?: string;
  palette?: [string, string];
  className?: string;
  aspectClass?: string;
}

export function DishVisual({
  src,
  alt,
  title,
  subtitle,
  palette = ['#C84B31', '#E8A87C'],
  className = '',
  aspectClass = 'aspect-[4/3]',
}: DishVisualProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#ECE5DC] dark:bg-[#241F1C] ${aspectClass} ${className}`}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Editorial plated-dish SVG fallback (Zero-Broken-Image Policy)
  const [primary, secondary] = palette;
  return (
    <div
      className={`relative overflow-hidden flex items-center justify-center p-5 ${aspectClass} ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${secondary}38, transparent 60%), linear-gradient(135deg, ${primary}22 0%, ${secondary}28 100%)`,
      }}
    >
      <svg
        viewBox="0 0 240 180"
        aria-hidden="true"
        className="w-full h-full max-w-[200px] opacity-90"
      >
        {/* Subtle stoneware plate overhead */}
        <circle cx="120" cy="90" r="68" fill="#FAF8F5" fillOpacity="0.88" stroke={primary} strokeWidth="2" strokeOpacity="0.35" />
        <circle cx="120" cy="90" r="52" fill="none" stroke={secondary} strokeWidth="1.25" strokeDasharray="4 4" strokeOpacity="0.6" />
        <ellipse cx="120" cy="90" rx="34" ry="26" fill={primary} fillOpacity="0.16" />
        <circle cx="108" cy="83" r="10" fill={primary} fillOpacity="0.45" />
        <circle cx="132" cy="95" r="12" fill={secondary} fillOpacity="0.55" />
        <circle cx="122" cy="76" r="6" fill="#4A7C59" fillOpacity="0.6" />
        <path d="M98 102 Q120 116 142 100" fill="none" stroke={primary} strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.55" />
      </svg>
      <div className="absolute inset-x-3 bottom-2.5 text-center pointer-events-none">
        <p className="font-display text-xs font-semibold text-[#1A1715] dark:text-[#F7F4F0] truncate px-2 py-0.5 rounded bg-white/75 dark:bg-black/55 backdrop-blur-sm">
          {subtitle || title}
        </p>
      </div>
    </div>
  );
}
