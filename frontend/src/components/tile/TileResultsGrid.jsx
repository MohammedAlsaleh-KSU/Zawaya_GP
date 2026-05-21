import { useTranslation } from "react-i18next";

/**
 * @param {{ results: Array<{ rank: number, similarity: number, tile: object }>, onSelect: (row: object) => void }} props
 */
function TileResultsGrid({ results, onSelect }) {
  const { t } = useTranslation();

  if (!results?.length) {
    return (
      <p className="text-gray-500 text-sm text-center py-8">
        {t("tile.noMatches")}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {results.map((row) => {
        const tile = row.tile;
        const pct =
          typeof row.similarity === "number" ? Math.round(row.similarity) : "—";
        return (
          <li key={`${tile.id}-${row.rank}`}>
            <button
              type="button"
              onClick={() => onSelect(row)}
              className="w-full text-left bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:border-gray-400 hover:shadow transition-all focus:outline-none focus:ring-2 focus:ring-black/20"
            >
              <div className="aspect-square bg-gray-100 flex items-center justify-center">
                {tile.image_url ? (
                  <img
                    src={tile.image_url}
                    alt={tile.name || "Tile"}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-gray-400 text-sm">
                    {t("design.noImage")}
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="text-xs text-gray-500">
                  {t("tile.rank", { rank: row.rank })}
                </p>
                <p className="font-medium text-gray-900 line-clamp-2 text-sm mt-0.5">
                  {tile.name}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  {t("tile.match", { pct })}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default TileResultsGrid;
