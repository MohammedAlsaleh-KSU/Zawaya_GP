// Import axios instance
import api from "./axios";

/*
Create a new design request
Customer posts furniture idea
Example backend:
POST /api/requests
*/
export const createRequest = (requestData) => {
  return api.post("/requests", requestData);
};

/*
Get all design requests
Designers/carpenters browse requests
Example backend:
GET /api/requests
*/
export const getRequests = () => {
  return api.get("/requests");
};

/*
Get requests created by current user
Customer dashboard
Example backend:
GET /api/requests/my
*/
export const getMyRequests = () => {
  return api.get("/requests/my");
};
