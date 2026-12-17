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
    onSetUid,
    logout,
  }: {
    onSetUid: (uid: string | null) => void;
    logout: () => void;
  }) => (
    <>
      <button onClick={() => onSetUid("user-1")}>Sign in</button>
      <button onClick={logout}>Sign out</button>
    </>
  ),
}));

vi.mock("./components/layout/Layout", async () => {
  const { Outlet } = await import("react-router-dom");
  return {
    default: ({ status }: { status: string }) => (
      <>
        <div data-testid="user-status">{status}</div>
        <Outlet />
      </>
    ),
  };
});

vi.mock("./components/main/Main", () => ({
  default: () => <div data-testid="home-page" />,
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
});
