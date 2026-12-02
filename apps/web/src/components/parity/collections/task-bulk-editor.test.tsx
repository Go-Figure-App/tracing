import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import getProjectMembers from "@/fetchers/workspace-user/get-project-members";
import bulkOperation from "@/fetchers/task/bulk-operation";
const permissions = vi.hoisted(() => ({
  update: true,
  assign: true,
  readWorkspace: true,
}));
import { TaskBulkEditor } from "./task-bulk-editor";

vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/fetchers/task/bulk-operation", () => ({
  default: vi.fn(async () => ({ success: true, updatedCount: 1 })),
}));
vi.mock("@/fetchers/workspace-user/get-project-members", () => ({
  default: vi.fn(async () => [{ id: "user", name: "Project member" }]),
}));
vi.mock("../planning/queries", () => ({ refreshPlanning: vi.fn() }));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({
    canUpdateTasks: () => permissions.update,
    canAssignTasks: () => permissions.assign,
    canReadWorkspace: () => permissions.readWorkspace,
  }),
}));
afterEach(() => {
  cleanup();
  permissions.update = true;
  permissions.assign = true;
  permissions.readWorkspace = true;
  vi.clearAllMocks();
});

it("submits the native date input's current value even before its change event, then supports clearing", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TaskBulkEditor
        timeZone="Asia/Tokyo"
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
      value: "2026-12-16T12:00:00.000+09:00",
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

it("loads assignees independently of Views and intersects access across selected projects", async () => {
  vi.mocked(getProjectMembers).mockImplementation(async ({ projectId }) =>
    projectId === "p"
      ? ([
          { id: "user", name: "Shared member" },
          { id: "other", name: "Only one project" },
        ] as never)
      : ([{ id: "user", name: "Shared member" }] as never),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TaskBulkEditor
        workspaceId="w"
        ids={["a"]}
        projectIds={["p", "q"]}
        timeZone="UTC"
        clear={vi.fn()}
      />
    </QueryClientProvider>,
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "parity:views.field" }),
    { target: { value: "updateAssignee" } },
  );
  await screen.findByRole("option", { name: "Shared member" });
  expect(
    screen.queryByRole("option", { name: "Only one project" }),
  ).not.toBeInTheDocument();
  fireEvent.change(
    screen.getByRole("combobox", { name: "parity:views.filterValue" }),
    { target: { value: "user" } },
  );
  fireEvent.click(screen.getByRole("button", { name: "parity:planning.save" }));
  await waitFor(() =>
    expect(bulkOperation).toHaveBeenCalledWith({
      taskIds: ["a"],
      operation: "updateAssignee",
      value: "user",
    }),
  );
});

it("hides assignee controls and skips member requests without workspace read permission", () => {
  permissions.readWorkspace = false;
  const client = new QueryClient();
  const tree = () => (
    <QueryClientProvider client={client}>
      <TaskBulkEditor
        workspaceId="w"
        ids={["a"]}
        projectIds={["p"]}
        timeZone="UTC"
        clear={vi.fn()}
      />
    </QueryClientProvider>
  );
  const { rerender } = render(tree());
  expect(
    screen.queryByRole("option", {
      name: "parity:views.propertyNames.assignee",
    }),
  ).not.toBeInTheDocument();
  expect(getProjectMembers).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "parity:planning.save" }),
  ).toBeEnabled();
  permissions.update = false;
  rerender(tree());
  expect(
    screen.queryByRole("group", { name: "parity:collections.bulkEdit" }),
  ).not.toBeInTheDocument();
  expect(getProjectMembers).not.toHaveBeenCalled();
});
