"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Clock, Copy, Info, Loader2, Lock, MapPin, RefreshCw, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  voucherService,
  readCardApiError,
  type CardApiError,
  type CardApplicationDraft,
  type RdbExtraction,
} from "@/app/services/voucherService";
import { EMPTY_LOCATION, RwLocation, RwLocationFields } from "@/components/rw-location-fields";

/**
 * Voucher card application, in 2 steps:
 * 1. Business & owner: the RDB certificate first. The server reads it and the
 *    business and owner details come ONLY from it (shown read-only, ID masked).
 *    Then a code to the owner's phone on the certificate (a manager asks the
 *    owner for it), business type and trading location.
 * 2. Credit check: MoMo number, the 3-month statement sent by USSD, consent.
 * Then "Application received".
 *
 * Written, NOT RUN. Plan: .claude/docs/rdb-extraction/RDB-EXTRACTION-PLAN.md (R4)
 */

const BUSINESS_TYPES: [string, string][] = [
  ["RESTAURANT", "Restaurant"],
  ["HOTEL", "Hotel"],
  ["BAR", "Bar"],
  ["CAFE", "Café"],
  ["CATERER", "Caterer"],
  ["SCHOOL", "School"],
  ["OTHER", "Other"],
];

/** What the server reads (checked again from the file's bytes there) */
const RDB_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
const RDB_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Server error codes (backend card-application-errors.ts) that mean the stored
 * certificate reading can no longer be used: back to the upload.
 */
const READING_GONE = new Set<string>([
  "RDB_READING_REQUIRED",
  "RDB_READING_NOT_FOUND",
  "RDB_READING_REJECTED",
  "RDB_READING_EXPIRED",
  "RDB_READING_USED",
  "RDB_READING_INVALID",
  "RDB_PHONE_UNUSABLE",
]);

const formatDate = (iso: string | null) => {
  if (!iso) return null;
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};

const inputCls =
  "h-12 w-full min-w-0 rounded-[10px] border border-[#C9D1CC] bg-white px-3.5 text-[15px] text-[#1C2321] focus:border-[#2E7D32] focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30";

