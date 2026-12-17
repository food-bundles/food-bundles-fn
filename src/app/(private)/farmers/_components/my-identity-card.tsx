"use client";

import { useEffect, useState } from "react";
import { MvendWalletCard } from "@/components/mvend/mvend-wallet-card";
import { farmerDashboardService } from "@/app/services/farmerDashboardService";
import { PayoutPhoneStep } from "./payout-phone-step";

/**
 * The farmer proves who they are with their National ID (checked by MVend) before
 * Food Bundles can pay them, and MVend then opens their own individual wallet on
 * the phone number of their account. Payments go only to that number.
 * The photos go straight to MVend; Food Bundles does not keep them.
 */
export function MyIdentityCard() {
  const [hasPassword, setHasPassword] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    farmerDashboardService
      .getKycContext()
      .then((r) => setHasPassword(r.hasPassword))
      .catch(() => setHasPassword(true));
  }, []);

  return (
    <MvendWalletCard
      title="Identity and Food Bundles wallet"
      description="Food Bundles pays you only after your identity is verified, and only to the phone number on your account. Your own Food Bundles wallet is then opened on that number."
      phoneStep={(accountPhone, onSaved) =>
        hasPassword !== undefined && <PayoutPhoneStep accountPhone={accountPhone} hasPassword={hasPassword} onSaved={onSaved} />
      }
    />
  );
}
