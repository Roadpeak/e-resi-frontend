import { apiClient } from './client';

export interface LinkedMethod {
  id: string;
  type: 'CARD' | 'PAYPAL' | 'MPESA';
  brand?: string | null;
  last4?: string | null;
  expMonth?: number | null;
  expYear?: number | null;
  cardholderName?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  country?: string | null;
  paypalEmail?: string | null;
  paypalAgreementId?: string | null;
  mpesaPhone?: string | null;
  verification: 'PENDING' | 'VERIFIED' | 'FAILED';
  isDefault: boolean;
  createdAt: string;
  sandbox?: boolean;
}

export interface BillingSummary {
  /** Set when the team made this account free: no listing fees are owed. */
  freeAccount?: { until: string | null } | null;
  feePerListing: number;
  currency: string;
  monthly: { liveCount: number; total: number };
  listings: { id: string; name: string; slug: string; status: string; monthlyFee: number }[];
  production: {
    pendingTotal: number;
    orders: { propertyId: string; name: string; serviceIds: string[]; total: number }[];
  };
  payments: {
    id: string; amount: number; currency: string; method: string;
    status: string; reference?: string | null;
    metadata?: { purpose?: string; reversed?: boolean } | null;
    createdAt: string;
  }[];
}

export const billingApi = {
  summary: () => apiClient.get<BillingSummary>('/billing/summary'),
  /** Whether the signed-in account is free (everything but production), and until when. */
  freeAccount: () => apiClient.get<{ freeAccount: { until: string | null } | null }>('/billing/free-account'),
  listMethods: () => apiClient.get<LinkedMethod[]>('/billing/methods'),
  /**
   * Begin card linking on Paystack's hosted checkout. Card details are entered
   * there, never here — which is what keeps this app out of PCI scope.
   */
  paystackStart: () =>
    apiClient.post<{ authorizationUrl: string; reference: string; testMode: boolean }>(
      '/billing/methods/paystack/start',
    ),

  paystackConfirm: (reference: string) =>
    apiClient.post<LinkedMethod>('/billing/methods/paystack/confirm', { reference }),
  paypalStart: () =>
    apiClient.post<{ approvalUrl: string; token: string; sandbox: boolean }>('/billing/methods/paypal/start'),
  paypalConfirm: (token: string) =>
    apiClient.post<LinkedMethod>('/billing/methods/paypal/confirm', { token }),
  payMpesa: (body: { phone: string; amountUsd: number; purpose?: string }) =>
    apiClient.post<{
      paymentId: string; status: string; amountKes: number; amountUsd: number;
      checkoutRequestId: string; sandbox: boolean;
    }>('/billing/pay/mpesa', body),
  setDefault: (id: string) => apiClient.patch<{ message: string }>(`/billing/methods/${id}/default`),
  remove: (id: string) => apiClient.delete<{ message: string }>(`/billing/methods/${id}`),

  /** Invoices and receipts for the signed-in account. */
  invoices: () => apiClient.get<Invoice[]>('/billing/invoices'),
  invoice: (id: string) => apiClient.get<Invoice>(`/billing/invoices/${id}`),

  /** Admin: every invoice, filterable. */
  allInvoices: (params: { status?: string; kind?: string; q?: string } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, v); });
    return apiClient.get<Invoice[]>(`/billing/invoices/all${qs.toString() ? `?${qs}` : ''}`);
  },
  /**
   * Pay an unpaid invoice.
   *
   * A usable saved card is charged outright — `paid: true` and there is
   * nothing to redirect to. Otherwise this returns a Paystack checkout URL to
   * send the browser to.
   */
  payInvoice: (id: string) =>
    apiClient.post<
      | { paid: true; chargedCard: { brand?: string | null; last4?: string | null } }
      | { paid: false; authorizationUrl: string; reference: string; testMode: boolean }
    >(`/billing/invoices/${id}/pay`),
  /** Confirm on return from Paystack. Idempotent — the webhook also settles it. */
  confirmInvoice: (id: string, reference: string) =>
    apiClient.post<{ number: string; amount: number; currency: string }>(
      `/billing/invoices/${id}/confirm`,
      { reference },
    ),
  /**
   * Send an M-Pesa STK push for exactly this invoice's total. KES only, and
   * under Safaricom's 250,000 transaction limit — the API rejects anything
   * else with a message naming the alternative. There is no confirm step:
   * Safaricom pushes the result to the API directly once the PIN is entered.
   */
  payInvoiceMpesa: (id: string, phone: string) =>
    apiClient.post<{
      checkoutRequestId: string; sandbox: boolean; invoiceNumber: string; amount: number;
    }>(`/billing/invoices/${id}/pay-mpesa`, { phone }),

  /** Admin: chase an unpaid invoice with a termination warning. */
  /** Public: listing-fee plans and prices (for the listing wizard). */
  listingPlans: () => apiClient.get<ListingPlansConfig>('/billing/listing-plans', { skipAuth: true }),
  /** Admin: listing-fee settings + counts. */
  adminListingPlans: () => apiClient.get<ListingPlansConfig & { counts: { pendingPayment: number; paused: number; pendingChanges: number } }>('/admin/billing/listing-plans'),
  /** Admin: change the default plan (owners get 7 days notice). */
  setDefaultListingPlan: (ownerType: 'DEVELOPER' | 'AGENT', plan: 'MONTHLY' | 'ONE_TIME') =>
    apiClient.post<{ plan: string; listingsNotified: number }>('/admin/billing/listing-plans/default', { ownerType, plan }),
  /** Admin: one listing's override (null = follow default). */
  setListingPlanOverride: (slug: string, override: 'MONTHLY' | 'ONE_TIME' | null) =>
    apiClient.patch<{ scheduled: boolean; plan?: string }>(`/admin/billing/listing-plans/properties/${slug}`, { override }),
  /** Admin: run the daily listing-fee job now. */
  runListingPlans: () => apiClient.post<Record<string, number>>('/admin/billing/listing-plans/run'),
  /** Admin: waive an unpaid monthly listing-fee invoice (passcode checked server-side, audited). */
  waiveInvoice: (id: string, body: { passcode: string; reason: string }) =>
    apiClient.post<Invoice>(`/admin/billing/invoices/${id}/waive`, body),
  remindInvoice: (id: string) => apiClient.post<Invoice>(`/billing/invoices/${id}/remind`),
  /** Admin: force the daily issue/overdue sweep. */
  dispatchInvoices: () =>
    apiClient.post<{ issued: number; markedOverdue: number }>('/billing/invoices/dispatch'),

  /** Admin: what a billing period collected. Period is YYYY-MM. */
  listingFeeReport: (period: string) =>
    apiClient.get<ListingFeeReport>(`/billing/listing-fees/${period}`),

  /** Admin: collect listing fees for a period. Idempotent. */
  runListingFees: (period: string) =>
    apiClient.post<ListingFeeRunSummary>(`/billing/listing-fees/${period}/run`),

  /** Admin: what an agent-fee period collected. Period is YYYY-MM. */
  agentFeeReport: (period: string) =>
    apiClient.get<AgentFeeReport>(`/billing/agent-fees/report/${period}`),

  /** Admin: collect agent listing fees for a period. Idempotent. */
  runAgentFees: (period: string) =>
    apiClient.post<AgentFeeRunSummary>(`/billing/agent-fees/${period}/run`),
};

