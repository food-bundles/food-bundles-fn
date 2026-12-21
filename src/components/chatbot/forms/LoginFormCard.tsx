/**
 * Sign-in inside the chat (F5). Uses the site's own login (auth context), so
 * the session is the same as signing in on /login. Only the outcome goes to
 * the assistant: { formId: "login", success }.
 *
 * Accounts the chat doesn't serve (admins, traders, other dashboards) and
 * accounts that must choose a default role are sent on to their dashboard,
 * as the website does after login.
 */

"use client";

import React, { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/app/contexts/auth-context";
import { UserRole } from "@/lib/types";
import { getPostLoginPath } from "@/lib/navigations";
import { agentClient } from "@/lib/ai/client";
import { clearAnonToken, getAnonToken, getConversationId } from "@/lib/ai/storage";
import {
  loginIdentifierKind,
  toLoginPayload,
  validateLoginIdentifier,
} from "@/lib/ai/signupValidation";
import { useChatbot } from "../ChatbotProvider";
import { OtpStep } from "./OtpStep";
import { ForgotPasswordFormCard } from "./ForgotPasswordFormCard";
import {
  apiErrorMessage,
  cardClass,
  errorTextClass,
  inputClass,
  labelClass,
  prefillText,
  primaryButton,
  rememberForTerms,
  secondaryButton,
} from "./formShared";

/** Roles the chat assistant serves; everyone else goes to their dashboard */
const CHAT_ROLES = ["RESTAURANT", "HOTEL", "AFFILIATOR"];

type Step = "details" | "otp" | "forgot" | "closed";

interface LoginFormCardProps {
  title?: string;
  prefill?: Record<string, unknown>;
  /** Called instead of telling the assistant when the card is closed */
  onClose?: () => void;
}

/** Move a guest conversation to the account that just signed in */
async function claimGuestConversation(): Promise<void> {
  const anonToken = getAnonToken();
  const conversationId = getConversationId();
  if (!anonToken || !conversationId) return;
  try {
    await agentClient.claimConversation({ conversationId, anonToken });
    clearAnonToken();
  } catch {
    // The provider also claims after login; a second claim may fail harmlessly
  }
}

function readLoginResult(response: unknown): { role?: string; askDefaultRole: boolean; token?: string } {
  const r = response as {
    user?: { role?: string };
    data?: {
      user?: { role?: string };
      token?: string;
      askDefaultRole?: boolean;
      data?: { user?: { role?: string }; askDefaultRole?: boolean };
    };
  };
  const user = r?.user ?? r?.data?.user ?? r?.data?.data?.user;
  return {
    role: user?.role,
    askDefaultRole: Boolean(r?.data?.data?.askDefaultRole ?? r?.data?.askDefaultRole),
    token: r?.data?.token,
  };
}

export function LoginFormCard({ title = "Sign in", prefill, onClose }: LoginFormCardProps) {
  const { login } = useAuth();
  const { sendEvent } = useChatbot();
  const router = useRouter();
  const idBase = useId();

  const [step, setStep] = useState<Step>("details");
  const [identifier, setIdentifier] = useState(
    prefillText(prefill, "phone") || prefillText(prefill, "email"),
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identifierError, setIdentifierError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (step === "closed") return null;

  const close = () => {
    setStep("closed");
    if (onClose) onClose();
    else void sendEvent("form_cancel", { formId: "login" }, "Not now");
  };

  const finishSignedIn = async (response: unknown) => {
    const { role, askDefaultRole, token } = readLoginResult(response);
    setPassword("");

    if (!role || !CHAT_ROLES.includes(role) || askDefaultRole) {
      // Same destination as the website login
      if (role === UserRole.TRADER && token) {
        window.location.href = `${process.env.NEXT_PUBLIC_TRADER_APP_URL}?token=${encodeURIComponent(token)}`;
        return;
      }
      window.location.href = role ? getPostLoginPath(role as UserRole) : "/";
      return;
    }

    await claimGuestConversation();
    setStep("closed");
    await sendEvent("form_done", { formId: "login", success: true }, "I signed in");
  };

  const submit = async () => {
    const idProblem = validateLoginIdentifier(identifier);
    const passwordProblem = password.trim() ? null : "Password is required";
    setIdentifierError(idProblem ?? "");
    setPasswordError(passwordProblem ?? "");
    if (idProblem || passwordProblem) return;

    setSubmitting(true);
    setFormError("");
    setNotice("");
    try {
      const response = await login(toLoginPayload(identifier, password));
      if (response?.success === false) {
        setFormError(apiErrorMessage({ response: { data: response } }, "We couldn't sign you in. Please try again."));
        return;
      }
      await finishSignedIn(response);
    } catch (error) {
      const message = apiErrorMessage(error, "We couldn't sign you in. Please try again.");
      const lower = message.toLowerCase();
      const kind = loginIdentifierKind(identifier);

      if (lower.includes("not verified")) {
        // Confirm the phone first, then sign in again
        setPassword("");
        setStep("otp");
      } else if (lower.includes("terms and conditions") || lower.includes("must agree")) {
        if (kind === "email" || kind === "phone") {
          rememberForTerms(
            kind === "email"
              ? { email: identifier.trim().toLowerCase() }
              : { phone: identifier.trim() },
          );
          router.push("/terms-agreement");
        } else {
          setFormError("Please accept the terms first. Sign in with your phone number or email to do that.");
        }
      } else if (lower.includes("password")) {
        setPasswordError(message);
      } else if (lower.includes("email") || lower.includes("identifier")) {
        setIdentifierError(message);
      } else {
        setFormError(message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "otp") {
    return (
      <OtpStep
        title="Confirm your phone number"
        phone={loginIdentifierKind(identifier) === "phone" ? identifier.trim() : ""}
        onVerified={() => {
          setNotice("Your phone number is confirmed. Sign in again to continue.");
          setStep("details");
        }}
        onCancel={close}
      />
    );
  }

  if (step === "forgot") {
    return (
      <ForgotPasswordFormCard
        prefill={
          loginIdentifierKind(identifier) === "email"
            ? { email: identifier.trim() }
            : loginIdentifierKind(identifier) === "phone"
              ? { phone: identifier.trim() }
              : undefined
        }
        onBack={() => setStep("details")}
      />
    );
  }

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
      {notice && <p className="text-[13px] text-[#0F6B4C]">{notice}</p>}

      <div>
        <label htmlFor={`${idBase}-identifier`} className={labelClass}>
          Email, phone number or TIN
        </label>
        <input
          id={`${idBase}-identifier`}
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          value={identifier}
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (identifierError) setIdentifierError("");
          }}
          onBlur={() => identifier && setIdentifierError(validateLoginIdentifier(identifier) ?? "")}
          aria-invalid={!!identifierError}
          aria-describedby={identifierError ? `${idBase}-identifier-error` : undefined}
          className={inputClass}
        />
        {identifierError && (
          <p id={`${idBase}-identifier-error`} className={errorTextClass}>
            {identifierError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${idBase}-password`} className={labelClass}>
          Password
        </label>
        <div className="relative">
          <input
            id={`${idBase}-password`}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordError) setPasswordError("");
            }}
            aria-invalid={!!passwordError}
            aria-describedby={passwordError ? `${idBase}-password-error` : undefined}
            className={`${inputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-[#5B6B63]"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {passwordError && (
          <p id={`${idBase}-password-error`} className={errorTextClass}>
            {passwordError}
          </p>
        )}
        <button
          type="button"
          onClick={() => setStep("forgot")}
          className="mt-1 min-h-11 text-[13px] font-semibold text-[#0F6B4C] underline"
        >
          Forgot password?
        </button>
      </div>

      {formError && (
        <p role="alert" className="text-[13px] text-[#B42318]">
          {formError}
        </p>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={close} disabled={submitting} className={secondaryButton}>
          Not now
        </button>
        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Sign in
        </button>
      </div>
      <p className="text-[12px] text-[#5B6B63]">
        You can also use the{" "}
        <Link href="/login" className="font-semibold text-[#0F6B4C] underline">
          sign-in page
        </Link>
        .
      </p>
    </form>
  );
}
