import { useCallback, useEffect, useRef, useState } from "react";
import Card from "../components/Card";
import Button from "../components/Button";
import TileImageUpload from "../components/tile/TileImageUpload";
import TileImagePreview from "../components/tile/TileImagePreview";
import TileAnalysisLoading from "../components/tile/TileAnalysisLoading";
import TileResultsGrid from "../components/tile/TileResultsGrid";
import TileDetailModal from "../components/tile/TileDetailModal";
import { tileMatch } from "../api/ai";
import {
  createImagePreviewUrl,
  revokeImagePreviewUrl,
  validateImageFile,
} from "../utils/imageUpload";
import { getApiErrorMessage } from "../utils/apiErrors";
import { useNotification } from "../context/NotificationContext";

function TileMatching() {
  const { error: notifyError } = useNotification();
  const [phase, setPhase] = useState(
    /** @type {'upload' | 'preview' | 'loading' | 'results'} */ ("upload")
  );
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [results, setResults] = useState([]);
  const [detailRow, setDetailRow] = useState(null);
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
    setAnalysisError("");
    setResults([]);
    setDetailRow(null);
  }, []);

  function handleFileChosen(rawFile) {
    setUploadError("");
    setAnalysisError("");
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

  async function runAnalysis() {
    if (!file) return;
    setAnalysisError("");
    setPhase("loading");
    try {
      const { data } = await tileMatch(file);
      const list = Array.isArray(data?.results) ? data.results : [];
      setResults(list);
      setPhase("results");
      if (list.length === 0) {
        notifyError("No similar tiles were returned. Try another photo.");
      }
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Tile matching failed. Please try again."
      );
      setAnalysisError(message);
      setPhase("preview");
      notifyError(message);
    }
  }

  function handleChooseDifferent() {
    releasePreviewUrl();
    setFile(null);
    setPreviewUrl(null);
    setAnalysisError("");
    setUploadError("");
    setResults([]);
    setDetailRow(null);
    setPhase("upload");
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900">
          AI Tile Matching
        </h1>
        <p className="mt-2 text-gray-600 text-sm max-w-2xl">
          Upload a photo of your tile. We will find the closest matches from our
          catalog and rank them by visual similarity.
        </p>
      </div>

      <Card>
        {phase === "upload" && (
          <TileImageUpload
            onFile={handleFileChosen}
            error={uploadError}
          />
        )}

        {phase === "preview" && previewUrl && (
          <div className="space-y-4">
            {analysisError ? (
              <div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                role="alert"
              >
                <p className="font-medium">Analysis could not complete</p>
                <p className="mt-1">{analysisError}</p>
                <div className="mt-3">
                  <Button type="button" onClick={runAnalysis}>
                    Retry
                  </Button>
                </div>
              </div>
            ) : null}
            <TileImagePreview
              previewUrl={previewUrl}
              onAnalyze={runAnalysis}
              onChooseDifferent={handleChooseDifferent}
              disabled={false}
            />
          </div>
        )}

        {phase === "loading" && <TileAnalysisLoading />}

        {phase === "results" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-medium text-gray-900">
                Similar tiles
              </h2>
              <Button type="button" variant="secondary" onClick={resetAll}>
                New search
              </Button>
            </div>
            <TileResultsGrid
              results={results}
              onSelect={(row) => setDetailRow(row)}
            />
          </div>
        )}
      </Card>

      <TileDetailModal
        open={!!detailRow}
        onClose={() => setDetailRow(null)}
        row={detailRow}
      />
    </div>
  );
}

export default TileMatching;
