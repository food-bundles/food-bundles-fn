/**
 * ChatFormCard Tests: chat sign-up posts to the real endpoints and only the
 * outcome (never values) is sent to the assistant.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChatFormCard } from "./ChatFormCard";

const mocks = vi.hoisted(() => ({
  sendEvent: vi.fn(),
  push: vi.fn(),
  registerRestaurant: vi.fn(),
  verifyRestaurant: vi.fn(),
  resendOTP: vi.fn(),
  getAllCustomerTypes: vi.fn(),
}));

vi.mock("../ChatbotProvider", () => ({ useChatbot: () => ({ sendEvent: mocks.sendEvent }) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/app/services/authService", () => ({
  authService: {
    registerRestaurant: mocks.registerRestaurant,
    verifyRestaurant: mocks.verifyRestaurant,
    resendOTP: mocks.resendOTP,
  },
}));
vi.mock("@/app/services/customerTypeService", () => ({
  customerTypeService: { getAllCustomerTypes: mocks.getAllCustomerTypes },
}));

const SIGNUP = { kind: "form" as const, formId: "signup", title: "Create Your Account" };
const PASSWORD = "Strong1!pass";

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillValidForm() {
  fill(/^Business name/, "Café Kigali");
  fill(/^Phone number/, "0788000000");
  fill(/^Email/, "owner@example.com");
  fill(/^TIN/, "123456789");
  fill(/^Password$/, PASSWORD);
  fill(/^Confirm password/, PASSWORD);
  fireEvent.click(screen.getByRole("checkbox"));
}

describe("ChatFormCard", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset());
    mocks.getAllCustomerTypes.mockResolvedValue({ data: [] });
    localStorage.clear();
  });

  it("shows field errors and does not call the API when the form is invalid", async () => {
    render(<ChatFormCard form={SIGNUP} />);
    fireEvent.click(screen.getByRole("button", { name: /Create account/ }));

    expect(await screen.findByText("Business name is required")).toBeInTheDocument();
    expect(screen.getByText("Please accept the terms to continue")).toBeInTheDocument();
    expect(mocks.registerRestaurant).not.toHaveBeenCalled();
  });

  it("registers, confirms the code, then hands off to the terms page", async () => {
    mocks.registerRestaurant.mockResolvedValue({ success: true });
    mocks.verifyRestaurant.mockResolvedValue({ success: true });
    render(<ChatFormCard form={SIGNUP} />);

    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: /Create account/ }));

    await screen.findByText("Confirm your phone number");
    expect(mocks.registerRestaurant).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Café Kigali",
        phone: "0788000000",
        tin: "123456789",
        password: PASSWORD,
        role: "RESTAURANT",
        agreed: true,
      }),
    );

    fill(/^Code/, "12345");
    fireEvent.click(screen.getByRole("button", { name: /^Confirm$/ }));

    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/terms-agreement"));
    expect(mocks.verifyRestaurant).toHaveBeenCalledWith("0788000000", "12345");
    expect(localStorage.getItem("pending_agreement_phone")).toBe("0788000000");

    // The assistant only hears the outcome
    expect(mocks.sendEvent).toHaveBeenCalledTimes(1);
    const [type, data, text] = mocks.sendEvent.mock.calls[0];
    expect(type).toBe("form_done");
    expect(data).toEqual({ formId: "signup", success: true });
    expect(JSON.stringify([data, text])).not.toContain(PASSWORD);
    expect(JSON.stringify([data, text])).not.toContain("12345");
  });

  it("shows the server's message when registration fails", async () => {
    mocks.registerRestaurant.mockRejectedValue({
      response: { data: { message: "TIN already registered" } },
    });
    render(<ChatFormCard form={SIGNUP} />);

    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: /Create account/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("TIN already registered");
    expect(mocks.sendEvent).not.toHaveBeenCalled();
  });

  it("tells the assistant when the form is closed", () => {
    render(<ChatFormCard form={SIGNUP} />);
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));

    expect(mocks.sendEvent).toHaveBeenCalledWith("form_cancel", { formId: "signup" }, "Not now");
    expect(screen.queryByRole("button", { name: /Create account/ })).not.toBeInTheDocument();
  });

  it("shows a link for the login form", () => {
    render(<ChatFormCard form={{ kind: "form", formId: "login", title: "Sign In" }} />);
    expect(screen.getByRole("link", { name: "Go to sign in" })).toHaveAttribute("href", "/login");
  });

  it("shows nothing for an unknown form", () => {
    const { container } = render(
      <ChatFormCard form={{ kind: "form", formId: "payment", title: "Pay" }} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
