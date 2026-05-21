import i18n from "../i18n";

/** Accepted image MIME types for sketch / tile-style uploads */
export const IMAGE_UPLOAD_ACCEPT = ["image/jpeg", "image/png", "image/webp"];

/** Default max file size (5 MB), aligned with tile matching rules */
export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

/**
 * @param {File|null|undefined} file
 * @param {{ maxBytes?: number, accept?: string[] }} [options]
 * @returns {{ ok: true, file: File } | { ok: false, error: string }}
 */
export function validateImageFile(file, options = {}) {
  const maxBytes = options.maxBytes ?? IMAGE_UPLOAD_MAX_BYTES;
  const accept = options.accept ?? IMAGE_UPLOAD_ACCEPT;

  if (!file) {
    return { ok: false, error: i18n.t("validation.chooseImage") };
  }
  if (!accept.includes(file.type)) {
    return {
      ok: false,
      error: i18n.t("validation.imageFormat"),
    };
  }
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: i18n.t("validation.imageMaxMb", {
        mb: Math.round(maxBytes / (1024 * 1024)),
      }),
    };
  }
  return { ok: true, file };
}

/**
 * @param {File} file
 * @returns {string} object URL — caller must revoke with revokeImagePreviewUrl
 */
export function createImagePreviewUrl(file) {
  return URL.createObjectURL(file);
}

/**
 * @param {string|null|undefined} url
 */
export function revokeImagePreviewUrl(url) {
  if (url) URL.revokeObjectURL(url);
}
