// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  loginWithEmailAndPassword: vi.fn(),
  registerAccount: vi.fn(),
  sendResetPasswordEmail: vi.fn(),
}));

vi.mock("../../services/authService", () => ({
  loginWithEmailAndPassword: mocks.loginWithEmailAndPassword,
  registerAccount: mocks.registerAccount,
  sendResetPasswordEmail: mocks.sendResetPasswordEmail,
}));

import LoginPage from "./LoginPage";

function renderLoginPage() {
  return render(
    <LoginPage
      accessCode="test-code"
      onLogin={vi.fn()}
      uid={null}
      logout={vi.fn()}
      currentEmail=""
    />
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    mocks.registerAccount.mockResolvedValue(undefined);
    vi.stubGlobal("alert", vi.fn());
    Object.defineProperty(window, "scroll", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("passes the authenticated uid and email to the app", async () => {
    const user = { uid: "client-1", email: "client@example.com" };
    mocks.loginWithEmailAndPassword.mockResolvedValue(user);
    const onLogin = vi.fn();

    render(
      <LoginPage
        accessCode="test-code"
        onLogin={onLogin}
        uid={null}
        logout={vi.fn()}
        currentEmail=""
      />
    );
    fireEvent.change(screen.getByLabelText("Login", { selector: "#email" }), {
      target: { value: "client@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Hasło", { selector: "#password" }), {
      target: { value: "password" },
    });
    fireEvent.submit(document.getElementById("loginForm")!);

    await waitFor(() => {
      expect(onLogin).toHaveBeenCalledWith({
        uid: "client-1",
        email: "client@example.com",
      });
    });
  });

  it("shows a sign-in error when authentication fails", async () => {
    mocks.loginWithEmailAndPassword.mockRejectedValue(new Error("invalid"));
    renderLoginPage();
    fireEvent.change(screen.getByLabelText("Login", { selector: "#email" }), {
      target: { value: "wrong@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Hasło", { selector: "#password" }), {
      target: { value: "wrong" },
    });
    fireEvent.submit(document.getElementById("loginForm")!);

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("invalid");
    });
  });

  it("creates a client profile and shows the registration confirmation", async () => {
    mocks.registerAccount.mockResolvedValue(undefined);
    renderLoginPage();

    fireEvent.change(screen.getByLabelText("Imię"), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByLabelText("Nazwisko"), {
      target: { value: "Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Login", { selector: "#emailRegistry" }), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(
      screen.getByLabelText("Hasło", { selector: "#passwordRegistry" }),
      { target: { value: "password" } }
    );
    fireEvent.submit(document.getElementById("registerForm")!);

    await waitFor(() => {
      expect(mocks.registerAccount).toHaveBeenCalledWith({
        email: "ada@example.com",
        firstName: "Ada",
        lastName: "Lovelace",
        rank: "Klient",
        password: "password",
      });
      expect(screen.getByText("Konto zostało utworzone")).toBeTruthy();
    });
  });

  it("rejects administrator registration with an invalid access code", async () => {
    const user = userEvent.setup();
    renderLoginPage();
    await user.selectOptions(screen.getByLabelText("Typ konta:"), "Administrator");
    await user.type(screen.getByLabelText("Imię"), "Ada");
    await user.type(screen.getByLabelText("Nazwisko"), "Lovelace");
    await user.type(
      screen.getByLabelText("Login", { selector: "#emailRegistry" }),
      "ada@example.com"
    );
    await user.type(
      screen.getByLabelText("Hasło", { selector: "#passwordRegistry" }),
      "password"
    );
    await user.type(screen.getByLabelText("Kod dostępu"), "4321");
    await user.click(screen.getByRole("button", { name: "Zarejestruj" }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith("Błędny kod dostępu");
    });
    expect(mocks.registerAccount).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByLabelText("Kod dostępu")).toBeNull();
    });
  });

  it("sends a password reset for the entered email", async () => {
    mocks.sendResetPasswordEmail.mockResolvedValue(undefined);
    renderLoginPage();
    fireEvent.change(screen.getByLabelText("Login", { selector: "#email" }), {
      target: { value: "ada@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Zresetuj hasło" }));

    await waitFor(() => {
      expect(mocks.sendResetPasswordEmail).toHaveBeenCalledWith(
        "ada@example.com"
      );
      expect(
        screen.getByRole("button", {
          name: "Wysłano maila, sprawdź pocztę: ada@example.com",
        })
      ).toBeTruthy();
    });
  });

  it("does not request a password reset for an invalid email", () => {
    renderLoginPage();
    fireEvent.change(screen.getByLabelText("Login", { selector: "#email" }), {
      target: { value: "invalid-address" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Zresetuj hasło" }));

    expect(mocks.sendResetPasswordEmail).not.toHaveBeenCalled();
  });
});
