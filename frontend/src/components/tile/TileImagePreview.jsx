import { useTranslation } from "react-i18next";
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
  const { t } = useTranslation();

  return (
    <div className="space-y-6">
      <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50 max-h-[420px] flex items-center justify-center">
        <img
          src={previewUrl}
          alt=""
          className="max-h-[420px] w-full object-contain"
        />
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="button" onClick={onAnalyze} disabled={disabled}>
          {t("tile.findSimilar")}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={onChooseDifferent}
          disabled={disabled}
        >
          {t("tile.chooseDifferent")}
        </Button>
      </div>
    </div>
  );
}

export default TileImagePreview;
