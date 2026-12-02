import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  linkInitiativeProject,
  unlinkInitiativeProject,
} from "@/fetchers/parity/initiatives";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import type { ProjectSummary } from "./project-collection";
import { refreshPlanning } from "./queries";
import { useInitiativeOptions } from "./use-initiative-options";
import { InitiativePill } from "./initiative-pill";
export function ProjectInitiatives({
  workspaceId,
  projectId,
  initiatives,
}: {
  workspaceId: string;
  projectId: string;
  initiatives: NonNullable<ProjectSummary["initiatives"]>;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const { canUpdateProjects } = useWorkspacePermission();
  const options = useInitiativeOptions(workspaceId);
  const mutation = useMutation({
    mutationKey: ["parity"],
    mutationFn: ({ id, linked }: { id: string; linked: boolean }) =>
      linked
        ? unlinkInitiativeProject(id, projectId)
        : linkInitiativeProject(id, projectId),
    onSettled: () => refreshPlanning(client),
  });
  if (!options.enabled) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-medium text-muted-foreground">
        {t("parity:planning.initiatives")}
      </h2>
      <div className="flex flex-wrap gap-2">
        {initiatives.map((initiative) => (
          <InitiativePill
            key={initiative.id}
            workspaceId={workspaceId}
            initiative={initiative}
          />
        ))}
        {canUpdateProjects() && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                {t("parity:planning.manageInitiatives")}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="max-h-72 overflow-auto p-2">
              {options.isPending && (
                <p role="status">{t("parity:planning.loading")}</p>
              )}
              {options.error && (
                <p role="alert">
                  {options.error.message}
                  <Button onClick={() => options.refetch()}>
                    {t("parity:planning.retry")}
                  </Button>
                </p>
              )}
              {options.items
                .filter(
                  (item) =>
                    !item.archivedAt ||
                    initiatives.some((linked) => linked.id === item.id),
                )
                .map((item) => {
                  const linked = initiatives.some(
                    (value) => value.id === item.id,
                  );
                  return (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 p-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={linked}
                        disabled={
                          mutation.isPending || Boolean(item.archivedAt)
                        }
                        onChange={() =>
                          mutation.mutate({ id: item.id, linked })
                        }
                      />
                      {item.name}
                    </label>
                  );
                })}
            </PopoverContent>
          </Popover>
        )}
        {mutation.error && <p role="alert">{mutation.error.message}</p>}
      </div>
    </section>
  );
}
