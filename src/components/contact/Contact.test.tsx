// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import Contact from "./Contact";

describe("Contact page", () => {
  afterEach(cleanup);

  it("renders contact links and the embedded map frame", () => {
    render(<Contact />);

    expect(screen.getByRole("heading", { name: "Kontakt" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "+48 793 070 996" }).getAttribute("href")
    ).toBe("tel:+48793070996");
    expect(
      screen
        .getByRole("link", { name: "dawid.uniowski@gmail.com" })
        .getAttribute("href")
    ).toBe("mailto:dawid.uniowski@gmail.com");
    expect(screen.getByTitle("google-map")).toBeTruthy();
  });
});
