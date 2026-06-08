// src/services/api.js
import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,       // send session cookies
  headers: { 'Content-Type': 'application/json' },
})

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authAPI = {
  register : (data)  => api.post('/auth/register.php', data),
  login    : (data)  => api.post('/auth/login.php',    data),
  logout   : ()      => api.post('/auth/logout.php'),
  session  : ()      => api.get('/auth/logout.php'),
}

// ── Businesses ────────────────────────────────────────────────────────────────
export const businessesAPI = {
  getAll  : ()       => api.get('/businesses/index.php'),
  create  : (data)   => api.post('/businesses/index.php', data),
  update  : (data)   => api.put('/businesses/index.php', data),
  remove  : (id)     => api.delete(`/businesses/index.php?id=${id}`),
  uploadLogo: (formData) => api.post('/businesses/logo.php', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

// ── Clients ───────────────────────────────────────────────────────────────────
export const clientsAPI = {
  getAll : (params)  => api.get('/clients/index.php', { params }),
  create : (data)    => api.post('/clients/index.php', data),
  remove : (id)      => api.delete(`/clients/index.php?id=${id}`),
}

// ── Invoices ──────────────────────────────────────────────────────────────────
export const invoicesAPI = {
  getAll  : (params) => api.get('/invoices/index.php', { params }),
  getOne  : (id)     => api.get(`/invoices/single.php?id=${id}`),
  create  : (data)   => api.post('/invoices/index.php', data),
  remove  : (id)     => api.delete(`/invoices/single.php?id=${id}`),
}

// ── Payments ──────────────────────────────────────────────────────────────────
export const paymentsAPI = {
  record : (data)    => api.post('/payments/index.php', data),
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats : (params) => api.get('/dashboard/index.php', { params }),
}

export default api