// Import axios library (used to send API requests)
import axios from "axios";
import { clearSession } from "../utils/session";

// Create a reusable axios instance
const api = axios.create({
  // Base URL of the backend API
  baseURL: import.meta.env.VITE_API_URL,

  // Default headers sent with requests
  headers: {
    "Content-Type": "application/json",
  },
});

// For FormData uploads, pass headers: { "Content-Type": undefined } on the
// request so the browser sets multipart boundaries (see requests.js, ai.js).

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const hadAuth = Boolean(api.defaults.headers.common.Authorization);
    if (status === 401 && hadAuth) {
      clearSession();
      delete api.defaults.headers.common.Authorization;
      const path = window.location.pathname;
      if (path !== "/login" && path !== "/signup") {
        window.location.assign("/login");
      }
    }
    return Promise.reject(error);
  }
);

// Export it so other files can use it
export default api;
