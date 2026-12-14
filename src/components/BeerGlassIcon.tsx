import { useId } from 'react';
import { srmToHex } from '../services/brewfatherApi';

export type GlasswareType = 'pint' | 'tulip' | 'snifter' | 'pilsner' | 'weizen';

interface BeerGlassIconProps {
  srm: number | null | undefined;
  style?: string | null;
  className?: string;
}

export function resolveGlassware(style?: string | null): GlasswareType {
  if (!style) return 'pint';
  const s = style.toLowerCase();

  if (
    /stout|porter|barleywine|barley wine|quad|dubbel|tripel|imperial|baltic|wee heavy|scotch|old ale|strong/.test(
      s
    )
  ) {
    return 'snifter';
  }
  if (/weizen|wheat|hefe|witbier|weiss|dunkelweizen/.test(s)) {
    return 'weizen';
  }
  if (
    /pils|lager|helles|k[oö]lsch|bock|m[aä]rzen|oktoberfest|vienna|schwarzbier|czech|dortmunder|kellerbier|festbier/.test(
      s
    )
  ) {
    return 'pilsner';
  }
  if (
    /ipa|pale ale|saison|farmhouse|belgian|sour|gose|lambic|berliner|gueuze|hazy|neipa|dipa|tipa|bi[eè]re de garde/.test(
      s
    )
  ) {
    return 'tulip';
  }
  return 'pint';
}

