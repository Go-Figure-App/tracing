import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vite-plus/test";
import { createTeam } from "@/fetchers/parity/teams";
import { TeamEditor } from "./team-editor";
vi.mock("react-i18next", async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@/fetchers/parity/teams", () => ({
  createTeam: vi.fn(async () => ({})),
  updateTeam: vi.fn(),
}));
vi.mock("@/fetchers/workspace-user/get-workspace-users", () => ({
  default: vi.fn(async () => ({ members: [] })),
}));
vi.mock("../planning/queries", () => ({ refreshPlanning: vi.fn() }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("explains the key format, accepts lowercase input and submits uppercase", async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeamEditor workspaceId="w" onClose={vi.fn()} />
    </QueryClientProvider>,
  );
  const key = screen.getByRole("textbox", { name: "parity:teams.key" });
  expect(key).toHaveAccessibleDescription("parity:teams.keyHint");
  fireEvent.change(screen.getByRole("textbox", { name: "parity:teams.name" }), {
    target: { value: "Product" },
  });
  fireEvent.change(key, { target: { value: "prod" } });
  expect(key).toHaveValue("PROD");
  fireEvent.click(screen.getByText("parity:planning.save"));
  await waitFor(() =>
    expect(createTeam).toHaveBeenCalledWith(
      "w",
      expect.objectContaining({ key: "PROD", name: "Product" }),
    ),
  );
});
