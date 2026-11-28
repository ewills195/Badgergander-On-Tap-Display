import { useState } from 'react';

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/badgergander_final_258968b1.svg`;

export function BreweryLogo({ className = 'w-14 h-14' }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-full bg-[#f8fafc] border-2 border-white/40 flex items-center justify-center text-sm font-extrabold text-slate-950 select-none shadow-[0_6px_22px_rgba(0,0,0,0.65)]`}
        aria-label="Badgergander Homebrewery Logo"
      >
        BG
      </div>
    );
  }

  return (
    <div
      className={`${className} rounded-full bg-[#f8fafc] p-[3.5%] flex items-center justify-center ring-2 ring-white/30 shadow-[0_6px_22px_rgba(0,0,0,0.65),0_0_24px_rgba(255,255,255,0.1)] overflow-hidden`}
    >
      <img
        src={LOGO_SRC}
        alt="Badgergander Homebrewery Logo"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain select-none"
      />
    </div>
  );
}
