/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Eye, EyeOff, FileText, Loader2, MapPin, Upload } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { voucherService, type AdminRdbReview, type RevealedOwnerDetails } from "@/app/services/voucherService";

export interface CardApplication {
  restaurantId: string;
  status: string;
  nationalId?: string | null;
  nidVerificationStatus?: string | null;
  nidVerificationNote?: string | null;
  province?: string | null;
  district?: string | null;
  sector?: string | null;
  cell?: string | null;
  village?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  momoPhone?: string | null;
  momoPhoneOwnerName?: string | null;
  momoStatementSentAt?: string | null;
  rdbCertificateUrl?: string | null;
  momoStatementUrl?: string | null;
  momoStatementUploadedAt?: string | null;
  momoDeductionsCount?: number | null;
  businessName?: string | null;
  tin?: string | null;
  businessType?: string | null;
  registeredSince?: string | null;
  ownerName?: string | null;
  ownerPhone?: string | null;
  ownerPhoneVerifiedAt?: string | null;
  consentAt?: string | null;
  consentVersion?: string | null;
  /** Things to look at (never an automatic rejection) */
  reviewFlags?: string[];
  /** The RDB certificate reading needs a staff check before approval */
  requiresManualRdbReview?: boolean;
  /** true: nationalId, ownerPhone and momoPhone are masked (full values via Reveal, audited) */
  ownerDetailsMasked?: boolean;
  /** What staff need to check the certificate (staff list and detail) */
  rdbReview?: AdminRdbReview;
}

const FLAG_TEXT: Record<string, string> = {
  MOMO_NAME_DIFFERS: "The MoMo registered name differs from the owner's name",
  MOMO_NUMBER_NOT_OWNER_PHONE: "The MoMo number isn't the owner's phone",
  TIN_DIFFERS_FROM_ACCOUNT: "The TIN differs from the one on the customer's account",
  NO_REGISTRATION_DATE: "No registration date given",
  NID_NOT_VERIFIED: "National ID not checked automatically yet",
  RDB_LOCKED_FIELDS_SENT: "The application tried to send its own business or owner details; the certificate's were used",
};

