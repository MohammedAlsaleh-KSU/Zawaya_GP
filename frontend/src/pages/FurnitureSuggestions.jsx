import { useCallback, useEffect, useRef, useState } from "react";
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

/** Theme names must match `services.Theme` rows (see import/download commands). */
const THEME_OPTIONS = ["Modern", "Classic", "Neo Classic"];

/** Room types — backend currently builds furniture bundles for Living Room only. */
const ROOM_OPTIONS = ["Living Room", "Bedroom", "Kitchen"];

function FurnitureSuggestions() {
  const { error: notifyError } = useNotification();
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
  const [fastGeneration, setFastGeneration] = useState(true);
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
    setFastGeneration(true);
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
      next.room_type = "Room type is required.";
    }
    if (!theme?.trim()) {
      next.theme = "Style is required.";
    }
    const budgetNum = Number(budget);
    if (budget === "" || Number.isNaN(budgetNum)) {
      next.budget = "Budget is required and must be a number.";
    } else if (budgetNum <= 0) {
      next.budget = "Budget must be greater than zero.";
    }
    return next;
  }

  async function runGeneration() {
    if (!file) return;
    const nextErr = validatePreferences();
    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) {
      notifyError("Please fix the form before generating.");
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
        fast: fastGeneration,
      });
      setResult(data);
      setPhase("results");
      const items = data?.selected_items;
      if (!Array.isArray(items) || items.length === 0) {
        notifyError(
          "No furniture items were selected for this room and style. Try Living Room with a budget that fits your catalog.",
        );
      }
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Could not generate the room. Please try again.",
      );
      setGenError(message);
      setPhase("preferences");
      notifyError(message);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900">
          Smart furniture suggestions
        </h1>
        <p className="mt-2 text-gray-600 text-sm max-w-2xl">
          Upload a room photo, choose style and budget, and get an AI-staged
          image plus a list of matching furniture from the catalog.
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
                <p className="font-medium">Generation failed</p>
                <p className="mt-1">{genError}</p>
                <div className="mt-3">
                  <Button type="button" onClick={runGeneration}>
                    Retry
                  </Button>
                </div>
              </div>
            ) : null}

            <p className="text-xs text-gray-500">
              The server picks furniture bundles from the database; bundle logic
              currently targets <strong>Living Room</strong> items. Other room
              types may return fewer or no pieces until the catalog supports
              them.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-700">
                  Room type
                </label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                >
                  {ROOM_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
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
                  Style (theme)
                </label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
                >
                  {THEME_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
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
                Max budget (SAR)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="e.g. 15000"
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black/20 focus:border-gray-400"
              />
              {fieldErrors.budget ? (
                <p className="text-sm text-red-600">{fieldErrors.budget}</p>
              ) : null}
            </div>

            <label className="flex items-start gap-2 cursor-pointer max-w-xl">
              <input
                type="checkbox"
                className="mt-1 rounded border-gray-300"
                checked={fastGeneration}
                onChange={(e) => setFastGeneration(e.target.checked)}
              />
              <span className="text-sm text-gray-600">
                <span className="font-medium text-gray-800">
                  Faster generation
                </span>
                — skips an extra AI “room analysis” step before drawing furniture.
                Usually quicker; turn off if walls or perspective drift in the
                result.
              </span>
            </label>

            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={runGeneration}>
                Generate design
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
                Back to photo
              </Button>
            </div>
          </div>
        )}

        {phase === "generating" && <FurnitureGeneratingLoading />}

        {phase === "results" && result && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-medium text-gray-900">
                Your staged room
              </h2>
              <Button type="button" variant="secondary" onClick={resetAll}>
                Start over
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
                No generated image URL returned.
              </p>
            )}

            <div>
              <h3 className="text-base font-medium text-gray-900 mb-2">
                Furniture in this design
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
                  No furniture items were returned for this request.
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
