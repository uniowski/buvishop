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
  addNewShoeOffer: vi.fn(),
}));

vi.mock("../../services/shoeService", () => ({
  addNewShoeOffer: mocks.addNewShoeOffer,
}));

import AddShoe from "./AddShoe";

describe("AddShoe form", () => {
  beforeEach(() => {
    mocks.addNewShoeOffer.mockResolvedValue("shoe-1");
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
    expect(document.querySelectorAll('input[name="size"]')).toHaveLength(10);
  });

  it("creates an offer with the entered details and selected sizes", async () => {
    const user = userEvent.setup();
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
    await user.upload(
      screen.getByLabelText("Dodaj zdjęcie oferty"),
      new File(["test"], "runner.jpg", { type: "image/jpeg" })
    );
    fireEvent.submit(document.getElementById("shoeAddForm")!);

    await waitFor(() => {
      expect(mocks.addNewShoeOffer).toHaveBeenCalledWith({
        shoeImage: expect.any(File),
        brand: "Acme",
        model: "Runner",
        size: [39, 41],
        fabric: "Canvas",
        price: 49.9,
      });
    });
  });
});
