import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import {
  updateProjectPlan,
  type ProjectPlan,
} from "@/fetchers/parity/projects";
import { ProjectBulkEditor } from "./project-bulk-editor";
vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/fetchers/parity/projects", () => ({ updateProjectPlan: vi.fn() }));
vi.mock("../planning/queries", () => ({
  usePlanningEnabled: () => true,
  refreshPlanning: vi.fn(),
}));
vi.mock("../teams/queries", () => ({ useTeams: () => ({ data: [] }) }));
vi.mock("../planning/use-initiative-options", () => ({
  useInitiativeOptions: () => ({ enabled: true, items: [] }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("retains failed project IDs for retry after a partially successful bulk edit", async () => {
  vi.mocked(updateProjectPlan).mockImplementation(async (id) => {
    if (id === "b") throw new Error("Denied");
    return { id } as ProjectPlan;
  });
  const remaining = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProjectBulkEditor
        workspaceId="w"
        ids={["a", "b"]}
        onRemaining={remaining}
      />
    </QueryClientProvider>,
  );
  fireEvent.change(
    screen.getByRole("combobox", { name: "parity:views.filterValue" }),
    { target: { value: "started" } },
  );
  fireEvent.click(screen.getByText("parity:planning.save"));
  await waitFor(() => expect(remaining).toHaveBeenCalledWith(["b"]));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "parity:collections.partialFailure",
  );
  expect(updateProjectPlan).toHaveBeenCalledWith("a", { status: "started" });
});
