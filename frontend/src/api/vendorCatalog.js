import api from "./axios";

const V = "/api/services/vendor";

export function getVendorCatalogMeta() {
  return api.get(`${V}/catalog/meta/`);
}

export function listVendorTiles() {
  return api.get(`${V}/tiles/`);
}

export function createVendorTile(formData) {
  return api.post(`${V}/tiles/`, formData, {
    headers: { "Content-Type": undefined },
  });
}

export function updateVendorTile(id, formData) {
  return api.patch(`${V}/tiles/${id}/`, formData, {
    headers: { "Content-Type": undefined },
  });
}

export function deleteVendorTile(id) {
  return api.delete(`${V}/tiles/${id}/`);
}

export function listVendorFurniture() {
  return api.get(`${V}/furniture/`);
}

export function createVendorFurniture(formData) {
  return api.post(`${V}/furniture/`, formData, {
    headers: { "Content-Type": undefined },
  });
}

export function updateVendorFurniture(id, formData) {
  return api.patch(`${V}/furniture/${id}/`, formData, {
    headers: { "Content-Type": undefined },
  });
}

export function deleteVendorFurniture(id) {
  return api.delete(`${V}/furniture/${id}/`);
}
