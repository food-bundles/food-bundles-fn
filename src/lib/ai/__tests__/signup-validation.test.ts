/**
 * Chat sign-up checks (same rules as the website sign-up page)
 */

import { describe, it, expect } from "vitest";
import {
  validateBusinessName,
  validateEmail,
  validatePassword,
  validatePhone,
  validateSignup,
  validateTin,
  SignupValues,
} from "../signupValidation";

const VALID: SignupValues = {
  name: "Café Kigali",
  phone: "0788 000 000",
  email: "owner@example.com",
  tin: "123456789",
  password: "Strong1!pass",
  confirmPassword: "Strong1!pass",
  agreed: true,
};

describe("signup validation", () => {
  it("accepts a complete, valid form", () => {
    expect(validateSignup(VALID)).toEqual({});
  });

  it("reports every problem at once", () => {
    const errors = validateSignup({
      name: "",
      phone: "12",
      email: "nope",
      tin: "12",
      password: "short",
      confirmPassword: "other",
      agreed: false,
    });
    expect(Object.keys(errors).sort()).toEqual(
      ["agreed", "confirmPassword", "email", "name", "password", "phone", "tin"].sort(),
    );
  });

  it("checks the business name", () => {
    expect(validateBusinessName("A")).toMatch(/at least 2/);
    expect(validateBusinessName("Bad<script>")).toMatch(/invalid characters/);
    expect(validateBusinessName("Hôtel Mille Collines")).toBeNull();
  });

  it("checks the phone number", () => {
    expect(validatePhone("+250 788 000 000")).toBeNull();
    expect(validatePhone("07880")).toMatch(/valid phone/);
  });

  it("checks the email", () => {
    expect(validateEmail("")).toMatch(/required/);
    expect(validateEmail("a@b")).toMatch(/valid email/);
  });

  it("requires a 9-digit TIN that is not all zeros", () => {
    expect(validateTin("123456789")).toBeNull();
    expect(validateTin("000000000")).toMatch(/9-digit/);
    expect(validateTin("12345678a")).toMatch(/9-digit/);
  });

  it.each([
    ["short1!A", null],
    ["Sh1!", "at least 8"],
    ["lowercase1!", "uppercase"],
    ["UPPERCASE1!", "lowercase"],
    ["NoNumber!!", "number"],
    ["NoSpecial12", "special"],
  ])("password %j", (password, expected) => {
    const result = validatePassword(password);
    if (expected === null) expect(result).toBeNull();
    else expect(result).toMatch(new RegExp(expected));
  });

  it("requires the passwords to match and the terms to be accepted", () => {
    const errors = validateSignup({ ...VALID, confirmPassword: "Other1!pass", agreed: false });
    expect(errors.confirmPassword).toMatch(/don't match/);
    expect(errors.agreed).toMatch(/terms/);
  });
});
