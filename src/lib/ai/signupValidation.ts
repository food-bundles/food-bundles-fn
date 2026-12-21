/**
 * Sign-up checks for the chat form. Same rules as the website sign-up page
 * (src/app/(public)/signup/page.tsx) and the backend (9-digit TIN).
 * Each function returns an error message, or null when the value is valid.
 */

export interface SignupValues {
  name: string;
  phone: string;
  email: string;
  tin: string;
  password: string;
  confirmPassword: string;
  agreed: boolean;
}

export type SignupErrors = Partial<Record<keyof SignupValues, string>>;

export function validateBusinessName(name: string): string | null {
  const value = name.trim();
  if (!value) return "Business name is required";
  if (value.length < 2) return "Business name must be at least 2 characters";
  if (value.length > 100) return "Business name is too long (max 100 characters)";
  if (!/^[\p{L}\p{N}\s\-'’&.,()/]+$/u.test(value)) {
    return "Business name contains invalid characters";
  }
  return null;
}

export function validatePhone(phone: string): string | null {
  if (!phone.trim()) return "Phone number is required";
  const clean = phone.replace(/[\s\-()]/g, "");
  if (!/^\+?[0-9]{10,15}$/.test(clean)) {
    return "Please enter a valid phone number (10-15 digits)";
  }
  return null;
}

export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (!value) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Please enter a valid email address";
  if (value.length > 254) return "Email address is too long";
  return null;
}

export function validateTin(tin: string): string | null {
  const value = tin.trim();
  if (!value) return "TIN is required";
  if (!/^[0-9]{9}$/.test(value) || value === "000000000") {
    return "TIN must be a 9-digit number";
  }
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return "Password is required";
  if (password.length < 8) return "Password must be at least 8 characters long";
  if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/\d/.test(password)) return "Password must contain at least one number";
  if (!/[@$!%*?&]/.test(password)) {
    return "Password must contain at least one special character (@$!%*?&)";
  }
  return null;
}

/** Checks one field; confirmPassword is compared with password */
export function validateSignupField(
  field: keyof SignupValues,
  values: SignupValues,
): string | null {
  switch (field) {
    case "name":
      return validateBusinessName(values.name);
    case "phone":
      return validatePhone(values.phone);
    case "email":
      return validateEmail(values.email);
    case "tin":
      return validateTin(values.tin);
    case "password":
      return validatePassword(values.password);
    case "confirmPassword":
      return values.confirmPassword === values.password ? null : "Passwords don't match";
    case "agreed":
      return values.agreed ? null : "Please accept the terms to continue";
  }
}

export function validateSignup(values: SignupValues): SignupErrors {
  const errors: SignupErrors = {};
  (Object.keys(values) as Array<keyof SignupValues>).forEach((field) => {
    const error = validateSignupField(field, values);
    if (error) errors[field] = error;
  });
  return errors;
}


// ---------------------------------------------------------------------------
// Login (same rules as the website login page)
// ---------------------------------------------------------------------------

export type LoginIdentifierKind = "email" | "phone" | "tin";

export function loginIdentifierKind(identifier: string): LoginIdentifierKind | null {
  const value = identifier.trim();
  if (value.includes("@")) return "email";
  if (/^\+?[0-9]{10,15}$/.test(value)) return "phone";
  if (/^[0-9]{9}$/.test(value)) return "tin";
  return null;
}

export function validateLoginIdentifier(identifier: string): string | null {
  if (!identifier.trim()) return "Enter your email, phone number or TIN";
  return loginIdentifierKind(identifier)
    ? null
    : "Must be an email, a phone number (10–15 digits) or a 9-digit TIN";
}

/** Body for POST /login, as the website builds it */
export function toLoginPayload(
  identifier: string,
  password: string,
): { email?: string; phone?: string; tin?: string; password: string } {
  const value = identifier.trim();
  switch (loginIdentifierKind(value)) {
    case "email":
      return { email: value.toLowerCase(), password };
    case "phone":
      return { phone: value, password };
    default:
      return { tin: value, password };
  }
}
