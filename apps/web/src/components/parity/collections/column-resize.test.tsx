import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { ColumnResize } from "./column-resize";
afterEach(cleanup);
it("resizes with the keyboard and enforces minimum/maximum widths", () => {
  const change = vi.fn();
  const { rerender } = render(
    <ColumnResize label="Name" width={80} onChange={change} />,
  );
  fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowLeft" });
  expect(change).toHaveBeenLastCalledWith(72);
  rerender(<ColumnResize label="Name" width={795} onChange={change} />);
  fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
  expect(change).toHaveBeenLastCalledWith(800);
});
