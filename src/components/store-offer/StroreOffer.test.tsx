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
  addDoc: vi.fn(),
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  addDoc: mocks.addDoc,
  collection: mocks.collection,
  deleteDoc: mocks.deleteDoc,
  doc: mocks.doc,
  getDocs: mocks.getDocs,
}));

vi.mock("../../firebaseConfig", () => ({ firestore: {} }));

import StoreOffer from "./StroreOffer";

const shoe = {
  id: "shoe-1",
  data: () => ({
    brand: "Acme",
    model: "Runner",
    size: [38, 40],
    fabric: "Canvas",
    price: 49.9,
    imageLink: "not-tested",
  }),
};

function snapshot(docs = [shoe]) {
  return { docs };
}

describe("Store offer", () => {
  beforeEach(() => {
    mocks.collection.mockImplementation((...args: unknown[]) => args);
    mocks.getDocs.mockResolvedValue(snapshot());
    mocks.addDoc.mockResolvedValue({});
    mocks.deleteDoc.mockResolvedValue(undefined);
    mocks.doc.mockReturnValue({});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("renders offer details and adds the selected size to the signed-in client's cart", async () => {
    render(<StoreOffer uid="client-1" currentUserRank="Klient" />);

    expect(await screen.findByText("Runner")).toBeTruthy();
    expect(screen.getByText("Acme")).toBeTruthy();
    expect(screen.getByText("Materiał: Canvas")).toBeTruthy();
    expect(screen.getByText("49.9")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "38" }));

    await waitFor(() => {
      expect(mocks.addDoc).toHaveBeenCalledWith(
        [{}, "users", "client-1", "cart"],
        { shoeID: "shoe-1", shoeSize: 38 }
      );
    });
  });

  it("does not add a size to a cart when no user is signed in", async () => {
    render(<StoreOffer uid={null} currentUserRank={null} />);

    fireEvent.click(await screen.findByRole("button", { name: "38" }));
    expect(mocks.addDoc).not.toHaveBeenCalled();
  });

  it("deletes an offer only after administrator confirmation", async () => {
    const confirm = vi.fn().mockReturnValue(false);
    vi.stubGlobal("confirm", confirm);
    vi.stubGlobal("alert", vi.fn());
    render(<StoreOffer uid="admin-1" currentUserRank="Administrator" />);

    fireEvent.click(await screen.findByRole("button", { name: "USUŃ" }));
    expect(mocks.deleteDoc).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "USUŃ" }));

    await waitFor(() => {
      expect(mocks.deleteDoc).toHaveBeenCalledWith({});
      expect(mocks.getDocs).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByRole("button", { name: "38" })).toBeNull();
  });

  it("renders no offer items when the collection is empty", async () => {
    mocks.getDocs.mockResolvedValue(snapshot([]));
    render(<StoreOffer uid={null} currentUserRank={null} />);

    await waitFor(() => {
      expect(screen.queryByText("Runner")).toBeNull();
    });
    expect(mocks.getDocs).toHaveBeenCalledTimes(1);
  });
});
