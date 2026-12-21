/**
 * Password reset inside the chat (F5), with the same two ways as the website
 * /forgot-password page: a reset link by email, or a code by SMS that is
 * entered on the website's /reset-password-phone page.
 */

"use client";

import React, { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authService } from "@/app/services/authService";
import { validateEmail, validatePhone } from "@/lib/ai/signupValidation";
import { useChatbot } from "../ChatbotProvider";
import {
  apiErrorMessage,
  cardClass,
  errorTextClass,
  inputClass,
  labelClass,
  prefillText,
  primaryButton,
  secondaryButton,
} from "./formShared";

type Method = "phone" | "email";

interface ForgotPasswordFormCardProps {
  title?: string;
  prefill?: Record<string, unknown>;
  /** Shown inside the sign-in card: go back to it instead of closing */
  onBack?: () => void;
}

export function ForgotPasswordFormCard({
  title = "Reset your password",
  prefill,
  onBack,
}: ForgotPasswordFormCardProps) {
  const { sendEvent } = useChatbot();
  const router = useRouter();
  const idBase = useId();

  const prefillEmail = prefillText(prefill, "email");
  const [method, setMethod] = useState<Method>(prefillEmail ? "email" : "phone");
  const [phone, setPhone] = useState(prefillText(prefill, "phone"));
  const [email, setEmail] = useState(prefillEmail);
  const [fieldError, setFieldError] = useState("");
  const [formError, setFormError] = useState("");
  const [emailSent, setEmailSent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [closed, setClosed] = useState(false);

  if (closed) return null;

  const close = () => {
    if (onBack) {
      onBack();
      return;
    }
    setClosed(true);
    void sendEvent("form_cancel", { formId: "forgot_password" }, "Not now");
  };

  const submit = async () => {
    const problem = method === "phone" ? validatePhone(phone) : validateEmail(email);
    setFieldError(problem ?? "");
    if (problem) return;

    setSubmitting(true);
    setFormError("");
    try {
      if (method === "phone") {
        await authService.forgotPasswordPhone(phone.trim());
        if (!onBack) {
          void sendEvent("form_done", { formId: "forgot_password", success: true }, "I asked for a reset code");
        }
        router.push(`/reset-password-phone?phone=${encodeURIComponent(phone.trim())}`);
      } else {
        const response = await authService.forgotPassword(email.trim());
        const message =
          typeof response?.message === "string" && response.message.trim()
            ? response.message
            : "Check your email for the password reset link.";
        setEmailSent(message);
        if (!onBack) {
          void sendEvent("form_done", { formId: "forgot_password", success: true }, "I asked for a reset link");
        }
      }
    } catch (error) {
      setFormError(
        apiErrorMessage(
          error,
          method === "phone" ? "We couldn't send a code. Please try again." : "We couldn't send the email. Please try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (emailSent) {
    return (
      <div className={cardClass}>
        <p className="text-[15px] font-semibold text-[#0E1A14]">{title}</p>
        <p role="status" className="text-[15px] text-[#0E1A14]">
          {emailSent}
        </p>
        {onBack && (
          <button type="button" onClick={onBack} className={secondaryButton}>
            Back to sign in
          </button>
        )}
      </div>
    );
  }

  const fieldId = `${idBase}-${method}`;

  return (
    <form
      className={cardClass}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
    >
      <p className="text-[15px] font-semibold text-[#0E1A14]">{title}</p>

      <div role="radiogroup" aria-label="How to reset" className="grid grid-cols-2 gap-2">
        {(["phone", "email"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={method === option}
            onClick={() => {
              setMethod(option);
              setFieldError("");
              setFormError("");
            }}
            className={`min-h-11 rounded-[12px] border text-[15px] font-semibold ${
              method === option
                ? "border-[#0F6B4C] bg-[#E6F2EC] text-[#0F6B4C]"
                : "border-[#5B6B63]/30 bg-white text-[#5B6B63]"
            }`}
          >
            {option === "phone" ? "By SMS" : "By email"}
          </button>
        ))}
      </div>

      <div>
        <label htmlFor={fieldId} className={labelClass}>
          {method === "phone" ? "Phone number" : "Email"}
        </label>
        <input
          id={fieldId}
          name={method}
          type={method === "phone" ? "tel" : "email"}
          inputMode={method === "phone" ? "tel" : "email"}
          autoComplete={method === "phone" ? "tel" : "email"}
          value={method === "phone" ? phone : email}
          onChange={(e) => {
            if (method === "phone") setPhone(e.target.value);
            else setEmail(e.target.value);
            if (fieldError) setFieldError("");
          }}
          aria-invalid={!!fieldError}
          aria-describedby={fieldError ? `${fieldId}-error` : undefined}
          className={inputClass}
        />
        {fieldError && (
          <p id={`${fieldId}-error`} className={errorTextClass}>
            {fieldError}
          </p>
        )}
      </div>

      {formError && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {formError}
        </p>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={close} disabled={submitting} className={secondaryButton}>
          {onBack ? "Back" : "Not now"}
        </button>
        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {method === "phone" ? "Send code" : "Send link"}
        </button>
      </div>
    </form>
  );
}
