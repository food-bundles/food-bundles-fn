import createAxiosClient from "@/app/hooks/axiosClient";

/** The signed-in user's own MVend account: identity check and individual wallet */
export interface MvendMember {
  id: string;
  accountKind: "FARMER" | "CUSTOMER" | "AFFILIATOR" | "STAFF";
  status: "SUBMITTED" | "VERIFIED" | "REJECTED" | "FAILED";
  firstName: string;
  lastName: string;
  /** Only the last 4 digits */
  nationalId: string;
  phone: string;
  email: string | null;
  reason: string | null;
  submittedAt: string;
  verifiedAt: string | null;
  /** NONE: identity first · OPENING: MVend is opening it · NEEDS_PIN · ACTIVE */
  wallet: "NONE" | "OPENING" | "NEEDS_PIN" | "ACTIVE";
  walletId: string | null;
  walletStatus: string | null;
  pinSetAt: string | null;
}

const message = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

export const mvendMemberService = {
  me: async (): Promise<{ member: MvendMember | null; accountPhone: string | null }> => {
    const res = await createAxiosClient().get("/mvend-member/me");
    return { member: res.data?.data ?? null, accountPhone: res.data?.accountPhone ?? null };
  },
  /** Identity to MVend (multipart: names, ID number, date of birth, gender, ID photos, selfie) */
  register: async (form: FormData): Promise<MvendMember> => {
    try {
      const res = await createAxiosClient().post("/mvend-member/me", form, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
      });
      return res.data.data;
    } catch (error) {
      throw new Error(message(error, "Could not send your identity. Try again."));
    }
  },
  setPin: async (pin: string, confirmPin: string): Promise<MvendMember> => {
    try {
      const res = await createAxiosClient().post("/mvend-member/me/pin", { pin, confirmPin });
      return res.data.data;
    } catch (error) {
      throw new Error(message(error, "The PIN couldn't be set. Try again."));
    }
  },
  balance: async (pin: string): Promise<{ account: number; available: number }> => {
    try {
      const res = await createAxiosClient().post("/mvend-member/me/balance", { pin });
      return res.data.data;
    } catch (error) {
      throw new Error(message(error, "Couldn't read the balance. Check your PIN."));
    }
  },
};