export interface AgentFeeRunSummary {
  period: string;
  agentsConsidered: number;
  charged: number;
  failed: number;
  skipped: number;
  alreadyDone: number;
  totalCollected: number;
  currency: string;
}

export interface AdminAgentFeeRun {
  id: string;
  period: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'SKIPPED';
  reference?: string | null;
  failureText?: string | null;
  attempts: number;
  chargedAt?: string | null;
  graceEndsAt?: string | null;
  agent: { id: string; displayName: string; kind: 'COMPANY' | 'INDIVIDUAL' };
  invoice?: { number: string } | null;
}

export interface AgentFeeReport {
  period: string;
  totals: {
    collected: number; currency: string;
    paid: number; failed: number; pending: number; skipped: number;
  };
  runs: AdminAgentFeeRun[];
}

export interface InvoiceLine {
  description: string;
  quantity?: number;
  unitAmount?: number;
  amount: number;
}

export interface ListingPlansConfig {
  currency: string;
  developer: { enabled: boolean; plan: 'MONTHLY' | 'ONE_TIME'; monthly: number; oneTime: number };
  agent: {
    enabled: boolean; plan: 'MONTHLY' | 'ONE_TIME';
    monthly: { individual: number; company: number };
    oneTime: { individual: number; company: number };
    membershipEnabled: boolean;
  };
  honourOneTime: boolean;
  noticeDays: number;
  graceDays: number;
}

export interface Invoice {
  id: string;
  number: string;
  kind: 'SUBSCRIPTION' | 'PRODUCTION' | 'DOMAIN' | 'LISTING' | 'AGENT_SITE' | 'AGENT_TEMPLATE';
  status: 'DRAFT' | 'ISSUED' | 'OVERDUE' | 'PAID' | 'CANCELLED' | 'WAIVED';
  billedToName: string;
  billedToEmail: string;
  lineItems: InvoiceLine[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  currency: string;
  issuedAt?: string | null;
  dueAt: string;
  paidAt?: string | null;
  terminatesAt?: string | null;
  remindersSent: number;
  lastReminderAt?: string | null;
  notes?: string | null;
  /** Set on listing-fee invoices: the developer or agent fee run behind it. */
  listingFeeRunId?: string | null;
  agentFeeRunId?: string | null;
  /** Set when an admin waived it. */
  waivedAt?: string | null;
  waiverReason?: string | null;
  createdAt: string;
  receipt?: {
    id: string; number: string; amount: number; currency: string;
    method: string; reference?: string | null; paidAt: string;
  } | null;
  user?: { id: string; email: string } | null;
  property?: { name: string; slug: string } | null;
}

export interface ListingFeeRunSummary {
  period: string;
  developersConsidered: number;
  charged: number;
  failed: number;
  skipped: number;
  alreadyDone: number;
  totalCollected: number;
  currency: string;
}

export interface ListingFeeRun {
  id: string;
  period: string;
  listingCount: number;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'SKIPPED';
  reference?: string | null;
  failureText?: string | null;
  attempts: number;
  chargedAt?: string | null;
  developer: { id: string; companyName: string };
}

export interface ListingFeeReport {
  period: string;
  totals: {
    collected: number; currency: string;
    paid: number; failed: number; pending: number; skipped: number;
  };
  runs: ListingFeeRun[];
}
