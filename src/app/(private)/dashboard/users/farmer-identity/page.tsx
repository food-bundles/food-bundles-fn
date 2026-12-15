"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAdminAccess } from "@/app/hooks/useAdminAccess";
import { farmerKycService, type FarmerKycRow } from "@/app/services/farmerKycService";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

const FILTERS = [
  { key: "", label: "All" },
  { key: "SUBMITTED", label: "Being checked" },
  { key: "VERIFIED", label: "Verified" },
  { key: "REJECTED", label: "Rejected" },
  { key: "FAILED", label: "Not accepted by MVend" },
];

const KINDS = [
  { key: "", label: "Everyone" },
  { key: "FARMER", label: "Farmers" },
  { key: "CUSTOMER", label: "Restaurants & hotels" },
  { key: "AFFILIATOR", label: "Chefs & affiliators" },
  { key: "STAFF", label: "Aggregators & staff" },
];

const KIND_LABEL: Record<FarmerKycRow["accountKind"], string> = {
  FARMER: "Farmer",
  CUSTOMER: "Restaurant / hotel",
  AFFILIATOR: "Chef / affiliator",
  STAFF: "Staff",
};

const WALLET: Record<FarmerKycRow["wallet"], { label: string; className: string }> = {
  NONE: { label: "No wallet yet", className: "bg-gray-100 text-gray-700" },
  OPENING: { label: "Being opened", className: "bg-amber-100 text-amber-800" },
  NEEDS_PIN: { label: "Waiting for PIN", className: "bg-blue-100 text-blue-800" },
  ACTIVE: { label: "Active", className: "bg-green-100 text-green-800" },
};

const BADGE: Record<FarmerKycRow["status"], string> = {
  VERIFIED: "bg-green-100 text-green-800",
  SUBMITTED: "bg-amber-100 text-amber-800",
  REJECTED: "bg-red-100 text-red-800",
  FAILED: "bg-red-100 text-red-800",
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");

/**
 * Everyone's identity checks (National ID through MVend) and the individual
 * wallets MVend opens once verified: farmers, restaurants / hotels, chefs /
 * affiliators and staff (aggregators). A farmer can be paid only once verified,
 * and only to the number checked here. MVend's answer verifies them on its own;
 * staff can also verify, or reject a mismatch.
 */
export default function FarmerIdentityPage() {
  const { can } = useAdminAccess();
  const canReview = can("farmers", "verify_identity");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("SUBMITTED");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<FarmerKycRow[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await farmerKycService.list({ kind: kind || undefined, status: status || undefined, search: search.trim() || undefined, limit: 50 });
      setRows(data.items);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to load identity checks"));
      setRows([]);
    }
  }, [kind, status, search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const review = async (row: FarmerKycRow, decision: "VERIFIED" | "REJECTED") => {
    let reason: string | undefined;
    if (decision === "REJECTED") {
      reason = window.prompt(`Why is ${row.firstName} ${row.lastName}'s identity rejected? They see this.`)?.trim();
      if (!reason) return;
    } else if (!window.confirm(`Verify ${row.firstName} ${row.lastName}? Their wallet number is ${row.phone.replace(/^250/, "0")}.`)) {
      return;
    }
    setBusyId(row.id);
    try {
      const res = await farmerKycService.review(row.id, decision, reason);
      toast.success(res.message);
      load();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to save the decision"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold">Identity &amp; MVend wallets</h1>
        <p className="text-sm text-gray-600">
          Every user verifies their National ID through MVend, which then opens their own wallet on their account&apos;s phone number. Farmers are paid only to the
          number checked here.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <Button key={k.key} size="sm" variant={kind === k.key ? "secondary" : "ghost"} onClick={() => setKind(k.key)}>
            {k.label}
          </Button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Button
              key={f.key}
              size="sm"
              variant={status === f.key ? "default" : "outline"}
              className={status === f.key ? "bg-green-600 hover:bg-green-700" : ""}
              onClick={() => setStatus(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or phone" className="pl-9" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[880px] text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2">Account</th>
              <th className="px-3 py-2">Name on ID</th>
              <th className="px-3 py-2">National ID</th>
              <th className="px-3 py-2">Wallet number</th>
              <th className="px-3 py-2">Identity</th>
              <th className="px-3 py-2">Wallet</th>
              <th className="px-3 py-2">Sent</th>
              {canReview && <th className="px-3 py-2">Decide</th>}
            </tr>
          </thead>
          <tbody>
            {rows === null ? (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-gray-500">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-gray-500">
                  No identity checks here.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{row.account?.name ?? row.farmer?.name ?? "—"}</div>
                    <div className="text-xs text-gray-500">
                      {KIND_LABEL[row.accountKind] ?? "Farmer"}
                      {row.account?.role ? ` · ${row.account.role.toLowerCase()}` : ""}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {row.firstName} {row.lastName}
                    <div className="text-xs text-gray-500">
                      {row.gender} · born {day(row.dateOfBirth)}
                    </div>
                  </td>
                  <td className="px-3 py-2 font-mono">{row.nationalId}</td>
                  <td className="px-3 py-2">{row.phone.replace(/^250/, "0")}</td>
                  <td className="px-3 py-2">
                    <Badge className={BADGE[row.status]}>{row.status.toLowerCase()}</Badge>
                    {row.reason && <div className="mt-1 max-w-[220px] text-xs text-red-700">{row.reason}</div>}
                    {row.mvendMemberId && <div className="mt-1 text-xs text-gray-500">MVend member {row.mvendMemberId}</div>}
                  </td>
                  <td className="px-3 py-2">
                    {row.wallet && <Badge className={WALLET[row.wallet].className}>{WALLET[row.wallet].label}</Badge>}
                    {row.walletId && <div className="mt-1 text-xs text-gray-500">Wallet {row.walletId}</div>}
                  </td>
                  <td className="px-3 py-2">{day(row.submittedAt)}</td>
                  {canReview && (
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        {row.status !== "VERIFIED" && row.mvendMemberId && (
                          <Button size="sm" disabled={busyId === row.id} className="bg-green-600 hover:bg-green-700" onClick={() => review(row, "VERIFIED")}>
                            Verify
                          </Button>
                        )}
                        {row.status !== "REJECTED" && (
                          <Button size="sm" variant="outline" disabled={busyId === row.id} onClick={() => review(row, "REJECTED")}>
                            Reject
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
