"use client";

import { useState } from "react";
import { Loader2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showToast } from "@/lib/toast";
import { farmerDashboardService } from "@/app/services/farmerDashboardService";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

/** 250788123456 / 0788123456 → 0788 123 456 */
const shown = (phone: string) => {
  const d = phone.replace(/\D/g, "").replace(/^250/, "0");
  return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : phone;
};

/**
 * The number the farmer is paid on (the phone on their account). Adding or
 * changing it sends a code to the new number; it is saved once the code is right.
 */
export function PayoutPhoneStep({
  accountPhone,
  hasPassword,
  onSaved,
}: {
  accountPhone: string | null;
  hasPassword: boolean;
  /** The number now on the account */
  onSaved: (phone: string) => void;
}) {
  const [editing, setEditing] = useState(!accountPhone);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const sendCode = async () => {
    setBusy(true);
    try {
      await farmerDashboardService.requestPhoneChange(phone.trim(), password || undefined);
      setCodeSent(true);
      showToast("success", `We sent a code by SMS to ${shown(phone)}.`);
    } catch (error) {
      showToast("error", errorMessage(error, "Could not send the code. Check the number and try again."));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    try {
      const saved = await farmerDashboardService.confirmPhoneChange(phone.trim(), code.trim());
      showToast("success", "Your phone number is saved. You are paid on it.");
      setEditing(false);
      setCodeSent(false);
      setCode("");
      setPassword("");
      onSaved(saved);
    } catch (error) {
      showToast("error", errorMessage(error, "Wrong code. Try again."));
    } finally {
      setBusy(false);
    }
  };

  if (!editing && accountPhone) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm">
        <span className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-green-600" /> You are paid on <b>{shown(accountPhone)}</b>
        </span>
        <button type="button" className="text-green-700 underline" onClick={() => setEditing(true)}>
          Change number
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
      <p className="m-0 text-sm text-amber-900">
        {accountPhone
          ? "Enter your new MTN or Airtel number. We send a code to it."
          : "First add the MTN or Airtel number you are paid on. We send a code to it."}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="payout-phone">Mobile money number</Label>
          <Input
            id="payout-phone"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value.replace(/[^\d+]/g, "").slice(0, 13));
              setCodeSent(false);
            }}
            inputMode="tel"
            placeholder="07…"
            disabled={busy}
          />
        </div>
        {hasPassword && !codeSent && (
          <div className="space-y-1.5">
            <Label htmlFor="payout-password">Your password</Label>
            <Input id="payout-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} />
          </div>
        )}
        {codeSent && (
          <div className="space-y-1.5">
            <Label htmlFor="payout-code">Code from the SMS</Label>
            <Input
              id="payout-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="6 digits"
              disabled={busy}
              autoFocus
            />
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {codeSent ? (
          <>
            <Button type="button" onClick={confirm} disabled={busy || code.length !== 6} className="bg-green-600 hover:bg-green-700">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save my number
            </Button>
            <Button type="button" variant="outline" onClick={sendCode} disabled={busy}>
              Send a new code
            </Button>
          </>
        ) : (
          <Button
            type="button"
            onClick={sendCode}
            disabled={busy || !/^(\+?250|0)?7[2389]\d{7}$/.test(phone) || (hasPassword && !password)}
            className="bg-green-600 hover:bg-green-700"
          >
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send code
          </Button>
        )}
        {accountPhone && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>
    </div>
  );
}
