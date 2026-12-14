import { useState } from 'react';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/badgergander_final_258968b1.svg`;

export function BreweryLogo({ className = 'w-16 h-16' }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-full bg-slate-900 border border-white/25 flex items-center justify-center text-sm font-extrabold text-white select-none shadow-[0_6px_22px_rgba(0,0,0,0.65)]`}
        aria-label="Badgergander Homebrewery Logo"
      >
        BG
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-[#f8fafc] flex items-center justify-center ring-1 ring-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.75)] overflow-hidden`}
    >
      <img
        src={LOGO_SRC}
        alt="Badgergander Homebrewery Logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover scale-[1.03] select-none"
      />
    </div>
  );
}