function Why({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2.5 rounded-[10px] bg-[#F3F7F4] px-3 py-2.5 text-[12.5px] leading-snug text-[#3E4943]">
      <Info className="mt-px h-4 w-4 shrink-0 text-[#2E7D32]" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[12.5px] text-[#5B6660]">
        {label}
      </label>
      {children}
      {hint && <span className="text-[11.5px] text-[#6B7570]">{hint}</span>}
    </div>
  );
}

/** Same look as a Field, but a value read from the certificate: no input */
function CertificateValue({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-[12.5px] text-[#5B6660]">{label}</dt>
      <dd className={`m-0 flex min-h-12 items-center break-words rounded-[10px] border border-[#E1E6E2] bg-[#F3F5F4] px-3.5 py-2.5 text-[15px] [font-feature-settings:'tnum'] ${value ? "text-[#1C2321]" : "text-[#6B7570]"}`}>
        {value || "Not shown"}
      </dd>
    </div>
  );
}

const officeOf = (ex: RdbExtraction | null): RwLocation | null => {
  const o = ex?.fields?.registeredOffice;
  return o?.province && o.district && o.sector ? { province: o.province, district: o.district, sector: o.sector, cell: "", village: "" } : null;
};

export default function CardApplicationWizard({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: () => void }) {
  const [step, setStep] = useState<1 | 2 | "done">(1);
  const [draft, setDraft] = useState<CardApplicationDraft | null>(null);

  // Step 1: the certificate reading (business and owner details come only from it)
  const [extraction, setExtraction] = useState<RdbExtraction | null>(null);
  const [rdbFileName, setRdbFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  /** The file to send again after a network failure */
  const [retryFile, setRetryFile] = useState<File | null>(null);
  // Only when the certificate has no usable phone
  const [ownerPhone, setOwnerPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [sendingCode, setSendingCode] = useState(false);
  const [businessType, setBusinessType] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [showPlace, setShowPlace] = useState(false);
  const [location, setLocation] = useState<RwLocation>(EMPTY_LOCATION);

  // Step 2
  const [momoPhone, setMomoPhone] = useState("");
  const [momoName, setMomoName] = useState("");
  const [consent, setConsent] = useState(false);
  // The 3-month MoMo statement is required: ticked only after "Yes, I did it"
  const [momoSent, setMomoSent] = useState(false);
  const [askMomoSent, setAskMomoSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const bodyRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const readErrorRef = useRef<HTMLParagraphElement>(null);

  // A reading that can be used: not rejected, with details
  const fields = extraction && extraction.status !== "REJECTED" ? extraction.fields : null;
  const phoneRequired = !!fields?.ownerPhoneRequired;
  const office = officeOf(fields ? extraction : null);
  const readingAvailable = draft?.certificateReadingAvailable !== false;

  /** Suggest the registered office as the trading location, unless one is already chosen */
  const suggestOffice = (ex: RdbExtraction | null) => {
    const o = officeOf(ex);
    if (!o) return;
    setLocation((cur) => (cur.province ? cur : o));
    setShowPlace(true);
  };

  useEffect(() => {
    voucherService
      .getCardApplicationDraft()
      .then((res) => {
        const d = res.data;
        setDraft(d);
        setBusinessType(d.businessType ?? "");
        setLocation({ province: d.province, district: d.district, sector: d.sector, cell: d.cell, village: d.village });
        setShowPlace(!!d.district);
        if (d.latitude != null && d.longitude != null) setPin({ lat: d.latitude, lng: d.longitude });
        setMomoPhone(d.momoPhone);
        setMomoName(d.momoPhoneOwnerName);
        // Refresh safety: an unexpired reading is shown again without a new upload
        if (d.extraction && d.extraction.status !== "REJECTED" && d.extraction.fields) {
          setExtraction(d.extraction);
          const o = officeOf(d.extraction);
          if (!d.district && o) {
            setLocation(o);
            setShowPlace(true);
          }
        }
      })
      .catch((err) => {
        toast.error(readCardApiError(err, "Couldn't open the application").message);
        onClose();
      });
  }, [onClose]);

  const top = () => bodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  /** After reading, move focus to the result (summary or error) for keyboard and screen-reader users */
  const focusSoon = (el: () => HTMLElement | null) => setTimeout(() => el()?.focus(), 50);

  /** The reading is gone (expired, used, replaced): back to the upload */
  const dropExtraction = (msg: string) => {
    setExtraction(null);
    setRdbFileName(null);
    setCode("");
    setCodeSentTo(null);
    setReadError(msg);
    setErrors((e) => ({ ...e, rdb: "" }));
  };

  /** Certificate reading was switched off on the server: show the "paused" note instead of the upload */
  const pauseReading = () => setDraft((d) => (d ? { ...d, certificateReadingAvailable: false } : d));

  /**
   * An owner-code or submit error: go to where it can be fixed, by the server's
   * `code`. Unknown or missing codes (safe default): only the message is shown
   * (toast), the user stays where they are and nothing they entered is cleared.
   */
  const handleFlowError = (e: CardApiError) => {
    toast.error(e.message);
    if (e.network || !e.code) return;
    const toStep1 = () => {
      setStep(1);
      top();
    };
    if (READING_GONE.has(e.code)) {
      dropExtraction(e.message);
      return toStep1();
    }
    switch (e.code) {
      case "RDB_FEATURE_OFF":
        pauseReading();
        return toStep1();
      case "OWNER_CODE_INVALID":
      case "OWNER_CODE_REQUIRED":
        setCode("");
        setErrors((x) => ({ ...x, code: e.message }));
        return toStep1();
      case "OWNER_CODE_SEND_FAILED":
        setErrors((x) => ({ ...x, code: e.message }));
        return;
      case "OWNER_PHONE_INVALID":
        setErrors((x) => ({ ...x, ownerPhone: e.message }));
        return toStep1();
      case "BUSINESS_TYPE_REQUIRED":
        setErrors((x) => ({ ...x, businessType: e.message }));
        return toStep1();
      case "LOCATION_REQUIRED":
      case "LOCATION_INVALID":
        setErrors((x) => ({ ...x, location: e.message }));
        return toStep1();
      // Step 2 problems: stay on step 2
      case "MOMO_REQUIRED":
        setErrors((x) => ({ ...x, momoPhone: e.message }));
        return;
      case "MOMO_STATEMENT_REQUIRED":
        setMomoSent(false);
        setErrors((x) => ({ ...x, momoStatement: e.message }));
        return;
      case "CONSENT_REQUIRED":
        setErrors((x) => ({ ...x, consent: e.message }));
        return;
      default:
        // NATIONAL_ID_IN_USE, CARD_REQUEST_NOT_ALLOWED, ACCOUNT_NOT_FOUND, CARD_APPLICATION_FAILED, anything new
        return;
    }
  };

  const readCertificate = async (file: File) => {
    setErrors((e) => ({ ...e, rdb: "" }));
    setRetryFile(null);
    if (file.size > RDB_MAX_BYTES) {
      setReadError("This file is over 10 MB. Upload a smaller PDF or photo.");
      return;
    }
    if (file.type && !RDB_ACCEPT.split(",").includes(file.type)) {
      setReadError("Upload a PDF, JPG, PNG or WebP file of your RDB certificate.");
      return;
    }
    setReading(true);
    setReadError(null);
    try {
      const res = await voucherService.extractRdbCertificate(file);
      const ex = res.data;
      // A new reading needs a new code (it may go to another phone)
      setCode("");
      setCodeSentTo(null);
      setOwnerPhone("");
      setExtraction(ex);
      setRdbFileName(file.name);
      if (ex.status === "REJECTED" || !ex.fields) {
        setReadError(ex.issues[0]?.message ?? res.message ?? "We couldn't use this document. Upload your RDB certificate.");
        focusSoon(() => readErrorRef.current);
      } else {
        suggestOffice(ex);
        focusSoon(() => summaryRef.current);
      }
    } catch (err) {
      const e = readCardApiError(err, "We couldn't read your certificate. Please try again.");
      if (e.network) {
        setRetryFile(file);
        setReadError("We couldn't finish reading your certificate. Check your connection and try again.");
      } else if (e.code === "AI_UNAVAILABLE" || e.code === "STORAGE_UNAVAILABLE") {
        // The reader, or storing the file, failed on the server: the same file can be sent again
        setRetryFile(file);
        setReadError(e.message);
      } else if (e.code === "RDB_FEATURE_OFF") {
        pauseReading();
        setReadError(e.message);
      } else {
        // RATE_LIMITED, UNSUPPORTED_FILE, FILE_TOO_LARGE, RDB_FILE_REQUIRED, INTERNAL_ERROR and unknown codes:
        // show the server's message; the user can choose another file (no retry of the same one)
        setReadError(e.message);
      }
      focusSoon(() => readErrorRef.current);
    } finally {
      setReading(false);
      // Choosing the same file again must fire onChange
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const sendCode = async () => {
    if (!extraction || !fields) {
      setErrors((e) => ({ ...e, rdb: "Upload your RDB certificate first" }));
      return;
    }
    if (phoneRequired && !/^(\+?250|0)?7[2389]\d{7}$/.test(ownerPhone.replace(/[\s-]/g, ""))) {
      setErrors((e) => ({ ...e, ownerPhone: "Enter the owner's phone number (07…)" }));
      return;
    }
    setSendingCode(true);
    try {
      const res = await voucherService.sendCardOwnerCode(extraction.extractionId, phoneRequired ? ownerPhone : undefined);
      setCodeSentTo(res.data.sentTo);
      setErrors((e) => ({ ...e, ownerPhone: "", code: "" }));
      toast.success(res.message);
    } catch (err) {
      handleFlowError(readCardApiError(err, "We couldn't send the code"));
    } finally {
      setSendingCode(false);
    }
  };

  const pinMyLocation = () => {
    if (!navigator.geolocation) return toast.error("Your browser can't share your location");
    navigator.geolocation.getCurrentPosition(
      (p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => toast.error("Allow location access, or choose your district and sector"),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!fields) e.rdb = readError ? "Upload a readable RDB certificate" : "Upload your RDB certificate";
    if (phoneRequired && !/^(\+?250|0)?7[2389]\d{7}$/.test(ownerPhone.replace(/[\s-]/g, ""))) e.ownerPhone = "Enter the owner's phone number (07…)";
    if (!/^\d{6}$/.test(code)) e.code = codeSentTo ? "Enter the 6-digit code" : "Send the code to the owner's phone first";
    if (!businessType) e.businessType = "Choose one";
    if (!pin && !(location.province && location.district && location.sector)) e.location = "Share your location, or choose district, sector and cell";
    else if ((location.province || location.district || location.sector) && !location.cell) e.location = "Choose your cell";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const goStep2 = () => {
    if (!validateStep1()) {
      toast.error("Check the highlighted details");
      return;
    }
    if (!momoPhone && phoneRequired) setMomoPhone(ownerPhone);
    if (!momoName && fields?.ownerName) setMomoName(fields.ownerName);
    setStep(2);
    top();
  };

  const submit = async () => {
    if (!momoSent) {
      setErrors((x) => ({ ...x, momoStatement: "Send your MoMo statement first, then confirm it here" }));
      return;
    }
    if (!consent || !extraction || !fields) return;
    setSubmitting(true);
    try {
      const fd = new FormData();
      // Only the reading and the editable fields: business and owner details come from the reading on the server
      const sent: Record<string, string> = {
        extractionId: extraction.extractionId,
        businessType,
        ownerCode: code,
        ...location,
        momoPhoneOwnerName: momoName.trim() || fields.ownerName || "",
        momoStatementSent: "true",
        consent: "true",
      };
      // Empty MoMo number: the server uses the owner's phone
      if (momoPhone.trim()) sent.momoPhone = momoPhone.trim();
      if (phoneRequired) sent.ownerPhone = ownerPhone;
      if (pin) {
        sent.latitude = String(pin.lat);
        sent.longitude = String(pin.lng);
      }
      Object.entries(sent).forEach(([k, v]) => fd.append(k, v));
      await voucherService.requestVoucherCard(fd);
      setStep("done");
      top();
      onSubmitted();
    } catch (err) {
      // Back to where it can be fixed (by the server's code)
      handleFlowError(readCardApiError(err, "Submission failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const err = (k: string) => (errors[k] ? <span className="text-[11.5px] text-red-600">{errors[k]}</span> : null);
  const ussd = draft?.momoStatementUssd ?? "*182*6*8*4*1#";
  const salesEmail = draft?.momoStatementEmail ?? "sales@food.rw";
  const reviewIssues = extraction?.status === "NEEDS_REVIEW" ? extraction.issues : [];
  const officeText = fields
    ? [fields.registeredOffice.sector, fields.registeredOffice.district, fields.registeredOffice.province].filter(Boolean).join(", ") ||
      fields.registeredOffice.raw
    : null;
  const activityText = fields ? [fields.mainActivity.code, fields.mainActivity.description].filter(Boolean).join(" · ") || null : null;
  const locationIsOffice =
    !!office && location.province === office.province && location.district === office.district && location.sector === office.sector;
  const rdbErrorText = readError ?? errors.rdb ?? "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="card-app-title">
      <div className="flex h-full w-full flex-col bg-white font-[Inter,system-ui,sans-serif] [-webkit-text-size-adjust:100%] [text-size-adjust:100%] text-[#1C2321] sm:h-auto sm:max-h-[92vh] sm:max-w-[440px] sm:rounded-2xl sm:shadow-2xl">
        {step !== "done" && (
          <div className="flex flex-col gap-3.5 border-b border-[#E6EAE7] px-5 pb-3 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="card-app-title" className="m-0 text-[19px] font-bold">
                  Voucher Card Application
                </h2>
                <p className="m-0 mt-1 text-[13px] text-[#5B6660]">Step {step} of 2 · about 2 minutes</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className="-mr-2.5 -mt-2 flex h-11 w-11 items-center justify-center rounded-[10px] text-[#5B6660] hover:bg-[#F3F5F4]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5" aria-label="Progress">
              {["1. Business & owner", "2. Credit check"].map((label, i) => {
                const on = i === 0 || step === 2;
                return (
                  <div key={label} className={`flex flex-col gap-1.5 text-xs ${on ? "font-semibold text-[#1B5E20]" : "font-medium text-[#6B7570]"}`}>
                    <div className={`h-1 rounded-sm ${on ? "bg-[#2E7D32]" : "bg-[#E1E6E2]"}`} />
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div ref={bodyRef} className="flex flex-1 flex-col gap-[22px] overflow-y-auto overflow-x-hidden p-5">
          {!draft ? (
            <div className="space-y-3">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-[10px]" />
              ))}
            </div>
          ) : step === 1 ? (
            <>
              {/* 1. RDB certificate: read first, nothing else in step 1 is active until it is usable */}
              <section className="flex flex-col gap-2.5">
                <h3 className="m-0 text-sm font-semibold">1. Upload your RDB certificate</h3>
                {!readingAvailable ? (
                  <div className="flex items-center gap-2.5 rounded-[10px] border border-[#F1DFA8] bg-[#FFF8E6] p-3 text-[13px] text-[#5C4A12]" role="status">
                    <Clock className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>We can&apos;t read certificates right now, so applications are paused. Please try again later.</span>
                  </div>
                ) : (
                  <label
                    className={`flex items-center gap-3 rounded-xl border-[1.5px] border-dashed p-4 text-[13.5px] text-[#3E4943] focus-within:ring-2 focus-within:ring-[#2E7D32]/30 ${
                      reading ? "cursor-wait border-[#A9C7AC] bg-[#FBFDFB]" : "cursor-pointer"
                    } ${!reading && rdbErrorText ? "border-red-400" : "border-[#A9C7AC] bg-[#FBFDFB]"}`}
                  >
                    {reading ? (
                      <Loader2 className="h-6 w-6 shrink-0 animate-spin text-[#2E7D32]" aria-hidden="true" />
                    ) : (
                      <Upload className="h-6 w-6 shrink-0 text-[#2E7D32]" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1" aria-live="polite">
                      <b className="break-all text-[#1C2321]">
                        {reading ? "Reading your certificate…" : fields ? (rdbFileName ?? "Certificate read") : "Upload certificate or company extract"}
                      </b>
                      <br />
                      {reading ? "This can take up to a minute." : fields ? "Tap to upload a different file" : "PDF or photo, up to 10 MB."}
                    </span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept={RDB_ACCEPT}
                      className="sr-only"
                      disabled={reading}
                      aria-describedby={rdbErrorText ? "ca-rdb-error" : undefined}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void readCertificate(f);
                      }}
                    />
                    {fields && !reading && <Check className="ml-auto h-5 w-5 shrink-0 text-[#2E7D32]" aria-label="Read" />}
                  </label>
                )}
                {!reading && rdbErrorText && (
                  <p id="ca-rdb-error" ref={readErrorRef} tabIndex={-1} role="alert" className="m-0 text-[13px] leading-snug text-red-600 focus:outline-none">
                    {rdbErrorText}
                  </p>
                )}
                {!reading && retryFile && (
                  <button
                    type="button"
                    onClick={() => void readCertificate(retryFile)}
                    className="flex min-h-11 items-center justify-center gap-2 self-start rounded-[10px] border border-[#2E7D32] bg-white px-3.5 text-sm font-semibold text-[#1B5E20] hover:bg-[#E8F5E9]"
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Try again
                  </button>
                )}
              </section>

              {fields && extraction && (
                <>
                  {/* 2. Details from the certificate: read-only */}
                  <section className="flex flex-col gap-2.5">
                    <div ref={summaryRef} tabIndex={-1} className="flex items-center gap-2 focus:outline-none" aria-label="Details from your certificate">
                      <Lock className="h-4 w-4 text-[#2E7D32]" aria-hidden="true" />
                      <h3 className="m-0 text-sm font-semibold">2. Details from your certificate</h3>
                    </div>
                    <dl className="m-0 flex flex-col gap-3 rounded-xl border border-[#E1E6E2] bg-[#FAFBFA] p-3.5">
                      <CertificateValue label="Business name" value={fields.businessName} />
                      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2.5">
                        <CertificateValue label="TIN" value={fields.tin} />
                        <CertificateValue label="Registered since" value={formatDate(fields.registeredSince)} />
                      </div>
                      <CertificateValue label="Owner / director" value={fields.ownerName} />
                      <CertificateValue label="Owner National ID" value={fields.nationalIdMasked} />
                      <CertificateValue label="Registered office" value={officeText} />
                      <CertificateValue label="Main activity" value={activityText} />
                      <CertificateValue label="Certificate serial" value={fields.certificateSerial} />
                    </dl>
                    {reviewIssues.length > 0 && (
                      <div className="flex gap-2.5 rounded-[10px] border border-[#F1DFA8] bg-[#FFF8E6] p-3 text-[13px] text-[#5C4A12]" role="status">
                        <AlertTriangle className="mt-px h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <div>
                          <b>We&apos;ll have our team check a few details; this can take longer than 48 hours.</b>
                          <ul className="m-0 mt-1 list-disc pl-[18px]">
                            {reviewIssues.map((i) => (
                              <li key={i.code}>{i.message}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      disabled={reading}
                      className="min-h-11 self-start text-[13px] text-[#2E7D32] underline-offset-2 hover:underline disabled:opacity-60"
                    >
                      Not right? Upload a different certificate
                    </button>
                    <Why>We fill these from your certificate so they always match RDB records. You can&apos;t edit them.</Why>
                  </section>

                  {/* 3. Owner code */}
                  <section className="flex flex-col gap-2.5">
                    <h3 className="m-0 text-sm font-semibold">3. Confirm you are the owner</h3>
                    {phoneRequired && (
                      <Field id="ca-phone" label="Owner phone" hint="Your certificate doesn't show a phone we can use, so enter the owner's number. Our team checks it.">
                        <input
                          id="ca-phone"
                          className={inputCls}
                          inputMode="tel"
                          value={ownerPhone}
                          onChange={(e) => {
                            setOwnerPhone(e.target.value);
                            setCodeSentTo(null);
                            setCode("");
                          }}
                          placeholder="07…"
                        />
                        {err("ownerPhone")}
                      </Field>
                    )}
                    {codeSentTo ? (
                      <p className="m-0 text-[13px] text-[#5B6660]">Enter the 6-digit code we sent to {codeSentTo}</p>
                    ) : phoneRequired || !fields.ownerPhoneMasked ? (
                      <p className="m-0 text-[13px] text-[#5B6660]">We send a 6-digit code to the owner&apos;s phone.</p>
                    ) : (
                      <p className="m-0 text-[13px] text-[#5B6660]">We&apos;ll send a 6-digit code to {fields.ownerPhoneMasked}, the phone on your certificate.</p>
                    )}
                    <div className="flex gap-2">
                      <input
                        aria-label="6-digit code"
                        className={`${inputCls} text-center font-mono text-xl tracking-[0.5em]`}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={code}
                        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="••••••"
                      />
                      <button
                        type="button"
                        onClick={sendCode}
                        disabled={sendingCode || reading}
                        className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#2E7D32] bg-white px-3.5 text-sm font-semibold text-[#1B5E20] hover:bg-[#E8F5E9] disabled:opacity-60"
                      >
                        {sendingCode && <Loader2 className="h-4 w-4 animate-spin" />}
                        {codeSentTo ? "Send again" : "Send code"}
                      </button>
                    </div>
                    {err("code")}
                    <p className="m-0 text-[13px] text-[#2E7D32]">I&apos;m a manager: the code goes to the owner&apos;s phone, so ask the owner for it.</p>
                    <Why>
                      <b>Why we ask:</b> Rwandan law requires us to verify the business and its owner before giving credit. The code also stops anyone from applying in your name.
                    </Why>
                  </section>

                  {/* 4. Type and location */}
                  <section className="flex flex-col gap-2.5">
                    <h3 className="m-0 text-sm font-semibold">4. Business type and location</h3>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Business type">
                      {BUSINESS_TYPES.map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={businessType === value}
                          onClick={() => setBusinessType(value)}
                          className={`min-h-11 rounded-full border px-4 text-sm ${businessType === value ? "border-[#2E7D32] bg-[#E8F5E9] font-semibold text-[#1B5E20]" : "border-[#C9D1CC] bg-white text-[#1C2321]"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {err("businessType")}
                    <button
                      type="button"
                      onClick={pinMyLocation}
                      className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-[#2E7D32] bg-white text-[14.5px] font-semibold text-[#1B5E20] hover:bg-[#E8F5E9]"
                    >
                      <MapPin className="h-[18px] w-[18px]" aria-hidden="true" />
                      {pin ? `Location shared (${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)})` : "Use my current location"}
                    </button>
                    {!showPlace ? (
                      <button type="button" onClick={() => setShowPlace(true)} className="self-start text-[13px] text-[#2E7D32] underline-offset-2 hover:underline">
                        Or choose district and sector
                      </button>
                    ) : (
                      <>
                        <RwLocationFields value={location} onChange={setLocation} selectClassName={inputCls} />
                        {locationIsOffice && (
                          <span className="text-[11.5px] text-[#6B7570]">From your registered office. Change it if you trade somewhere else.</span>
                        )}
                      </>
                    )}
                    {err("location")}
                  </section>
                </>
              )}
            </>
          ) : step === 2 ? (
            <>
              {/* MoMo number */}
              <section className="flex flex-col gap-2.5">
                <label htmlFor="ca-momo" className="text-sm font-semibold">
                  MTN MoMo number
                </label>
                <input
                  id="ca-momo"
                  className={inputCls}
                  inputMode="tel"
                  value={momoPhone}
                  onChange={(e) => {
                    setMomoPhone(e.target.value);
                    setErrors((x) => ({ ...x, momoPhone: "" }));
                  }}
                  placeholder="07…"
                  aria-invalid={!!errors.momoPhone}
                />
                {err("momoPhone")}
                {!momoPhone.trim() && !phoneRequired && fields?.ownerPhoneMasked && (
                  <span className="text-[11.5px] text-[#6B7570]">Leave empty to use the owner&apos;s phone on the certificate ({fields.ownerPhoneMasked}).</span>
                )}
                <Field id="ca-momo-name" label="Registered name on MTN" hint="Should match the owner. If it doesn't, we check it by hand.">
                  <input id="ca-momo-name" className={inputCls} value={momoName} onChange={(e) => setMomoName(e.target.value)} />
                </Field>
              </section>

              {/* MoMo history */}
              <section className="flex flex-col gap-2.5">
                <h3 className="m-0 text-sm font-semibold">Share your last 3 months of MoMo history</h3>
                <ol className="m-0 list-decimal pl-5 text-[13.5px] leading-[1.7] text-[#3E4943]">
                  <li>On that phone, dial the code below</li>
                  <li>
                    Enter the email <b>{salesEmail}</b>
                  </li>
                  <li>Confirm with your MoMo PIN</li>
                </ol>
                <div className="flex items-center justify-between rounded-[10px] border border-[#E1E6E2] bg-white py-1.5 pl-3.5 pr-1.5 font-mono text-base font-semibold">
                  <span>{ussd}</span>
                  <span className="flex gap-1.5">
                    <button
                      type="button"
                      aria-label="Copy code"
                      onClick={() => navigator.clipboard.writeText(ussd).then(() => toast.success("Code copied"))}
                      className="inline-flex min-h-10 items-center rounded-lg bg-[#E8F5E9] px-3.5 text-[13px] text-[#1B5E20]"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <a href={`tel:${ussd.replace(/#/g, "%23")}`} className="inline-flex min-h-10 items-center rounded-lg bg-[#E8F5E9] px-3.5 font-sans text-[13px] font-semibold text-[#1B5E20] no-underline">
                      Dial now
                    </a>
                  </span>
                </div>
                <div className="flex items-center gap-2.5 rounded-[10px] border border-[#F1DFA8] bg-[#FFF8E6] p-3 text-[13px] text-[#5C4A12]">
                  <Clock className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>
                    <b>Required: your card can&apos;t be approved until MTN sends us your statement.</b>
                    <br />
                    MTN emails it to us and our team adds it to your application.
                  </span>
                </div>
                {/* Ticked only after the customer confirms they really did it on their phone */}
                <label className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-snug">
                  <input
                    type="checkbox"
                    checked={momoSent}
                    onChange={(e) => {
                      setErrors((x) => ({ ...x, momoStatement: "" }));
                      if (e.target.checked) setAskMomoSent(true);
                      else setMomoSent(false);
                    }}
                    className="mt-0.5 h-[22px] w-[22px] shrink-0 accent-[#2E7D32]"
                  />
                  <span>I have sent my MoMo statement (I dialed {ussd} and confirmed with my MoMo PIN)</span>
                </label>
                {askMomoSent && (
                  <div className="flex flex-col gap-2.5 rounded-[10px] border border-[#2E7D32] bg-[#F3F7F4] p-3 text-[13px] text-[#1C2321]" role="alertdialog" aria-label="Confirm the MoMo statement">
                    <span>
                      <b>Are you sure you did it on your phone?</b> You dialed <b>{ussd}</b> on the MoMo number above, entered <b>{salesEmail}</b> and
                      confirmed with your PIN. If not, your card won&apos;t be ready until you do it.
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMomoSent(true);
                          setAskMomoSent(false);
                        }}
                        className="min-h-10 rounded-lg bg-[#2E7D32] px-3.5 text-[13px] font-semibold text-white hover:bg-[#1B5E20]"
                      >
                        Yes, I did it
                      </button>
                      <button
                        type="button"
                        onClick={() => setAskMomoSent(false)}
                        className="min-h-10 rounded-lg border border-[#C9D1CC] bg-white px-3.5 text-[13px] font-semibold hover:bg-[#F3F5F4]"
                      >
                        Not yet
                      </button>
                    </div>
                  </div>
                )}
                {err("momoStatement")}
                <Why>
                  <b>Why we ask:</b> Your MoMo history shows your real cash flow, so we can give you a fair limit without asking for collateral.
                </Why>
              </section>

              {/* Consent */}
              <section className="flex flex-col gap-2.5">
                <h3 className="m-0 text-sm font-semibold">Your consent</h3>
                <div className="flex flex-col gap-2 rounded-xl border border-[#E1E6E2] p-3.5 text-[12.5px] leading-[1.55] text-[#3E4943] [&_p]:text-[12.5px] [&_p]:leading-[1.55]">
                  <p className="m-0">By submitting, I confirm the information above is true and that I am authorised to apply for this business.</p>
                  <p className="m-0">I allow Food Bundles Ltd to:</p>
                  <ul className="m-0 list-disc pl-[18px]">
                    {/* LEGAL REVIEW: wording of the certificate-reading bullet is a placeholder (see .claude/docs/rdb-extraction/PROGRESS.md) */}
                    <li>read my RDB certificate automatically to fill in my business and owner details;</li>
                    <li>verify my identity with the national ID system;</li>
                    <li>review my MTN MoMo statement for the last 3 months;</li>
                    <li>check my business registration and, if needed, my credit history with a licensed credit bureau;</li>
                  </ul>
                  <p className="m-0">only to assess this application and manage my voucher account.</p>
                  <p className="m-0">
                    Food Bundles may share the minimum data needed with its licensed financing and payment partners. Every partner is bound by contract to protect your data and use it only for this purpose. <b>We never sell your data.</b>
                  </p>
                  <p className="m-0">
                    Your data is processed under Law No. 058/2021 on the Protection of Personal Data and Privacy. You can ask to see, correct or delete it, or withdraw consent, by writing to {salesEmail}. Withdrawing stops future credit but does not cancel amounts already owed.
                  </p>
                </div>
                <label className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-snug">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      setErrors((x) => ({ ...x, consent: "" }));
                    }}
                    className="mt-0.5 h-[22px] w-[22px] shrink-0 accent-[#2E7D32]"
                  />
                  <span>
                    I have read and agree to this and to the{" "}
                    <a href="/privacy-policy" target="_blank" rel="noreferrer" className="text-[#2E7D32]">
                      Privacy Policy
                    </a>
                  </span>
                </label>
                {err("consent")}
              </section>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 pt-16 text-center">
              <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[#E8F5E9] text-[#2E7D32]">
                <Check className="h-9 w-9" aria-hidden="true" />
              </div>
              <h2 className="m-0 text-[22px] font-bold">Application received</h2>
              <p className="m-0 max-w-[300px] text-[14.5px] text-[#5B6660]">We&apos;ll send our decision by SMS within 48 hours.</p>
              <div className="mt-3 flex w-full flex-col gap-2.5 rounded-xl border border-[#E1E6E2] bg-[#FAFBFA] p-3.5 text-left text-sm">
                <div className="flex justify-between">
                  <span>1. Details and owner confirmed</span>
                  <Check className="h-4 w-4 text-[#1B5E20]" aria-label="Done" />
                </div>
                <div className="flex justify-between">
                  <span>2. Credit review</span>
                  <span className="text-[12.5px] text-[#5B6660]">In progress</span>
                </div>
                <div className="flex justify-between">
                  <span>3. Card activated in Vouchers</span>
                  <span className="text-[12.5px] text-[#5B6660]">Next</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#E6EAE7] px-5 pb-6 pt-4">
          {step === 1 && (
            <button
              type="button"
              onClick={goStep2}
              disabled={!draft || reading || !fields}
              className="min-h-[50px] rounded-xl bg-[#2E7D32] text-[15px] font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
            >
              Continue
            </button>
          )}
          {step === 2 && (
            <>
              <div className="flex gap-2.5">
                <button type="button" onClick={() => setStep(1)} className="min-h-[50px] w-[110px] rounded-xl border border-[#C9D1CC] bg-white text-[15px] font-semibold hover:bg-[#F3F5F4]">
                  Back
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={!consent || !momoSent || submitting}
                  className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#2E7D32] text-[15px] font-semibold text-white hover:bg-[#1B5E20] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Submit &amp; request card
                </button>
              </div>
              <p className="m-0 flex items-center justify-center gap-2 text-xs text-[#5B6660]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Your data is encrypted and never sold
              </p>
            </>
          )}
          {step === "done" && (
            <button type="button" onClick={onClose} className="min-h-[50px] rounded-xl bg-[#2E7D32] text-[15px] font-semibold text-white hover:bg-[#1B5E20]">
              Back to Vouchers
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
