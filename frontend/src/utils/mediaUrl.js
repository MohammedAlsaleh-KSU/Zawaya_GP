/**
 * Turn a relative media path from the API into an absolute URL for <img src>.
 * @param {string|null|undefined} pathOrUrl
 * @returns {string|null}
 */
export function resolveMediaUrl(pathOrUrl) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;

  const apiBase = import.meta.env.VITE_API_URL || "";
  const origin = apiBase.replace(/\/api\/?$/i, "");
  if (!origin) return pathOrUrl;

  if (pathOrUrl.startsWith("/")) return `${origin}${pathOrUrl}`;
  return `${origin}/${pathOrUrl}`;
}
