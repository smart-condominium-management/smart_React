import { api } from "./axios";

export const superApi = {
  // Dashboard
  dashboard: () => api.get("/super/dashboard"),

  // Condominiums
  listCondos: (params = {}) => api.get("/super/condos", { params }),
  getCondo: (id) => api.get(`/super/condos/${id}`),
  createCondo: (payload) => api.post("/super/condos", payload),
  updateCondo: (id, payload) => api.patch(`/super/condos/${id}`, payload),
  setCondoStatus: (id, status) =>
    api.post(`/super/condos/${id}/status`, { status }),
  assignAdmin: (id, payload) => api.post(`/super/condos/${id}/admin`, payload),
  removeAdmin: (id, userId) =>
    api.delete(`/super/condos/${id}/admins/${userId}`),

  // Promotions
  listPromotions: (params = {}) => api.get("/super/promotions", { params }),
  reviewPromotion: (id, payload) =>
    api.post(`/super/promotions/${id}/review`, payload),
  markPromotionPaid: (id) => api.post(`/super/promotions/${id}/mark-paid`),

  // Revenue & Audit
  revenue: () => api.get("/super/revenue"),
  auditLog: (params = {}) => api.get("/super/audit-log", { params }),
};