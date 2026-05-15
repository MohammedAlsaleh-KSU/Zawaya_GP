import { ROLES } from "./roles";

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
    errors.username = "Username is required.";
  }

  if (!password.trim()) {
    errors.password = "Password is required.";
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
    errors.username = "Username is required.";
  }

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password.trim()) {
    errors.password = "Password is required.";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  if (!role) {
    errors.role = "Role is required.";
  }

  if (role === ROLES.VENDOR && !(companyName || "").trim()) {
    errors.companyName = "Company name is required for supplier accounts.";
  }

  return errors;
}

export function validateProfileForm({ username, email }) {
  const errors = {};

  if (!username.trim()) {
    errors.username = "Username is required.";
  } else if (username.trim().length < 3) {
    errors.username = "Username must be at least 3 characters.";
  }

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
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
    errors.currentPassword = "Enter your current password.";
  }
  if (!newPassword) {
    errors.newPassword = "Enter a new password.";
  } else if (newPassword.length < 8) {
    errors.newPassword = "Password must be at least 8 characters.";
  }
  if (!confirmPassword) {
    errors.confirmPassword = "Confirm your new password.";
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }
  if (
    currentPassword &&
    newPassword &&
    currentPassword === newPassword
  ) {
    errors.newPassword = "New password must be different from your current password.";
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

