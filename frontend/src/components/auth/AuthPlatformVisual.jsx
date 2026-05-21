import { useTranslation } from "react-i18next";

const FEATURES = [
  {
    key: "featureTiles",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
        <rect x="3" y="3" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" />
        <rect x="13" y="3" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
        <rect x="3" y="13" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" opacity="0.7" />
        <rect x="13" y="13" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    key: "featureRooms",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
        <path
          d="M4 10.5 12 5l8 5.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    key: "featureDesign",
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
        <path
          d="M6 4h12v3H6V4Zm0 6h8v3H6v-3Zm0 6h10v3H6v-3Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="18" cy="16" r="2.5" fill="currentColor" opacity="0.35" />
      </svg>
    ),
  },
];

/**
 * Marketing-style room vignette for login / signup (replaces abstract floor plan).
 */
function AuthPlatformVisual() {
  const { t } = useTranslation();

  return (
    <div className="relative mt-8" aria-hidden>
      <div className="overflow-hidden rounded-sm border border-white/12 bg-gradient-to-b from-black/20 to-black/5 shadow-inner">
        <p className="px-4 pt-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent/90">
          {t("onboarding.visualLabel")}
        </p>

        <svg
          viewBox="0 0 400 220"
          className="w-full h-auto px-2 pb-1"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="auth-window-glow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#d4b896" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#d4b896" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="auth-floor" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#c4a574" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#faf6ef" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#c4a574" stopOpacity="0.08" />
            </linearGradient>
          </defs>

          {/* Window & light */}
          <rect x="118" y="28" width="164" height="88" rx="3" stroke="#faf6ef" strokeOpacity="0.35" strokeWidth="1.2" />
          <rect x="128" y="38" width="144" height="68" fill="url(#auth-window-glow)" />
          <path
            d="M200 38v68M128 72h144"
            stroke="#faf6ef"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <ellipse cx="200" cy="118" rx="90" ry="18" fill="#c4a574" fillOpacity="0.12" />

          {/* Floor tile hint */}
          <path
            d="M32 178h336"
            stroke="#c4a574"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect
              key={i}
              x={40 + i * 42}
              y={178}
              width="36"
              height="22"
              rx="1"
              fill="url(#auth-floor)"
              stroke="#c4a574"
              strokeOpacity={i % 2 === 0 ? 0.22 : 0.12}
              strokeWidth="0.8"
            />
          ))}

          {/* Sofa */}
          <path
            d="M56 168c0-22 14-38 36-38h8c22 0 36 16 36 38v10H56v-10Z"
            fill="#faf6ef"
            fillOpacity="0.1"
            stroke="#faf6ef"
            strokeOpacity="0.45"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M48 178h96v14H48z"
            fill="#c4a574"
            fillOpacity="0.15"
            stroke="#c4a574"
            strokeOpacity="0.4"
            strokeWidth="1"
          />

          {/* Coffee table */}
          <ellipse cx="108" cy="186" rx="22" ry="8" fill="#c4a574" fillOpacity="0.2" />
          <ellipse
            cx="108"
            cy="182"
            rx="18"
            ry="6"
            stroke="#d4b896"
            strokeOpacity="0.5"
            strokeWidth="1"
          />

          {/* Armchair */}
          <path
            d="M280 162c8-12 28-12 36 0v26h-36v-26Z"
            fill="#faf6ef"
            fillOpacity="0.08"
            stroke="#faf6ef"
            strokeOpacity="0.35"
            strokeWidth="1.1"
          />
          <path d="M272 188h52v8h-52z" fill="#c4a574" fillOpacity="0.12" />

          {/* Floor lamp */}
          <path
            d="M318 92v96"
            stroke="#d4b896"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M302 92h32"
            stroke="#d4b896"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <ellipse cx="318" cy="188" rx="14" ry="4" fill="#c4a574" fillOpacity="0.25" />

          {/* Plant */}
          <path
            d="M348 188c0-28 6-40 14-40s14 12 14 40"
            stroke="#8fbc9a"
            strokeOpacity="0.5"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <ellipse cx="348" cy="188" rx="10" ry="3" fill="#8fbc9a" fillOpacity="0.2" />

          {/* Rug */}
          <ellipse
            cx="200"
            cy="192"
            rx="72"
            ry="14"
            fill="#c4a574"
            fillOpacity="0.08"
            stroke="#c4a574"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
        </svg>

        <div className="grid grid-cols-3 gap-2 border-t border-white/10 bg-black/15 px-3 py-3">
          {FEATURES.map(({ key, icon }) => (
            <div
              key={key}
              className="flex flex-col items-center gap-1.5 rounded-sm px-1 py-2 text-center"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/15 text-accent-hover">
                {icon}
              </span>
              <span className="text-[10px] font-medium leading-tight text-stone-200/90">
                {t(`onboarding.${key}`)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="pointer-events-none absolute -bottom-6 left-1/2 h-24 w-[85%] -translate-x-1/2 rounded-full bg-accent/10 blur-2xl"
        aria-hidden
      />
    </div>
  );
}

export default AuthPlatformVisual;
