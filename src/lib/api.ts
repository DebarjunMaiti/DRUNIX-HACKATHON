import type {
  AdminDashboardStats,
  AdminUserPublic,
  EventConfig,
  PaymentStatus,
  RegistrationRecord,
} from '../shared/types';

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const rec = (data ?? {}) as { error?: string; code?: string };
    throw new ApiError(rec.error || `Request failed (${res.status})`, res.status, rec.code);
  }
  return data as T;
}

export const api = {
  getConfig: () => requestJson<EventConfig>('/api/config'),

  createRegistration: (payload: unknown) =>
    requestJson<RegistrationRecord>('/api/registrations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRegistration: (regId: string, token?: string, adminToken?: string) => {
    const qs = token ? `?token=${encodeURIComponent(token)}` : '';
    const headers: Record<string, string> = {};
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
    return requestJson<RegistrationRecord>(`/api/registrations/${encodeURIComponent(regId)}${qs}`, {
      headers,
    });
  },

  createPaymentOrder: (registrationId: string, receiptToken: string) =>
    requestJson<{
      orderId: string;
      amountPaise: number;
      currency: 'INR';
      keyId: string;
      mode: 'test' | 'live';
    }>('/api/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ registrationId, receiptToken }),
    }),

  verifyPayment: (payload: {
    registrationId: string;
    receiptToken: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    requestJson<{ verified: boolean; registration: RegistrationRecord }>('/api/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  markPaymentAttempt: (payload: {
    registrationId: string;
    receiptToken: string;
    status: 'CANCELLED' | 'FAILED';
    reason?: string;
  }) =>
    requestJson<RegistrationRecord | null>('/api/payments/mark-attempt', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminAuthStatus: () =>
    requestJson<{ setupRequired: boolean; envConfigured: boolean; databaseMode: 'mongodb' | 'memory' }>(
      '/api/admin/auth-status'
    ),

  bootstrapAdmin: (payload: { name: string; email: string; password: string }) =>
    requestJson<{ token: string; admin: AdminUserPublic }>('/api/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  loginAdmin: (payload: { email: string; password: string }) =>
    requestJson<{ token: string; admin: AdminUserPublic }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminOverview: (token: string) =>
    requestJson<{ stats: AdminDashboardStats; config: EventConfig }>('/api/admin/overview', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  getAdminRegistrations: (token: string, search: string, status: string) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status && status !== 'ALL') params.set('status', status);
    return requestJson<{ registrations: RegistrationRecord[] }>(
      `/api/admin/registrations?${params.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
  },

  updateAdminRegistration: (
    token: string,
    regId: string,
    payload: { paymentStatus: PaymentStatus; adminNotes?: string }
  ) =>
    requestJson<{ registration: RegistrationRecord }>(
      `/api/admin/registrations/${encodeURIComponent(regId)}`,
      {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }
    ),

  updateAdminConfig: (token: string, payload: Partial<EventConfig>) =>
    requestJson<EventConfig>('/api/admin/config', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  downloadCsv: async (token: string) => {
    const res = await fetch('/api/admin/export.csv', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new ApiError('Unable to export CSV right now.', res.status);
    return res.blob();
  },

  downloadReceiptPdf: async (
    regId: string,
    type: 'registration' | 'payment',
    receiptToken?: string,
    adminToken?: string
  ) => {
    const params = new URLSearchParams({ type });
    if (receiptToken) params.set('token', receiptToken);
    const headers: Record<string, string> = {};
    if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
    const res = await fetch(`/api/registrations/${encodeURIComponent(regId)}/receipt.pdf?${params.toString()}`, {
      headers,
    });
    if (!res.ok) throw new ApiError('Unable to generate PDF receipt.', res.status);
    return res.blob();
  },
};
