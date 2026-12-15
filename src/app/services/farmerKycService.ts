import createAxiosClient from "@/app/hooks/axiosClient";

/** A user's identity check and individual wallet at MVend (farmer, customer, chef / affiliator, staff), as staff see it */
export interface FarmerKycRow {
  id: string;
  status: "SUBMITTED" | "VERIFIED" | "REJECTED" | "FAILED";
  firstName: string;
  lastName: string;
  /** Only the last 4 digits */
  nationalId: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string | null;
  reason: string | null;
  submittedAt: string;
  verifiedAt: string | null;
  mvendMemberId: string | null;
  accountKind: "FARMER" | "CUSTOMER" | "AFFILIATOR" | "STAFF";
  wallet: "NONE" | "OPENING" | "NEEDS_PIN" | "ACTIVE";
  walletId: string | null;
  account: { id: string; name: string | null; phone: string | null; role?: string };
  farmer: { id: string; name: string | null; phone: string | null };
}

export const farmerKycService = {
  list: async (params: { kind?: string; status?: string; search?: string; page?: number; limit?: number }) => {
    const response = await createAxiosClient().get("/mvend-members", { params });
    return response.data.data as {
      items: FarmerKycRow[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },

  review: async (id: string, decision: "VERIFIED" | "REJECTED", reason?: string) => {
    const response = await createAxiosClient().patch(`/mvend-members/${id}/review`, { decision, reason });
    return response.data as { success: boolean; message: string };
  },
};
