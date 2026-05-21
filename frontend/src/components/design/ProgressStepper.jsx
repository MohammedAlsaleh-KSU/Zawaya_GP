import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  REQUEST_STATUSES,
  progressStepIndex,
  getStatusStyle,
  getProgressSteps,
} from "../../utils/designStatus";

/**
 * @param {{ status: string, className?: string }} props
 */
function ProgressStepper({ status, className = "" }) {
  const { t, i18n } = useTranslation();
  const steps = useMemo(() => getProgressSteps(), [i18n.language]);

  if (status === REQUEST_STATUSES.DISPUTED) {
    return (
      <div
        className={`rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800 ${className}`}
        role="status"
      >
        {t("design.disputedProgress")}
      </div>
    );
  }

  const current = progressStepIndex(status);
  const style = getStatusStyle(status);

  return (
    <ol
      className={`flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-0 ${className}`}
      aria-label={t("design.progressAria")}
    >
      {steps.map((step, index) => {
        const done = index < current;
        const active = index === current;
        const dotClass = active
          ? style.step
          : done
            ? "bg-emerald-500 border-emerald-500 text-white"
            : "bg-parchment border-sand-deep text-ink-muted";

        return (
          <li
            key={step.key}
            className="flex items-center gap-2 sm:flex-1 sm:flex-col sm:gap-1 sm:text-center"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${dotClass}`}
              aria-current={active ? "step" : undefined}
            >
              {done ? "✓" : index + 1}
            </span>
            <span
              className={`text-xs font-medium ${
                active ? "text-heritage" : done ? "text-emerald-800" : "text-ink-muted"
              }`}
            >
              {step.label}
            </span>
            {index < steps.length - 1 && (
              <span
                className="hidden sm:block flex-1 h-0.5 mx-2 bg-sand-deep/80 rounded-full min-w-[1rem]"
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default ProgressStepper;
