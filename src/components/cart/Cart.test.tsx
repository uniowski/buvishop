// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  deleteDoc: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  deleteDoc: mocks.deleteDoc,
  doc: mocks.doc,
  getDocs: mocks.getDocs,
}));

vi.mock("../../firebaseConfig", () => ({ firestore: {} }));

import Cart from "./Cart";

const shoeDoc = {
  id: "shoe-1",
  data: () => ({
    brand: "Acme",
    model: "Runner",
    price: "20.50",
    imageLink: "not-tested",
  }),
};

const cartDoc = {
  id: "cart-1",
  data: () => ({ shoeID: "shoe-1", shoeSize: 39 }),
};

function renderCart() {
  return render(
    <MemoryRouter initialEntries={["/koszyk"]}>
      <Routes>
        <Route
          path="/koszyk"
          element={
            <Cart uid="client-1" currentUserRank="Klient" userLoading={false} />
          }
        />
        <Route path="/zaloguj" element={<div>Strona logowania</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("Cart", () => {
  beforeEach(() => {
    mocks.collection.mockImplementation((...args: unknown[]) => args);
    mocks.deleteDoc.mockResolvedValue(undefined);
    mocks.doc.mockReturnValue({});
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows product details and calculates totals for the selected delivery", async () => {
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [shoeDoc] })
      .mockResolvedValueOnce({ docs: [cartDoc] });
    renderCart();

    expect(await screen.findByText("Runner")).toBeTruthy();
    expect(screen.getByText("Acme")).toBeTruthy();
    expect(screen.getByText("Wybrany rozmiar: 39")).toBeTruthy();
    expect(screen.getByText("Wartość produktów: 20.50")).toBeTruthy();
    expect(screen.getByText("Razem z dostawą: 30.40 PLN")).toBeTruthy();
    expect(screen.getByText("VAT-23%: 6.99 PLN")).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "4.9" },
    });
    expect(screen.getByText("Razem z dostawą: 25.40 PLN")).toBeTruthy();
    expect(screen.getByText("VAT-23%: 5.84 PLN")).toBeTruthy();
  });

  it("shows the empty state when the customer has no cart items", async () => {
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [shoeDoc] })
      .mockResolvedValueOnce({ docs: [] });
    renderCart();

    expect(await screen.findByText("Twój koszyk jest pusty")).toBeTruthy();
    expect(screen.queryByText("Podsumowanie:")).toBeNull();
  });

  it("redirects users who are not clients to the login page", async () => {
    render(
      <MemoryRouter initialEntries={["/koszyk"]}>
        <Routes>
          <Route
            path="/koszyk"
            element={
              <Cart uid={null} currentUserRank={null} userLoading={false} />
            }
          />
          <Route path="/zaloguj" element={<div>Strona logowania</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText("Strona logowania")).toBeTruthy();
    expect(mocks.getDocs).not.toHaveBeenCalled();
  });

  it("waits for the user profile before redirecting", async () => {
    render(
      <MemoryRouter initialEntries={["/koszyk"]}>
        <Routes>
          <Route
            path="/koszyk"
            element={
              <Cart
                uid="client-1"
                currentUserRank={null}
                userLoading={true}
              />
            }
          />
          <Route path="/zaloguj" element={<div>Strona logowania</div>} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.queryByText("Strona logowania")).toBeNull();
    });
    expect(mocks.getDocs).not.toHaveBeenCalled();
  });

  it("deletes a cart item and refreshes the cart", async () => {
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [shoeDoc] })
      .mockResolvedValueOnce({ docs: [cartDoc] })
      .mockResolvedValueOnce({ docs: [shoeDoc] })
      .mockResolvedValueOnce({ docs: [] });
    renderCart();

    fireEvent.click(await screen.findByRole("img", { name: "Usuń produkt" }));

    await waitFor(() => {
      expect(mocks.deleteDoc).toHaveBeenCalledWith({});
      expect(screen.getByText("Twój koszyk jest pusty")).toBeTruthy();
    });
  });

  it("shows placeholder alerts for payment actions", async () => {
    const alert = vi.fn();
    vi.stubGlobal("alert", alert);
    mocks.getDocs
      .mockResolvedValueOnce({ docs: [shoeDoc] })
      .mockResolvedValueOnce({ docs: [cartDoc] });
    renderCart();

    fireEvent.click(
      await screen.findByRole("button", { name: "Przejdź do płatności" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Rozłóż na raty" }));

    expect(alert).toHaveBeenCalledTimes(2);
    expect(alert).toHaveBeenCalledWith(
      "Ten guzik będzie przekierowywał do strony z płatnościami"
    );
  });
});
