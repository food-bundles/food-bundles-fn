import createAxiosClient from "@/app/hooks/axiosClient";

/** A farmer's identity check (National ID through MVend), as staff see it */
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
  farmer: { id: string; name: string | null; phone: string | null };
}

export const farmerKycService = {
  list: async (params: { status?: string; search?: string; page?: number; limit?: number }) => {
    const response = await createAxiosClient().get("/farmer-kyc", { params });
    return response.data.data as {
      items: FarmerKycRow[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },

  review: async (id: string, decision: "VERIFIED" | "REJECTED", reason?: string) => {
    const response = await createAxiosClient().patch(`/farmer-kyc/${id}/review`, { decision, reason });
    return response.data as { success: boolean; message: string };
  },
};
