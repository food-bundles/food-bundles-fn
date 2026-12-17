/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { createContext, useContext, useCallback } from "react";
import {
  submissionService,
  FarmerFeedbackPayload,
} from "../services/submissionServices";

// Types based on your backend response
export interface FarmerInfo {
  id: string;
  name?: string | null;
  phone: string | null;
  email: string | null; // optional for farmers
}

/** Best label for a farmer: name, else the part of the email before @, else phone. */
export const farmerDisplayName = (farmer?: FarmerInfo | null) =>
  farmer?.name?.trim() || farmer?.email?.split("@")[0] || farmer?.phone || "Unknown farmer";

export interface FarmerSubmission {
  aggregator: any;
  id: string;
  farmerId: string;
  productName: string;
  /** Stock unit of the product (tray, kg, litre…): quantities and prices are in it */
  unit?: string | null;
  /** FARMER | USSD | SUPPLY_REQUEST | ADMIN */
  source?: string | null;
  /** Staff member who added it for the farmer */
  createdByName?: string | null;
  /** The farmer's identity check: payouts need VERIFIED (they go to the farmer's account phone) */
  farmerKyc?: { status: "SUBMITTED" | "VERIFIED" | "REJECTED" | "FAILED"; phone: string } | null;
  submittedQty: number;
  acceptedQty: number | null;
  totalAmount: number | null;
  categoryId: string;
  // Flow: PENDING → APPROVED → VERIFIED → PAID; NEGOTIATING = counter-offer
  // sent to the farmer; REJECTED = closed without buying
  status: SubmissionStage;
  farmerFeedbackStatus: "PENDING" | "ACCEPTED" | "REJECTED" | "EXTENDED" | null;
  farmerFeedbackAt: string | null;
  farmerFeedbackNotes: string | null;
  farmerCounterOffer: number | null;
  farmerCounterQty: number | null;
  feedbackDeadline: string | null;
  aggregatorId: string | null;
  submittedAt: string;
  verifiedAt: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  acceptedPrice: number | null;
  approvedProductId: string | null;
  wishedPrice: number;
  province: string;
  district: string;
  sector: string;
  cell: string;
  village: string;
  farmer: FarmerInfo;
  payouts?: SubmissionPayout[];
  /** Food Bundles buying price when the price was decided */
  foodBundlesPrice?: number | null;
  /** Price Food Bundles offered (waits for the farmer) */
  counterOfferPrice?: number | null;
  /** Price both sides agreed at approval */
  agreedPrice?: number | null;
  rejectionReason?: string | null;
  rejectedAt?: string | null;
  /** Aggregator matched automatically (nearest site to the farmer) when the farmer supplied a request */
  assignedAggregatorId?: string | null;
  assignedAggregator?: { id: string; username: string; phone: string | null } | null;
  aggregatorAssignedAt?: string | null;
  /** No aggregator could be matched: an admin should pick one */
  needsAssignmentReview?: boolean;
  /** The supply request line this submission answers */
  supplyRequestItem?: { id: string; weekday: number; quantity: number; request: { id: string; title: string | null } } | null;
}

export type SubmissionStage = "PENDING" | "NEGOTIATING" | "APPROVED" | "VERIFIED" | "PAID" | "REJECTED";

/** Price both sides agreed. Submissions approved before the new flow kept it in
 *  acceptedPrice (or only the farmer's price), so fall back to those. */
export const agreedPriceOf = (
  s: Pick<FarmerSubmission, "agreedPrice" | "acceptedPrice" | "farmerCounterOffer" | "wishedPrice">
) => s.agreedPrice ?? s.acceptedPrice ?? s.farmerCounterOffer ?? s.wishedPrice ?? 0;

/** What the farmer currently asks per unit (their latest counter, else the original). */
export const askedPriceOf = (s: Pick<FarmerSubmission, "wishedPrice" | "farmerCounterOffer">) =>
  s.farmerCounterOffer ?? s.wishedPrice ?? 0;

export interface SubmissionPayout {
  id: string;
  submissionId: string;
  amount: number;
  phoneNumber: string;
  paypackRef: string | null;
  paypackStatus: string | null;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED" | "REFUNDED" | "VOUCHER_CREDIT";
  initiatedBy: string;
  initiatedByName?: string | null;
  method?: "MOMO" | "MVEND" | "CASH";
  /** Approved with the payout code sent to these numbers */
  approval?: { codeSentTo: string[]; approvedAt: string | null } | null;
  confirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionStatusHistoryEntry {
  id: string;
  submissionId: string;
  fromStatus: string;
  toStatus: string;
  reason: string | null;
  changedBy: string;
  changedByName?: string | null;
  createdAt: string;
}

export interface SubmissionResponse {
  success: boolean;
  message: string;
  data: FarmerSubmission[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
    limit: number;
  };
  userContext: {
    role: "ADMIN" | "AGGREGATOR";
    canManage: boolean;
  };
}

export interface SubmissionStats {
  totalSubmissions: number;
  pendingSubmissions: number;
  acceptedSubmissions: number;
  rejectedSubmissions: number;
}

// Updated interface to match your backend API
export interface PurchaseSubmissionPayload {
  acceptedQty: number;
  unitPrice: number;
}

interface SubmissionContextType {
  // Submission operations
  getAllSubmissions: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    feedbackStatus?: string;
    province?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => Promise<SubmissionResponse>;
  getSubmissionById: (
    submissionId: string
  ) => Promise<{ data: FarmerSubmission }>;
  getVerifiedSubmissions: () => Promise<SubmissionResponse>;
  getAwaitingFeedback: () => Promise<SubmissionResponse>;
  getSubmissionsByStatus: (status: string) => Promise<SubmissionResponse>;
  getMySubmissions: () => Promise<SubmissionResponse>;
  getSubmissionStats: () => Promise<{ data: SubmissionStats }>;

