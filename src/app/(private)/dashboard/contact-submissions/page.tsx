"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Inbox, Loader2, Mail, PenSquare, Search, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminAccess } from "@/app/hooks/useAdminAccess";
import { contactError, contactService, type ContactSubmission, type SentEmail } from "@/app/services/contactService";
import { ComposeEmailDialog } from "./_components/ComposeEmailDialog";
import { MessageDialog } from "./_components/MessageDialog";

type Tab = "inbox" | "answered" | "sent";

const STATUS: Record<string, { label: string; className: string }> = {
  unread: { label: "New", className: "bg-red-100 text-red-700" },
  read: { label: "Read", className: "bg-amber-100 text-amber-800" },
  responded: { label: "Answered", className: "bg-green-100 text-green-800" },
};

const when = (iso: string) => format(new Date(iso), "dd MMM yyyy, HH:mm");

/**
 * Messages: what people sent through the website's contact form (answer them by
 * email), and new emails from Food Bundles to anyone, with everything sent kept.
 */
export default function ContactSubmissionsPage() {
  const { can } = useAdminAccess();
  const canRespond = can("messages", "respond");
  const canDelete = can("messages", "delete");
  const [tab, setTab] = useState<Tab>("inbox");
  const [search, setSearch] = useState("");
  const [messages, setMessages] = useState<ContactSubmission[] | null>(null);
  const [sent, setSent] = useState<SentEmail[] | null>(null);
  const [open, setOpen] = useState<ContactSubmission | null>(null);
  const [openSent, setOpenSent] = useState<SentEmail | null>(null);
  const [composing, setComposing] = useState(false);

  const load = useCallback(async () => {
    const q = search.trim() || undefined;
    try {
      const [m, s] = await Promise.all([contactService.list(q), contactService.sent(q).catch(() => [])]);
      setMessages(m);
      setSent(s);
    } catch (error) {
      toast.error(contactError(error, "Couldn't load the messages"));
      setMessages([]);
      setSent([]);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const inbox = useMemo(() => (messages ?? []).filter((m) => m.status !== "responded"), [messages]);
  const answered = useMemo(() => (messages ?? []).filter((m) => m.status === "responded"), [messages]);
  const unread = inbox.filter((m) => m.status === "unread").length;

  const openMessage = (m: ContactSubmission) => {
    setOpen(m);
    // Opening a new message marks it read
    if (m.status === "unread" && canRespond) {
      contactService
        .markRead(m.id)
        .then(() => setMessages((prev) => prev?.map((x) => (x.id === m.id ? { ...x, status: "read" } : x)) ?? prev))
        .catch(() => undefined);
    }
  };

  const remove = async (m: ContactSubmission) => {
    if (!window.confirm(`Delete the message from ${m.name?.trim() || m.email || "this person"}?`)) return;
    try {
      await contactService.remove(m.id);
      toast.success("Message deleted");
      load();
    } catch (error) {
      toast.error(contactError(error, "Couldn't delete the message"));
    }
  };

  const tabs: { key: Tab; label: string; count: number; icon: typeof Inbox }[] = [
    { key: "inbox", label: "Inbox", count: inbox.length, icon: Inbox },
    { key: "answered", label: "Answered", count: answered.length, icon: Mail },
    { key: "sent", label: "Sent", count: sent?.length ?? 0, icon: Send },
  ];
  const list = tab === "inbox" ? inbox : answered;
  const loading = messages === null;

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      {/* Summary and the main action */}
      <section className="flex flex-col gap-4 rounded-2xl bg-[#0B2E1F] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <p className="m-0 text-[12px] font-bold uppercase tracking-[1.4px] text-[#7CF2A6]">Messages</p>
          <p className="m-0 mt-1 text-[22px] font-bold">
            {loading ? "…" : unread ? `${unread} new message${unread > 1 ? "s" : ""}` : "No new messages"}
          </p>
          <p className="m-0 mt-1 text-[14px] text-[#C9DCD0]">
            Answer what people send from the website, or write an email to any customer, farmer or partner.
          </p>
        </div>
        {canRespond && (
          <Button onClick={() => setComposing(true)} className="h-11 bg-[#00A43A] px-5 text-white hover:bg-[#007A35]">
            <PenSquare className="mr-2 h-4 w-4" /> New email
          </Button>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#EEF3EF] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                  tab === t.key ? "border-[#007A35] bg-[#007A35] text-white" : "border-[#DCE6DF] text-[#0B2E1F] hover:border-[#00A43A]"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
                <span className={`rounded-full px-1.5 text-[11px] ${tab === t.key ? "bg-white/20" : "bg-[#EEF3EF]"}`}>{t.count}</span>
              </button>
            ))}
          </div>
          <div className="relative sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8E83]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email or text"
              className="h-10 w-full rounded-full border border-[#DCE6DF] pl-9 pr-3 text-sm outline-none focus:border-[#00A43A]"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-[#4A6358]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading…
          </div>
        ) : tab === "sent" ? (
          !sent?.length ? (
            <p className="m-0 p-10 text-center text-sm text-[#4A6358]">Nothing sent yet. Use “New email” to write to anyone.</p>
          ) : (
            <ul className="m-0 list-none divide-y divide-[#EEF3EF] p-0">
              {sent.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => setOpenSent(e)} className="flex w-full flex-col gap-1 px-4 py-3 text-left hover:bg-[#F6F9F7] sm:flex-row sm:items-center sm:gap-4">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-semibold text-[#0B2E1F]">{e.subject}</span>
                      <span className="block truncate text-[13px] text-[#4A6358]">
                        To {e.to.map((addr, i) => e.toNames[i] || addr).join(", ")}
                        {e.submissionId ? " · reply" : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 text-[12px] text-[#4A6358]">
                      {e.status === "FAILED" && <span className="rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">failed</span>}
                      {e.error && e.status !== "FAILED" && <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">partly</span>}
                      {e.sentByName ? `by ${e.sentByName} · ` : ""}
                      {when(e.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : !list.length ? (
          <p className="m-0 p-10 text-center text-sm text-[#4A6358]">{tab === "inbox" ? "No messages waiting." : "No answered messages yet."}</p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[#EEF3EF] p-0">
            {list.map((m) => {
              const status = STATUS[m.status] ?? STATUS.read;
              return (
                <li key={m.id} className={`flex items-start gap-3 px-4 py-3 hover:bg-[#F6F9F7] ${m.status === "unread" ? "bg-[#FBFDFB]" : ""}`}>
                  <button type="button" onClick={() => openMessage(m)} className="flex min-w-0 flex-1 gap-3 text-left">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3EF] text-[15px] font-bold text-[#007A35]">
                      {(m.name?.trim() || m.email || "?").charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span className={`text-[14px] text-[#0B2E1F] ${m.status === "unread" ? "font-bold" : "font-semibold"}`}>
                          {m.name?.trim() || "No name given"}
                        </span>
                        <span className="text-[13px] text-[#4A6358]">{m.email || "no email"}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[13px] text-[#4A6358]">{m.message?.trim() || "(empty message)"}</span>
                    </span>
                  </button>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>{status.label}</span>
                    <span className="text-[12px] text-[#4A6358]">{format(new Date(m.createdAt), "dd MMM yyyy")}</span>
                    {canDelete && (
                      <button type="button" onClick={() => remove(m)} className="text-[#7A8E83] hover:text-red-600" aria-label="Delete message">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <MessageDialog message={open} canRespond={canRespond} onClose={() => setOpen(null)} onChanged={load} />
      <ComposeEmailDialog open={composing} onClose={() => setComposing(false)} onSent={load} />

      {/* A sent email, as written */}
      {openSent && (
        <SentEmailView email={openSent} onClose={() => setOpenSent(null)} />
      )}
    </div>
  );
}

function SentEmailView({ email, onClose }: { email: SentEmail; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <p className="m-0 text-[18px] font-bold text-[#0B2E1F]">{email.subject}</p>
        <p className="m-0 mt-1 text-[13px] text-[#4A6358]">
          To {email.to.map((addr, i) => (email.toNames[i] ? `${email.toNames[i]} <${addr}>` : addr)).join(", ")}
        </p>
        <p className="m-0 text-[13px] text-[#4A6358]">
          {email.sentByName ? `Sent by ${email.sentByName} · ` : ""}
          {when(email.createdAt)}
        </p>
        {email.error && <p className="m-0 mt-2 text-[13px] text-red-700">{email.error}</p>}
        <div className="mt-4 whitespace-pre-wrap rounded-xl bg-[#F6F9F7] p-4 text-[14px] leading-relaxed">{email.body}</div>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
