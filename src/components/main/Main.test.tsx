// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  getCountFromServer: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  getCountFromServer: mocks.getCountFromServer,
}));

vi.mock("../../firebaseConfig", () => ({ firestore: {} }));

import Main from "./Main";

describe("Main page", () => {
  beforeEach(() => {
    mocks.collection.mockReturnValue({});
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows counts returned for shoes and users", async () => {
    mocks.getCountFromServer
      .mockResolvedValueOnce({ data: () => ({ count: 7 }) })
      .mockResolvedValueOnce({ data: () => ({ count: 12 }) });

    render(<Main />);

    await waitFor(() => {
      expect(
        screen.getByText("Na stronie można wybierać spośród 7 ofert")
      ).toBeTruthy();
      expect(screen.getByText("Zaufało nam już 12 użytkowników")).toBeTruthy();
    });
    expect(mocks.collection).toHaveBeenNthCalledWith(1, {}, "shoes");
    expect(mocks.collection).toHaveBeenNthCalledWith(2, {}, "users");
  });

  it("keeps the page usable when loading counts fails", async () => {
    mocks.getCountFromServer.mockRejectedValue(new Error("offline"));

    render(<Main />);

    await waitFor(() => {
      expect(screen.getByText("Na stronie można wybierać spośród 0 ofert")).toBeTruthy();
    });
    expect(
      screen.getByText("Zaufało nam już 0 użytkowników")
    ).toBeTruthy();
  });
});
