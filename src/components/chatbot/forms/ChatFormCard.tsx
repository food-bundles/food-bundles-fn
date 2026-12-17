/**
 * ChatFormCard (F5)
 *
 * Secure forms inside the chat. The backend only names the form; the fields
 * are fixed here and values go straight to the real endpoints, never to the
 * assistant. The assistant only hears the outcome (form_done / form_cancel).
 *
 * - signup: business details, then the phone code, then the terms page
 *   (the same steps and API calls as the website sign-up page)
 * - login / forgot_password: a link to the website page
 */

"use client";

import React, { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import type { ChatFormBlock } from "@/lib/ai/types";
import {
  SignupErrors,
  SignupValues,
  validateSignup,
  validateSignupField,
} from "@/lib/ai/signupValidation";
import { authService } from "@/app/services/authService";
import { customerTypeService, CustomerType } from "@/app/services/customerTypeService";
import { useChatbot } from "../ChatbotProvider";

const LINK_FORMS: Record<string, { href: string; label: string }> = {
  login: { href: "/login", label: "Go to sign in" },
  forgot_password: { href: "/forgot-password", label: "Reset your password" },
};

/** Message from a failed API call, without codes or internals */
function apiErrorMessage(error: unknown, fallback: string): string {
  const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data
    ?.message;
  return typeof message === "string" && message.trim() ? message : fallback;
}

const inputClass =
  "w-full min-h-11 rounded-[16px] border border-[#5B6B63]/30 bg-white px-4 text-[16px] text-[#0E1A14] outline-none focus:border-[#0F6B4C] focus:ring-2 focus:ring-[#0F6B4C]/20 aria-[invalid=true]:border-[#B42318]";
const primaryButton =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[16px] bg-[#0F6B4C] px-4 text-[15px] font-semibold text-white hover:bg-[#0A4F38] disabled:opacity-60";
const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-[16px] px-4 text-[15px] font-semibold text-[#0F6B4C] hover:bg-[#E6F2EC] disabled:opacity-60";

export function ChatFormCard({ form }: { form: ChatFormBlock }) {
  if (form.formId === "signup") return <SignupFormCard form={form} />;

  const link = LINK_FORMS[form.formId];
  if (!link) return null;
  return (
    <div className="rounded-[20px] border border-[#E6F2EC] bg-white p-4">
      <p className="text-[15px] font-semibold text-[#0E1A14]">{form.title}</p>
      <Link href={link.href} className={`${primaryButton} mt-3 w-full`}>
        {link.label}
      </Link>
    </div>
  );
}

function prefillText(prefill: ChatFormBlock["prefill"], key: string): string {
  const value = prefill?.[key];
  return typeof value === "string" ? value : "";
}

type Step = "details" | "otp" | "closed";

function SignupFormCard({ form }: { form: ChatFormBlock }) {
  const { sendEvent } = useChatbot();
  const router = useRouter();
  const idBase = useId();

  const [step, setStep] = useState<Step>("details");
  const [values, setValues] = useState<SignupValues>({
    name: prefillText(form.prefill, "name"),
    phone: prefillText(form.prefill, "phone"),
    email: prefillText(form.prefill, "email"),
    tin: prefillText(form.prefill, "tin"),
    password: "",
    confirmPassword: "",
    agreed: false,
  });
  const [errors, setErrors] = useState<SignupErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [customerTypes, setCustomerTypes] = useState<CustomerType[]>([]);
  const [customerTypeId, setCustomerTypeId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpNotice, setOtpNotice] = useState("");

  // Business types, as on the website; if they can't load the picker is hidden
  useEffect(() => {
    let cancelled = false;
    customerTypeService
      .getAllCustomerTypes()
      .then((res: unknown) => {
        if (cancelled) return;
        const data = (res as { data?: unknown })?.data;
        const list = Array.isArray(data) ? data : Array.isArray(res) ? res : [];
        setCustomerTypes((list as CustomerType[]).filter((ct) => ct.isActive));
      })
      .catch(() => !cancelled && setCustomerTypes([]));
    return () => {
      cancelled = true;
    };
  }, []);

  if (step === "closed") return null;

  const fieldId = (name: string) => `${idBase}-${name}`;
  const errorId = (name: keyof SignupValues) => `${idBase}-${name}-error`;

  const update = (field: keyof SignupValues, value: string | boolean) => {
    const next = { ...values, [field]: value };
    setValues(next);
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: validateSignupField(field, next) ?? undefined }));
    }
  };

  const checkField = (field: keyof SignupValues) => {
    setErrors((prev) => ({ ...prev, [field]: validateSignupField(field, values) ?? undefined }));
  };

  const cancel = () => {
    setStep("closed");
    void sendEvent("form_cancel", { formId: "signup" }, "Not now");
  };

  const submitDetails = async () => {
    const found = validateSignup(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setFormError("");
    try {
      const response = await authService.registerRestaurant({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        tin: values.tin.trim(),
        password: values.password,
        location: "",
        // As on the website: every customer is a RESTAURANT; the business type goes in customerTypeId
        role: "RESTAURANT",
        customerTypeId: customerTypeId || undefined,
        agreed: values.agreed,
      });
      if (response?.success) {
        setValues((prev) => ({ ...prev, password: "", confirmPassword: "" }));
        setStep("otp");
      } else {
        setFormError(apiErrorMessage({ response: { data: response } }, "We couldn't create your account. Please try again."));
      }
    } catch (error) {
      setFormError(apiErrorMessage(error, "We couldn't create your account. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const submitOtp = async () => {
    if (!/^[0-9]{4,8}$/.test(otp.trim())) {
      setFormError("Enter the code from the SMS");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      const response = await authService.verifyRestaurant(values.phone.trim(), otp.trim());
      if (response?.success) {
        // Same hand-off to the terms page as the website sign-up
        localStorage.setItem("pending_agreement_email", values.email.trim());
        localStorage.setItem("pending_agreement_phone", values.phone.trim());
        setStep("closed");
        await sendEvent("form_done", { formId: "signup", success: true }, "I confirmed my phone number");
        router.push("/terms-agreement");
      } else {
        setFormError(apiErrorMessage({ response: { data: response } }, "That code didn't work. Check it and try again."));
      }
    } catch (error) {
      setFormError(apiErrorMessage(error, "That code didn't work. Check it and try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const resendOtp = async () => {
    setFormError("");
    setOtpNotice("");
    try {
      await authService.resendOTP(values.phone.trim());
      setOtpNotice("We sent a new code.");
    } catch (error) {
      setFormError(apiErrorMessage(error, "We couldn't send a new code. Please try again."));
    }
  };

  const fieldError = (name: keyof SignupValues) =>
    errors[name] ? (
      <p id={errorId(name)} className="mt-1 text-[13px] text-[#B42318]">
        {errors[name]}
      </p>
    ) : null;

  const textField = (
    name: "name" | "phone" | "email" | "tin",
    label: string,
    type: string,
    autoComplete: string,
    extra?: React.InputHTMLAttributes<HTMLInputElement>,
  ) => (
    <div>
      <label htmlFor={fieldId(name)} className="mb-1 block text-[13px] font-medium text-[#0E1A14]">
        {label}
      </label>
      <input
        id={fieldId(name)}
        name={name}
        type={type}
        autoComplete={autoComplete}
        value={values[name]}
        onChange={(e) => update(name, e.target.value)}
        onBlur={() => checkField(name)}
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? errorId(name) : undefined}
        className={inputClass}
        {...extra}
      />
      {fieldError(name)}
    </div>
  );

  if (step === "otp") {
    return (
      <form
        className="space-y-3 rounded-[20px] border border-[#E6F2EC] bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submitOtp();
        }}
        noValidate
      >
        <p className="text-[15px] font-semibold text-[#0E1A14]">Confirm your phone number</p>
        <p className="text-[13px] text-[#5B6B63]">We sent a code by SMS to {values.phone.trim()}.</p>
        <div>
          <label htmlFor={fieldId("otp")} className="mb-1 block text-[13px] font-medium text-[#0E1A14]">
            Code
          </label>
          <input
            id={fieldId("otp")}
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            className={`${inputClass} text-center tracking-[0.3em]`}
          />
        </div>
        {otpNotice && <p className="text-[13px] text-[#0F6B4C]">{otpNotice}</p>}
        {formError && (
          <p role="alert" className="text-[13px] text-[#B42318]">
            {formError}
          </p>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={resendOtp} disabled={submitting} className={secondaryButton}>
            Send a new code
          </button>
          <button type="submit" disabled={submitting} className={primaryButton}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Confirm
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-3 rounded-[20px] border border-[#E6F2EC] bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submitDetails();
      }}
      noValidate
    >
      <p className="text-[15px] font-semibold text-[#0E1A14]">{form.title}</p>
      {textField("name", "Business name", "text", "organization")}
      {textField("phone", "Phone number", "tel", "tel", { inputMode: "tel" })}
      {textField("email", "Email", "email", "email")}
      {textField("tin", "TIN (9 digits)", "text", "off", { inputMode: "numeric", maxLength: 9 })}

      {customerTypes.length > 0 && (
        <div>
          <label htmlFor={fieldId("type")} className="mb-1 block text-[13px] font-medium text-[#0E1A14]">
            Business type
          </label>
          <select
            id={fieldId("type")}
            value={customerTypeId}
            onChange={(e) => setCustomerTypeId(e.target.value)}
            className={inputClass}
          >
            <option value="">Choose one</option>
            {customerTypes.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {(["password", "confirmPassword"] as const).map((name) => (
        <div key={name}>
          <label htmlFor={fieldId(name)} className="mb-1 block text-[13px] font-medium text-[#0E1A14]">
            {name === "password" ? "Password" : "Confirm password"}
          </label>
          <div className="relative">
            <input
              id={fieldId(name)}
              name={name}
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={values[name]}
              onChange={(e) => update(name, e.target.value)}
              onBlur={() => checkField(name)}
              aria-invalid={!!errors[name]}
              aria-describedby={errors[name] ? errorId(name) : undefined}
              className={`${inputClass} pr-12`}
            />
            {name === "password" && (
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-[#5B6B63]"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            )}
          </div>
          {name === "password" && !errors.password && (
            <p className="mt-1 text-[12px] text-[#5B6B63]">
              8+ characters with upper and lower case, a number and one of @$!%*?&
            </p>
          )}
          {fieldError(name)}
        </div>
      ))}

      <div>
        <label className="flex min-h-11 items-start gap-3 text-[13px] text-[#0E1A14]">
          <input
            type="checkbox"
            checked={values.agreed}
            onChange={(e) => update("agreed", e.target.checked)}
            aria-invalid={!!errors.agreed}
            aria-describedby={errors.agreed ? errorId("agreed") : undefined}
            className="mt-0.5 h-5 w-5 accent-[#0F6B4C]"
          />
          <span>
            I accept the{" "}
            <Link href="/terms" target="_blank" className="font-semibold text-[#0F6B4C] underline">
              terms and conditions
            </Link>
          </span>
        </label>
        {fieldError("agreed")}
      </div>

      {formError && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {formError}
        </p>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={cancel} disabled={submitting} className={secondaryButton}>
          Not now
        </button>
        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Create account
        </button>
      </div>
    </form>
  );
}
