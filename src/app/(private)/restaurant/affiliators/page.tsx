"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ChefHat, Loader2, MoreHorizontal, Plus, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/app/contexts/auth-context";
import {
  TEAM_ROLE_LABEL,
  teamError,
  teamService,
  type TeamMember,
  type TeamPermission,
} from "@/app/services/teamService";
import { MemberDialog } from "./_components/MemberDialog";

type Orders = Awaited<ReturnType<typeof teamService.orders>>;

/**
 * The customer's team: affiliators (order and pay for the business) and chefs
 * (the kitchen). The account owner adds them (their login goes by SMS), sets
 * each one's role and permissions, pauses them, or removes them.
 */
export default function TeamPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [trash, setTrash] = useState(false);
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [permissions, setPermissions] = useState<TeamPermission[]>([]);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [orders, setOrders] = useState<{ member: TeamMember; list: Orders | null } | null>(null);

  // Team members don't manage the team: only the account owner does
  const isMember = user?.role === "AFFILIATOR";
  useEffect(() => {
    if (isMember) router.push("/restaurant");
  }, [isMember, router]);

  const load = useCallback(async () => {
    try {
      setMembers(await teamService.list(trash));
    } catch (error) {
      toast.error(teamError(error, "Couldn't load your team"));
      setMembers([]);
    }
  }, [trash]);

  useEffect(() => {
    if (isMember) return;
    setMembers(null);
    load();
    teamService.permissions().then(setPermissions).catch(() => undefined);
  }, [load, isMember]);

  if (isMember) return null;

  const act = async (m: TeamMember, run: () => Promise<unknown>, done: string) => {
    setBusy(m.id);
    try {
      await run();
      toast.success(done);
      load();
    } catch (error) {
      toast.error(teamError(error, "Something went wrong"));
    } finally {
      setBusy(null);
    }
  };

  const deleteForGood = async (m: TeamMember) => {
    setBusy(m.id);
    try {
      await teamService.requestDeleteCode(m.id);
      const otp = window.prompt(`We sent a code to your phone. Type it to delete ${m.name} for good:`)?.trim();
      if (!otp) return;
      await teamService.deleteWithCode(m.id, otp);
      toast.success("Deleted for good");
      load();
    } catch (error) {
      toast.error(teamError(error, "Couldn't delete"));
    } finally {
      setBusy(null);
    }
  };

  const showOrders = async (m: TeamMember) => {
    setOrders({ member: m, list: null });
    try {
      setOrders({ member: m, list: await teamService.orders(m.id) });
    } catch {
      setOrders({ member: m, list: [] });
    }
  };

  const permissionLabel = (key: string) => permissions.find((p) => p.key === key)?.label ?? key;
  const chefs = (members ?? []).filter((m) => m.teamRole === "CHEF").length;

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <section className="flex flex-col gap-4 rounded-2xl bg-[#0B2E1F] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div>
          <p className="m-0 text-[12px] font-bold uppercase tracking-[1.4px] text-[#7CF2A6]">Your team</p>
          <p className="m-0 mt-1 text-[22px] font-bold">
            {members === null ? "…" : `${members.length - chefs} affiliator${members.length - chefs === 1 ? "" : "s"} · ${chefs} chef${chefs === 1 ? "" : "s"}`}
          </p>
          <p className="m-0 mt-1 text-[14px] text-[#C9DCD0]">
            People who order for your business. You choose what each one may do; their login goes to their phone by SMS.
          </p>
        </div>
        <Button onClick={() => setAdding(true)} className="h-11 bg-[#00A43A] px-5 text-white hover:bg-[#007A35]">
          <Plus className="mr-2 h-4 w-4" /> Add a member
        </Button>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#DCE6DF] bg-white">
        <div className="flex gap-1.5 border-b border-[#EEF3EF] p-3">
          {[
            { key: false, label: "Team" },
            { key: true, label: "Trash" },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => setTrash(t.key)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                trash === t.key ? "border-[#007A35] bg-[#007A35] text-white" : "border-[#DCE6DF] text-[#0B2E1F] hover:border-[#00A43A]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {members === null ? (
          <div className="flex items-center justify-center gap-2 p-10 text-[#4A6358]">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading…
          </div>
        ) : !members.length ? (
          <p className="m-0 p-10 text-center text-sm text-[#4A6358]">
            {trash ? "The trash is empty." : "No team members yet. Add an affiliator or a chef."}
          </p>
        ) : (
          <ul className="m-0 list-none divide-y divide-[#EEF3EF] p-0">
            {members.map((m) => {
              const Icon = m.teamRole === "CHEF" ? ChefHat : UserRound;
              return (
                <li key={m.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF3EF] text-[#007A35]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-[#0B2E1F]">{m.name}</span>
                      <span className="rounded-full bg-[#EEF3EF] px-2 py-0.5 text-[11px] font-semibold text-[#0B2E1F]">{TEAM_ROLE_LABEL[m.teamRole] ?? "Affiliator"}</span>
                      {m.status === "INACTIVE" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Paused</span>}
                    </div>
                    <p className="m-0 text-[13px] text-[#4A6358]">
                      {[m.phone, m.email].filter(Boolean).join(" · ")} · added {format(new Date(m.createdAt), "dd MMM yyyy")} · {m._count?.orders ?? 0} orders
                    </p>
                    <p className="m-0 mt-1 text-[12px] text-[#4A6358]">
                      {m.permissions.length ? `May: ${m.permissions.map(permissionLabel).join(", ")}` : "No permissions: can only look at products"}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0" disabled={busy === m.id} aria-label={`Actions for ${m.name}`}>
                        {busy === m.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {trash ? (
                        <>
                          <DropdownMenuItem onClick={() => act(m, () => teamService.restore(m.id), "Restored")}>Restore</DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600" onClick={() => deleteForGood(m)}>
                            Delete for good
                          </DropdownMenuItem>
                        </>
                      ) : (
                        <>
                          <DropdownMenuItem onClick={() => setEditing(m)}>Role and permissions</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => showOrders(m)}>Their orders</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => act(m, () => teamService.resendLogin(m.id), "A new login was sent by SMS")}>
                            Send login again
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              act(m, () => teamService.setStatus(m.id, m.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"), m.status === "ACTIVE" ? "Paused" : "Active again")
                            }
                          >
                            {m.status === "ACTIVE" ? "Pause (can't log in)" : "Activate"}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600" onClick={() => act(m, () => teamService.trash(m.id), "Moved to the trash")}>
                            Move to trash
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <MemberDialog open={adding || !!editing} member={editing} permissions={permissions} onClose={() => { setAdding(false); setEditing(null); }} onSaved={load} />

      <Dialog open={!!orders} onOpenChange={(o) => !o && setOrders(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Orders placed by {orders?.member.name}</DialogTitle>
          </DialogHeader>
          {orders?.list === null ? (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : !orders?.list?.length ? (
            <p className="text-sm text-gray-600">No orders yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {orders.list.map((o) => (
                <li key={o.id} className="flex justify-between gap-3 py-2">
                  <span>
                    {o.orderNumber ?? o.id.slice(0, 8)} · {format(new Date(o.createdAt), "dd MMM yyyy")}
                  </span>
                  <span className="text-gray-600">
                    {Math.round(o.totalAmount).toLocaleString()} RWF · {o.status.toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
