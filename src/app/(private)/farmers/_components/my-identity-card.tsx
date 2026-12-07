"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { showToast } from "@/lib/toast";
import { farmerDashboardService, type FarmerKyc } from "@/app/services/farmerDashboardService";
import { PayoutPhoneStep } from "./payout-phone-step";

const errorMessage = (error: unknown) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
  "Could not send your identity. Try again.";

const STATUS = {
  VERIFIED: { label: "Verified", className: "bg-green-100 text-green-800" },
  SUBMITTED: { label: "Being checked", className: "bg-amber-100 text-amber-800" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-800" },
  FAILED: { label: "Not accepted", className: "bg-red-100 text-red-800" },
} as const;

const PHOTOS = [
  { name: "nid_front_image", label: "ID card, front" },
  { name: "nid_back_image", label: "ID card, back" },
  { name: "selfie_image", label: "A photo of your face (selfie)" },
] as const;

/**
 * The farmer proves who they are with their National ID (checked by MVend) before
 * Food Bundles can pay them. Payments then go only to the MoMo number given here.
 * The photos go straight to MVend; Food Bundles does not keep them.
 */
export function MyIdentityCard() {
  const [kyc, setKyc] = useState<FarmerKyc | null | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [sending, setSending] = useState(false);

  // The phone on the account: payouts go to it, and MVend checks it with the ID
  const [account, setAccount] = useState<{ phone: string | null | undefined; hasPassword: boolean }>({ phone: undefined, hasPassword: true });

  const load = useCallback(() => {
    farmerDashboardService
      .getKycContext()
      .then((r) => {
        setKyc(r.kyc);
        setAccount({ phone: r.accountPhone, hasPassword: r.hasPassword });
      })
      .catch(() => setKyc(null));
  }, []);

  useEffect(load, [load]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("source", "web");
    setSending(true);
    try {
      const saved = await farmerDashboardService.submitKyc(form);
      setKyc(saved);
      setEditing(false);
      showToast("success", "Sent. You can be paid once your identity is verified.");
    } catch (error) {
      showToast("error", errorMessage(error));
      load();
    } finally {
      setSending(false);
    }
  };

  const canSend = !kyc || kyc.status === "REJECTED" || kyc.status === "FAILED";
  const status = kyc ? STATUS[kyc.status] : null;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            {kyc?.status === "VERIFIED" ? (
              <ShieldCheck className="h-5 w-5 text-green-600" />
            ) : kyc ? (
              <ShieldAlert className="h-5 w-5 text-amber-600" />
            ) : (
              <ShieldQuestion className="h-5 w-5 text-green-600" />
            )}
            Identity (National ID)
          </CardTitle>
          <CardDescription>
            Food Bundles pays you only after your identity is verified, and only to the phone number on your account.
          </CardDescription>
        </div>
        {status && <Badge className={status.className}>{status.label}</Badge>}
      </CardHeader>
      <CardContent className="space-y-4">
        {kyc !== undefined && account.phone !== undefined && (
          <PayoutPhoneStep
            accountPhone={account.phone}
            hasPassword={account.hasPassword}
            // The saved number counts at once (the account has it now), whatever the next load says
            onSaved={(phone) => setAccount((a) => ({ ...a, phone }))}
          />
        )}
        {kyc === undefined ? (
          <Skeleton className="h-16 w-full" />
        ) : kyc && !editing ? (
          <div className="space-y-2 text-sm">
            <p>
              <b>
                {kyc.firstName} {kyc.lastName}
              </b>{" "}
              · ID {kyc.nationalId} · paid on {kyc.phone.replace(/^250/, "0")}
            </p>
            {kyc.status === "SUBMITTED" && <p className="text-gray-600">MVend is checking it. This can take a little while.</p>}
            {kyc.reason && kyc.status !== "VERIFIED" && <p className="text-red-700">{kyc.reason}</p>}
            {canSend && (
              <Button onClick={() => setEditing(true)} className="bg-green-600 hover:bg-green-700">
                Send it again
              </Button>
            )}
          </div>
        ) : !editing ? (
          <Button onClick={() => setEditing(true)} className="bg-green-600 hover:bg-green-700">
            Verify my identity
          </Button>
        ) : (
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="kyc-first">First name (as on the ID)</Label>
              <Input id="kyc-first" name="first_name" required defaultValue={kyc?.firstName ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-last">Last name (as on the ID)</Label>
              <Input id="kyc-last" name="last_name" required defaultValue={kyc?.lastName ?? ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-nid">National ID number</Label>
              <Input id="kyc-nid" name="national_id_number" required inputMode="numeric" pattern="\d{16}" maxLength={16} placeholder="16 digits" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kyc-dob">Date of birth</Label>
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
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="kyc-email">Email (optional)</Label>
              <Input id="kyc-email" name="email" type="email" defaultValue={kyc?.email ?? ""} />
            </div>
            {PHOTOS.map((photo) => (
              <div key={photo.name} className="space-y-1.5">
                <Label htmlFor={photo.name}>{photo.label}</Label>
                <Input id={photo.name} name={photo.name} type="file" accept="image/jpeg,image/png" capture={photo.name === "selfie_image" ? "user" : "environment"} required />
              </div>
            ))}
            {account.phone === null && (
              <p className="text-sm font-medium text-amber-800 sm:col-span-2">
                Add your number in the yellow box above first: Send code, type the code from the SMS, then Save my number.
              </p>
            )}
            <p className="text-xs text-gray-500 sm:col-span-2">
              Your photos go straight to MVend, our payment partner, to check your National ID. Food Bundles does not keep them.
            </p>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" disabled={sending || account.phone === null} className="bg-green-600 hover:bg-green-700">
                {sending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send for checking
              </Button>
              <Button type="button" variant="outline" disabled={sending} onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
