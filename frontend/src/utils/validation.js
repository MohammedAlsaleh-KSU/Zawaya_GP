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
  }

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }

  return errors;
}