  // Submission management
  createProductFromSubmission: (
    submissionId: string,
    formData: FormData
  ) => Promise<any>;
  approveSubmission: (submissionId: string) => Promise<any>;
  updateProductQuantity: (
    submissionId: string,
    productId: string,
    payload: { quantity: number }
  ) => Promise<any>;
  purchaseSubmission: (
    submissionId: string,
    payload: PurchaseSubmissionPayload
  ) => Promise<any>;
  clearSubmission: (submissionId: string) => Promise<any>;

  // Farmer feedback
  getPendingFeedback: () => Promise<SubmissionResponse>;
  getFeedbackHistory: () => Promise<SubmissionResponse>;
  submitFarmerFeedback: (
    submissionId: string,
    payload: FarmerFeedbackPayload
  ) => Promise<any>;
  updateFarmerFeedback: (
    submissionId: string,
    payload: Partial<FarmerFeedbackPayload>
  ) => Promise<any>;
}

const SubmissionContext = createContext<SubmissionContextType | undefined>(
  undefined
);

export function SubmissionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const getAllSubmissions = useCallback(
    async (params?: {
      page?: number;
      limit?: number;
      status?: string;
      feedbackStatus?: string;
      province?: string;
      search?: string;
      dateFrom?: string;
      dateTo?: string;
    }): Promise<SubmissionResponse> => {
      return await submissionService.getAllSubmissions(params);
    },
    []
  );

  const getSubmissionById = useCallback(async (submissionId: string) => {
    return await submissionService.getSubmissionById(submissionId);
  }, []);

  const getVerifiedSubmissions =
    useCallback(async (): Promise<SubmissionResponse> => {
      return await submissionService.getVerifiedSubmissions();
    }, []);

  const getAwaitingFeedback =
    useCallback(async (): Promise<SubmissionResponse> => {
      return await submissionService.getAwaitingFeedback();
    }, []);

  const getSubmissionsByStatus = useCallback(
    async (status: string): Promise<SubmissionResponse> => {
      return await submissionService.getSubmissionsByStatus(status);
    },
    []
  );

  const getMySubmissions =
    useCallback(async (): Promise<SubmissionResponse> => {
      return await submissionService.getMySubmissions();
    }, []);

  const getSubmissionStats = useCallback(async () => {
    return await submissionService.getSubmissionStats();
  }, []);

  const createProductFromSubmission = useCallback(
    async (submissionId: string, formData: FormData) => {
      return await submissionService.createProductFromSubmission(
        submissionId,
        formData
      );
    },
    []
  );

  const approveSubmission = useCallback(async (submissionId: string) => {
    return await submissionService.approveSubmission(submissionId);
  }, []);

  const updateProductQuantity = useCallback(
    async (
      submissionId: string,
      productId: string,
      payload: { quantity: number }
    ) => {
      return await submissionService.updateProductQuantity(
        submissionId,
        productId,
        payload
      );
    },
    []
  );

  const purchaseSubmission = useCallback(
    async (submissionId: string, payload: PurchaseSubmissionPayload) => {
      return await submissionService.purchaseSubmission(submissionId, payload);
    },
    []
  );

  const clearSubmission = useCallback(async (submissionId: string) => {
    return await submissionService.clearSubmission(submissionId);
  }, []);

  const getPendingFeedback =
    useCallback(async (): Promise<SubmissionResponse> => {
      return await submissionService.getPendingFeedback();
    }, []);

  const getFeedbackHistory =
    useCallback(async (): Promise<SubmissionResponse> => {
      return await submissionService.getFeedbackHistory();
    }, []);

  const submitFarmerFeedback = useCallback(
    async (submissionId: string, payload: FarmerFeedbackPayload) => {
      return await submissionService.submitFarmerFeedback(
        submissionId,
        payload
      );
    },
    []
  );

  const updateFarmerFeedback = useCallback(
    async (submissionId: string, payload: Partial<FarmerFeedbackPayload>) => {
      return await submissionService.updateFarmerFeedback(
        submissionId,
        payload
      );
    },
    []
  );

  const contextValue: SubmissionContextType = {
    getAllSubmissions,
    getSubmissionById,
    getVerifiedSubmissions,
    getAwaitingFeedback,
    getSubmissionsByStatus,
    getMySubmissions,
    getSubmissionStats,
    createProductFromSubmission,
    approveSubmission,
    updateProductQuantity,
    purchaseSubmission,
    clearSubmission,
    getPendingFeedback,
    getFeedbackHistory,
    submitFarmerFeedback,
    updateFarmerFeedback,
  };

  return (
    <SubmissionContext.Provider value={contextValue}>
      {children}
    </SubmissionContext.Provider>
  );
}

export function useSubmissions() {
  const context = useContext(SubmissionContext);
  if (context === undefined) {
    throw new Error("useSubmissions must be used within a SubmissionProvider");
  }
  return context;
}
