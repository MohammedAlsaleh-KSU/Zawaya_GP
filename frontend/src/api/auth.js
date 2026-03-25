// Import the axios instance we created earlier
import api from "./axios";

/*
Login user

Sends login data to backend.
Example endpoint:
POST /api/login
*/
export const loginUser = (credentials) => {
  return api.post("/login", credentials);
};

/*
Register new user

Sends signup data to backend.
Example endpoint:
POST /api/register
*/
export const registerUser = (userData) => {
  return api.post("/register", userData);
};
