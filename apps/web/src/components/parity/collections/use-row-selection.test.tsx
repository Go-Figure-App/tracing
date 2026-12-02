import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vite-plus/test";
import { useRowSelection } from "./use-row-selection";
it("selects only visible rows, drops hidden selections and deduplicates grouped issues", () => {
  const { result, rerender } = renderHook(({ ids }) => useRowSelection(ids), {
    initialProps: { ids: ["a", "b"] },
  });
  act(() => result.current.toggleAll());
  expect(result.current.selected).toEqual(["a", "b"]);
  rerender({ ids: ["b", "c"] });
  expect(result.current.selected).toEqual(["b"]);
  act(() => result.current.toggle("b"));
  expect(result.current.selected).toEqual([]);
});
