"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Eye, Loader2, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { showToast } from "@/lib/toast";
import { mvendMemberService, type MvendMember } from "@/app/services/mvendMemberService";

const STATUS = {
  VERIFIED: { label: "Identity verified", className: "bg-green-100 text-green-800" },
  SUBMITTED: { label: "Being checked", className: "bg-amber-100 text-amber-800" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-800" },
  FAILED: { label: "Not accepted", className: "bg-red-100 text-red-800" },
} as const;

const PHOTOS = [
  { name: "nid_front_image", label: "ID card, front" },
  { name: "nid_back_image", label: "ID card, back" },
  { name: "selfie_image", label: "A photo of your face (selfie)" },
] as const;

const rwf = (n: number) => `${Math.round(n).toLocaleString()} RWF`;
const localPhone = (p: string) => p.replace(/^250/, "0");

/**
 * Users never see the payment partner's name here: to them it is their
 * "Food Bundles wallet" (MVend appears only on staff pages).
 * The signed-in user's own MVend wallet, for any user (farmer, customer, chef,
 * aggregator…): 1. send their identity to MVend, 2. MVend checks it and opens an
 * individual wallet on the account's phone, 3. choose the wallet PIN, 4. use it
 * (balance read with the PIN, which is never stored). `phoneStep` lets a page add
 * its way of adding the phone number when the account has none.
 */
export function MvendWalletCard({
  title = "My Food Bundles wallet",
  description = "Your own wallet, on the phone number of your account.",
  phoneStep,
  showSkeleton = true,
}: {
  title?: string;
  description?: string;
  phoneStep?: (accountPhone: string | null, onSaved: (phone: string) => void) => ReactNode;
  showSkeleton?: boolean;
}) {
  const [member, setMember] = useState<MvendMember | null | undefined>(undefined);
  const [accountPhone, setAccountPhone] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pin, setPin] = useState("");
  const [pin2, setPin2] = useState("");
  const [balance, setBalance] = useState<{ account: number; available: number } | null>(null);

  const load = useCallback(() => {
    mvendMemberService
      .me()
      .then((r) => {
        setMember(r.member);
        setAccountPhone(r.accountPhone);
      })
      .catch(() => setMember(null));
  }, []);
  useEffect(load, [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      showToast("error", (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const sendIdentity = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("source", "web");
    void run(async () => {
      setMember(await mvendMemberService.register(form));
      setEditing(false);
      showToast("success", "Sent for checking. Once your identity is checked, your wallet is opened.");
    });
  };

  const choosePin = () =>
    run(async () => {
      setMember(await mvendMemberService.setPin(pin, pin2));
      setPin("");
      setPin2("");
      showToast("success", "Your wallet PIN is set. Your wallet is ready.");
    });

  const showBalance = () =>
    run(async () => {
      setBalance(await mvendMemberService.balance(pin));
      setPin("");
    });

  const status = member ? STATUS[member.status] : null;
  const canSend = !member || member.status === "REJECTED" || member.status === "FAILED";
  const pinInput = (value: string, set: (v: string) => void, id: string, label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        value={value}
        onChange={(e) => set(e.target.value.replace(/\D/g, "").slice(0, 5))}
        placeholder="5 digits"
        disabled={busy}
      />
    </div>
  );

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            {member?.wallet === "ACTIVE" ? (
              <Wallet className="h-5 w-5 text-green-600" />
            ) : member?.status === "VERIFIED" ? (
              <ShieldCheck className="h-5 w-5 text-green-600" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-amber-600" />
            )}
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {member?.wallet === "ACTIVE" ? (
          <Badge className="bg-green-100 text-green-800">Wallet active</Badge>
        ) : (
          status && <Badge className={status.className}>{status.label}</Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {member !== undefined && phoneStep?.(accountPhone, (phone) => setAccountPhone(phone))}

        {member === undefined ? (
          showSkeleton ? <Skeleton className="h-16 w-full" /> : null
        ) : member && !editing ? (
          <div className="space-y-3 text-sm">
            <p className="m-0">
              <b>
                {member.firstName} {member.lastName}
              </b>{" "}
              · ID {member.nationalId} · wallet number {localPhone(member.phone)}
            </p>

            {member.status === "SUBMITTED" && <p className="m-0 text-gray-600">Step 1 of 3 · Your identity is being checked. This can take a little while.</p>}
            {member.reason && member.status !== "VERIFIED" && <p className="m-0 text-red-700">{member.reason}</p>}
            {member.status === "VERIFIED" && member.wallet === "OPENING" && (
              <p className="m-0 text-gray-600">Step 2 of 3 · Identity verified. Your wallet is being opened; come back a little later to choose its PIN.</p>
            )}

            {member.wallet === "NEEDS_PIN" && (
              <div className="space-y-3 rounded-lg border border-green-200 p-3">
                <p className="m-0 font-medium text-green-800">Step 3 of 3 · Your wallet is open: choose its PIN</p>
                <p className="m-0 text-xs text-gray-600">5 digits, not all the same and not in a row (like 12345). You type it each time you use the wallet; Food Bundles doesn&apos;t keep it.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {pinInput(pin, setPin, "mvend-pin", "New PIN")}
                  {pinInput(pin2, setPin2, "mvend-pin2", "Type it again")}
                </div>
                <Button onClick={choosePin} disabled={busy || pin.length !== 5 || pin2.length !== 5} className="bg-green-600 hover:bg-green-700">
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Set my PIN
                </Button>
              </div>
            )}

            {member.wallet === "ACTIVE" && (
              <div className="space-y-3 rounded-lg border border-gray-200 p-3">
                {balance ? (
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="m-0 text-xs uppercase tracking-wide text-gray-500">Available</p>
                      <p className="m-0 text-2xl font-bold text-green-700">{rwf(balance.available)}</p>
                    </div>
                    <p className="m-0 text-xs text-gray-500">On the account: {rwf(balance.account)}</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="w-40">{pinInput(pin, setPin, "mvend-balance-pin", "Your wallet PIN")}</div>
                    <Button onClick={showBalance} disabled={busy || pin.length !== 5} variant="outline">
                      {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Eye className="mr-2 h-4 w-4" />}
                      Show balance
                    </Button>
                  </div>
                )}
                {member.walletId && <p className="m-0 text-xs text-gray-500">Wallet ID {member.walletId}</p>}
              </div>
            )}

            {canSend && (
              <Button onClick={() => setEditing(true)} className="bg-green-600 hover:bg-green-700">
                Send it again
              </Button>
            )}
          </div>
        ) : !editing ? (
          <div className="space-y-2">
            <p className="m-0 text-sm text-gray-600">
              To open your wallet, we first check your identity with your National ID. Your wallet then uses the phone number of your account
              {accountPhone ? ` (${localPhone(accountPhone)})` : ""}.
            </p>
            <Button onClick={() => setEditing(true)} disabled={!accountPhone} className="bg-green-600 hover:bg-green-700">
              Open my wallet
            </Button>
            {!accountPhone && <p className="m-0 text-sm font-medium text-amber-800">Add a phone number to your account first: your wallet uses it.</p>}
          </div>
        ) : (
          <form onSubmit={sendIdentity} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="kyc-first">First name (as on the ID)</Label>
              <Input id="kyc-first" name="first_name" required defaultValue={member?.firstName ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-last">Last name (as on the ID)</Label>
              <Input id="kyc-last" name="last_name" required defaultValue={member?.lastName ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-nid">National ID number</Label>
              <Input id="kyc-nid" name="national_id_number" required inputMode="numeric" pattern="\d{16}" maxLength={16} placeholder="16 digits" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-dob">Date of birth (as on the ID)</Label>
              <Input id="kyc-dob" name="date_of_birth" type="date" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-gender">Gender</Label>
              <select id="kyc-gender" name="gender" required className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Choose</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-email">Email (optional)</Label>
              <Input id="kyc-email" name="email" type="email" defaultValue={member?.email ?? ""} />
            </div>
            {PHOTOS.map((photo) => (
              <div key={photo.name} className="space-y-1.5">
                <Label htmlFor={photo.name}>{photo.label}</Label>
                <Input id={photo.name} name={photo.name} type="file" accept="image/jpeg,image/png" capture={photo.name === "selfie_image" ? "user" : "environment"} required />
              </div>
            ))}
            <p className="text-xs text-gray-500 sm:col-span-2">
              Your photos are used only to check your National ID with our payment partner. Food Bundles does not keep them.
            </p>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={busy || !accountPhone} className="bg-green-600 hover:bg-green-700">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send for checking
              </Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
