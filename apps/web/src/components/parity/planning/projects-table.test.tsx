import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { ProjectsTable } from "./projects-table";
import type { ProjectSummary } from "./project-collection";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => (
    <a href="#project">{children}</a>
  ),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({ canUpdateProjects: () => true }),
}));
vi.mock("./queries", () => ({ usePlanningEnabled: () => true }));
vi.mock("../collections/project-bulk-editor", () => ({
  ProjectBulkEditor: ({ ids }: { ids: string[] }) => (
    <output aria-label="Selected">{ids.join(",")}</output>
  ),
}));
vi.mock("../teams/project-team-picker", () => ({
  ProjectTeamPicker: () => <span>Marketing</span>,
}));
afterEach(cleanup);
it("shows team and colored initiative links in their own columns and allows selecting projects", () => {
  const project = {
    id: "a",
    name: "Launch",
    workspaceId: "w",
    status: "planned",
    icon: null,
    teamId: "m",
    initiatives: [
      { id: "i", name: "Growth", color: "#2563eb", archivedAt: null },
    ],
    progress: { percent: 0 },
  } as ProjectSummary;
  render(
    <ProjectsTable projects={[project]} columns={["team", "initiatives"]} />,
  );
  const cells = screen.getAllByRole("cell");
  expect(cells[2]).toHaveTextContent("Marketing");
  expect(cells[3]).toHaveTextContent("Growth");
  expect(screen.getAllByRole("separator")).toHaveLength(3);
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  expect(screen.getByLabelText("Selected")).toHaveTextContent("a");
});

vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<object>()),
  useIsMutating: () => 0,
}));
