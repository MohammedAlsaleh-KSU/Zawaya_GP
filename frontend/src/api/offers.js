// Import the shared axios instance
import api from "./axios";

/*
Submit an offer for a design request
Used by designers/carpenters
Example backend:
POST /api/offers
*/
export const submitOffer = (offerData) => {
  return api.post("/offers", offerData);
};

/*
Get offers for a specific request
Customer views offers they received
Example backend:
GET /api/offers/:requestId
*/
export const getOffers = (requestId) => {
  return api.get(`/offers/${requestId}`);
};

/*
Accept an offer
Customer selects one offer
Example backend:
PUT /api/offers/:offerId/accept
*/
export const acceptOffer = (offerId) => {
  return api.put(`/offers/${offerId}/accept`);
};
