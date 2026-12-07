"use client";

import { useEffect, useState } from "react";
import { Banknote, Loader2, ShieldAlert, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { FarmerSubmission } from "@/app/contexts/submission-context";
import { submissionService } from "@/app/services/submissionServices";
import { useAdminAccess } from "@/app/hooks/useAdminAccess";

type Method = "MOMO" | "MVEND" | "CASH";

const rwf = (value: number | null | undefined) => `${Math.round(value ?? 0).toLocaleString()} RWF`;

const errorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
  (error as Error)?.message ||
  fallback;

/** 250788123456 → 0788 123 456 */
const localPhone = (msisdn: string) => {
  const d = msisdn.replace(/\D/g, "").replace(/^250/, "0");
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : msisdn;
};

const KYC_TEXT: Record<string, string> = {
  SUBMITTED: "The farmer's National ID is still being checked by MVend.",
  REJECTED: "The farmer's identity was rejected: they must send it again.",
  FAILED: "MVend could not check the farmer's identity: they must send it again.",
};

/**
 * Stage 4: pay the farmer by MoMo, from the MVend wallet, or record cash. Only a
 * farmer with a verified identity can be paid, MoMo goes only to the phone on
 * their account (not editable), and every payout needs the code sent to the payout approvers.
 */
export function PaySubmissionModal({
  submission,
  onClose,
  onDone,
}: {
  submission: FarmerSubmission | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { can } = useAdminAccess();
  const canMvend = can("mvend_wallet", "pay_farmers");
  const [method, setMethod] = useState<Method>("MOMO");
  const [approval, setApproval] = useState<{ approvalId: string; sentTo: string[] } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"code" | "pay" | null>(null);

  useEffect(() => {
    setMethod("MOMO");
    setApproval(null);
    setCode("");
  }, [submission]);

  if (!submission) return null;

  const kyc = submission.farmerKyc ?? null;
  const verified = kyc?.status === "VERIFIED";
  // Always the phone on the farmer's account: shown, never typed or changed here
  const accountPhone = submission.farmer?.phone ?? null;
  const unit = submission.unit ? ` ${submission.unit}` : "";

  const choose = (m: Method) => {
    setMethod(m);
    // A code is for one method only
    setApproval(null);
    setCode("");
  };

  const sendCode = async () => {
    setBusy("code");
    try {
      const res = await submissionService.requestPayoutCode(submission.id, method);
      setApproval({ approvalId: res.data.approvalId, sentTo: res.data.sentTo });
      setCode("");
      toast.success(res.message);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to send the payout code"));
    } finally {
      setBusy(null);
    }
  };

  const pay = async () => {
    if (!approval) return;
    setBusy("pay");
    try {
      const body = { approvalId: approval.approvalId, code: code.trim() };
      if (method === "CASH") {
        await submissionService.paySubmissionCash(submission.id, body);
        toast.success("Payment recorded. The farmer gets an SMS receipt.");
      } else if (method === "MVEND") {
        await submissionService.paySubmissionMomo(submission.id, "MVEND", body);
        toast.success("Sent from the MVend wallet. It completes when MVend confirms.");
      } else {
        await submissionService.paySubmissionMomo(submission.id, "MOMO", body);
        toast.success("MoMo payment sent. Confirm it in the payout history once it arrives.");
      }
      onDone();
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to pay the farmer"));
    } finally {
      setBusy(null);
    }
  };

  const options = [
    { key: "MOMO" as const, label: "Mobile money", hint: "To the farmer's verified MoMo", icon: Smartphone },
    ...(canMvend ? [{ key: "MVEND" as const, label: "MVend wallet", hint: "From Food Bundles' wallet to their MoMo", icon: Wallet }] : []),
    { key: "CASH" as const, label: "Cash", hint: "Already paid by hand", icon: Banknote },
  ];

  return (
    <Dialog open={!!submission} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pay farmer</DialogTitle>
          <DialogDescription>
            {submission.acceptedQty}
            {unit} {submission.productName} × {rwf(submission.acceptedPrice)}
            {unit ? ` per${unit}` : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-3">
            <span className="text-sm text-green-800">Amount</span>
            <span className="text-xl font-bold text-green-800">{rwf(submission.totalAmount)}</span>
          </div>

          {verified ? (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 px-3 py-2 text-sm text-green-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Identity verified.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {(kyc && KYC_TEXT[kyc.status]) ||
                  "This farmer hasn't verified their identity (National ID). They do it in the farmer app or on the website (Profile > Identity)."}{" "}
                They can&apos;t be paid until it is verified.
              </span>
            </div>
          )}

          <div className={`grid gap-2 ${options.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
            {options.map((option) => (
              <button
                key={option.key}
                type="button"
                disabled={!verified || !!busy}
                onClick={() => choose(option.key)}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                  method === option.key
                    ? "border-green-600 bg-green-50 ring-1 ring-green-600"
                    : "border-gray-300 hover:border-green-300"
                }`}
              >
                <option.icon className="h-4 w-4 text-green-700" />
                <span className="text-sm font-semibold text-gray-900">{option.label}</span>
                <span className="text-xs text-gray-500">{option.hint}</span>
              </button>
            ))}
          </div>

          {method !== "CASH" && (
            <div className="space-y-1.5">
              <Label>Paid to (the farmer&apos;s account phone)</Label>
              <div className="rounded-md border bg-gray-50 px-3 py-2 font-mono text-sm text-gray-900" aria-readonly="true">
                {accountPhone ? localPhone(accountPhone) : "No phone on the farmer's account"}
              </div>
            </div>
          )}

          {approval && (
            <div className="space-y-1.5">
              <Label htmlFor="payout-code">Payout code</Label>
              <Input
                id="payout-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                disabled={!!busy}
                autoFocus
              />
              <p className="text-xs text-gray-500">
                Sent by SMS to {approval.sentTo.join(", ")}. Valid 10 minutes.{" "}
                <button type="button" className="text-green-700 underline" onClick={sendCode} disabled={!!busy}>
                  Send a new code
                </button>
              </p>
            </div>
          )}
          <p className="text-xs text-gray-500">Once paid, the amount is added to Food Bundles&apos; expenses.</p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={!!busy}>
            Cancel
          </Button>
          {approval ? (
            <Button onClick={pay} disabled={!!busy || code.length !== 6} className="bg-green-600 hover:bg-green-700">
              {busy === "pay" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {method === "CASH" ? "Record cash payment" : `Send ${rwf(submission.totalAmount)}`}
            </Button>
          ) : (
            <Button onClick={sendCode} disabled={!verified || !!busy || (method !== "CASH" && !accountPhone)} className="bg-green-600 hover:bg-green-700">
              {busy === "code" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send payout code
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
