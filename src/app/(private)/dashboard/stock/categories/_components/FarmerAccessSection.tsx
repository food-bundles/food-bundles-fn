"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import createAxiosClient from "@/app/hooks/axiosClient";

export interface AccessFarmer {
  id: string;
  name: string | null;
  phone: string | null;
  email?: string | null;
}

export interface FarmerAccess {
  showToFarmers: boolean;
  /** Farmers for whom it is the other way round */
  exceptions: AccessFarmer[];
}

export const farmerAccessApi = {
  get: async (categoryId: string): Promise<FarmerAccess> => {
    const res = await createAxiosClient().get(`/category/${categoryId}/farmer-access`);
    return { showToFarmers: res.data.data.showToFarmers, exceptions: res.data.data.exceptions };
  },
  save: async (categoryId: string, access: FarmerAccess) =>
    createAxiosClient().put(`/category/${categoryId}/farmer-access`, {
      showToFarmers: access.showToFarmers,
      farmerIds: access.exceptions.map((f) => f.id),
    }),
  search: async (q: string): Promise<AccessFarmer[]> => {
    const res = await createAxiosClient().get("/category/farmer-search", { params: { q } });
    return res.data.data ?? [];
  },
};

const label = (f: AccessFarmer) => f.name || f.email || f.phone || "Farmer";

/**
 * Which farmers can see and sell this category: all farmers or none, plus the
 * farmers for whom it's the other way round (e.g. BRALIRWA hidden from farmers,
 * except the ones who supply it).
 */
export function FarmerAccessSection({
  value,
  onChange,
  canPickFarmers,
}: {
  value: FarmerAccess;
  onChange: (next: FarmerAccess) => void;
  /** Exceptions are chosen once the category exists */
  canPickFarmers: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AccessFarmer[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      farmerAccessApi
        .search(q)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const add = (f: AccessFarmer) => {
    if (!value.exceptions.some((x) => x.id === f.id)) onChange({ ...value, exceptions: [...value.exceptions, f] });
    setQuery("");
    setResults([]);
  };
  const remove = (id: string) => onChange({ ...value, exceptions: value.exceptions.filter((x) => x.id !== id) });

  return (
    <div className="space-y-3 rounded-lg border border-gray-200 p-3">
      <div className="flex items-start gap-3">
        <Switch
          id="showToFarmers"
          checked={value.showToFarmers}
          onCheckedChange={(checked) => onChange({ ...value, showToFarmers: checked })}
          className="mt-0.5"
        />
        <div className="space-y-0.5">
          <Label htmlFor="showToFarmers">Farmers can see and sell it</Label>
          <p className="text-xs text-gray-500">
            {value.showToFarmers
              ? "Every farmer sees its active products in “Sell your produce”, except the farmers below."
              : "Hidden from farmers, except the farmers below (e.g. the ones who supply BRALIRWA)."}
          </p>
        </div>
      </div>

      {canPickFarmers ? (
        <div className="space-y-2">
          <Label>{value.showToFarmers ? "Hidden from these farmers" : "Shown to these farmers only"}</Label>
          {value.exceptions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {value.exceptions.map((f) => (
                <span key={f.id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs">
                  {label(f)}
                  {f.phone ? <span className="text-gray-500">· {f.phone}</span> : null}
                  <button type="button" onClick={() => remove(f.id)} aria-label={`Remove ${label(f)}`} className="text-gray-500 hover:text-gray-900">
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Add a farmer: name or phone" className="pl-9" />
            {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-400" />}
          </div>
          {results.length > 0 && (
            <ul className="max-h-40 overflow-y-auto rounded-md border">
              {results.map((f) => (
                <li key={f.id}>
                  <button type="button" onClick={() => add(f)} className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-gray-50">
                    <span>{label(f)}</span>
                    <span className="text-gray-500">{f.phone ?? f.email ?? ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-xs text-gray-500">Save the category first, then edit it to choose farmers.</p>
      )}
    </div>
  );
}