/** "2025-08-20" -> local date, without a timezone shift */
const formatDay = (iso: string | null | undefined) => {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

/** Ready to issue: MTN statement uploaded, deductions counted, National ID not rejected */
export const applicationReady = (a: CardApplication | null) =>
  !!a && !!a.momoStatementUrl && a.momoDeductionsCount !== null && a.momoDeductionsCount !== undefined && a.nidVerificationStatus !== "FAILED";

const NID_STATUS: Record<string, { label: string; cls: string }> = {
  VERIFIED: { label: "Verified", cls: "bg-green-100 text-green-800" },
  FAILED: { label: "Not confirmed", cls: "bg-red-100 text-red-700" },
  NOT_VERIFIED: { label: "Not verified yet", cls: "bg-amber-100 text-amber-800" },
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-3 py-1">
    <span className="text-gray-500 shrink-0">{label}</span>
    <span className="text-right text-gray-800 min-w-0 break-words">{children}</span>
  </div>
);

const errorMessage = (err: any, fallback: string) => err?.response?.data?.message ?? fallback;

/**
 * What the customer sent with their card application, and the admin's part:
 * the MTN statement received by email and its number of deductions.
 */
export default function CardApplicationReview({
  restaurantId,
  onChange,
}: {
  restaurantId: string;
  onChange: (application: CardApplication | null) => void;
}) {
  const [app, setApp] = useState<CardApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [statement, setStatement] = useState<File | null>(null);
  const [deductions, setDeductions] = useState("");
  const [saving, setSaving] = useState<"statement" | "nid" | null>(null);
  // Full National ID and phones: only in memory, only while this panel is open (cleared on Hide or close)
  const [revealed, setRevealed] = useState<RevealedOwnerDetails | null>(null);
  const [revealing, setRevealing] = useState(false);

  const update = useCallback(
    (next: CardApplication | null) => {
      setApp(next);
      onChange(next);
    },
    [onChange],
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setRevealed(null);
    voucherService
      .getCardEnrollmentRequest(restaurantId)
      .then((res: any) => {
        if (cancelled) return;
        const found = (res?.data ?? null) as CardApplication | null;
        update(found);
        setDeductions(found?.momoDeductionsCount != null ? String(found.momoDeductionsCount) : "");
      })
      // 404 APPLICATION_NOT_FOUND: no application; other errors show the same "not applied" note as before
      .catch(() => !cancelled && update(null))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [restaurantId, update]);

  const saveStatement = async () => {
    const count = Number(deductions);
    if (!Number.isInteger(count) || count < 0) return toast.error("Enter the number of deductions (0 or more)");
    if (!statement && !app?.momoStatementUrl) return toast.error("Upload the MTN statement received by email");
    setSaving("statement");
    try {
      const res = await voucherService.recordMomoStatement(restaurantId, { deductionsCount: count, statement });
      update({ ...(app as CardApplication), ...res.data });
      setStatement(null);
      toast.success("MoMo statement saved");
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't save the statement"));
    } finally {
      setSaving(null);
    }
  };

  const markNid = async (verified: boolean) => {
    setSaving("nid");
    try {
      const res = await voucherService.setNationalIdVerified(restaurantId, verified);
      update({ ...(app as CardApplication), ...res.data });
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't update the National ID"));
    } finally {
      setSaving(null);
    }
  };

  const reveal = async () => {
    setRevealing(true);
    try {
      const res = await voucherService.revealCardApplicationOwner(restaurantId);
      setRevealed(res.data);
    } catch (err: any) {
      toast.error(
        err?.response?.status === 403
          ? "You don't have permission to see these details"
          : errorMessage(err, "Couldn't show these details"),
      );
    } finally {
      setRevealing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-gray-500 py-2">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading the application…
      </div>
    );
  }
  if (!app) {
    return (
      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
        This customer hasn&apos;t applied for a card. They apply from their Voucher page; you can issue it once their MoMo statement is reviewed.
      </p>
    );
  }

  const nid = NID_STATUS[app.nidVerificationStatus ?? "NOT_VERIFIED"] ?? NID_STATUS.NOT_VERIFIED;
  const place = [app.village, app.cell, app.sector, app.district, app.province].filter(Boolean).join(", ");
  const rdb = app.rdbReview;
  const needsRdbReview = !!(rdb?.required ?? app.requiresManualRdbReview);
  // Issues are listed with their friendly text below, so their RDB_<code> flags aren't repeated here
  const issueFlags = new Set((rdb?.issues ?? []).map((i) => `RDB_${i.code}`));
  const otherFlags = (app.reviewFlags ?? []).filter((f) => !issueFlags.has(f));
  const office = rdb?.registeredOffice
    ? [rdb.registeredOffice.sector, rdb.registeredOffice.district, rdb.registeredOffice.province].filter(Boolean).join(", ") ||
      rdb.registeredOffice.raw
    : null;
  const activity = rdb?.mainActivity ? [rdb.mainActivity.code, rdb.mainActivity.description].filter(Boolean).join(" · ") : null;
  const certificateUrl = rdb?.certificateFileUrl ?? app.rdbCertificateUrl ?? null;
  const masked = app.ownerDetailsMasked === true;
  const revealButton = masked && (
    <Button
      size="sm"
      variant="outline"
      className="ml-2 h-7 text-xs"
      disabled={revealing}
      onClick={revealed ? () => setRevealed(null) : reveal}
      aria-label={revealed ? "Hide the full National ID and phone numbers" : "Reveal the full National ID and phone numbers"}
    >
      {revealing ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
      ) : revealed ? (
        <EyeOff className="w-3.5 h-3.5 mr-1" />
      ) : (
        <Eye className="w-3.5 h-3.5 mr-1" />
      )}
      {revealed ? "Hide" : "Reveal"}
    </Button>
  );

  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-lg border border-gray-200 p-3">
        <div className="flex items-center justify-between gap-2 mb-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Application</p>
          {needsRdbReview && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              <AlertTriangle className="w-3 h-3" /> Review certificate
            </span>
          )}
        </div>
        {app.businessName && <Row label="Business">{app.businessName}{app.businessType ? ` · ${app.businessType.toLowerCase()}` : ""}</Row>}
        {app.tin && <Row label="TIN">{app.tin}</Row>}
        {app.registeredSince && <Row label="Registered since">{new Date(app.registeredSince).toLocaleDateString()}</Row>}
        {app.ownerName && <Row label="Owner">{app.ownerName}</Row>}
        {app.ownerPhone && (
          <Row label="Owner phone">
            <span className="font-mono">{revealed?.ownerPhone ?? app.ownerPhone}</span>
            {app.ownerPhoneVerifiedAt && <span className="ml-1 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-800">Code confirmed</span>}
            {rdb?.ownerPhoneFromCertificate === false && <span className="block text-[11px] text-amber-700">Typed by the applicant (not on the certificate)</span>}
          </Row>
        )}
        <Row label="National ID">
          <span className="font-mono">{revealed ? revealed.nationalId ?? "—" : app.nationalId ?? "—"}</span>{" "}
          <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${nid.cls}`}>{nid.label}</span>
          {revealButton}
        </Row>
        {revealed && (
          <p className="m-0 pb-1 text-right text-[11px] text-gray-400">Shown to you and recorded. Hidden when you close this panel.</p>
        )}
        {app.nationalId && app.nidVerificationStatus !== "VERIFIED" && (
          <div className="flex items-center justify-end gap-2 pb-1">
            <span className="text-[11px] text-gray-400">MVend check not connected: confirm by hand</span>
            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!!saving} onClick={() => markNid(true)}>
              ID is valid
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs text-red-600" disabled={!!saving} onClick={() => markNid(false)}>
              Not valid
            </Button>
          </div>
        )}
        <Row label="Location">
          {place || (app.latitude != null ? "Pinned on the map" : "—")}
          {app.latitude != null && app.longitude != null && (
            <a
              href={`https://www.google.com/maps?q=${app.latitude},${app.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="ml-2 inline-flex items-center gap-0.5 text-blue-600 hover:underline"
            >
              <MapPin className="w-3 h-3" /> Map
            </a>
          )}
        </Row>
        <Row label="MoMo number">
          <span className="font-mono">{revealed ? revealed.momoPhone ?? "—" : app.momoPhone ?? "—"}</span>
        </Row>
        <Row label="Registered to">{app.momoPhoneOwnerName ?? "—"}</Row>
        <Row label="Statement sent">{app.momoStatementSentAt ? new Date(app.momoStatementSentAt).toLocaleDateString() : "Not confirmed"}</Row>
        {app.consentAt && (
          <Row label="Consent">
            {new Date(app.consentAt).toLocaleString()}
            {app.consentVersion && <span className="block text-[11px] text-gray-400">{app.consentVersion}</span>}
          </Row>
        )}
        {/* Applications without the staff review view: the old file row */}
        {!rdb && (
        <Row label="RDB certificate">
          {app.rdbCertificateUrl ? (
            <a href={app.rdbCertificateUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
              <FileText className="w-3.5 h-3.5" /> Open <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            "—"
          )}
        </Row>
        )}
      </div>

      {rdb && (
        <div className={`rounded-lg border p-3 ${needsRdbReview ? "border-amber-300 bg-amber-50" : "border-gray-200"}`}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">RDB certificate</p>
            {needsRdbReview && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                <AlertTriangle className="w-3 h-3" /> Review certificate
              </span>
            )}
          </div>
          {!!rdb.issues.length && (
            <ul className="m-0 mb-2 list-disc pl-5 text-xs text-amber-900 space-y-0.5">
              {rdb.issues.map((i) => (
                <li key={i.code}>{i.message || i.code}</li>
              ))}
            </ul>
          )}
          <Row label="File">
            {certificateUrl ? (
              <a href={certificateUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                <FileText className="w-3.5 h-3.5" /> Open <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              "—"
            )}
          </Row>
          <Row label="Serial number">
            <span className="font-mono">{rdb.certificateSerial ?? "—"}</span>
          </Row>
          <Row label="Issued on">{formatDay(rdb.issuedOn) ?? "—"}</Row>
          <Row label="DUPLICATE stamp">{rdb.duplicateStamp ? "Yes (a normal re-issue)" : "No"}</Row>
          <Row label="Registered office">{office || "—"}</Row>
          <Row label="Main activity">{activity || "—"}</Row>
          {!rdb.fromCertificateReading && (
            <p className="m-0 pt-1 text-[11px] text-gray-500">Applied before certificates were read automatically: check the file by hand.</p>
          )}
          <p className="m-0 pt-1 text-[11px] font-semibold text-gray-700">Check the serial number at rdb.rw before approving.</p>
        </div>
      )}

      {!!otherFlags.length && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800 mb-1">Check by hand</p>
          <ul className="m-0 list-disc pl-5 text-xs text-amber-900 space-y-0.5">
            {otherFlags.map((f) => (
              <li key={f}>{FLAG_TEXT[f] ?? f}</li>
            ))}
          </ul>
        </div>
      )}

      <div className={`rounded-lg border p-3 ${applicationReady(app) ? "border-green-300 bg-green-50" : "border-amber-300 bg-amber-50"}`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-600 mb-1">MTN statement (received by email)</p>
        {app.momoStatementUrl && (
          <p className="text-xs mb-2">
            <a href={app.momoStatementUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
              <FileText className="w-3.5 h-3.5" /> Uploaded statement <ExternalLink className="w-3 h-3" />
            </a>
            {app.momoDeductionsCount != null && <span className="text-gray-600"> · {app.momoDeductionsCount} deductions</span>}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2 text-xs cursor-pointer hover:border-green-400">
            <Upload className="w-4 h-4 text-green-600 shrink-0" />
            <span className="truncate">{statement ? statement.name : app.momoStatementUrl ? "Replace the statement (PDF or photo)" : "Upload the statement (PDF or photo)"}</span>
            <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={(e) => setStatement(e.target.files?.[0] ?? null)} />
          </label>
          <Input
            type="number"
            min="0"
            value={deductions}
            onChange={(e) => setDeductions(e.target.value)}
            placeholder="Deductions"
            aria-label="Number of deductions in the statement"
            className="h-9 text-sm bg-white"
          />
        </div>
        <Button size="sm" onClick={saveStatement} disabled={!!saving} className="mt-2 h-8 bg-green-600 hover:bg-green-700">
          {saving === "statement" && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />}
          Save statement
        </Button>
      </div>
    </div>
  );
}
