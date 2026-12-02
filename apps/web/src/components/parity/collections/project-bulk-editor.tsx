import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { updateProjectPlan, type PlanInput } from "@/fetchers/parity/projects";
import {
  linkInitiativeProject,
  unlinkInitiativeProject,
} from "@/fetchers/parity/initiatives";
import {
  priorities,
  projectStatuses,
  usePlanningLabels,
} from "../planning/labels";
import { refreshPlanning, usePlanningEnabled } from "../planning/queries";
import { useTeams } from "../teams/queries";
import { useInitiativeOptions } from "../planning/use-initiative-options";
export function ProjectBulkEditor({
  workspaceId,
  ids,
  onRemaining,
}: {
  workspaceId: string;
  ids: string[];
  onRemaining: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const labels = usePlanningLabels();
  const client = useQueryClient();
  const teamsEnabled = usePlanningEnabled("teams");
  const teams = useTeams(workspaceId);
  const initiatives = useInitiativeOptions(workspaceId);
  const [field, setField] = useState("status");
  const [value, setValue] = useState<string>("backlog");
  const choices =
    field === "status"
      ? projectStatuses.map((id) => ({ id, name: labels.status[id] }))
      : field === "priority"
        ? priorities.map((id) => ({ id, name: labels.priority[id] }))
        : field === "team"
          ? [
              { id: "", name: t("parity:teams.noTeam") },
              ...(teams.data ?? []).filter((team) => !team.archivedAt),
            ]
          : initiatives.items.filter((item) => !item.archivedAt);
  const mutation = useMutation({
    mutationKey: ["parity", "project-bulk"],
    mutationFn: async () => {
      const results = await Promise.allSettled(
        ids.map((id) =>
          field === "addInitiative"
            ? linkInitiativeProject(value, id)
            : field === "removeInitiative"
              ? unlinkInitiativeProject(value, id)
              : updateProjectPlan(id, {
                  [field === "team" ? "teamId" : field]: value || null,
                } as PlanInput),
        ),
      );
      const failed = ids.filter(
        (_, index) => results[index].status === "rejected",
      );
      onRemaining(failed);
      if (failed.length)
        throw new Error(
          t("parity:collections.partialFailure", { count: failed.length }),
        );
    },
    onSettled: () => refreshPlanning(client),
  });
  return (
    <div
      className="flex flex-wrap items-center gap-2 border-b p-3"
      role="group"
      aria-label={t("parity:collections.bulkEdit")}
    >
      <span className="text-xs">
        {t("parity:collections.selected", { count: ids.length })}
      </span>
      <select
        aria-label={t("parity:views.field")}
        value={field}
        disabled={mutation.isPending}
        onChange={(event) => {
          setField(event.target.value);
          setValue(
            event.target.value === "status"
              ? "backlog"
              : event.target.value === "priority"
                ? "no-priority"
                : event.target.value === "team"
                  ? ""
                  : (initiatives.items.find((item) => !item.archivedAt)?.id ??
                    ""),
          );
          mutation.reset();
        }}
        className="h-8 rounded border bg-background text-xs"
      >
        <option value="status">{t("parity:planning.status")}</option>
        <option value="priority">{t("parity:planning.priority")}</option>
        {teamsEnabled && <option value="team">{t("parity:teams.team")}</option>}
        {initiatives.enabled && (
          <>
            <option value="addInitiative">
              {t("parity:collections.addInitiative")}
            </option>
            <option value="removeInitiative">
              {t("parity:collections.removeInitiative")}
            </option>
          </>
        )}
      </select>
      <select
        aria-label={t("parity:views.filterValue")}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        disabled={mutation.isPending}
        className="h-8 max-w-60 rounded border bg-background text-xs"
      >
        {choices.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.name}
          </option>
        ))}
      </select>
      <Button
        size="sm"
        disabled={
          mutation.isPending || !choices.some((choice) => choice.id === value)
        }
        onClick={() => mutation.mutate()}
      >
        {t("parity:planning.save")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={mutation.isPending}
        onClick={() => onRemaining([])}
      >
        {t("parity:planning.cancel")}
      </Button>
      {(mutation.error ||
        (field === "team" && teams.error) ||
        (field.includes("Initiative") && initiatives.error)) && (
        <p role="alert">
          {mutation.error?.message ??
            teams.error?.message ??
            initiatives.error?.message}
        </p>
      )}
    </div>
  );
}
