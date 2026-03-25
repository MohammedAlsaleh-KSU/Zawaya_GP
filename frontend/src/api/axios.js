// Import axios library (used to send API requests)
import axios from "axios";

// Create a reusable axios instance
const api = axios.create({
  // Base URL of the backend API
  baseURL: import.meta.env.VITE_API_URL,

  // Default headers sent with requests
  headers: {
    "Content-Type": "application/json",
  },
});

// Export it so other files can use it
export default api;
