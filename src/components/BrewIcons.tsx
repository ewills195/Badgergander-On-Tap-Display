interface IconProps {
  className?: string;
}

/** Layered hop cone silhouette for hop additions. */
export function HopConeIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Stem */}
      <path
        d="M8 1.4v1.8"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Top bract tier */}
      <path
        d="M5.4 5.2C5.4 3.7 6.5 2.9 8 2.9s2.6.8 2.6 2.3L8 6.8 5.4 5.2Z"
        fill="currentColor"
        fillOpacity="0.95"
      />
      {/* Middle bract wings */}
      <path
        d="M3.2 7.8c.2-1.4 1.3-2.2 2.5-2.1L8 7.5 5.4 9.7c-1.2-.1-2.2-.8-2.2-1.9Z"
        fill="currentColor"
        fillOpacity="0.78"
      />
      <path
        d="M12.8 7.8c-.2-1.4-1.3-2.2-2.5-2.1L8 7.5l2.6 2.2c1.2-.1 2.2-.8 2.2-1.9Z"
        fill="currentColor"
        fillOpacity="0.78"
      />
      {/* Lower bract wings */}
      <path
        d="M4.2 11c.2-1 1-1.7 2.1-1.7L8 10.7l-1.9 2.2c-1.1-.2-1.9-.9-1.9-1.9Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M11.8 11c-.2-1-1-1.7-2.1-1.7L8 10.7l1.9 2.2c1.1-.2 1.9-.9 1.9-1.9Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      {/* Tip petal */}
      <path
        d="M6.4 12.1L8 10.8l1.6 1.3L8 14.8l-1.6-2.7Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Hexagonal yeast cell outline with inner nucleus. */
export function YeastCellIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 1.8l5.1 3v6.4L8 14.2l-5.1-3V4.8L8 1.8Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
      <circle cx="11.2" cy="4.2" r="1" fill="currentColor" fillOpacity="0.85" />
    </svg>
  );
}

/** Faceted diamond / spice gem for misc & flavor additions. */
export function AdditionGemIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 1.7l5.3 6.3L8 14.3 2.7 8 8 1.7Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M8 1.7L10.6 8 8 14.3 5.4 8 8 1.7Z"
        fill="#fff"
        fillOpacity="0.22"
      />
    </svg>
  );
}

/** 4-point botanical sparkle icon with accent dot for flavor/adjunct additions. */
export function BotanicalSparkleIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7.2 1.6c.2 3.1 1.7 4.6 4.8 4.8-3.1.2-4.6 1.7-4.8 4.8-.2-3.1-1.7-4.6-4.8-4.8 3.1-.2 4.6-1.7 4.8-4.8Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      <circle cx="12.2" cy="11.8" r="1.2" fill="currentColor" fillOpacity="0.72" />
      <circle cx="12.4" cy="3.2" r="0.7" fill="currentColor" fillOpacity="0.55" />
    </svg>
  );
}

/** Compact grain/barley stalk icon for the grain bill micro-header. */
export function GrainStalkIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 14.5V2.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M8 5.2C6.4 5 5.2 3.9 5.2 2.4c1.5.2 2.6 1.3 2.8 2.8ZM8 5.2c1.6-.2 2.8-1.3 2.8-2.8-1.5.2-2.6 1.3-2.8 2.8Z"
        fill="currentColor"
      />
      <path
        d="M8 8.8c-1.8-.2-3-1.4-3-3.1 1.7.2 2.8 1.4 3 3.1ZM8 8.8c1.8-.2 3-1.4 3-3.1-1.7.2-2.8 1.4-3 3.1Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M8 12.2c-1.8-.2-3-1.3-3-2.9 1.6.2 2.8 1.3 3 2.9ZM8 12.2c1.8-.2 3-1.3 3-2.9-1.6.2-2.8 1.3-3 2.9Z"
        fill="currentColor"
        fillOpacity="0.78"
      />
    </svg>
  );
}

/** Brew kettle pot with lid, handles, and steam wisps for Mash / Boil stage. */
export function KettleIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.2 1.6c-.4.7.4 1.1 0 1.8M9.8 1.6c-.4.7.4 1.1 0 1.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M2.2 6h11.6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M3.5 6h9v5.4c0 1.4-1 2.4-2.4 2.4H5.9c-1.4 0-2.4-1-2.4-2.4V6Z"
        stroke="currentColor"
        strokeWidth="1.35"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M6.7 4.7h2.6"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Swirl/vortex icon for Whirlpool / Hopstand stage. */
export function WhirlpoolIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 2.2A5.8 5.8 0 0 1 13.7 7"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M8 13.8A5.8 5.8 0 0 1 2.3 9"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M8 4.6a3.4 3.4 0 0 1 3.2 4.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M8 11.4a3.4 3.4 0 0 1-3.2-4.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="1.3" fill="currentColor" />
    </svg>
  );
}

/** Erlenmeyer flask with liquid level and fermentation bubble. */
export function FlaskIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.2 2.2h3.6M6.8 2.2v3.6L3.2 12c-.4.8.1 1.8 1 1.8h7.6c.9 0 1.4-1 1-1.8L9.2 5.8V2.2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.8 10h6.4l1.2 2.1c.2.4-.1.9-.6.9H4.2c-.5 0-.8-.5-.6-.9L4.8 10Z"
        fill="currentColor"
        fillOpacity="0.32"
      />
      <circle cx="7.4" cy="8.1" r="0.85" fill="currentColor" />
    </svg>
  );
}

/** Sleek craft beer bottle silhouette for Bottling / Packaging stage. */
export function BottleIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6.6 1.8h2.8M6.8 1.8v2.6c0 .9-.7 1.6-1.4 2.2-.6.5-1 1.3-1 2.2v3.8c0 .9.7 1.6 1.6 1.6h4c.9 0 1.6-.7 1.6-1.6V8.8c0-.9-.4-1.7-1-2.2-.7-.6-1.4-1.3-1.4-2.2V1.8"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <rect
        x="5.4"
        y="8.6"
        width="5.2"
        height="3.2"
        rx="0.5"
        fill="currentColor"
        fillOpacity="0.4"
      />
    </svg>
  );
}

/** Sleek draft keg silhouette for Kegging stage. */
export function KegIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="4"
        y="2"
        width="8"
        height="12"
        rx="1.6"
        stroke="currentColor"
        strokeWidth="1.3"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M4 5.5h8M4 10.5h8"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M6.5 3.7h3"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Rightward chevron hairline divider between chronological process stages. */
export function StageChevronDivider() {
  return (
    <svg
      viewBox="0 0 10 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-[3px] bottom-0 w-[10px] h-[calc(100%-3px)]"
    >
      <path
        d="M 0.5 0 L 8.5 50 L 0.5 100"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        fill="none"
      />
    </svg>
  );
}
