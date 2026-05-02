/**
 * @param {unknown} err - axios error or raw response data
 * @param {string} [fallback]
 */
export function getApiErrorMessage(err, fallback = "Something went wrong.") {
  const data = err?.response?.data ?? err;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.detail) return String(data.detail);
  if (data.error) return String(data.error);
  if (data.message) return String(data.message);

  const parts = [];
  for (const [key, val] of Object.entries(data)) {
    if (Array.isArray(val)) {
      parts.push(`${key}: ${val.join(" ")}`);
    } else if (val && typeof val === "object") {
      parts.push(`${key}: ${JSON.stringify(val)}`);
    } else {
      parts.push(`${key}: ${val}`);
    }
  }
  return parts.length ? parts.join(" ") : fallback;
}
