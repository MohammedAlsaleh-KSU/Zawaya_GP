import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { IMAGE_UPLOAD_ACCEPT } from "../../utils/imageUpload";

const acceptAttr = IMAGE_UPLOAD_ACCEPT.join(",");

/**
 * @param {{ onFile: (file: File) => void, disabled?: boolean, error?: string }} props
 */
function RoomPhotoUpload({ onFile, disabled = false, error = "" }) {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  function pickFile(file) {
    if (disabled || !file) return;
    onFile(file);
  }

  function handleInputChange(e) {
    const f = e.target.files?.[0];
    if (f) pickFile(f);
    e.target.value = "";
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const f = e.dataTransfer.files?.[0];
    if (f) pickFile(f);
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (!disabled) inputRef.current?.click();
          }
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`
          border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors
          ${isDragging ? "border-black bg-gray-50" : "border-gray-300 hover:border-gray-400"}
          ${disabled ? "opacity-50 pointer-events-none" : ""}
        `}
      >
        <p className="text-gray-700 font-medium">{t("furniture.dropRoomPhoto")}</p>
        <p className="text-sm text-gray-500 mt-2">{t("furniture.orClickRoom")}</p>
        <p className="text-xs text-gray-400 mt-4">
          {t("tile.fileHint", { mb: Math.round(5) })}
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        className="hidden"
        disabled={disabled}
        onChange={handleInputChange}
      />

      {error ? (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default RoomPhotoUpload;
