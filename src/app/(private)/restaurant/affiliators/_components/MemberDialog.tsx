"use client";

import { useEffect, useState } from "react";
import { ChefHat, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { teamError, teamService, type TeamMember, type TeamPermission, type TeamRole } from "@/app/services/teamService";

/** What each kind of member starts with (the owner can change it) */
const DEFAULTS: Record<TeamRole, string[]> = {
  AFFILIATOR: ["orders.place", "orders.view", "orders.cancel", "wallet.view", "wallet.pay", "vouchers.use"],
  CHEF: ["orders.view", "orders.place"],
};

const ROLES: { key: TeamRole; label: string; hint: string; icon: typeof UserRound }[] = [
  { key: "AFFILIATOR", label: "Affiliator", hint: "Orders and pays for the business", icon: UserRound },
  { key: "CHEF", label: "Chef", hint: "The kitchen: sees and places orders", icon: ChefHat },
];

/**
 * Add a team member (name, phone, role, permissions; their login is sent by SMS),
 * or change an existing member's role and permissions.
 */
export function MemberDialog({
  open,
  member,
  permissions,
  onClose,
  onSaved,
}: {
  open: boolean;
  /** null: add a new member */
  member: TeamMember | null;
  permissions: TeamPermission[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("AFFILIATOR");
  const [allowed, setAllowed] = useState<string[]>(DEFAULTS.AFFILIATOR);
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(member?.name ?? "");
    setPhone(member?.phone ?? "");
    setEmail(member?.email ?? "");
    setRole(member?.teamRole ?? "AFFILIATOR");
    setAllowed(member?.permissions ?? DEFAULTS.AFFILIATOR);
    setTouched(false);
  }, [open, member]);

  const chooseRole = (r: TeamRole) => {
    setRole(r);
    // A role carries its permissions: picking one applies its set; the owner can adjust it after
    setAllowed(DEFAULTS[r]);
    setTouched(false);
  };

  const toggle = (key: string) => {
    setTouched(true);
    setAllowed((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const save = async () => {
    setSaving(true);
    try {
      if (member) {
        const roleChanged = role !== member.teamRole;
        // Changing the job resets permissions to the job's defaults on the server.
        if (roleChanged) await teamService.setTeamRole(member.id, role);
        // Send permissions when the owner tuned them, or when the job did not change.
        if (touched || !roleChanged) await teamService.setPermissions(member.id, allowed);
        toast.success("Saved");
      } else {
        const res = await teamService.create({ name: name.trim(), phone: phone.trim(), email: email.trim() || undefined, teamRole: role, permissions: allowed });
        toast.success(
          res.existingAccount
            ? `${name.trim()} already has a Food Bundles account: they switch to your business from their account menu.`
            : res.smsSent
              ? `Added. Their login was sent by SMS to ${res.sentTo}.`
              : `Added, but the SMS didn't go out: use "Send login again".`,
        );
      }
      onSaved();
      onClose();
    } catch (error) {
      toast.error(teamError(error, "Couldn't save"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{member ? `Edit ${member.name}` : "Add a team member"}</DialogTitle>
          <DialogDescription>
            {member ? "Change their role and what they may do." : "They get an SMS with their login: their phone number and a password."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!member && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="member-name">Name</Label>
                <Input id="member-name" value={name} onChange={(e) => setName(e.target.value)} disabled={saving} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="member-phone">Phone (their login)</Label>
                <Input id="member-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="07…" disabled={saving} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="member-email">Email (optional)</Label>
                <Input id="member-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={saving} />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Role</Label>
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => chooseRole(r.key)}
                  disabled={saving}
                  className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left ${
                    role === r.key ? "border-green-600 bg-green-50 ring-1 ring-green-600" : "border-gray-300 hover:border-green-300"
                  }`}
                >
                  <r.icon className="h-4 w-4 text-green-700" />
                  <span className="text-sm font-semibold">{r.label}</span>
                  <span className="text-xs text-gray-500">{r.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>What they may do</Label>
            {permissions.map((p) => (
              <label key={p.key} className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={allowed.includes(p.key)} onCheckedChange={() => toggle(p.key)} disabled={saving} />
                {p.label}
              </label>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={saving || (!member && (name.trim().length < 2 || phone.replace(/\D/g, "").length < 9))}
            className="bg-green-700 hover:bg-green-600"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {member ? "Save" : "Add and send login"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
