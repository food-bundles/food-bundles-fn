import { MvendWalletCard } from "@/components/mvend/mvend-wallet-card";

/** The signed-in user's own MVend wallet: identity check, then wallet and PIN */
export default function MvendWalletPage() {
  return (
    <div className="p-3">
      <MvendWalletCard />
    </div>
  );
}
