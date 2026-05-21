import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import AuthPlatformVisual from "./AuthPlatformVisual";

/**
 * Creative furniture / interior mood for auth (signup & login) screens.
 * @param {{ mode?: 'signup' | 'login' }} props
 */
function FurnitureOnboardingPanel({ mode = "signup" }) {
  const { t } = useTranslation();
  const isSignup = mode === "signup";

  const tips = useMemo(
    () =>
      isSignup
        ? [
            t("onboarding.signupTip1"),
            t("onboarding.signupTip2"),
            t("onboarding.signupTip3"),
          ]
        : [
            t("onboarding.loginTip1"),
            t("onboarding.loginTip2"),
            t("onboarding.loginTip3"),
          ],
    [isSignup, t],
  );

  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [tips.length]);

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
        {isSignup ? t("onboarding.signupTitle") : t("onboarding.loginTitle")}
      </p>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-stone-300/90">
        {isSignup ? t("onboarding.signupBody") : t("onboarding.loginBody")}
      </p>

      <AuthPlatformVisual />

      <p
        className="mt-6 text-sm text-stone-300/85 leading-relaxed min-h-[3.5rem] transition-opacity duration-500"
        key={tipIndex}
      >
        {tips[tipIndex]}
      </p>
    </div>
  );
}

export default FurnitureOnboardingPanel;
