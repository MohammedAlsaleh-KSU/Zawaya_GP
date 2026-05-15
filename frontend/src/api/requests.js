// Import axios instance
import api from "./axios";

const SERVICES = "/api/services";

/*
Create a new design request (multipart FormData: sketch_image, description, budget)
POST /api/services/request/create/
*/
export const createRequest = (formData) => {
  return api.post(`${SERVICES}/request/create/`, formData, {
    headers: { "Content-Type": undefined },
  });
};

/*
List open design requests (designers)
GET /api/services/requests/open/
*/
export const getOpenRequests = () => {
  return api.get(`${SERVICES}/requests/open/`);
};

/*
List current customer's requests (includes nested proposals)
GET /api/services/requests/mine/
*/
export const getMyRequests = () => {
  return api.get(`${SERVICES}/requests/mine/`);
};
