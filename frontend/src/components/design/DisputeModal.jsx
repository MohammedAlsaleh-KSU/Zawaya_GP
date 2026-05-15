import { useEffect, useState } from "react";
import Button from "../Button";

const MIN_LENGTH = 10;

/**
 * @param {{
 *   open: boolean,
 *   title: string,
 *   body: string,
 *   label?: string,
 *   placeholder?: string,
 *   confirmLabel?: string,
 *   busy?: boolean,
 *   onConfirm: (message: string) => void,
 *   onCancel: () => void,
 * }} props
 */
function DisputeModal({
  open,
  title,
  body,
  label = "What went wrong?",
  placeholder = "Describe the issue so our team can help…",
  confirmLabel = "Submit dispute",
  busy = false,
  onConfirm,
  onCancel,
}) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) {
      setMessage("");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  function handleSubmit() {
    const text = message.trim();
    if (text.length < MIN_LENGTH) {
      setError(`Please add at least ${MIN_LENGTH} characters describing the problem.`);
      return;
    }
    setError("");
    onConfirm(text);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-heritage/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispute-modal-title"
      onClick={onCancel}
    >
      <div
        className="bg-parchment rounded-sm shadow-xl max-w-md w-full p-6 border border-sand-deep/80 animate-onboarding-fade"
        onClick={(e) => e.stopPropagation()}
      >
        <h2
          id="dispute-modal-title"
          className="font-display text-xl font-semibold text-heritage"
        >
          {title}
        </h2>
        <p className="mt-3 text-sm text-ink-muted leading-relaxed">{body}</p>

        <label className="mt-5 block">
          <span className="text-sm font-medium text-ink">{label}</span>
          <textarea
            className="mt-2 w-full min-h-[120px] rounded-sm border border-sand-deep/80 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-heritage/30"
            value={message}
            disabled={busy}
            placeholder={placeholder}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError("");
            }}
          />
        </label>
        {error && (
          <p className="mt-2 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3 justify-end">
          <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="danger" disabled={busy} onClick={handleSubmit}>
            {busy ? "Please wait…" : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default DisputeModal;
