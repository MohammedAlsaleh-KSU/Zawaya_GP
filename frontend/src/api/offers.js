// Import the shared axios instance
import api from "./axios";

const SERVICES = "/api/services";

/*
Submit an offer for a design request
POST /api/services/offer/submit/
Body: { request, price, expected_time, message }
*/
export const submitOffer = (offerData) => {
  return api.post(`${SERVICES}/offer/submit/`, offerData);
};

/*
Accept an offer (customer)
POST /api/services/offer/:proposalId/accept/
*/
export const acceptOffer = (proposalId) => {
  return api.post(`${SERVICES}/offer/${proposalId}/accept/`);
};

export const getMyProposals = () => {
  return api.get(`${SERVICES}/my-proposals/`);
};

export const approveDesign = (requestId) => {
  return api.post(`${SERVICES}/requests/${requestId}/approve/`);
};

export const rejectDesign = (requestId) => {
  return api.post(`${SERVICES}/requests/${requestId}/reject/`);
};

export const raiseCustomerDispute = (requestId, message) => {
  return api.post(`${SERVICES}/requests/${requestId}/dispute/`, { message });
};

export const deliverDesign = (requestId) => {
  return api.post(`${SERVICES}/requests/${requestId}/deliver/`);
};

export const raiseDesignerDispute = (requestId, message) => {
  return api.post(`${SERVICES}/requests/${requestId}/designer-dispute/`, {
    message,
  });
};
