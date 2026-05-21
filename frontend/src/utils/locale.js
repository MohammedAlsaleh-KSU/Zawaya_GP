import i18n from "../i18n";

export function getAppLocale() {
  return i18n.language?.startsWith("ar") ? "ar-SA" : "en-US";
}

export function formatNumber(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n.toLocaleString(getAppLocale());
}

export function formatMoney(value) {
  const formatted = formatNumber(value);
  if (formatted == null) return null;
  return `${formatted} ${i18n.t("common.sar")}`;
}

export function formatDate(value, options) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(getAppLocale(), options);
}

export function formatDash() {
  return i18n.t("common.dash");
}
