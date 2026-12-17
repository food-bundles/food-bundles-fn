import createAxiosClient from "../hooks/axiosClient";

export interface IVoucherData {
  restaurantId: string;
  voucherType: "DISCOUNT_10" | "DISCOUNT_20" | "DISCOUNT_50" | "DISCOUNT_80" | "DISCOUNT_100";
  creditLimit: number;
  repaymentDays: number;
  minTransactionAmount?: number;
  maxTransactionAmount?: number;
  expiryDate?: string;
  loanId?: string;
}

export interface ILoanApplicationData {
  requestedAmount: number;
  purpose?: string;
  voucherDays?: number;
}

export interface IVoucherPaymentData {
  voucherId: string;
  orderId: string;
  originalAmount: number;
}

export interface IRepaymentData {
  amount: number;
  paymentMethod: string;
  paymentReference?: string;
  loanId: string;
  allocatedToPrincipal?: number;
  allocatedToServiceFee?: number;
  allocatedToPenalty?: number;
}

export interface ILoanApprovalData {
  approvedAmount: number;
  repaymentDays?: number;
  voucherType: string;
  notes?: string;
}

export const voucherService = {
  // Voucher Management
  createVoucher: async (voucherData: IVoucherData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers", voucherData);
    return response.data;
  },

  getAllVouchers: async (params?: {
    status?: string;
    restaurantId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers", { params });
    return response.data;
  },

  getVoucherById: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/${id}`);
    return response.data;
  },

  getVoucherByCode: async (voucherCode: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/code/${voucherCode}`);
    return response.data;
  },

  getMyVouchers: async (params?: { status?: string; activeOnly?: boolean }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/my-vouchers", { params });
    return response.data;
  },

  getRestaurantVouchers: async (
    restaurantId: string,
    params?: { status?: string; activeOnly?: boolean },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/vouchers/restaurant/${restaurantId}`,
      { params },
    );
    return response.data;
  },

  getAvailableVouchers: async (amount: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/available", {
      params: { amount },
    });
    return response.data;
  },

  updateVoucher: async (
    id: string,
    updateData: {
      status?: string;
      voucherType?: string;
      discountPercentage?: number;
      creditLimit?: number;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/${id}`, updateData);
    return response.data;
  },

  deactivateVoucher: async (id: string, reason?: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.delete(`/vouchers/${id}`, {
      data: { reason },
    });
    return response.data;
  },

  getVoucherTransactions: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/${id}/transactions`);
    return response.data;
  },

  // Loan Management
  applyForLoan: async (loanData: ILoanApplicationData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/loans/apply", loanData);
    return response.data;
  },

  getMyLoanApplications: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/loans/my-applications");
    return response.data;
  },

  getAllLoanApplications: async (params?: {
    status?: string;
    restaurantId?: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/loans/applications", {
      params,
    });
    return response.data;
  },

  getLoanApplicationById: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/loans/${id}`);
    return response.data;
  },

  approveLoan: async (id: string, approvalData: ILoanApprovalData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/vouchers/loans/${id}/approve`,
      approvalData,
    );
    return response.data;
  },

  disburseLoan: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/loans/${id}/disburse`);
    return response.data;
  },

  rejectLoan: async (id: string, reason?: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/loans/${id}/reject`, {
      reason,
    });
    return response.data;
  },

  acceptLoan: async (
    id: string,
    data: { acceptedAmount: number; paymentDays: number },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/vouchers/loans/${id}/accept`,
      data,
    );
    return response.data;
  },

  deleteLoanApplication: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.delete(`/vouchers/loans/${id}`);
    return response.data;
  },

  // Voucher Payments
  processVoucherPayment: async (paymentData: IVoucherPaymentData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      "/vouchers/checkout/voucher",
      paymentData,
    );
    return response.data;
  },

  // Repayment & Penalties
  makeRepayment: async (voucherId: string, repaymentData: IRepaymentData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/${voucherId}/repay`,
      repaymentData,
    );
    return response.data;
  },

  // Voucher Credit Repayment
  repayVoucherCredit: async (
    voucherId: string,
    paymentData: {
      amount: number;
      paymentMethod: "MOBILE_MONEY" | "CARD" | "BANK_TRANSFER";
      paymentReference?: string;
      phoneNumber?: string;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/${voucherId}/repay`,
      paymentData,
    );
    return response.data;
  },

  // Voucher Credit Top-up (pay extra = requested - approved)
  topUpVoucherCredit: async (
    voucherId: string,
    paymentData: {
      amount: number;
      paymentMethod:
        | "MOBILE_MONEY"
        | "CARD"
        | "CASH"
        | "BANK_TRANSFER";
      paymentReference?: string;
      phoneNumber?: string;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/${voucherId}/top-up`,
      paymentData,
    );
    return response.data;
  },

  verifyVoucherTopUp: async (topUpId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/top-ups/${topUpId}/verify`,
    );
    return response.data;
  },

  getOutstandingBalance: async (voucherId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/vouchers/${voucherId}/outstanding`,
    );
    return response.data;
  },

  getVoucherPenalties: async (voucherId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/${voucherId}/penalties`);
    return response.data;
  },

  calculatePenalties: async (loanId?: string, penaltyRatePerMonth?: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/penalties/calculate", {
      loanId,
      penaltyRatePerMonth,
    });
    return response.data;
  },

  waivePenalty: async (penaltyId: string, reason?: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/penalties/${penaltyId}/waive`,
      { reason },
    );
    return response.data;
  },

  // Credit Analytics
  getRestaurantCreditSummary: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/credit-summary");
    return response.data;
  },

  // New voucher card system (PAN-based)
  getMyVoucherCard: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/my-card");
    return response.data;
  },

  /**
   * Card application submit: `extractionId` (the certificate reading) plus only the editable fields
   * (business type, location, MoMo, owner code, consent; `ownerPhone` only when the reading asks for it).
   * No file and no business/owner details: the server takes those from the reading.
   */
  requestVoucherCard: async (application: FormData) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/card/request", application, { headers: { "Content-Type": "multipart/form-data" } });
    return response.data;
  },

  /** Where the customer sends their MoMo statement (MTN USSD + email) */
  /** The card application form's starting values (from the account, or a previous try) */
  getCardApplicationDraft: async (): Promise<{ data: CardApplicationDraft }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/application/draft");
    return response.data;
  },

  /**
   * Send the 6-digit code to the owner's phone from the certificate reading. `ownerPhone` is sent only when
   * the reading has `ownerPhoneRequired` (the certificate had no usable phone); otherwise the server ignores it.
   */
  sendCardOwnerCode: async (
    extractionId: string,
    ownerPhone?: string,
  ): Promise<{ message: string; data: { sentTo: string } }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/card/application/owner-code", {
      extractionId,
      ...(ownerPhone ? { ownerPhone } : {}),
    });
    return response.data;
  },

  /**
   * Upload the RDB certificate (PDF or photo) and read it. HTTP 200 for EXTRACTED, NEEDS_REVIEW and REJECTED
   * (REJECTED carries `issues`); 413/415/429/503 carry `{ message, data: { issues } }`.
   * Reading takes two AI passes in parallel (up to 60 s) and storing the file up to 30 s, so this call gets a longer timeout.
   */
  extractRdbCertificate: async (file: File): Promise<{ message: string; data: RdbExtraction }> => {
    const axiosClient = createAxiosClient();
    const fd = new FormData();
    fd.append("certificate", file);
    const response = await axiosClient.post("/vouchers/card/application/rdb-certificate", fd, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 120000,
    });
    return response.data;
  },

  getCardApplicationInfo: async (): Promise<{ data: { momoStatementEmail: string; momoStatementUssd: string } }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/application-info");
    return response.data;
  },

  /** Admin: the MTN statement received by email (file) and its number of deductions */
  recordMomoStatement: async (restaurantId: string, data: { deductionsCount: number; statement?: File | null }) => {
    const axiosClient = createAxiosClient();
    const fd = new FormData();
    fd.append("deductionsCount", String(data.deductionsCount));
    if (data.statement) fd.append("statement", data.statement);
    const response = await axiosClient.post(`/vouchers/card/enrollment-requests/${restaurantId}/momo-statement`, fd, { headers: { "Content-Type": "multipart/form-data" } });
    return response.data;
  },

  /** Admin: National ID checked by hand (while the MVend check isn't connected) */
  setNationalIdVerified: async (restaurantId: string, verified: boolean) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/card/enrollment-requests/${restaurantId}/national-id`, { verified });
    return response.data;
  },

  getMyCardEnrollmentRequest: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/my-request");
    return response.data;
  },

  submitKycConsent: async (data: {
    restaurantName: string;
    tinNumber: string;
    phoneNumber: string;
    businessAddress: string;
    district: string;
    sector?: string;
    ownerName: string;
    ownerNationalId: string;
    businessType: string;
    yearsInOperation: string | number;
    consentVubaBuba: boolean;
    consentKayko: boolean;
    consentRRA: boolean;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/card/kyc-consent", data);
    return response.data;
  },

  getMyKycConsent: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/kyc-consent");
    return response.data;
  },

  issueVoucherCard: async (data: { restaurantId: string; loanLimit?: number }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/card/issue", data);
    return response.data;
  },

  getMyLoanSessions: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/sessions/my-sessions");
    return response.data;
  },

  convertLoanToWallet: async (rrn: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/sessions/${rrn}/convert-to-wallet`
    );
    return response.data;
  },

  getLoanTraders: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/sessions/loan-traders");
    return response.data;
  },

  getLoanTerms: async (params: {
    providerType: "TRADER" | "FOOD_BUNDLES";
    fundingTraderId?: string;
    loanProviderId?: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/sessions/loan-terms", { params });
    return response.data;
  },

  acceptLoanTerms: async (data: {
    providerType: string;
    providerId: string;
    providerName: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/sessions/loan-terms/accept", data);
    return response.data;
  },

  acceptLoanSession: async (
    sessionId: string,
    data: {
      fundingTraderId?: string;
      /** FOOD_BUNDLES: Food Bundles funds it; no trader and no provider = open to every trader */
      provider?: "FOOD_BUNDLES";
      approvalPercentage?: number;
      approvedAmount?: number;
      repaymentDays?: number;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/sessions/${sessionId}/accept`, data);
    return response.data;
  },

  checkTraderLoanCapacity: async (traderId: string, amount?: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/vouchers/sessions/trader-capacity/${traderId}`,
      { params: amount && amount > 0 ? { amount } : {} },
    );
    return response.data;
  },

  /** No provider: once accepted, every trader sees it and one takes it; the customer then signs their terms */
  requestLoanSession: async (data: { requestedAmount: number; purpose?: string }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/vouchers/sessions/request", data);
    return response.data;
  },

  /** Terms of the provider who took this loan */
  getSessionTerms: async (
    sessionId: string,
  ): Promise<{ data: { providerType: string; providerName: string; terms: string; signed: boolean } }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/sessions/${sessionId}/terms`);
    return response.data;
  },

  signSessionTerms: async (sessionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/sessions/${sessionId}/sign-terms`);
    return response.data;
  },

  declineSessionProvider: async (sessionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/sessions/${sessionId}/decline-provider`);
    return response.data;
  },

  payUnlockFee: async (sessionId: string, paymentData: {
    paymentMethod: string;
    paymentReference?: string;
    phoneNumber?: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/sessions/${sessionId}/pay-unlock-fee`, paymentData);
    return response.data;
  },

  verifyUnlockFeePayment: async (sessionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/sessions/${sessionId}/unlock-fee/verify`);
    return response.data;
  },

  repayLoanSession: async (
    sessionId: string,
    paymentData: {
      paymentMethod: string;
      paymentReference?: string;
      phoneNumber?: string;
      amount?: number;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/sessions/${sessionId}/repay`,
      paymentData
    );
    return response.data;
  },

  verifyLoanRepayment: async (sessionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/vouchers/sessions/${sessionId}/repay/verify`
    );
    return response.data;
  },

  // ── Admin pays a voucher on behalf of a restaurant ──────────────────────
  // Prepaid wallet: text the restaurant an OTP it reads back to the admin
  requestAdminRepayOTP: async (sessionId: string, amount?: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/sessions/${sessionId}/admin-repay/request-otp`,
      { amount }
    );
    return response.data;
  },

  // MOBILE_MONEY needs phoneNumber (USSD push); CASH (prepaid wallet) needs otp
  adminRepayLoanSession: async (
    sessionId: string,
    paymentData: {
      paymentMethod: "MOBILE_MONEY" | "CASH";
      phoneNumber?: string;
      otp?: string;
      amount?: number;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/sessions/${sessionId}/admin-repay`,
      paymentData
    );
    return response.data;
  },

  adminVerifyLoanRepayment: async (sessionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/vouchers/sessions/${sessionId}/admin-repay/verify`
    );
    return response.data;
  },

  getAllLoanSessions: async (params?: {
    status?: string;
    restaurantId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/sessions", { params });
    return response.data;
  },

  approveLoanSession: async (sessionId: string, data: {
    approvedAmount?: number;
    approvalPercentage?: number;
    repaymentDays: number;
    notes?: string;
    fundingTraderId?: string | null;
    requireUnlockFee?: boolean;
    unlockFeePercentage?: number;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/sessions/${sessionId}/approve`, data);
    return response.data;
  },

  adminApproveLoanSessionOnBehalf: async (
    sessionId: string,
    traderId: string,
    data: {
      approvalPercentage: number;
      approvedAmount: number;
      repaymentDays: number;
      notes?: string;
    },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/vouchers/sessions/${sessionId}/trader-approve-on-behalf/${traderId}`,
      data,
    );
    return response.data;
  },

  rejectLoanSession: async (sessionId: string, reason: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/vouchers/sessions/${sessionId}/reject`, { reason });
    return response.data;
  },

  getVoucherCardByPan: async (pan: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/card/pan/${pan}`);
    return response.data;
  },

  getAllVoucherCards: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/cards", { params });
    return response.data;
  },

  /** Staff: all card applications. National ID and phones come masked; `rdbReview` has the certificate check details */
  getCardEnrollmentRequests: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card/enrollment-requests");
    return response.data;
  },

  /** Staff: one card application (same masked view as the list); 404 APPLICATION_NOT_FOUND when there is none */
  getCardEnrollmentRequest: async (restaurantId: string): Promise<{ data: AdminCardApplicationFields & Record<string, unknown> }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/vouchers/card/enrollment-requests/${encodeURIComponent(restaurantId)}`);
    return response.data;
  },

  /**
   * Staff: the owner's full National ID and phone of one application. The server writes an audit row every
   * time. Show the values only while needed; never store, cache or log them.
   */
  revealCardApplicationOwner: async (restaurantId: string): Promise<{ message: string; data: RevealedOwnerDetails }> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/vouchers/card/enrollment-requests/${encodeURIComponent(restaurantId)}/reveal-owner`);
    return response.data;
  },

  getCardStats: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/card-stats");
    return response.data;
  },

  getRecentActivities: async (limit?: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/vouchers/activities", {
      params: limit ? { limit } : undefined,
    });
    return response.data;
  },
};
/** RDB certificate reading: outcome and issue codes (backend src/utils/ai/rdb/types.ts) */
export type RdbStatus = "EXTRACTED" | "NEEDS_REVIEW" | "REJECTED";

export type RdbDocumentType =
  | "DOMESTIC_COMPANY_CERTIFICATE"
  | "ENTERPRISE_CERTIFICATE"
  | "FULL_REGISTRATION_EXTRACT"
  | "OLD_DOMESTIC_COMPANY_CERTIFICATE"
  | "OTHER";

/** One problem with the reading. `message` is friendly text, shown as is. */
export interface RdbIssue {
  code: string;
  severity: "reject" | "review";
  message: string;
  field?: string;
}

/** What the browser gets from a reading: masked National ID and phone only */
export interface RdbExtraction {
  extractionId: string;
  status: RdbStatus;
  documentType: RdbDocumentType;
  /** null when REJECTED */
  fields: {
    businessName: string | null;
    tin: string | null;
    registeredSince: string | null; // YYYY-MM-DD
    ownerName: string | null;
    nationalIdMasked: string | null;
    ownerPhoneMasked: string | null;
    /** The certificate had no usable phone: the user types the owner's phone (reviewed by staff) */
    ownerPhoneRequired: boolean;
    registeredOffice: { province: string | null; district: string | null; sector: string | null; raw: string | null };
    mainActivity: { code: string | null; description: string | null };
    certificateSerial: string | null;
    issuedOn: string | null; // YYYY-MM-DD
    duplicateStamp: boolean;
  } | null;
  issues: RdbIssue[];
  expiresAt: string; // ISO
}

/** The card application form's starting values (no business or owner details: they come from the certificate) */
export interface CardApplicationDraft {
  status: string | null;
  /** The latest usable, unexpired, unused certificate reading, so a refresh doesn't force a re-upload */
  extraction: RdbExtraction | null;
  /** false while certificate reading is switched off on the server */
  certificateReadingAvailable: boolean;
  businessType: string | null;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  latitude: number | null;
  longitude: number | null;
  momoPhone: string;
  momoPhoneOwnerName: string;
  momoStatementEmail: string;
  momoStatementUssd: string;
  consentVersion: string;
}

/**
 * Error codes of the card application endpoints (rdb-certificate, draft, owner-code, request).
 * Mirrors backend src/services/card-application-errors.ts. Branch on these, never on message wording.
 * A code not listed here (a newer backend) is still a string: treat it as unknown.
 */
export type CardErrorCode =
  | "RDB_FILE_REQUIRED"
  | "UNSUPPORTED_FILE"
  | "FILE_TOO_LARGE"
  | "RDB_FEATURE_OFF"
  | "AI_UNAVAILABLE"
  | "RATE_LIMITED"
  | "RDB_READING_REQUIRED"
  | "RDB_READING_NOT_FOUND"
  | "RDB_READING_REJECTED"
  | "RDB_READING_EXPIRED"
  | "RDB_READING_USED"
  | "RDB_READING_INVALID"
  | "RDB_PHONE_UNUSABLE"
  | "OWNER_PHONE_INVALID"
  | "OWNER_CODE_SEND_FAILED"
  | "OWNER_CODE_REQUIRED"
  | "OWNER_CODE_INVALID"
  | "ACCOUNT_NOT_FOUND"
  | "BUSINESS_TYPE_REQUIRED"
  | "LOCATION_REQUIRED"
  | "LOCATION_INVALID"
  | "NATIONAL_ID_IN_USE"
  | "CARD_REQUEST_NOT_ALLOWED"
  | "MOMO_REQUIRED"
  | "CONSENT_REQUIRED"
  | "FILE_NOT_ACCEPTED"
  | "STORAGE_UNAVAILABLE"
  | "APPLICATION_NOT_FOUND"
  | "AUDIT_UNAVAILABLE"
  | "CARD_APPLICATION_FAILED"
  | "INTERNAL_ERROR";

/** A failed card application call: the server's code and friendly message, or a network failure */
export interface CardApiError {
  /** null when the response had no code (auth guard 401/403, older backend) or there was no response */
  code: CardErrorCode | (string & {}) | null;
  message: string;
  /** No HTTP response at all: offline, dropped, or timed out */
  network: boolean;
}

export const readCardApiError = (err: unknown, fallback: string): CardApiError => {
  const response = (err as { response?: { data?: { code?: unknown; message?: unknown } } })?.response;
  const data = response?.data;
  return {
    code: typeof data?.code === "string" ? data.code : null,
    message: typeof data?.message === "string" && data.message ? data.message : fallback,
    network: !response,
  };
};

/** Staff view: what's needed to check the RDB certificate (backend card-application-admin.service.ts) */
export interface AdminRdbReview {
  /** requiresManualRdbReview: check the certificate before approving */
  required: boolean;
  issues: Array<{ code: string; severity: "reject" | "review"; message: string; field: string | null }>;
  certificateFileUrl: string | null;
  documentType: string | null;
  certificateSerial: string | null;
  issuedOn: string | null; // YYYY-MM-DD
  duplicateStamp: boolean;
  registeredOffice: { province: string | null; district: string | null; sector: string | null; raw: string | null } | null;
  mainActivity: { code: string | null; description: string | null } | null;
  ownerIdType: string | null;
  /** false: the applicant typed the owner phone (the certificate had none usable) */
  ownerPhoneFromCertificate: boolean | null;
  /** false for applications made before certificate reading */
  fromCertificateReading: boolean;
}

/** Fields the staff list and detail add to an application (nationalId, ownerPhone, momoPhone arrive masked) */
export interface AdminCardApplicationFields {
  restaurantId: string;
  status: string;
  requiresManualRdbReview?: boolean;
  ownerDetailsMasked?: boolean;
  rdbReview?: AdminRdbReview;
}

/** The full values from the audited reveal */
export interface RevealedOwnerDetails {
  applicationId: string;
  nationalId: string | null;
  /** The phone the owner code was sent to */
  ownerPhone: string | null;
  /** The phone printed on the certificate, if usable */
  certificatePhone: string | null;
  momoPhone: string | null;
  source: "CERTIFICATE_READING" | "APPLICATION";
  revealedAt: string;
}
