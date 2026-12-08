import createAxiosClient from "@/app/hooks/axiosClient";

/**
 * A customer's team (affiliators and chefs), managed by the account owner:
 * the same /affiliators/manage endpoints as the mobile app.
 */

export type TeamRole = "AFFILIATOR" | "CHEF";

export interface TeamMember {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE";
  permissions: string[];
  teamRole: TeamRole;
  deletedAt: string | null;
  createdAt: string;
  _count?: { orders: number };
}

export interface TeamPermission {
  key: string;
  label: string;
}

const manage = async <T>(path: string, method: "get" | "post" | "patch" = "get", body?: unknown): Promise<T> => {
  const client = createAxiosClient();
  const res = method === "get" ? await client.get(`/affiliators/manage${path}`) : await client[method](`/affiliators/manage${path}`, body ?? {});
  return res.data?.data as T;
};

export const teamService = {
  list: async (trash = false) => (await manage<{ affiliators: TeamMember[] }>(trash ? "?trash=1" : "")).affiliators,
  permissions: () => manage<TeamPermission[]>("/permissions"),
  create: (body: { name: string; phone: string; email?: string; teamRole: TeamRole; permissions: string[] }) =>
    manage<{ affiliator: TeamMember; sentTo: string; smsSent: boolean; existingAccount: boolean }>("", "post", body),
  setPermissions: (id: string, permissions: string[]) => manage(`/${id}/permissions`, "patch", { permissions }),
  setTeamRole: (id: string, teamRole: TeamRole) => manage(`/${id}/team-role`, "patch", { teamRole }),
  setStatus: (id: string, status: "ACTIVE" | "INACTIVE") => manage(`/${id}/status`, "patch", { status }),
  resendLogin: (id: string) => manage<{ sentTo: string }>(`/${id}/resend-login`, "post"),
  trash: (id: string) => manage(`/${id}/trash`, "post"),
  restore: (id: string) => manage(`/${id}/restore`, "post"),
  requestDeleteCode: (id: string) => manage(`/${id}/delete-code`, "post"),
  deleteWithCode: (id: string, otp: string) => manage(`/${id}/delete`, "post", { otp }),
  /** The orders this member placed (older route, open to the owner) */
  orders: async (id: string) => {
    const res = await createAxiosClient().get(`/affiliators/${id}`);
    return (res.data?.data?.orders ?? []) as { id: string; orderNumber?: string; status: string; totalAmount: number; createdAt: string }[];
  },
};

export const teamError = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

export const TEAM_ROLE_LABEL: Record<TeamRole, string> = { AFFILIATOR: "Affiliator", CHEF: "Chef" };
