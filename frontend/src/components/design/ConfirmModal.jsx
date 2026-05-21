import { useTranslation } from "react-i18next";
import Button from "../Button";

/**
 * @param {{
 *   open: boolean,
 *   title: string,
 *   body: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   variant?: 'primary' | 'danger',
 *   busy?: boolean,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 * }} props
 */
function ConfirmModal({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  variant = "primary",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-heritage/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="bg-parchment rounded-sm shadow-xl max-w-md w-full p-6 border border-sand-deep/80 animate-onboarding-fade"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="confirm-modal-title"
          className="font-display text-xl font-semibold text-heritage"
        >
          {title}
        </h2>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">{body}</p>
        <div className="mt-6 flex flex-wrap gap-3 justify-end">
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
            {cancelLabel ?? t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "danger" : "primary"}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? t("common.pleaseWait") : (confirmLabel ?? t("common.confirm"))}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
