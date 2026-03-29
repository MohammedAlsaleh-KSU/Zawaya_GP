// Import the axios instance
import api from "./axios";

/*
Get the current user's profile

Backend example:
GET /api/profile
*/
export const getProfile = () => {
  return api.get("/auth/profile/");
};

/*
Update user profile

Backend example:
PUT /api/profile
*/
export const updateProfile = (profileData) => {
  return api.put("/auth/profile/", profileData);
};
