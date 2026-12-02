import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import bulkOperation from "@/fetchers/task/bulk-operation";
import { TaskBulkEditor } from "./task-bulk-editor";

vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/fetchers/task/bulk-operation", () => ({
  default: vi.fn(async () => ({ success: true, updatedCount: 1 })),
}));
vi.mock("../views/queries", () => ({
  useViewOptions: () => ({ data: { users: [] } }),
}));
vi.mock("../planning/queries", () => ({ refreshPlanning: vi.fn() }));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({
    canUpdateTasks: () => true,
    canAssignTasks: () => true,
  }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it("submits the native date input's current value even before its change event, then supports clearing", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TaskBulkEditor
        workspaceId="w"
        ids={["a"]}
        projectIds={["p"]}
        clear={vi.fn()}
      />
    </QueryClientProvider>,
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "parity:views.field" }),
    { target: { value: "updateDueDate" } },
  );
  const input = screen.getByLabelText(
    "parity:views.filterValue",
  ) as HTMLInputElement;
  // Some native date controls expose the selected value before React receives change.
  input.value = "2026-12-16";
  fireEvent.click(screen.getByRole("button", { name: "parity:planning.save" }));
  await waitFor(() =>
    expect(bulkOperation).toHaveBeenCalledWith({
      taskIds: ["a"],
      operation: "updateDueDate",
      value: new Date("2026-12-16T12:00:00").toISOString(),
    }),
  );
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "parity:planning.save" }),
    ).toBeEnabled(),
  );
  input.value = "";
  fireEvent.click(screen.getByRole("button", { name: "parity:planning.save" }));
  await waitFor(() =>
    expect(bulkOperation).toHaveBeenLastCalledWith({
      taskIds: ["a"],
      operation: "updateDueDate",
      value: null,
    }),
  );
});
