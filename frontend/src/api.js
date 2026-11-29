const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '')

export async function request(path, { key, method = 'GET', body, idempotency } = {}) {
  const headers = { Accept: 'application/json' }
  if (key) headers['X-Api-Key'] = key
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (idempotency) headers['Idempotency-Key'] = idempotency
  const response = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.message || `Request failed (${response.status})`)
  return data
}

export const api = {
  me: key => request('/merchants/me', { key }),
  register: body => request('/merchants', { method: 'POST', body }),
  updateMe: (key, body) => request('/merchants/me', { key, method: 'PUT', body }),
  orders: key => request('/orders', { key }),
  order: (key, id) => request(`/orders/${encodeURIComponent(id)}`, { key }),
  createOrder: (key, body) => request('/orders/create', { key, method: 'POST', body }),
  payments: key => request('/payments', { key }),
  payment: (key, id) => request(`/payments/${encodeURIComponent(id)}`, { key }),
  createPayment: (key, body, idempotency) => request('/payments', { key, method: 'POST', body, idempotency }),
  processPayment: (key, id) => request(`/payments/${encodeURIComponent(id)}/process`, { key, method: 'POST' }),
  checkPayment: (key, id) => request(`/payments/${encodeURIComponent(id)}/check`, { key, method: 'POST' }),
  transactions: (key, filters = {}) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value))
    return request(`/transactions${query.size ? `?${query}` : ''}`, { key })
  },
  ledger: key => request('/transactions/ledger', { key }),
  refunds: key => request('/refunds', { key }),
  createRefund: (key, body, idempotency) => request('/refunds', { key, method: 'POST', body, idempotency }),
  settlements: key => request('/settlements', { key }),
  createSettlement: (key, idempotency) => request('/settlements', { key, method: 'POST', idempotency }),
  webhooks: key => request('/webhooks', { key }),
  retryWebhook: (key, id) => request(`/webhooks/${encodeURIComponent(id)}/retry`, { key, method: 'POST' }),
}
