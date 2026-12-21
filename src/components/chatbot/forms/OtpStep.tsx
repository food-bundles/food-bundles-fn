/**
 * Phone confirmation step shared by the chat forms: the code sent by SMS,
 * "Send a new code", and the same endpoints as the website.
 */

"use client";

import React, { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { authService } from "@/app/services/authService";
import { validatePhone } from "@/lib/ai/signupValidation";
import {
  apiErrorMessage,
  cardClass,
  errorTextClass,
  inputClass,
  labelClass,
  primaryButton,
  secondaryButton,
} from "./formShared";

interface OtpStepProps {
  title: string;
  /** Phone the code was sent to. Empty means the user types it. */
  phone: string;
  onVerified: (phone: string) => void | Promise<void>;
  onCancel?: () => void;
}

export function OtpStep({ title, phone: initialPhone, onVerified, onCancel }: OtpStepProps) {
  const idBase = useId();
  const askPhone = initialPhone.trim() === "";
  const [phone, setPhone] = useState(initialPhone.trim());
  const [phoneError, setPhoneError] = useState("");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const checkPhone = (): boolean => {
    const problem = validatePhone(phone);
    setPhoneError(problem ?? "");
    return !problem;
  };

  const submit = async () => {
    if (askPhone && !checkPhone()) return;
    if (!/^[0-9]{4,8}$/.test(otp.trim())) {
      setFormError("Enter the code from the SMS");
      return;
    }
    setSubmitting(true);
    setFormError("");
    try {
      const response = await authService.verifyRestaurant(phone.trim(), otp.trim());
      if (response?.success) {
        await onVerified(phone.trim());
      } else {
        setFormError(
          apiErrorMessage({ response: { data: response } }, "That code didn't work. Check it and try again."),
        );
      }
    } catch (error) {
      setFormError(apiErrorMessage(error, "That code didn't work. Check it and try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    if (askPhone && !checkPhone()) return;
    setFormError("");
    setNotice("");
    try {
      await authService.resendOTP(phone.trim());
      setNotice("We sent a new code.");
    } catch (error) {
      setFormError(apiErrorMessage(error, "We couldn't send a new code. Please try again."));
    }
  };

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
      {askPhone ? (
        <div>
          <label htmlFor={`${idBase}-phone`} className={labelClass}>
            Phone number
          </label>
          <input
            id={`${idBase}-phone`}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onBlur={() => phone && checkPhone()}
            aria-invalid={!!phoneError}
            aria-describedby={phoneError ? `${idBase}-phone-error` : undefined}
            className={inputClass}
          />
          {phoneError && (
            <p id={`${idBase}-phone-error`} className={errorTextClass}>
              {phoneError}
            </p>
          )}
        </div>
      ) : (
        <p className="text-[13px] text-[#5B6B63]">We sent a code by SMS to {phone}.</p>
      )}
      <div>
        <label htmlFor={`${idBase}-otp`} className={labelClass}>
          Code
        </label>
        <input
          id={`${idBase}-otp`}
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          className={`${inputClass} text-center tracking-[0.3em]`}
        />
      </div>
      {notice && <p className="text-[13px] text-[#0F6B4C]">{notice}</p>}
      {formError && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {formError}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={submitting} className={secondaryButton}>
            Not now
          </button>
        )}
        <button type="button" onClick={resend} disabled={submitting} className={secondaryButton}>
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
