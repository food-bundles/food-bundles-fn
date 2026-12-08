"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Loader2, Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contactError, contactService, type ContactSubmission } from "@/app/services/contactService";

/** One contact message in full, with the answer already sent or a box to answer by email */
export function MessageDialog({
  message,
  canRespond,
  onClose,
  onChanged,
}: {
  message: ContactSubmission | null;
  canRespond: boolean;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [subject, setSubject] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!message) return;
    setSubject("Re: Your message to Food Bundles");
    setReply(message.name?.trim() ? `Dear ${message.name.trim()},\n\n` : "");
  }, [message]);

  if (!message) return null;
  const answered = message.status === "responded";

  const send = async () => {
    setSending(true);
    try {
      await contactService.reply(message.id, subject, reply);
      toast.success("Reply sent");
      onChanged();
      onClose();
    } catch (error) {
      toast.error(contactError(error, "The reply could not be sent"));
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={!!message} onOpenChange={(o) => !o && !sending && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{message.name?.trim() || "No name given"}</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {message.email ? (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" /> {message.email}
              </span>
            ) : (
              <span>No email given</span>
            )}
            <span>{format(new Date(message.createdAt), "dd MMM yyyy, HH:mm")}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="whitespace-pre-wrap rounded-xl bg-[#F6F9F7] p-4 text-[14px] leading-relaxed text-[#0B2E1F]">
          {message.message?.trim() || "(empty message)"}
        </div>

        {answered && message.response && (
          <div className="space-y-1">
            <p className="m-0 text-xs font-bold uppercase tracking-wide text-[#007A35]">Our answer</p>
            <div className="whitespace-pre-wrap rounded-xl border border-[#DCE6DF] p-4 text-[14px] leading-relaxed">{message.response}</div>
          </div>
        )}

        {canRespond && message.email && (
          <div className="space-y-3 border-t border-[#EEF3EF] pt-4">
            <p className="m-0 text-sm font-semibold text-[#0B2E1F]">{answered ? "Write again" : "Answer by email"}</p>
            <div className="space-y-1.5">
              <Label htmlFor="reply-subject">Subject</Label>
              <Input id="reply-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} disabled={sending} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reply-body">Message</Label>
              <Textarea id="reply-body" value={reply} onChange={(e) => setReply(e.target.value)} rows={8} disabled={sending} />
              <p className="text-xs text-[#4A6358]">Their message is quoted under your answer.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose} disabled={sending}>
                Close
              </Button>
              <Button onClick={send} disabled={sending || !reply.trim() || !subject.trim()} className="bg-[#007A35] hover:bg-[#0F5C36]">
                {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                Send answer
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
