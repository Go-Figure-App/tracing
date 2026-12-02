import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { InitiativeDetail } from "./initiative-detail";
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<object>()),
  useQuery: () => ({
    data: {
      id: "i",
      workspaceId: "w",
      name: "Initiative",
      status: "planned",
      health: "on_track",
      description: "",
      archivedAt: null,
      projects: [],
      progress: { percent: 0, total: 0, completed: 0 },
    },
    isPending: false,
    isError: false,
    error: null,
  }),
}));
vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => (
    <a href="#initiatives">{children}</a>
  ),
  useNavigate: () => vi.fn(),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({
    canUpdateProjects: () => true,
    canManageSettings: () => false,
  }),
}));
vi.mock("./queries", () => ({
  usePlanningEnabled: () => true,
  refreshPlanning: vi.fn(),
}));
vi.mock("@/components/common/workspace-layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/components/page-title", () => ({ default: () => null }));
vi.mock("../views/favorite-button", () => ({ FavoriteButton: () => null }));
vi.mock("../views/issues-browser", () => ({
  IssuesBrowser: () => <p>Issues</p>,
}));
vi.mock("./projects-table", () => ({ ProjectsTable: () => null }));
vi.mock("../teams/team-filter", () => ({ TeamFilter: () => null }));
vi.mock("./progress-meter", () => ({ ProgressMeter: () => null }));
vi.mock("./update-feed", async () => {
  const { useState } = await import("react");
  return {
    UpdateFeed: function UpdateFeed() {
      const [draft, setDraft] = useState("");
      const [health, setHealth] = useState("on_track");
      return (
        <>
          <textarea
            aria-label="Update draft"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <select
            aria-label="Draft health"
            value={health}
            onChange={(event) => setHealth(event.target.value)}
          >
            <option value="on_track">On track</option>
            <option value="at_risk">At risk</option>
          </select>
        </>
      );
    },
  };
});
afterEach(cleanup);
it("preserves the unfinished update and health when switching to issues and back", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InitiativeDetail workspaceId="w" initiativeId="i" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Update draft"), {
    target: { value: "Unfinished update" },
  });
  fireEvent.change(screen.getByLabelText("Draft health"), {
    target: { value: "at_risk" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "parity:planning.issues" }),
  );
  expect(screen.getByLabelText("Update draft")).not.toBeVisible();
  fireEvent.click(
    screen.getByRole("button", { name: "parity:planning.overview" }),
  );
  expect(screen.getByLabelText("Update draft")).toBeVisible();
  expect(screen.getByLabelText("Update draft")).toHaveValue(
    "Unfinished update",
  );
  expect(screen.getByLabelText("Draft health")).toHaveValue("at_risk");
});
