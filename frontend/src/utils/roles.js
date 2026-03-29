export const ROLES = {
  CUSTOMER: "customer",
  DESIGNER: "designer",
  VENDOR: "vendor",
};

export function normalizeRole(role) {
  if (role && typeof role === "object") {
    if (role.is_designer) return ROLES.DESIGNER;
    if (role.is_customer) return ROLES.CUSTOMER;
    if (role.is_vendor) return ROLES.VENDOR;
  }
  const source = String(role || "").toLowerCase();
  if (source.includes("designer") || source.includes("carpenter")) {
    return ROLES.DESIGNER;
  }
  if (source.includes("customer")) {
    return ROLES.CUSTOMER;
  }
  if (source.includes("vendor")) {
    return ROLES.VENDOR;
  }
  return "";
}

