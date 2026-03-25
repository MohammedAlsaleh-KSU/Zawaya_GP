// Import shared axios instance
import api from "./axios";

/*
Tile similarity search
User uploads a tile image
Backend returns similar tiles
Example backend:
POST /api/ai/tile-match
*/
export const tileMatch = (imageData) => {
  return api.post("/ai/tile-match", imageData);
};

/*
AI furniture suggestion
User uploads room image + preferences
Backend returns AI-designed room
Example backend:
POST /api/ai/furniture-suggestion
*/
export const furnitureSuggestion = (data) => {
  return api.post("/ai/furniture-suggestion", data);
};
