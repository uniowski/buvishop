// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  doc: vi.fn(),
  setDoc: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: mocks.createUserWithEmailAndPassword,
  sendPasswordResetEmail: mocks.sendPasswordResetEmail,
  signInWithEmailAndPassword: mocks.signInWithEmailAndPassword,
}));

vi.mock("firebase/firestore", () => ({
  doc: mocks.doc,
  setDoc: mocks.setDoc,
}));

vi.mock("../../firebaseConfig", () => ({ auth: {}, firestore: {} }));

import LoginPage from "./LoginPage";

function renderLoginPage() {
  return render(
    <LoginPage
      accessCode="test-code"
      onSetUid={vi.fn()}
      uid={null}
      logout={vi.fn()}
      currentEmail=""
      setCurrentEmail={vi.fn()}
    />
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    mocks.doc.mockReturnValue({});
    mocks.setDoc.mockResolvedValue(undefined);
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
    mocks.signInWithEmailAndPassword.mockResolvedValue({ user });
    const onSetUid = vi.fn();
    const setCurrentEmail = vi.fn();

    render(
      <LoginPage
        accessCode="test-code"
        onSetUid={onSetUid}
        uid={null}
        logout={vi.fn()}
        currentEmail=""
        setCurrentEmail={setCurrentEmail}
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
      expect(onSetUid).toHaveBeenCalledWith("client-1");
      expect(setCurrentEmail).toHaveBeenCalledWith("client@example.com");
    });
  });

  it("shows a sign-in error when authentication fails", async () => {
    mocks.signInWithEmailAndPassword.mockRejectedValue(new Error("invalid"));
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
    mocks.createUserWithEmailAndPassword.mockResolvedValue({
      user: { uid: "new-client" },
    });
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
      expect(mocks.setDoc).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          email: "ada@example.com",
          firstName: "Ada",
          lastName: "Lovelace",
          rank: "Klient",
        })
      );
      expect(screen.getByText("Konto zostało utworzone")).toBeTruthy();
    });
  });

  it("rejects administrator registration with an invalid access code", async () => {
    renderLoginPage();
    fireEvent.change(screen.getByLabelText("Typ konta:"), {
      target: { value: "Administrator" },
    });
    fireEvent.change(screen.getByLabelText("Kod dostępu"), {
      target: { value: "wrong-code" },
    });
    fireEvent.submit(document.getElementById("registerForm")!);

    expect(window.alert).toHaveBeenCalledWith("Błędny kod dostępu");
    expect(mocks.createUserWithEmailAndPassword).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByLabelText("Kod dostępu")).toBeNull();
    });
  });

  it("sends a password reset for the entered email", async () => {
    mocks.sendPasswordResetEmail.mockResolvedValue(undefined);
    renderLoginPage();
    fireEvent.change(screen.getByLabelText("Login", { selector: "#email" }), {
      target: { value: "ada@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Zresetuj hasło" }));

    await waitFor(() => {
      expect(mocks.sendPasswordResetEmail).toHaveBeenCalledWith(
        {},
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

    expect(mocks.sendPasswordResetEmail).not.toHaveBeenCalled();
  });
});
