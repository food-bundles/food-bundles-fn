"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { roleApplicationService } from "@/app/services/roleService";

/**
 * "Acting as Restaurant / Hotel / School…": only for a super admin (act-as) in
 * their own customer account. Picking a type changes the prices they see; every
 * other customer keeps the type of their account and never sees this.
 */
export function ActingCustomerType() {
  const [state, setState] = useState<{ current: string | null; types: { id: string; name: string }[] } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    roleApplicationService
      .getActingCustomerType()
      .then((r) => setState(r.canPick ? { current: r.current ?? null, types: r.types ?? [] } : null))
      .catch(() => setState(null));
  }, []);

  if (!state || state.types.length === 0) return null;

  const choose = async (id: string) => {
    if (!id || id === state.current) return;
    setSaving(true);
    try {
      const res = await roleApplicationService.setActingCustomerType(id);
      toast.success(res.message);
      // Prices, cart and categories follow the new type
      window.location.reload();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Could not change the customer type");
      setSaving(false);
    }
  };

  return (
    <label className="hidden items-center gap-2 rounded-full border border-[#DCE6DF] bg-[#F6F9F7] py-1 pl-3 pr-1 text-[13px] font-bold text-[#0B2E1F] sm:flex">
      Acting as
      <select
        value={state.current ?? ""}
        onChange={(e) => void choose(e.target.value)}
        disabled={saving}
        aria-label="Customer type to act as"
        className="h-8 cursor-pointer rounded-full border border-[#DCE6DF] bg-white px-2 text-[13px] font-bold text-[#0B2E1F] focus:border-[#00A43A] focus:outline-none disabled:opacity-60"
      >
        {!state.current && <option value="">Choose…</option>}
        {state.types.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </label>
  );
}
