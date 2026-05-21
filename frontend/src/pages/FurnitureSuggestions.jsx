import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Card from "../components/Card";
import Button from "../components/Button";
import RoomPhotoUpload from "../components/furniture/RoomPhotoUpload";
import RoomPhotoPreview from "../components/furniture/RoomPhotoPreview";
import FurnitureGeneratingLoading from "../components/furniture/FurnitureGeneratingLoading";
import FurnitureItemCard from "../components/furniture/FurnitureItemCard";
import FurnitureItemDetailModal from "../components/furniture/FurnitureItemDetailModal";
import { generateRoomImage } from "../api/ai";
import {
  createImagePreviewUrl,
  revokeImagePreviewUrl,
  validateImageFile,
} from "../utils/imageUpload";
import { getApiErrorMessage } from "../utils/apiErrors";
import { useNotification } from "../context/NotificationContext";

/** Theme values must match `services.Theme` rows (see import/download commands). */
const THEME_VALUES = ["Modern", "Classic", "Neo Classic"];

const ROOM_CONFIG = [
  { value: "Living Room", labelKey: "furniture.livingRoom", comingSoon: false },
  { value: "Bedroom", labelKey: "furniture.bedroom", comingSoon: true },
  { value: "Kitchen", labelKey: "furniture.kitchen", comingSoon: true },
];

