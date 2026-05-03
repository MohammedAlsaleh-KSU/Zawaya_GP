import Button from "../Button";

/**
 * @param {{ previewUrl: string, onAnalyze: () => void, onChooseDifferent: () => void, disabled?: boolean }} props
 */
function TileImagePreview({
  previewUrl,
  onAnalyze,
  onChooseDifferent,
  disabled = false,
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 max-h-[420px] flex items-center justify-center">
        <img
          src={previewUrl}
          alt="Tile preview"
          className="max-h-[420px] w-full object-contain"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          onClick={onAnalyze}
          disabled={disabled}
        >
          Find similar tiles
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onChooseDifferent}
          disabled={disabled}
        >
          Choose a different image
        </Button>
      </div>
    </div>
  );
}

export default TileImagePreview;
