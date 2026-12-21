/**
 * Shared pieces for the chat forms (F5): styles, API error text and the
 * hand-off to the terms page used by the website sign-up.
 */

export const inputClass =
  "w-full min-h-11 rounded-[16px] border border-[#5B6B63]/30 bg-white px-4 text-[16px] text-[#0E1A14] outline-none focus:border-[#0F6B4C] focus:ring-2 focus:ring-[#0F6B4C]/20 aria-[invalid=true]:border-[#B42318]";
export const primaryButton =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[16px] bg-[#0F6B4C] px-4 text-[15px] font-semibold text-white hover:bg-[#0A4F38] disabled:opacity-60";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-[16px] px-4 text-[15px] font-semibold text-[#0F6B4C] hover:bg-[#E6F2EC] disabled:opacity-60";
export const cardClass = "space-y-3 rounded-[20px] border border-[#E6F2EC] bg-white p-4";
export const labelClass = "mb-1 block text-[13px] font-medium text-[#0E1A14]";
export const errorTextClass = "mt-1 text-[13px] text-[#B42318]";

/** Message from a failed API call, without codes or internals */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

/** Same keys the website sets before sending someone to /terms-agreement */
export function rememberForTerms(details: { email?: string; phone?: string }): void {
  if (details.email) localStorage.setItem("pending_agreement_email", details.email);
  if (details.phone) localStorage.setItem("pending_agreement_phone", details.phone);
}

export function prefillText(prefill: Record<string, unknown> | undefined, key: string): string {
  const value = prefill?.[key];
  return typeof value === "string" ? value : "";
}
