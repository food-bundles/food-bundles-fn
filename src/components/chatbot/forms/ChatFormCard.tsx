/**
 * ChatFormCard (F5)
 *
 * Secure forms inside the chat. The backend only names the form; the fields
 * are fixed here and values go straight to the real endpoints, never to the
 * assistant. The assistant only hears the outcome (form_done / form_cancel).
 *
 * - signup: business details, then the phone code, then the terms page
 *   (the same steps and API calls as the website sign-up page)
 * - login: the site's own sign-in, then the chat carries on
 * - otp_verify: confirm a phone number, then the terms page
 * - forgot_password: reset link by email or code by SMS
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
import { OtpStep } from "./OtpStep";
import { LoginFormCard } from "./LoginFormCard";
import { ForgotPasswordFormCard } from "./ForgotPasswordFormCard";
import {
  apiErrorMessage,
  inputClass,
  prefillText,
  primaryButton,
  rememberForTerms,
  secondaryButton,
} from "./formShared";

export function ChatFormCard({ form }: { form: ChatFormBlock }) {
  switch (form.formId) {
    case "signup":
      return <SignupFormCard form={form} />;
    case "login":
      return <LoginFormCard title={form.title} prefill={form.prefill} />;
    case "forgot_password":
      return <ForgotPasswordFormCard title={form.title} prefill={form.prefill} />;
    case "otp_verify":
      return <PhoneCodeFormCard form={form} />;
    default:
      return null;
  }
}

/** otp_verify: confirm the phone of an account that isn't confirmed yet */
function PhoneCodeFormCard({ form }: { form: ChatFormBlock }) {
  const { sendEvent } = useChatbot();
  const router = useRouter();
  const [closed, setClosed] = useState(false);
  if (closed) return null;

  return (
    <OtpStep
      title={form.title}
      phone={prefillText(form.prefill, "phone")}
      onVerified={async (phone) => {
        rememberForTerms({ phone });
        setClosed(true);
        await sendEvent("form_done", { formId: "otp_verify", success: true }, "I confirmed my phone number");
        router.push("/terms-agreement");
      }}
      onCancel={() => {
        setClosed(true);
        void sendEvent("form_cancel", { formId: "otp_verify" }, "Not now");
      }}
    />
  );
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

  const onPhoneConfirmed = async () => {
    // Same hand-off to the terms page as the website sign-up
    rememberForTerms({ email: values.email.trim(), phone: values.phone.trim() });
    setStep("closed");
    await sendEvent("form_done", { formId: "signup", success: true }, "I confirmed my phone number");
    router.push("/terms-agreement");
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
      <OtpStep
        title="Confirm your phone number"
        phone={values.phone.trim()}
        onVerified={onPhoneConfirmed}
      />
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
