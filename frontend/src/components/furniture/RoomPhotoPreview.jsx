import Button from "../Button";

/**
 * @param {{ previewUrl: string, onContinue: () => void, onChooseDifferent: () => void, disabled?: boolean }} props
 */
function RoomPhotoPreview({
  previewUrl,
  onContinue,
  onChooseDifferent,
  disabled = false,
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 max-h-[420px] flex items-center justify-center">
        <img
          src={previewUrl}
          alt="Room preview"
          className="max-h-[420px] w-full object-contain"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onContinue} disabled={disabled}>
          Continue to style &amp; budget
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onChooseDifferent}
          disabled={disabled}
        >
          Choose a different photo
        </Button>
      </div>
    </div>
  );
}

export default RoomPhotoPreview;
