// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getDoc: vi.fn(),
  doc: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  getDoc: mocks.getDoc,
  doc: mocks.doc,
}));

vi.mock("./firebaseConfig", () => ({
  auth: {},
  firestore: {},
}));

vi.mock("./components/login-page/LoginPage", () => ({
  default: ({
    onLogin,
    logout,
  }: {
    onLogin: (user: { uid: string; email: string }) => void;
    logout: () => void;
  }) => (
    <>
      <button
        onClick={() => onLogin({ uid: "user-1", email: "user@example.com" })}
      >
        Sign in
      </button>
      <button onClick={logout}>Sign out</button>
    </>
  ),
}));

vi.mock("./components/layout/Layout", async () => {
  const { Link, Outlet } = await import("react-router-dom");
  return {
    default: ({ status }: { status: string }) => (
      <>
        <div data-testid="user-status">{status}</div>
        <Link to="/koszyk">Koszyk</Link>
        <Link to="/dodaj">Dodaj ofertę</Link>
        <Outlet />
      </>
    ),
  };
});

vi.mock("./components/main/Main", () => ({
  default: () => <div data-testid="home-page" />,
}));

vi.mock("./components/cart/Cart", () => ({
  default: ({
    userLoading,
    currentUserRank,
  }: {
    userLoading: boolean;
    currentUserRank: string | null;
  }) => (
    <div data-testid="cart-state">
      {String(userLoading)}:{currentUserRank ?? "unknown"}
    </div>
  ),
}));

vi.mock("./components/store-offer/StroreOffer", () => ({
  default: () => <div data-testid="store-offer" />,
}));

import App from "./App";

describe("App authentication state", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/zaloguj");
    mocks.doc.mockReturnValue({});
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        firstName: "Ada",
        lastName: "Lovelace",
        rank: "Klient",
      }),
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows the animated welcome overlay after sign-in", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByTestId("user-status").textContent).toBe(
        "Klient: Ada Lovelace"
      );
      const welcomeOverlay = document.getElementById("welcomeDiv");
      expect(welcomeOverlay?.textContent).toBe("WitajAdaLovelace");
    });
  });

  it("clears the user profile after sign-out", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByTestId("user-status").textContent).toBe(
        "Klient: Ada Lovelace"
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    await waitFor(() => {
      expect(screen.getByTestId("user-status").textContent).toBe("");
      expect(document.getElementById("welcomeDiv")).toBeNull();
    });
  });

  it("uses the offer page as the fallback for unknown routes", () => {
    window.history.replaceState({}, "", "/not-a-route");
    render(<App />);

    expect(screen.getByTestId("store-offer")).toBeTruthy();
  });

  it("redirects unauthenticated visitors away from the add-offer route", () => {
    window.history.replaceState({}, "", "/dodaj");
    render(<App />);

    expect(screen.getByTestId("store-offer")).toBeTruthy();
  });

  it("redirects a signed-in client away from the add-offer route", async () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => {
      expect(screen.getByTestId("user-status").textContent).toBe(
        "Klient: Ada Lovelace"
      );
    });

    fireEvent.click(screen.getByRole("link", { name: "Dodaj ofertę" }));

    expect(await screen.findByTestId("store-offer")).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Dodaj ofertę buta" })
    ).toBeNull();
  });

  it("allows an administrator to open the add-offer route", async () => {
    mocks.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        firstName: "Ada",
        lastName: "Lovelace",
        rank: "Administrator",
      }),
    });
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => {
      expect(screen.getByTestId("user-status").textContent).toBe(
        "Administrator: Ada Lovelace"
      );
    });
    fireEvent.click(screen.getByRole("link", { name: "Dodaj ofertę" }));

    expect(
      await screen.findByRole("heading", { name: "Dodaj ofertę buta" })
    ).toBeTruthy();
  });

  it("keeps the cart waiting while the signed-in user's profile loads", async () => {
    let resolveProfile: (profile: {
      exists: () => boolean;
      data: () => { firstName: string; lastName: string; rank: string };
    }) => void = () => {};
    mocks.getDoc.mockReturnValue(
      new Promise((resolve) => {
        resolveProfile = resolve;
      })
    );
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    fireEvent.click(screen.getByRole("link", { name: "Koszyk" }));

    await waitFor(() => {
      expect(screen.getByTestId("cart-state").textContent).toBe(
        "true:unknown"
      );
    });

    resolveProfile({
      exists: () => true,
      data: () => ({
        firstName: "Ada",
        lastName: "Lovelace",
        rank: "Klient",
      }),
    });

    await waitFor(() => {
      expect(screen.getByTestId("cart-state").textContent).toBe("false:Klient");
    });
  });
});
