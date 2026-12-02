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
import { ProjectDescription } from "./project-description";
vi.mock("@/fetchers/parity/projects", () => ({ updateProjectPlan: vi.fn() }));
vi.mock("./queries", () => ({ refreshPlanning: vi.fn() }));
vi.mock("@/components/public-project/markdown-renderer", () => ({
  MarkdownRenderer: ({ content }: { content: string }) => <p>{content}</p>,
}));
vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const project = { id: "p", description: "Saved description" } as ProjectPlan;
function mount(canEdit = true) {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <ProjectDescription project={project} canEdit={canEdit} />
    </QueryClientProvider>,
  );
}
it("keeps a failed draft available, retries a description-only update and allows clearing", async () => {
  vi.mocked(updateProjectPlan)
    .mockRejectedValueOnce(new Error("Try again"))
    .mockResolvedValueOnce(project);
  mount();
  fireEvent.click(screen.getByText("parity:planning.editDescription"));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
  fireEvent.click(screen.getByText("parity:planning.save"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
  expect(screen.getByRole("textbox")).toHaveValue("");
  fireEvent.click(screen.getByText("parity:planning.save"));
  await waitFor(() =>
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument(),
  );
  expect(updateProjectPlan).toHaveBeenLastCalledWith("p", { description: "" });
});
it("cancels without writing and hides editing for readers", () => {
  mount();
  fireEvent.click(screen.getByText("parity:planning.editDescription"));
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "Unwanted" },
  });
  fireEvent.click(screen.getByText("parity:planning.cancel"));
  expect(updateProjectPlan).not.toHaveBeenCalled();
  cleanup();
  mount(false);
  expect(
    screen.queryByText("parity:planning.editDescription"),
  ).not.toBeInTheDocument();
});
