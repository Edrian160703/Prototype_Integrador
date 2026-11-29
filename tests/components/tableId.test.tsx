import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TableId from "../../src/components/admin/TableId";

afterEach(cleanup);

describe("TableId", () => {
  it("limits the visible ID to ten characters and keeps the full value accessible", () => {
    const id = "store_123456789";
    render(<TableId id={id} />);

    const displayedId = screen.getByLabelText(id);
    expect(displayedId.textContent).toBe("store_123…");
    expect(displayedId.getAttribute("title")).toBe(id);
  });

  it("does not shorten IDs that are already ten characters or fewer", () => {
    render(<TableId id="1234567890" />);

    expect(screen.getByText("1234567890")).toBeTruthy();
  });
});
