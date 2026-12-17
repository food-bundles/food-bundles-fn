import createAxiosClient from "@/app/hooks/axiosClient";

/** A message sent through the website's contact form */
export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  message: string;
  /** unread | read | responded */
  status: string;
  response?: string | null;
  createdAt: string;
}

/** An email staff wrote from Messages (a reply or a new email) */
export interface SentEmail {
  id: string;
  to: string[];
  toNames: string[];
  subject: string;
  body: string;
  submissionId: string | null;
  sentBy: string;
  sentByName: string | null;
  status: "SENT" | "FAILED";
  error: string | null;
  createdAt: string;
}

export interface Recipient {
  name: string;
  email: string;
  /** Customer, Hotel, Farmer, Affiliator, Staff, or empty for a typed address */
  kind?: string;
}

export const contactService = {
  list: async (search?: string): Promise<ContactSubmission[]> => {
    const res = await createAxiosClient().get("/contact-submissions", { params: search ? { search } : {} });
    return Array.isArray(res.data) ? res.data : [];
  },
  markRead: async (id: string) => createAxiosClient().put(`/contact-submissions/${id}`, { status: "read" }),
  remove: async (id: string) => createAxiosClient().delete(`/contact-submissions/${id}`),
  reply: async (id: string, subject: string, response: string) =>
    createAxiosClient().post(`/contact-submissions/${id}/respond`, { subject, response }),
  compose: async (to: Recipient[], subject: string, body: string) => {
    const res = await createAxiosClient().post("/contact-submissions/compose", { to, subject, body });
    return res.data as { success: boolean; message: string };
  },
  sent: async (search?: string): Promise<SentEmail[]> => {
    const res = await createAxiosClient().get("/contact-submissions/sent", { params: { limit: 100, ...(search ? { search } : {}) } });
    return res.data?.data?.emails ?? [];
  },
  recipients: async (q: string): Promise<Recipient[]> => {
    const res = await createAxiosClient().get("/contact-submissions/recipients", { params: { q } });
    return res.data?.data ?? [];
  },
};

/** The API's message (these routes answer { error }) */
export const contactError = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { error?: string; message?: string } } })?.response?.data?.error ||
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
  fallback;