function FurnitureSuggestions() {
  const { t, i18n } = useTranslation();
  const { error: notifyError } = useNotification();

  const themeOptions = useMemo(
    () =>
      THEME_VALUES.map((value) => ({
        value,
        label:
          value === "Modern"
            ? t("furniture.modern")
            : value === "Classic"
              ? t("furniture.classic")
              : t("furniture.neoClassic"),
      })),
    [t, i18n.language],
  );

  const roomOptions = useMemo(
    () =>
      ROOM_CONFIG.map((r) => ({
        ...r,
        label: t(r.labelKey),
      })),
    [t, i18n.language],
  );
  const [phase, setPhase] = useState(
    /** @type {'upload' | 'preview' | 'preferences' | 'generating' | 'results'} */ (
      "upload"
    ),
  );
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [genError, setGenError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [roomType, setRoomType] = useState("Living Room");
  const [theme, setTheme] = useState("Modern");
  const [budget, setBudget] = useState("");
  const [result, setResult] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const previewObjectUrlRef = useRef(null);

  function releasePreviewUrl() {
    if (previewObjectUrlRef.current) {
      revokeImagePreviewUrl(previewObjectUrlRef.current);
      previewObjectUrlRef.current = null;
    }
  }

  useEffect(() => () => releasePreviewUrl(), []);

  const resetAll = useCallback(() => {
    releasePreviewUrl();
    setPhase("upload");
    setFile(null);
    setPreviewUrl(null);
    setUploadError("");
    setGenError("");
    setFieldErrors({});
    setRoomType("Living Room");
    setTheme("Modern");
    setBudget("");
    setResult(null);
    setDetailItem(null);
  }, []);

  function handleFileChosen(rawFile) {
    setUploadError("");
    setGenError("");
    const v = validateImageFile(rawFile);
    if (!v.ok) {
      setUploadError(v.error);
      return;
    }
    releasePreviewUrl();
    const url = createImagePreviewUrl(v.file);
    previewObjectUrlRef.current = url;
    setPreviewUrl(url);
    setFile(v.file);
    setPhase("preview");
  }

  function handleChooseDifferent() {
    releasePreviewUrl();
    setFile(null);
    setPreviewUrl(null);
    setUploadError("");
    setGenError("");
    setFieldErrors({});
    setResult(null);
    setDetailItem(null);
    setPhase("upload");
  }

  function validatePreferences() {
    const next = {};
    if (!roomType?.trim()) {
      next.room_type = t("furniture.roomTypeRequired");
    } else if (roomType !== "Living Room") {
      next.room_type = t("furniture.onlyLivingRoom");
    }
    if (!theme?.trim()) {
      next.theme = t("furniture.styleRequired");
    }
    const budgetNum = Number(budget);
    if (budget === "" || Number.isNaN(budgetNum)) {
      next.budget = t("furniture.budgetRequired");
    } else if (budgetNum <= 0) {
      next.budget = t("furniture.budgetPositive");
    }
    return next;
  }

  async function runGeneration() {
    if (!file) return;
    const nextErr = validatePreferences();
    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) {
      notifyError(t("furniture.fixForm"));
      return;
    }

    setGenError("");
    setPhase("generating");
    try {
      const { data } = await generateRoomImage({
        file,
        theme: theme.trim(),
        room_type: roomType.trim(),
        budget: Number(budget),
      });
      setResult(data);
      setPhase("results");
      const items = data?.selected_items;
      if (!Array.isArray(items) || items.length === 0) {
        notifyError(t("furniture.noItems"));
      }
    } catch (err) {
      const message = getApiErrorMessage(err, t("furniture.generateFailed"));
      setGenError(message);
      setPhase("preferences");
      notifyError(message);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900">
          {t("furniture.title")}
        </h1>
        <p className="mt-2 text-gray-600 text-sm max-w-2xl">
          {t("furniture.subtitle")}
        </p>
      </div>

      <Card>
        {phase === "upload" && (
          <RoomPhotoUpload onFile={handleFileChosen} error={uploadError} />
        )}

        {phase === "preview" && previewUrl && (
          <RoomPhotoPreview
            previewUrl={previewUrl}
            onContinue={() => {
              setGenError("");
              setPhase("preferences");
            }}
            onChooseDifferent={handleChooseDifferent}
          />
        )}

        {phase === "preferences" && previewUrl && (
          <div className="space-y-6">
            <div className="rounded-lg overflow-hidden border border-gray-200 bg-gray-50 max-h-40 flex justify-center">
              <img
                src={previewUrl}
                alt=""
                className="max-h-40 object-contain"
              />
            </div>

            {genError ? (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                <p className="font-medium">{t("furniture.generationFailed")}</p>
                <p className="mt-1">{genError}</p>
                <div className="mt-3">
                  <Button type="button" onClick={runGeneration}>
                    {t("common.retry")}
                  </Button>
                </div>
              </div>
            ) : null}

            <p className="text-xs text-gray-500">
              {t("furniture.roomBundlesHint", {
                room: t("furniture.livingRoom"),
                others: t("furniture.othersComingSoon"),
              })}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  {t("furniture.roomType")}
                </label>
                <select
                  value={roomType}
                  onChange={(e) => {
                    const opt = roomOptions.find((r) => r.value === e.target.value);
                    if (opt?.comingSoon) return;
                    setRoomType(e.target.value);
                  }}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                >
                  {roomOptions.map((r) => (
                    <option key={r.value} value={r.value} disabled={r.comingSoon}>
                      {r.label}
                      {r.comingSoon ? t("furniture.comingSoonSuffix") : ""}
                    </option>
                  ))}
                </select>
                {fieldErrors.room_type ? (
                  <p className="text-sm text-red-600">
                    {fieldErrors.room_type}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  {t("furniture.styleTheme")}
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                >
                  {themeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.theme ? (
                  <p className="text-sm text-red-600">{fieldErrors.theme}</p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                {t("furniture.budgetSar")}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder={t("furniture.budgetPlaceholder")}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
              />
              {fieldErrors.budget ? (
                <p className="text-sm text-red-600">{fieldErrors.budget}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={runGeneration}>
                {t("furniture.generateDesign")}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setGenError("");
                  setFieldErrors({});
                  setPhase("preview");
                }}
              >
                {t("furniture.backToPhoto")}
              </Button>
            </div>
          </div>
        )}

        {phase === "generating" && <FurnitureGeneratingLoading />}

        {phase === "results" && result && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-medium text-gray-900">
                {t("furniture.stagedRoom")}
              </h2>
              <Button type="button" variant="secondary" onClick={resetAll}>
                {t("furniture.startOver")}
              </Button>
            </div>

            {result.generated_image_url ? (
              <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={result.generated_image_url}
                  alt="AI staged room"
                  className="w-full max-h-[min(70vh,560px)] object-contain mx-auto"
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                {t("furniture.noGeneratedImage")}
              </p>
            )}

            <div>
              <h3 className="text-base font-medium text-gray-900 mb-2">
                {t("furniture.furnitureInDesign")}
              </h3>
              {result.furniture_placed ? (
                <p className="text-sm text-gray-600 mb-4">
                  {result.furniture_placed}
                </p>
              ) : null}
              {Array.isArray(result.selected_items) &&
              result.selected_items.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {result.selected_items.map((item) => (
                    <li key={item.id}>
                      <FurnitureItemCard
                        item={item}
                        onSelect={() => setDetailItem(item)}
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500">
                  {t("furniture.noItemsReturned")}
                </p>
              )}
            </div>
          </div>
        )}
      </Card>

      <FurnitureItemDetailModal
        open={!!detailItem}
        onClose={() => setDetailItem(null)}
        item={detailItem}
      />
    </div>
  );
}

export default FurnitureSuggestions;
