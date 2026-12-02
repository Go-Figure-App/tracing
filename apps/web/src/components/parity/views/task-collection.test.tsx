import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import type { WorkspaceTask } from "@/fetchers/parity/views";
import { TaskCollection } from "./task-collection";
import { defaultDisplay } from "./display";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => (
    <a href="#task">{children}</a>
  ),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({
    canUpdateTasks: () => true,
    canAssignTasks: () => true,
    canReadWorkspace: () => true,
  }),
}));
vi.mock("../collections/task-bulk-editor", () => ({
  TaskBulkEditor: ({ ids }: { ids: string[] }) => (
    <output aria-label="Selected">{ids.join(",")}</output>
  ),
}));
vi.mock("./favorite-button", () => ({
  FavoriteButton: () => <button>Favorite</button>,
}));
afterEach(cleanup);
it("renders resizable issue columns, favorites and selects all visible issue rows", () => {
  const tasks = ["a", "b"].map((id) => ({
    id,
    title: `Issue ${id}`,
    projectId: "p",
    projectName: "Project",
    status: "in-progress",
    statusName: "In progress",
    category: "started",
    labels: [],
  })) as unknown as WorkspaceTask[];
  render(
    <TaskCollection
      workspaceId="w"
      tasks={tasks}
      display={{
        ...defaultDisplay,
        groupBy: "project",
        properties: ["status"],
      }}
      timeZone="UTC"
    />,
  );
  expect(screen.getByRole("table")).toBeInTheDocument();
  expect(screen.getAllByRole("separator")).toHaveLength(2);
  expect(screen.getAllByRole("button", { name: "Favorite" })).toHaveLength(2);
  const boxes = screen.getAllByRole("checkbox");
  fireEvent.click(boxes[0]);
  expect(screen.getByLabelText("Selected")).toHaveTextContent("a,b");
  fireEvent.click(boxes[1]);
  expect(screen.getByLabelText("Selected")).toHaveTextContent("b");
});

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<object>()),
  useIsMutating: () => 0,
}));
