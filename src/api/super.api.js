import { api } from "./axios";

export const superApi = {
  // Dashboard & platform
  dashboard: () => api.get("/super/dashboard"),
  revenue: () => api.get("/super/revenue"),
  auditLog: (params = {}) => api.get("/super/audit-log", { params }),

  // Condominiums
  listCondos: (params = {}) => api.get("/super/condos", { params }),
  getCondo: (id) => api.get(`/super/condos/${id}`),
  getCondoSummary: (id) => api.get(`/super/condos/${id}/summary`),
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

  // Super Admin payments across all condos (new route from backend)
  listSuperPayments: (params = {}) => api.get("/super/payments", { params }),

  // Announcements CRUD (Super Admin)
  listSuperAnnouncements: (params = {}) =>
    api.get("/super/announcements", { params }),
  createSuperAnnouncement: (payload) =>
    api.post("/super/announcements", payload),
  updateSuperAnnouncement: (id, payload) =>
    api.patch(`/super/announcements/${id}`, payload),
  deleteSuperAnnouncement: (id) =>
    api.delete(`/super/announcements/${id}`),

  // Fallback public/condo announcement list (read-only)
  listAnnouncements: (params = {}) => api.get("/announcements", { params }),
};