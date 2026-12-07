import { PurchaseSubmissionPayload, type SubmissionStage } from "../contexts/submission-context";
import createAxiosClient from "../hooks/axiosClient";

export interface FarmerFeedbackPayload {
  feedbackStatus: "ACCEPTED" | "REJECTED" | "EXTENDED";
  notes?: string;
  counterOffer?: number;
  counterQty?: number;
}

export interface AssignableAggregator {
  id: string;
  username: string;
  phone: string | null;
  aggregationSite: { id: string; name: string; district: string | null; isActive: boolean } | null;
  /** Submissions still waiting on this aggregator */
  openSubmissions: number;
  /** Straight-line km from the farmer (one submission only); null when unknown */
  distanceKm?: number | null;
  /** The one the automatic rule picks for this submission */
  automatic?: boolean;
}

export interface AssignAggregatorResult {
  assigned: number;
  /** Already with that aggregator */
  unchanged: number;
  /** Paid or rejected: left as they were */
  skipped: number;
  /** Handed back to the nearest rule but no aggregator was found */
  unassigned: number;
}

export const submissionService = {
  // --- GET Routes ---
  getAllSubmissions: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    feedbackStatus?: string;
    province?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions", { params });
    return response.data;
  },

  // GET /submissions/aggregators: aggregators a submission can be given to (assign_aggregator permission).
  // With one submission: distances from that farmer, and the automatic (nearest) one first.
  listAggregators: async (submissionId?: string): Promise<AssignableAggregator[]> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions/aggregators", {
      params: submissionId ? { submissionId } : undefined,
    });
    return response.data.data;
  },

  // PATCH /submissions/:id/aggregator: choose who handles one submission; null = the nearest again
  assignAggregator: async (submissionId: string, aggregatorId: string | null): Promise<AssignAggregatorResult> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(`/submissions/${submissionId}/aggregator`, { aggregatorId });
    return response.data.data;
  },

  // POST /submissions/assign-aggregator: many farmers' submissions to one aggregator; null = the nearest again
  assignAggregatorBulk: async (submissionIds: string[], aggregatorId: string | null): Promise<AssignAggregatorResult> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post("/submissions/assign-aggregator", { submissionIds, aggregatorId });
    return response.data.data;
  },

  getSubmissionById: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/submissions/${submissionId}`);
    return response.data;
  },

  getVerifiedSubmissions: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions/verified");
    return response.data;
  },

  getAwaitingFeedback: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions/awaiting-feedback");
    return response.data;
  },

  getSubmissionsByStatus: async (status: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/submissions/status/${status}`);
    return response.data;
  },

  getMySubmissions: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions/my-submissions");
    return response.data;
  },

  getSubmissionStats: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/submissions/stats");
    return response.data;
  },

  // --- POST/PATCH/PUT Routes ---
  createProductFromSubmission: async (
    submissionId: string,
    formData: FormData
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/submissions/${submissionId}/create-product`,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      }
    );
    return response.data;
  },

  /** Stage 2: approve at the price, or send a counter offer when it is below what the farmer asks.
   *  Omit price to use the Food Bundles price (only "Set price" users may send another one). */
  approveSubmission: async (submissionId: string, price?: number) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/approve`,
      price !== undefined ? { price } : {}
    );
    return response.data;
  },

  /** Asked price, Food Bundles price, and whether the user may change it */
  getSubmissionPrice: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/submissions/${submissionId}/price`);
    return response.data as {
      success: boolean;
      data: {
        askedPrice: number;
        originalPrice: number | null;
        foodBundlesPrice: number | null;
        agreedPrice: number | null;
        counterOfferPrice: number | null;
        canSetPrice: boolean;
      };
    };
  },

  /** Stage 4: pay to the given MoMo number, by PayPack (MOMO) or from the MVend wallet (MVEND) */
  paySubmissionMomo: async (
    submissionId: string,
    method: "MOMO" | "MVEND",
    approval: { approvalId: string; code: string },
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/submissions/${submissionId}/payout`, { method, ...approval });
    return response.data;
  },

  /** Stage 4: the farmer was paid in cash */
  paySubmissionCash: async (submissionId: string, approval: { approvalId: string; code: string }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/submissions/${submissionId}/pay-cash`, approval);
    return response.data;
  },

  /** Sends the one-time payout code to the approvers (Payout OTP recipients) for this exact payout */
  requestPayoutCode: async (submissionId: string, method: "MOMO" | "MVEND" | "CASH") => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(`/submissions/${submissionId}/payout/request-code`, { method });
    return response.data as { success: boolean; message: string; data: { approvalId: string; sentTo: string[]; expiresAt: string } };
  },

  updateProductQuantity: async (
    submissionId: string,
    productId: string,
    payload: { quantity: number }
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/products/${productId}/update-quantity`,
      payload
    );
    return response.data;
  },

  purchaseSubmission: async (
    submissionId: string,
    payload: PurchaseSubmissionPayload
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/submissions/${submissionId}/purchase`,
      payload
    );
    return response.data;
  },

  clearSubmission: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.put(
      `/submissions/${submissionId}/clear`
    );
    return response.data;
  },

  // --- Farmer feedback (accept / reject / counter-offer a verified submission) ---
  getPendingFeedback: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/farmers/pending-feedback");
    return response.data;
  },

  getFeedbackHistory: async () => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/farmers/feedback-history");
    return response.data;
  },

  submitFarmerFeedback: async (
    submissionId: string,
    payload: FarmerFeedbackPayload
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/farmers/${submissionId}/feedback`,
      payload
    );
    return response.data;
  },

  updateFarmerFeedback: async (
    submissionId: string,
    payload: Partial<FarmerFeedbackPayload>
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/farmers/${submissionId}/feedback`,
      payload
    );
    return response.data;
  },

  // --- Admin overrides, payouts, and reversal ---
  rejectSubmission: async (submissionId: string, reason?: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/reject`,
      { reason }
    );
    return response.data;
  },

  deleteSubmission: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.delete(`/submissions/${submissionId}`);
    return response.data;
  },

  forceCompleteSubmission: async (submissionId: string, reason?: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/force-complete`,
      { reason }
    );
    return response.data;
  },

  reverseSubmissionStatus: async (
    submissionId: string,
    payload: { toStatus: SubmissionStage; reason?: string }
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/reverse-status`,
      payload
    );
    return response.data;
  },

  getSubmissionStatusHistory: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/submissions/${submissionId}/status-history`
    );
    return response.data;
  },

  requestSubmissionPayoutOTP: async (submissionId: string, phoneNumber: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/submissions/${submissionId}/payout/request-otp`,
      { phoneNumber }
    );
    return response.data;
  },

  verifySubmissionPayoutOTP: async (
    submissionId: string,
    otp: string,
    sessionId: string
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      `/submissions/${submissionId}/payout/verify-otp`,
      { otp, sessionId }
    );
    return response.data;
  },

  confirmSubmissionPayout: async (
    submissionId: string,
    payoutId: string,
    outcome: "COMPLETED" | "FAILED"
  ) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.patch(
      `/submissions/${submissionId}/payout/${payoutId}/confirm`,
      { outcome }
    );
    return response.data;
  },

  getSubmissionPayouts: async (submissionId: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(
      `/submissions/${submissionId}/payouts`
    );
    return response.data;
  },

  adminCreateSubmission: async (payload: {
    farmerId: string;
    productId: string;
    quantity: number;
    wishedPrice: number;
    province?: string;
    district?: string;
    sector?: string;
    cell?: string;
    village?: string;
  }) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.post(
      "/farmers/admin-create-submission",
      payload
    );
    return response.data;
  },
};
