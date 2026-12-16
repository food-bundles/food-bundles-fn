import createAxiosClient from "../hooks/axiosClient";

export interface UserLookupResult {
  id: string;
  userType: "FARMER" | "RESTAURANT" | "AFFILIATOR" | "ADMIN";
  name: string;
  email?: string;
  phone?: string;
  [key: string]: any;
}

/** PERSON: only a person record is left (email / phone); every account of theirs was removed */
export type UserKind = "FARMER" | "CUSTOMER" | "AFFILIATOR" | "STAFF" | "PERSON";

/** One row of the User Lookup search */
export interface UserSearchResult {
  id: string;
  kind: UserKind;
  role: string;
  name: string;
  email: string | null;
  phone: string | null;
  location: string | null;
  createdAt: string;
  deleted: boolean;
  details: { label: string; value: string }[];
  matchedOn: string[];
  /** The person this account belongs to */
  userId?: string | null;
  /** All of the person's accounts found: one result per person */
  accounts?: { id: string; kind: UserKind; role: string; deleted: boolean }[];
}

export const userLookupService = {
  /** Any detail someone remembers: name, phone, email, TIN, ID, place, type or role */
  search: async (q: string): Promise<UserSearchResult[]> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get("/users/search", { params: { q } });
    return response.data?.data ?? [];
  },

  /** Super admin: remove a leftover person record (no account left) so its email and phone are free */
  deleteLeftoverPerson: async (userId: string): Promise<string> => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.delete(`/user-admin/person/${userId}`);
    return response.data?.message ?? "Removed for good";
  },

  getUserById: async (id: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/users/id/${id}`);
    return response.data;
  },

  getUserByEmail: async (email: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/users/email/${email}`);
    return response.data;
  },

  getUserByPhone: async (phone: string) => {
    const axiosClient = createAxiosClient();
    const response = await axiosClient.get(`/users/phone/${phone}`);
    return response.data;
  },
};
