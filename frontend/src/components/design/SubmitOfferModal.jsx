import Input from "../Input";
import Button from "../Button";

/**
 * @param {{
 *   request: { id: number, description?: string } | null,
 *   price: string,
 *   expectedTime: string,
 *   message: string,
 *   contactPhone: string,
 *   contactEmail: string,
 *   formErrors: Record<string, string>,
 *   formMessage: string,
 *   submitting: boolean,
 *   onClose: () => void,
 *   onSubmit: (e: React.FormEvent) => void,
 *   onPriceChange: (v: string) => void,
 *   onExpectedTimeChange: (v: string) => void,
 *   onMessageChange: (v: string) => void,
 *   onPhoneChange: (v: string) => void,
 *   onEmailChange: (v: string) => void,
 * }} props
 */
function SubmitOfferModal({
  request,
  price,
  expectedTime,
  message,
  contactPhone,
  contactEmail,
  formErrors,
  formMessage,
  submitting,
  onClose,
  onSubmit,
  onPriceChange,
  onExpectedTimeChange,
  onMessageChange,
  onPhoneChange,
  onEmailChange,
}) {
  if (!request) return null;

  const fieldClass =
    "w-full rounded-sm border border-sand-deep/80 bg-parchment px-3 py-2 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent/50";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-heritage/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offer-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-parchment rounded-sm shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-sand-deep/80"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-sand-deep/50">
          <h2
            id="offer-modal-title"
            className="font-display text-xl font-semibold text-heritage"
          >
            Your offer for request #{request.id}
          </h2>
          <p className="mt-2 text-sm text-ink-muted line-clamp-3">
            {request.description}
          </p>
          <p className="mt-2 text-xs text-ink-muted">
            Share your price, timeline, and how you’ll bring this project to life.
          </p>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <Input
              label="Your price (SAR)"
              type="number"
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              placeholder="e.g. 8500"
            />
            {formErrors.price && (
              <p className="mt-1 text-sm text-red-700">{formErrors.price}</p>
            )}
          </div>
          <div>
            <Input
              label="Estimated time"
              value={expectedTime}
              onChange={(e) => onExpectedTimeChange(e.target.value)}
              placeholder="e.g. 2 weeks"
            />
            {formErrors.expectedTime && (
              <p className="mt-1 text-sm text-red-700">{formErrors.expectedTime}</p>
            )}
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-ink">Message to customer</label>
            <textarea
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              rows={4}
              placeholder="Introduce yourself and explain your approach…"
              className={fieldClass}
            />
            {formErrors.message && (
              <p className="mt-1 text-sm text-red-700">{formErrors.message}</p>
            )}
          </div>
          <div>
            <Input
              label="Phone number"
              type="tel"
              autoComplete="tel"
              value={contactPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="+966 …"
            />
            {formErrors.contactPhone && (
              <p className="mt-1 text-sm text-red-700">{formErrors.contactPhone}</p>
            )}
          </div>
          <div>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={contactEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="you@example.com"
            />
            {formErrors.contactEmail && (
              <p className="mt-1 text-sm text-red-700">{formErrors.contactEmail}</p>
            )}
          </div>

          {formMessage && (
            <p className="text-sm text-red-700" role="alert">
              {formMessage}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send offer"}
            </Button>
            <Button type="button" variant="secondary" disabled={submitting} onClick={onClose}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default SubmitOfferModal;
