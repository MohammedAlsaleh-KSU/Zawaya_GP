import { ROLES } from "./roles";
import i18n from "../i18n";

export function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

export function isPositiveNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0;
}

export function validateLoginForm({ username, password }) {
  const errors = {};

  if (!username.trim()) {
    errors.username = i18n.t("validation.usernameRequired");
  }

  if (!password.trim()) {
    errors.password = i18n.t("validation.passwordRequired");
  }

  return errors;
}

export function validateSignupForm({
  username,
  email,
  password,
  role,
  companyName,
}) {
  const errors = {};

  if (!username.trim()) {
    errors.username = i18n.t("validation.usernameRequired");
  }

  if (!email.trim()) {
    errors.email = i18n.t("validation.emailRequired");
  } else if (!isValidEmail(email)) {
    errors.email = i18n.t("validation.emailInvalid");
  }

  if (!password.trim()) {
    errors.password = i18n.t("validation.passwordRequired");
  } else if (password.length < 8) {
    errors.password = i18n.t("validation.passwordMin8");
  }

  if (!role) {
    errors.role = i18n.t("validation.roleRequired");
  }

  if (role === ROLES.VENDOR && !(companyName || "").trim()) {
    errors.companyName = i18n.t("validation.companyRequired");
  }

  return errors;
}

export function validateProfileForm({ username, email }) {
  const errors = {};

  if (!username.trim()) {
    errors.username = i18n.t("validation.usernameRequired");
  } else if (username.trim().length < 3) {
    errors.username = i18n.t("validation.usernameMin3");
  }

  if (!email.trim()) {
    errors.email = i18n.t("validation.emailRequired");
  } else if (!isValidEmail(email)) {
    errors.email = i18n.t("validation.emailInvalid");
  }

  return errors;
}

export function validatePasswordChangeForm({
  currentPassword,
  newPassword,
  confirmPassword,
}) {
  const errors = {};

  if (!currentPassword) {
    errors.currentPassword = i18n.t("validation.currentPassword");
  }
  if (!newPassword) {
    errors.newPassword = i18n.t("validation.newPassword");
  } else if (newPassword.length < 8) {
    errors.newPassword = i18n.t("validation.passwordMin8");
  }
  if (!confirmPassword) {
    errors.confirmPassword = i18n.t("validation.confirmPassword");
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = i18n.t("validation.passwordsMismatch");
  }
  if (
    currentPassword &&
    newPassword &&
    currentPassword === newPassword
  ) {
    errors.newPassword = i18n.t("validation.passwordMustDiffer");
  }

  return errors;
}

/** Map DRF validation errors { field: ["msg"] } to { field: "msg" }. */
export function mapApiFieldErrors(data) {
  if (!data || typeof data !== "object") return {};
  const errors = {};
  for (const [key, val] of Object.entries(data)) {
    if (key === "detail" || key === "message") continue;
    if (Array.isArray(val) && val.length) {
      errors[key] = String(val[0]);
    } else if (typeof val === "string") {
      errors[key] = val;
    }
  }
  return errors;
}
