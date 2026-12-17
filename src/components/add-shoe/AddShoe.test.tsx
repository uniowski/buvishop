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
  getDownloadURL: vi.fn(),
  getStorage: vi.fn(),
  ref: vi.fn(),
  uploadBytes: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  addDoc: mocks.addDoc,
  collection: mocks.collection,
}));

vi.mock("firebase/storage", () => ({
  getDownloadURL: mocks.getDownloadURL,
  getStorage: mocks.getStorage,
  ref: mocks.ref,
  uploadBytes: mocks.uploadBytes,
}));

vi.mock("../../firebaseConfig", () => ({ firestore: {} }));

import AddShoe from "./AddShoe";

describe("AddShoe form", () => {
  beforeEach(() => {
    mocks.addDoc.mockResolvedValue({ id: "shoe-1" });
    mocks.collection.mockReturnValue("shoes-collection");
    mocks.getDownloadURL.mockResolvedValue("mock-image-url");
    mocks.getStorage.mockReturnValue("mock-storage");
    mocks.ref.mockReturnValue("mock-storage-ref");
    mocks.uploadBytes.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("marks the product details as required and offers the supported sizes", () => {
    render(<AddShoe />);

    expect(screen.getByLabelText("Producent").hasAttribute("required")).toBe(
      true
    );
    expect(screen.getByLabelText("Model").hasAttribute("required")).toBe(true);
    expect(screen.getByLabelText("Materiał").hasAttribute("required")).toBe(
      true
    );
    expect(screen.getByLabelText("Cena").hasAttribute("required")).toBe(true);
    expect(screen.getByLabelText("36")).toBeTruthy();
    expect(screen.getByLabelText("45")).toBeTruthy();
    expect(document.querySelectorAll('input[name="rozmiar"]')).toHaveLength(10);
  });

  it("creates an offer with the entered details and selected sizes", async () => {
    render(<AddShoe />);

    fireEvent.change(screen.getByLabelText("Producent"), {
      target: { value: "Acme" },
    });
    fireEvent.change(screen.getByLabelText("Model"), {
      target: { value: "Runner" },
    });
    fireEvent.change(screen.getByLabelText("Materiał"), {
      target: { value: "Canvas" },
    });
    fireEvent.change(screen.getByLabelText("Cena"), {
      target: { value: "49.90" },
    });
    fireEvent.click(screen.getByLabelText("39"));
    fireEvent.click(screen.getByLabelText("41"));
    fireEvent.change(screen.getByLabelText("Dodaj zdjęcie oferty"), {
      target: {
        files: [new File(["test"], "runner.jpg", { type: "image/jpeg" })],
      },
    });
    fireEvent.submit(document.getElementById("shoeAddForm")!);

    await waitFor(() => {
      expect(mocks.addDoc).toHaveBeenCalledWith("shoes-collection", {
        brand: "Acme",
        model: "Runner",
        size: [39, 41],
        fabric: "Canvas",
        price: "49.90",
        imageLink: "mock-image-url",
      });
    });
  });
});
