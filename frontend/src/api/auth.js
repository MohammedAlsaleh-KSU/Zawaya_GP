// Import the axios instance we created earlier
import api from "./axios";

export function buildUserFromBackend(rawUser = {}) {
  if (!rawUser) return null;
  const role = rawUser.is_designer
    ? "designer"
    : rawUser.is_customer
      ? "customer"
      : rawUser.is_vendor
        ? "vendor"
        : "";

  return {
    id: rawUser.id ?? null,
    name: rawUser.username ?? "",
    email: rawUser.email ?? "",
    role,
  };
}

export const loginUser = ({ username, password }) => {
  return api.post("/auth/login/", { username, password });
};

export const getMe = () => {
  return api.get("/auth/me/");
};

/*
Register new user

Sends signup data to backend.
Example endpoint:
POST /api/register
*/
export const registerUser = (userData) => {
  return api.post("/auth/register/", userData);
};
