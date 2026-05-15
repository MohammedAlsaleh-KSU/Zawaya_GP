import Button from "../Button";

/**
 * @param {{ icon?: string, title: string, description?: string, actionLabel?: string, onAction?: () => void, actionTo?: string, children?: import('react').ReactNode }} props
 */
function EmptyState({
  icon = "✦",
  title,
  description,
  actionLabel,
  onAction,
  children,
}) {
  return (
    <div className="rounded-sm border border-dashed border-sand-deep/90 bg-parchment/60 px-6 py-12 text-center">
      <p className="text-3xl text-accent/80" aria-hidden>
        {icon}
      </p>
      <h3 className="mt-4 font-display text-lg font-semibold text-heritage">
        {title}
      </h3>
      {description ? (
        <p className="mt-2 text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
          {description}
        </p>
      ) : null}
      {children}
      {actionLabel && onAction ? (
        <div className="mt-6">
          <Button type="button" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default EmptyState;
