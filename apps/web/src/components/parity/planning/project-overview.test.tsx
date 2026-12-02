import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import type { ProjectPlan } from "@/fetchers/parity/projects";
import { ProjectOverview } from "./project-overview";
const state = vi.hoisted(() => ({
  data: {
    id: "p",
    workspaceId: "w",
    name: "Project",
    description: "Saved",
    icon: null,
    milestones: [],
    latestUpdate: null,
  } as unknown as ProjectPlan,
  error: null as (Error & { status?: number }) | null,
}));
vi.mock("@tanstack/react-query", async (original) => ({
  ...(await original<object>()),
  useQuery: () => ({
    data: state.data,
    isPending: false,
    isError: Boolean(state.error),
    error: state.error,
    refetch: vi.fn(),
  }),
}));
vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => (
    <a href="#updates">{children}</a>
  ),
}));
vi.mock("@/hooks/use-workspace-permission", () => ({
  useWorkspacePermission: () => ({ canUpdateProjects: () => true }),
}));
vi.mock("./queries", () => ({
  usePlanningEnabled: () => true,
  refreshPlanning: vi.fn(),
}));
vi.mock("@/components/common/project-layout", () => ({
  default: ({ children }: { children: React.ReactNode }) => (
    <main>{children}</main>
  ),
}));
vi.mock("@/components/page-title", () => ({ default: () => null }));
vi.mock("./project-property", () => ({ ProjectProperty: () => null }));
vi.mock("./project-initiatives", () => ({ ProjectInitiatives: () => null }));
vi.mock("./milestones", () => ({ Milestones: () => null }));
vi.mock("./health-badge", () => ({ HealthBadge: () => null }));
vi.mock("@/components/public-project/markdown-renderer", () => ({
  MarkdownRenderer: () => null,
}));
afterEach(() => {
  cleanup();
  state.error = null;
});
it("retains description drafts on background errors but clears protected content on access errors", () => {
  const client = new QueryClient();
  const tree = () => (
    <QueryClientProvider client={client}>
      <ProjectOverview workspaceId="w" projectId="p" />
    </QueryClientProvider>
  );
  const { rerender } = render(tree());
  fireEvent.click(screen.getByText("parity:planning.editDescription"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Unsaved draft" },
  });
  state.error = new Error("Temporary outage");
  rerender(tree());
  expect(screen.getByRole("textbox")).toHaveValue("Unsaved draft");
  expect(screen.getByRole("alert")).toHaveTextContent("Temporary outage");
  state.error = null;
  rerender(tree());
  expect(screen.getByRole("textbox")).toHaveValue("Unsaved draft");
  state.error = Object.assign(new Error("Forbidden"), { status: 403 });
  rerender(tree());
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
});