export function BeerGlassIcon({
  srm,
  style,
  className = 'w-6 h-8',
}: BeerGlassIconProps) {
  const fill = srmToHex(srm);
  const glassware = resolveGlassware(style);
  const uid = useId();
  const liquidGradId = `beer-liq-${uid}`;
  const sheenGradId = `beer-sheen-${uid}`;

  return (
    <svg
      className={className}
      viewBox="0 0 28 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={
        srm != null ? `SRM ${srm.toFixed(1)} beer color` : 'Beer glass'
      }
    >
      <defs>
        <linearGradient id={liquidGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity="1" />
          <stop offset="100%" stopColor={fill} stopOpacity="0.78" />
        </linearGradient>
        <linearGradient id={sheenGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {glassware === 'tulip' && (
        <>
          {/* Stem & base */}
          <path
            d="M14 24.5V31.5M9.5 32.2H18.5"
            stroke="#94a3b8"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Tulip bowl */}
          <path
            d="M8.5 5.5C8.5 8 7 11.2 6.8 14.5C6.5 19.6 9.6 24.5 14 24.5C18.4 24.5 21.5 19.6 21.2 14.5C21 11.2 19.5 8 19.5 5.5H8.5Z"
            fill="#0b1120"
            stroke="#94a3b8"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Beer liquid */}
          <path
            d="M8.2 11.2C7.8 12.4 7.7 13.5 7.8 14.8C8 19 10.4 23.4 14 23.4C17.6 23.4 20 19 20.2 14.8C20.3 13.5 20.2 12.4 19.8 11.2H8.2Z"
            fill={`url(#${liquidGradId})`}
          />
          <path
            d="M8.2 11.2C7.8 12.4 7.7 13.5 7.8 14.8C8 19 10.4 23.4 14 23.4C17.6 23.4 20 19 20.2 14.8C20.3 13.5 20.2 12.4 19.8 11.2H8.2Z"
            fill={`url(#${sheenGradId})`}
          />
          {/* Foam */}
          <path
            d="M8.7 8.4C8.4 9.3 8.2 10.2 8.1 11.2H19.9C19.8 10.2 19.6 9.3 19.3 8.4C18 7.8 16 7.8 14 8.3C12 7.8 10 7.8 8.7 8.4Z"
            fill="#f8fafc"
            fillOpacity="0.92"
          />
          <path
            d="M10.4 13.2C10.3 16 11 19 12.1 21"
            stroke="#ffffff"
            strokeOpacity="0.32"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      )}

      {glassware === 'snifter' && (
        <>
          {/* Short stem & base */}
          <path
            d="M14 25.5V31.5M9.5 32.2H18.5"
            stroke="#94a3b8"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Snifter bowl */}
          <path
            d="M9.5 7.5C7.2 11.2 6.2 15.2 6.8 18.8C7.5 22.8 10.3 25.5 14 25.5C17.7 25.5 20.5 22.8 21.2 18.8C21.8 15.2 20.8 11.2 18.5 7.5H9.5Z"
            fill="#0b1120"
            stroke="#94a3b8"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Beer liquid */}
          <path
            d="M8.3 13.5C7.6 15.3 7.5 17.1 7.8 18.8C8.4 22.1 10.8 24.4 14 24.4C17.2 24.4 19.6 22.1 20.2 18.8C20.5 17.1 20.4 15.3 19.7 13.5H8.3Z"
            fill={`url(#${liquidGradId})`}
          />
          <path
            d="M8.3 13.5C7.6 15.3 7.5 17.1 7.8 18.8C8.4 22.1 10.8 24.4 14 24.4C17.2 24.4 19.6 22.1 20.2 18.8C20.5 17.1 20.4 15.3 19.7 13.5H8.3Z"
            fill={`url(#${sheenGradId})`}
          />
          {/* Thin espresso-like foam */}
          <path
            d="M8.8 11.8C8.6 12.4 8.4 13 8.3 13.5H19.7C19.6 13 19.4 12.4 19.2 11.8C17.6 11.2 10.4 11.2 8.8 11.8Z"
            fill="#f1f5f9"
            fillOpacity="0.86"
          />
          <path
            d="M10.2 15.2C10 17.6 10.6 20 11.9 21.8"
            stroke="#ffffff"
            strokeOpacity="0.3"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      )}

      {glassware === 'pilsner' && (
        <>
          {/* Tall slender pilsner */}
          <path
            d="M8 3.5H20L17.6 29.2C17.5 30.8 16.4 32 14.9 32H13.1C11.6 32 10.5 30.8 10.4 29.2L8 3.5Z"
            fill="#0b1120"
            stroke="#94a3b8"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Beer liquid */}
          <path
            d="M9.1 10.2H18.9L16.8 29C16.7 30 15.9 30.8 14.9 30.8H13.1C12.1 30.8 11.3 30 11.2 29L9.1 10.2Z"
            fill={`url(#${liquidGradId})`}
          />
          <path
            d="M9.1 10.2H18.9L16.8 29C16.7 30 15.9 30.8 14.9 30.8H13.1C12.1 30.8 11.3 30 11.2 29L9.1 10.2Z"
            fill={`url(#${sheenGradId})`}
          />
          {/* Tall crisp foam head */}
          <path
            d="M8.6 6.2H19.4C19.7 6.2 19.9 6.6 19.85 7L19.1 10.2H8.9L8.15 7C8.1 6.6 8.3 6.2 8.6 6.2Z"
            fill="#f8fafc"
            fillOpacity="0.94"
          />
          <path
            d="M11.1 12.2L12.3 27.6"
            stroke="#ffffff"
            strokeOpacity="0.34"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      )}

      {glassware === 'weizen' && (
        <>
          {/* Curvy Weizen glass */}
          <path
            d="M8 3.5C7 8 7.6 12.5 9.2 16.5C10.2 19 10.2 24.5 9.4 29.4C9.2 30.9 10.3 32 11.8 32H16.2C17.7 32 18.8 30.9 18.6 29.4C17.8 24.5 17.8 19 18.8 16.5C20.4 12.5 21 8 20 3.5H8Z"
            fill="#0b1120"
            stroke="#94a3b8"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Beer liquid */}
          <path
            d="M8.8 10.8C9 12.8 9.6 14.7 10.2 16.5C11.2 19.1 11.2 24.5 10.5 29.2C10.4 30.1 11 30.8 11.9 30.8H16.1C17 30.8 17.6 30.1 17.5 29.2C16.8 24.5 16.8 19.1 17.8 16.5C18.4 14.7 19 12.8 19.2 10.8H8.8Z"
            fill={`url(#${liquidGradId})`}
          />
          <path
            d="M8.8 10.8C9 12.8 9.6 14.7 10.2 16.5C11.2 19.1 11.2 24.5 10.5 29.2C10.4 30.1 11 30.8 11.9 30.8H16.1C17 30.8 17.6 30.1 17.5 29.2C16.8 24.5 16.8 19.1 17.8 16.5C18.4 14.7 19 12.8 19.2 10.8H8.8Z"
            fill={`url(#${sheenGradId})`}
          />
          {/* Generous wheat beer foam */}
          <path
            d="M8.5 5.8C8.3 7.5 8.5 9.2 8.8 10.8H19.2C19.5 9.2 19.7 7.5 19.5 5.8C17.8 5 10.2 5 8.5 5.8Z"
            fill="#f8fafc"
            fillOpacity="0.94"
          />
          <path
            d="M11 12.5C11.6 15.8 12.1 20 11.7 27.5"
            stroke="#ffffff"
            strokeOpacity="0.32"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </>
      )}

      {glassware === 'pint' && (
        <>
          {/* Classic shaker pint */}
          <path
            d="M6.5 4H21.5L19.1 29.2C18.95 30.8 17.6 32 16 32H12C10.4 32 9.05 30.8 8.9 29.2L6.5 4Z"
            fill="#0b1120"
            stroke="#94a3b8"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Beer liquid */}
          <path
            d="M7.7 10.5H20.3L18.45 28.9C18.35 29.9 17.5 30.7 16.5 30.7H11.5C10.5 30.7 9.65 29.9 9.55 28.9L7.7 10.5Z"
            fill={`url(#${liquidGradId})`}
          />
          <path
            d="M7.7 10.5H20.3L18.45 28.9C18.35 29.9 17.5 30.7 16.5 30.7H11.5C10.5 30.7 9.65 29.9 9.55 28.9L7.7 10.5Z"
            fill={`url(#${sheenGradId})`}
          />
          {/* Foam head */}
          <path
            d="M7.3 7.2H20.7C21.1 7.2 21.4 7.6 21.35 8L21.05 10.5H6.95L6.65 8C6.6 7.6 6.9 7.2 7.3 7.2Z"
            fill="#f8fafc"
            fillOpacity="0.92"
          />
          {/* Glass reflection */}
          <path
            d="M10.2 12.5L11.3 27.5"
            stroke="#ffffff"
            strokeOpacity="0.32"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
