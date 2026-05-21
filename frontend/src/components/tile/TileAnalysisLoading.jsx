import { useTranslation } from "react-i18next";

function TileAnalysisLoading() {
  const { t } = useTranslation();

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
      <p className="text-gray-600 text-sm font-medium">{t("tile.analyzing")}</p>
      <p className="text-gray-400 text-xs">{t("tile.catalogCompare")}</p>
    </div>
  );
}

export default TileAnalysisLoading;
