import { useEffect, useState } from "react";

const SIGNUP_TIPS = [
  "Start with one anchor — a rug, a sofa, or a tile you love — then build outward in layers.",
  "Light works best in threes: ambient glow, a task pool, and a small accent sparkle.",
  "Repeat a material twice (wood grain, metal trim) and the room suddenly feels intentional.",
];

const LOGIN_TIPS = [
  "Your catalog matches and room ideas pick up right where you left them.",
  "Small tweaks to layout often matter more than buying something new.",
  "Balance open floor with a “quiet zone” — even a reading chair counts.",
];

/**
 * Creative furniture / interior mood for auth (signup & login) screens.
 * @param {{ mode?: 'signup' | 'login' }} props
 */
function FurnitureOnboardingPanel({ mode = "signup" }) {
  const tips = mode === "login" ? LOGIN_TIPS : SIGNUP_TIPS;
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [tips.length]);

  const isSignup = mode === "signup";

  return (
    <div className="relative overflow-hidden rounded-sm border border-white/15 bg-gradient-to-br from-heritage via-heritage-mid to-heritage-light p-8 md:p-10 text-parchment shadow-[0_24px_48px_rgba(16,28,23,0.35)]">
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-heritage-light/40 blur-3xl"
        aria-hidden
      />

      <p className="font-display text-2xl md:text-3xl font-semibold leading-tight text-parchment/95">
        {isSignup ? "Every room tells a story." : "Welcome back to your studio."}
      </p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-300/90">
        {isSignup
          ? "Zawaya brings tiles, furniture, and designers into one flow — like moving pieces on a floor plan until the space clicks."
          : "Pick up your layouts, matches, and offers — the same care you put into choosing the right chair."}
      </p>

      <div
        className="relative mt-8 rounded-sm border border-white/10 bg-black/15 p-4 md:p-5"
        aria-hidden
      >
        <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-accent/90">
          Floor plan · bird&apos;s-eye
        </p>
        <svg
          viewBox="0 0 360 240"
          className="w-full max-h-[200px] text-accent"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                stroke="rgba(250,246,239,0.12)"
                strokeWidth="0.5"
              />
            </pattern>
          </defs>
          <rect width="360" height="240" fill="url(#grid)" opacity="0.5" />

          <g className="stroke-parchment/25" strokeWidth="1">
            <rect x="24" y="28" width="312" height="184" rx="2" />
          </g>

          <g className="animate-onboarding-float text-accent" strokeWidth="2.2">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M 52 168 L 52 132 Q 52 120 64 120 L 148 120 Q 160 120 160 132 L 160 168 Q 160 176 152 176 L 60 176 Q 52 176 52 168 Z"
              fill="rgba(196,165,116,0.12)"
            />
            <path
              strokeLinecap="round"
              d="M 64 120 L 148 120"
              opacity="0.85"
            />
          </g>

          <g className="animate-onboarding-float-delayed text-parchment/80" strokeWidth="1.8">
            <ellipse cx="232" cy="158" rx="36" ry="22" fill="rgba(240,232,220,0.08)" />
            <ellipse cx="232" cy="158" rx="36" ry="22" />
            <line x1="232" y1="136" x2="232" y2="124" strokeLinecap="round" />
          </g>

          <g className="animate-onboarding-float-delayed-2" strokeWidth="2">
            <path
              stroke="#c4a574"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="rgba(196,165,116,0.1)"
              d="M 268 72 L 312 72 L 308 108 L 264 108 Z"
            />
            <path
              stroke="#c4a574"
              strokeLinecap="round"
              d="M 288 72 L 288 56"
            />
            <path stroke="#d4b896" strokeLinecap="round" d="M 276 56 L 300 56" />
          </g>

          <g className="text-parchment/70" strokeWidth="1.4">
            <path
              strokeLinecap="round"
              d="M 88 64 Q 96 48 108 52 Q 120 56 118 72"
              fill="none"
            />
            <path
              strokeLinecap="round"
              d="M 100 72 L 100 88 M 92 80 L 108 80"
            />
            <circle cx="102" cy="50" r="10" fill="rgba(36,61,50,0.35)" stroke="currentColor" />
          </g>

          <g opacity="0.9" stroke="#c4a574" strokeWidth="1.2" strokeDasharray="4 6">
            <line x1="180" y1="28" x2="180" y2="212" />
            <line x1="24" y1="120" x2="336" y2="120" />
          </g>
        </svg>
      </div>

      <div className="mt-6 min-h-[4.5rem] border-l-2 border-accent/60 pl-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
          {isSignup ? "From the studio" : "While you were away"}
        </p>
        <p
          key={tipIndex}
          className="mt-2 text-sm leading-relaxed text-stone-300/95 animate-onboarding-fade"
        >
          {tips[tipIndex]}
        </p>
      </div>
    </div>
  );
}

export default FurnitureOnboardingPanel;
