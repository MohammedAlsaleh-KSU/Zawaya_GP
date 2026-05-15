// Import shared axios instance
import api from "./axios";

const SERVICES = "/api/services";

/*
Tile similarity search — multipart form field "image"
POST /api/services/tile-match/
*/
export const tileMatch = (file) => {
  const formData = new FormData();
  formData.append("image", file);
  return api.post(`${SERVICES}/tile-match/`, formData, {
    headers: { "Content-Type": undefined },
  });
};

/*
Preview furniture bundle (no image) — query: theme, room_type, budget
GET /api/services/ai-furniture/bundle/
*/
export const getFurnitureBundle = (params) => {
  return api.get(`${SERVICES}/ai-furniture/bundle/`, { params });
};

/*
Room staging with Gemini — multipart: image, theme, room_type, budget
POST /api/services/ai-furniture/generate/
*/
export const generateRoomImage = ({
  file,
  theme,
  room_type,
  budget,
  fast = false,
}) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("theme", theme);
  formData.append("room_type", room_type);
  formData.append("budget", String(Number(budget)));
  if (fast) {
    formData.append("fast", "true");
  }
  return api.post(`${SERVICES}/ai-furniture/generate/`, formData, {
    headers: { "Content-Type": undefined },
    // Gemini image models often exceed 4–10+ minutes; 0 = no client-side limit
    timeout: 0,
  });
};
