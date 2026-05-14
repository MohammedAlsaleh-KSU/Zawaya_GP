function FurnitureGeneratingLoading() {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 gap-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="h-12 w-12 border-2 border-gray-200 border-t-gray-800 rounded-full animate-spin"
        aria-hidden
      />
      <p className="text-gray-600 text-sm font-medium">
        Generating your staged room…
      </p>
      <p className="text-gray-400 text-xs text-center max-w-sm">
        Image generation can take <strong>several minutes</strong> when the API
        is busy. Keep this tab open and don&apos;t refresh. Use &quot;Faster
        generation&quot; to skip the extra room-analysis step when possible.
      </p>
    </div>
  );
}

export default FurnitureGeneratingLoading;
