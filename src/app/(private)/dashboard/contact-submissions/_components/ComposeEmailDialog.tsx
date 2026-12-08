"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contactError, contactService, type Recipient } from "@/app/services/contactService";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Write a new email from Food Bundles to anyone: pick people by name or email
 * (customers, hotels, farmers, affiliators, staff) or type any address.
 * Each recipient gets their own copy.
 */
export function ComposeEmailDialog({
  open,
  onClose,
  onSent,
  initialTo = [],
}: {
  open: boolean;
  onClose: () => void;
  onSent: () => void;
  initialTo?: Recipient[];
}) {
  const [to, setTo] = useState<Recipient[]>(initialTo);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Recipient[]>([]);
  const [searching, setSearching] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTo(initialTo);
    setQuery("");
    setResults([]);
    setSubject("");
    setBody("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      contactService
        .recipients(q)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const add = (r: Recipient) => {
    const email = r.email.trim().toLowerCase();
    if (!EMAIL.test(email)) return toast.error("That is not a valid email address");
    if (!to.some((x) => x.email === email)) setTo((prev) => [...prev, { ...r, email }]);
    setQuery("");
    setResults([]);
  };

  // Enter or comma adds what was typed as an address
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Enter" || e.key === ",") && query.trim()) {
      e.preventDefault();
      add({ name: "", email: query.trim().replace(/,$/, "") });
    }
  };

  const send = async () => {
    const pending = query.trim();
    const list = pending && EMAIL.test(pending) && !to.some((x) => x.email === pending.toLowerCase())
      ? [...to, { name: "", email: pending.toLowerCase() }]
      : to;
    setSending(true);
    try {
      const res = await contactService.compose(list, subject, body);
      toast.success(res.message || "Email sent");
      onSent();
      onClose();
    } catch (error) {
      toast.error(contactError(error, "The email could not be sent"));
    } finally {
      setSending(false);
    }
  };

  const typedIsEmail = EMAIL.test(query.trim());

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !sending && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New email</DialogTitle>
          <DialogDescription>Sent from Food Bundles&apos; address. Each person gets their own copy.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="compose-to">To</Label>
            <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-lg border border-[#DCE6DF] px-2 py-1.5 focus-within:border-[#00A43A]">
              {to.map((r) => (
                <span key={r.email} className="inline-flex items-center gap-1 rounded-full bg-[#EEF3EF] px-2.5 py-1 text-xs text-[#0B2E1F]">
                  {r.name ? <b>{r.name}</b> : null}
                  <span className={r.name ? "text-[#4A6358]" : ""}>{r.email}</span>
                  <button type="button" onClick={() => setTo((p) => p.filter((x) => x.email !== r.email))} aria-label={`Remove ${r.email}`}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A8E83]" />
                <input
                  id="compose-to"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKey}
                  placeholder={to.length ? "Add someone else" : "Name or email of a customer, farmer… or any address"}
                  className="h-8 w-full bg-transparent pl-7 text-sm outline-none"
                  disabled={sending}
                />
                {searching && <Loader2 className="absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-[#7A8E83]" />}
              </div>
            </div>
            {(results.length > 0 || typedIsEmail) && (
              <ul className="max-h-52 overflow-y-auto rounded-lg border border-[#DCE6DF] bg-white text-sm shadow-sm">
                {typedIsEmail && !results.some((r) => r.email === query.trim().toLowerCase()) && (
                  <li>
                    <button type="button" onClick={() => add({ name: "", email: query.trim() })} className="w-full px-3 py-2 text-left hover:bg-[#F6F9F7]">
                      Add <b>{query.trim()}</b>
                    </button>
                  </li>
                )}
                {results.map((r) => (
                  <li key={`${r.kind}-${r.email}`}>
                    <button type="button" onClick={() => add(r)} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[#F6F9F7]">
                      <span>
                        <span className="font-medium text-[#0B2E1F]">{r.name || r.email}</span>
                        {r.name && <span className="block text-xs text-[#4A6358]">{r.email}</span>}
                      </span>
                      {r.kind && <span className="rounded-full bg-[#EEF3EF] px-2 py-0.5 text-[11px] text-[#4A6358]">{r.kind}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compose-subject">Subject</Label>
            <Input id="compose-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} disabled={sending} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="compose-body">Message</Label>
            <Textarea
              id="compose-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={12}
              placeholder={"Dear …,\n\n…\n\nKind regards,\nFood Bundles"}
              disabled={sending}
            />
            <p className="text-xs text-[#4A6358]">Sent as written, in Food Bundles&apos; email layout. Leave an empty line between paragraphs.</p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            onClick={send}
            disabled={sending || (!to.length && !typedIsEmail) || !subject.trim() || !body.trim()}
            className="bg-[#007A35] hover:bg-[#0F5C36]"
          >
            {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Send{to.length > 1 ? ` to ${to.length}` : ""}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
