import type { StoreSettings } from '../types/jewelry';

interface BrandLogoProps {
  settings: StoreSettings;
  compact?: boolean;
}

export default function BrandLogo({ settings, compact = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      {settings.logo_url ? (
        <img
          src={settings.logo_url}
          alt={settings.store_name}
          className={`${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          } rounded-xl object-cover border border-[#D4AF37]/50 bg-[#121216] p-0.5 shadow-md`}
        />
      ) : (
        <div
          className={`${
            compact ? 'w-10 h-10' : 'w-12 h-12'
          } rounded-xl bg-gradient-to-br from-[#1B1811] to-[#0A0A0C] border border-[#D4AF37]/60 flex items-center justify-center shadow-[0_0_20px_rgba(212,175,55,0.18)] shrink-0`}
        >
          <svg
            viewBox="0 0 48 48"
            className={compact ? 'w-6 h-6' : 'w-7 h-7'}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M24 6L39 19L24 42L9 19L24 6Z"
              stroke="#D4AF37"
              strokeWidth="2.2"
              fill="rgba(212,175,55,0.12)"
            />
            <path d="M9 19H39" stroke="#F3E5AB" strokeWidth="1.4" />
            <path d="M24 6L18 19L24 42L30 19L24 6Z" stroke="#F3E5AB" strokeWidth="1.2" />
          </svg>
        </div>
      )}

      <div className="flex flex-col">
        <span
          className={`font-serif-ar font-bold leading-tight gold-gradient-text ${
            compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {settings.store_name}
        </span>
        {!compact && settings.store_tagline && (
          <span className="text-[11px] sm:text-xs text-[#C8BFA8] line-clamp-1">
            {settings.store_tagline}
          </span>
        )}
      </div>
    </div>
  );
}
