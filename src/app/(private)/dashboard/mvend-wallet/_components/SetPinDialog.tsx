"use client";

import { useState } from "react";
import { Check, Circle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mvendService } from "@/app/services/mvendService";

const apiMessage = (e: unknown, fallback: string) => {
  const err = e as { response?: { status?: number; data?: { message?: string } }; message?: string };
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.response?.status) return `${fallback} (HTTP ${err.response.status})`;
  return err?.message ? `${fallback}: ${err.message}` : fallback;
};

/** MVend's PIN rule: exactly 5 digits, not all the same (11111) nor counting up or down (12345, 54321) */
const PIN_LENGTH = 5;
const allSame = (p: string) => /^(\d)\1+$/.test(p);
const counting = (p: string) => "0123456789".includes(p) || "9876543210".includes(p);

const pinProblem = (p: string): string | null => {
  if (p.length !== PIN_LENGTH) return `The PIN must be exactly ${PIN_LENGTH} digits (${p.length}/${PIN_LENGTH}).`;
  if (allSame(p)) return "Too simple: not the same digit 5 times (like 11111).";
  if (counting(p)) return "Too simple: not digits in a row (like 12345 or 54321).";
  return null;
};

/**
 * Set the merchant wallet's PIN once MVend has created the wallet. MVend gets
 * it (kyc/set-pin) and the server keeps it encrypted to sign wallet calls.
 * The rules show up front and are checked while typing, so MVend never has to refuse it.
 */
export default function SetPinDialog({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const problem = pin ? pinProblem(pin) : null;
  const mismatch = confirmPin.length > 0 && pin !== confirmPin;
  const valid = !!pin && !problem && pin === confirmPin;

  const close = () => {
    setPin("");
    setConfirmPin("");
    onClose();
  };

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const res = await mvendService.setPin(pin, confirmPin);
      if (res.data.verified) toast.success(res.message);
      else toast.warning(res.message);
      close();
      onDone();
    } catch (e) {
      toast.error(apiMessage(e, "Could not set the PIN"));
    } finally {
      setBusy(false);
    }
  };

  const digits = (v: string) => v.replace(/\D/g, "").slice(0, PIN_LENGTH);
  const rules = [
    { ok: pin.length === PIN_LENGTH, label: `Exactly ${PIN_LENGTH} digits` },
    { ok: pin.length === PIN_LENGTH && !allSame(pin) && !counting(pin), label: "Not too simple (no 11111, 12345, 54321)" },
    { ok: !!confirmPin && pin === confirmPin, label: "Both PINs are the same" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Set the wallet PIN</DialogTitle>
          <DialogDescription>
            Exactly {PIN_LENGTH} digits. MVend uses it to approve every payment from this wallet. Food Bundles keeps it encrypted.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save();
          }}
        >
          <Input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={PIN_LENGTH}
            placeholder={`New PIN (${PIN_LENGTH} digits)`}
            value={pin}
            onChange={(e) => setPin(digits(e.target.value))}
            aria-label="New PIN"
            aria-invalid={!!problem}
          />
          {problem && <p className="m-0 text-[13px] text-red-600">{problem}</p>}
          <Input
            type="password"
            inputMode="numeric"
            autoComplete="new-password"
            maxLength={PIN_LENGTH}
            placeholder="Repeat the PIN"
            value={confirmPin}
            onChange={(e) => setConfirmPin(digits(e.target.value))}
            aria-label="Repeat the PIN"
            aria-invalid={mismatch}
          />
          {mismatch && <p className="m-0 text-[13px] text-red-600">The two PINs are different.</p>}
          <ul className="m-0 list-none space-y-1 p-0" aria-label="PIN rules">
            {rules.map((r) => (
              <li key={r.label} className={`flex items-center gap-2 text-[13px] ${r.ok ? "text-green-700" : "text-gray-500"}`}>
                {r.ok ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : <Circle className="h-3.5 w-3.5" aria-label="To do" />}
                {r.label}
              </li>
            ))}
          </ul>
          <button type="submit" hidden aria-hidden="true" />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button className="bg-[#007A35] hover:bg-[#0F5C36]" onClick={save} disabled={!valid || busy}>
            {busy && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Set PIN
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
