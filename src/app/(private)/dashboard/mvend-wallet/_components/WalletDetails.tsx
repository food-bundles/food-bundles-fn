"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Check, Copy, QrCode, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { MvendOverview } from "@/app/services/mvendService";

const rwf = (n: number) => `${Math.round(n).toLocaleString()} RWF`;
const date = (iso?: string | null) => (iso ? format(new Date(iso), "dd MMM yyyy, HH:mm") : "—");
/** 250788963267 → +250 788 963 267 */
const phone = (msisdn?: string | null) => {
  const d = (msisdn ?? "").replace(/\D/g, "");
  return d.length === 12 ? `+${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}` : msisdn || "—";
};

/**
 * The wallet once it's live: the balance (with Refresh) and the merchant code
 * customers pay to, in the green card; the wallet's details next to it.
 */
export default function WalletDetails({ overview, onRefresh, refreshing }: { overview: MvendOverview; onRefresh: () => void; refreshing: boolean }) {
  const [copied, setCopied] = useState(false);
  const m = overview.merchant ?? {};
  const code = m.merchantCode != null && String(m.merchantCode) !== "" ? String(m.merchantCode) : null;
  const status = (m.walletStatus ?? "").toLowerCase();
  const pending = overview.balance ? overview.balance.account - overview.balance.available : 0;

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy: select the code and copy it");
    }
  };

  const details: [string, React.ReactNode][] = [
    ["Business", m.businessName || "—"],
    ["Member ID", m.memberId || "—"],
    ["Wallet ID", overview.wallet.walletId || m.walletId || "—"],
    ["Linked phone", phone(overview.wallet.msisdn || m.msisdn)],
    [
      "Wallet status",
      <span
        key="s"
        className={`rounded-full px-2 py-0.5 text-[12px] font-semibold capitalize ${
          status === "active" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
        }`}
      >
        {status || "unknown"}
      </span>,
    ],
    ["PIN", m.pinSet ? `Set ${date(m.pinSetAt)}` : "Not set yet"],
    ["Registered", date(m.registeredAt)],
  ];

  return (
    <section className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" aria-label="Wallet details">
      <div className="flex flex-col gap-3 rounded-2xl bg-[#0B2E1F] p-5 text-white sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[1.4px] text-[#7CF2A6]">
            <QrCode className="h-4 w-4" /> Receive payments
          </span>
          <div className="flex flex-col items-end gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[1.2px] text-[#C9DCD0]">Available</span>
            <span className="text-[28px] font-bold leading-none text-[#7CF2A6]">
              {overview.balance ? rwf(overview.balance.available) : "—"}
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-semibold hover:bg-white/20 disabled:opacity-60"
              aria-label="Refresh the balance"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>
        {overview.balanceError && <p className="m-0 text-[12px] text-[#FFB4A8]">{overview.balanceError}</p>}
        {code ? (
          <>
            <span className="text-[13px] text-[#C9DCD0]">Merchant code</span>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[34px] font-bold leading-none tracking-[3px]">{code}</span>
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-semibold hover:bg-white/20"
                aria-label="Copy the merchant code"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="m-0 text-[14px] leading-relaxed text-[#C9DCD0]">
              Customers pay Food Bundles to this code from MTN MoMo, Airtel Money or their bank, like any merchant code. The money
              arrives in this wallet and shows in the MVend statement.
            </p>
          </>
        ) : (
          <p className="m-0 text-[14px] text-[#C9DCD0]">MVend hasn&apos;t sent the merchant code yet. It appears here as soon as they do.</p>
        )}
      </div>

      <div className="rounded-2xl border border-[#DCE6DF] bg-white p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h3 className="m-0 text-[16px] font-bold text-[#0B2E1F]">Wallet details</h3>
          {overview.balance && (
            <span className="text-[13px] text-[#4A6358]">
              Account {rwf(overview.balance.account)} · Available {rwf(overview.balance.available)}
              {pending > 0 ? ` · ${rwf(pending)} on hold` : ""}
            </span>
          )}
        </div>
        <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5 border-t border-[#EEF3EF] pt-2.5">
              <dt className="text-[12px] font-semibold uppercase tracking-wide text-[#4A6358]">{label}</dt>
              <dd className="m-0 text-[15px] font-medium text-[#0B2E1F]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
