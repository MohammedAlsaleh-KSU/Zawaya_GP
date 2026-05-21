import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import Button from "../Button";
import { fireConfetti } from "../../utils/confetti";

/**
 * @param {{
 *   open: boolean,
 *   title?: string,
 *   message: string,
 *   onClose: () => void,
 * }} props
 */
function CelebrationModal({ open, title, message, onClose }) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    fireConfetti();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 bg-heritage/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
    >
      <div
        className="relative bg-parchment rounded-sm shadow-2xl max-w-sm w-full p-8 border border-accent/30 text-center animate-onboarding-fade"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-accent/30 to-emerald-100/80 border border-accent/40 text-3xl animate-onboarding-float"
          aria-hidden
        >
          🎉
        </div>
        <h2
          id="celebration-title"
          className="mt-5 font-display text-2xl font-semibold text-heritage"
        >
          {title ?? t("celebration.acceptedTitle")}
        </h2>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">{message}</p>
        <div className="mt-7">
          <Button type="button" onClick={onClose}>
            {t("common.continue")}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default CelebrationModal;
