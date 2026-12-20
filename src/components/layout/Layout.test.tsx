// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Layout from "./Layout";

function renderLayout(currentUserRank: string | null, status = "") {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route
          path="/"
          element={
            <Layout status={status} currentUserRank={currentUserRank} />
          }
        >
          <Route index element={<div>Strona testowa</div>} />
          <Route path="oferta" element={<div>Lista ofert</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("Layout navigation", () => {
  afterEach(cleanup);

  it("shows only public links when no user is signed in", () => {
    renderLayout(null);

    expect(screen.getByRole("link", { name: /Strona główna/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Oferta/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Koszyk/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Kontakt/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Dodaj ofertę/ })).toBeNull();
  });

  it("shows client links and hides the administrator link", async () => {
    renderLayout("Klient", "Klient: Ada Lovelace");

    expect(await screen.findByRole("link", { name: /Koszyk/ })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Kontakt/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Dodaj ofertę/ })).toBeNull();
    expect(screen.getByText("Klient: Ada Lovelace")).toBeTruthy();
  });

  it("shows the administrator link and closes the mobile menu after navigation", async () => {
    renderLayout("Administrator");

    const addOfferLink = await screen.findByRole("link", {
      name: /Dodaj ofertę/,
    });
    expect(screen.queryByRole("link", { name: /Koszyk/ })).toBeNull();

    const menu = document.querySelector(".nav-menu");
    const hamburger = document.querySelector(".hamburger");
    expect(menu).not.toBeNull();
    expect(hamburger).not.toBeNull();

    fireEvent.click(hamburger as Element);
    expect(menu?.className).toContain("active");
    fireEvent.click(addOfferLink);
    expect(menu?.className).not.toContain("active");
  });
});
