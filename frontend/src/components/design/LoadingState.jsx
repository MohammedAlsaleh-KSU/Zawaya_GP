/**
 * @param {{ message?: string, className?: string }} props
 */
function LoadingState({ message = "Loading…", className = "" }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 py-16 ${className}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="h-10 w-10 rounded-full border-2 border-sand-deep border-t-accent animate-spin"
        aria-hidden
      />
      <p className="text-sm text-ink-muted font-medium">{message}</p>
    </div>
  );
}

export default LoadingState;
