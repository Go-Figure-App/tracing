import { useRef, useState } from "react";
import { useMutation, useQueryClient, useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import getColumns from "@/fetchers/column/get-columns";
import bulkOperation from "@/fetchers/task/bulk-operation";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { getPriorityLabel } from "@/lib/i18n/domain";
import { refreshPlanning } from "../planning/queries";
import getProjectMembers from "@/fetchers/workspace-user/get-project-members";
import { workspaceDueDate } from "./workspace-due-date";
export function TaskBulkEditor({
  workspaceId,
  ids,
  clear,
  projectIds,
  timeZone,
}: {
  workspaceId: string;
  ids: string[];
  clear: () => void;
  projectIds: string[];
  timeZone: string;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const { canUpdateTasks, canAssignTasks, canReadWorkspace } =
    useWorkspacePermission();
  const canAssign = canAssignTasks() && canReadWorkspace();
  const [field, setField] = useState<
    "updatePriority" | "updateStatus" | "updateAssignee" | "updateDueDate"
  >(canUpdateTasks() ? "updatePriority" : "updateAssignee");
  const members = useQueries({
    queries: [...new Set(projectIds)].map((projectId) => ({
      queryKey: ["workspace-users", workspaceId, "project", projectId],
      queryFn: () => getProjectMembers({ workspaceId, projectId }),
      enabled: field === "updateAssignee" && canAssign,
    })),
  });
  const dateInput = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(canUpdateTasks() ? "no-priority" : "");
  const columns = useQueries({
    queries: [...new Set(projectIds)].map((id) => ({
      queryKey: ["columns", id],
      queryFn: () => getColumns(id),
      enabled: field === "updateStatus",
    })),
  });
  const states =
    columns.length && columns.every((query) => query.isSuccess)
      ? (columns[0].data ?? [])
          .filter((column) =>
            columns.every((query) =>
              query.data?.some((other) => other.slug === column.slug),
            ),
          )
          .map((column) => ({ id: column.slug, name: column.name }))
      : [];

  const choices =
    field === "updatePriority"
      ? ["no-priority", "low", "medium", "high", "urgent"].map((id) => ({
          id,
          name: getPriorityLabel(id),
        }))
      : field === "updateStatus"
        ? states
        : [
            { id: "", name: t("parity:views.unassigned") },
            ...(members.length && members.every((query) => query.isSuccess)
              ? (members[0].data ?? []).filter((member) =>
                  members.every((query) =>
                    query.data?.some((other) => other.id === member.id),
                  ),
                )
              : []),
          ];
  const mutation = useMutation({
    mutationKey: ["parity", "task-bulk"],
    mutationFn: async () => {
      const submittedValue =
        field === "updateDueDate" ? (dateInput.current?.value ?? value) : value;
      const result = await bulkOperation({
        taskIds: ids,
        operation: field,
        value:
          field === "updateDueDate"
            ? submittedValue
              ? workspaceDueDate(submittedValue, timeZone)
              : null
            : submittedValue || null,
      });
      if (result.updatedCount !== ids.length)
        throw new Error(
          t("parity:collections.taskPartialFailure", {
            count: ids.length - result.updatedCount,
          }),
        );
    },
    onSuccess: clear,
    onSettled: () => refreshPlanning(client),
  });
  const disabled =
    mutation.isPending ||
    (field === "updateAssignee" ? !canAssign : !canUpdateTasks());
  if (!canUpdateTasks() && !canAssign) return null;
  return (
    <div
      role="group"
      aria-label={t("parity:collections.bulkEdit")}
      className="flex flex-wrap items-center gap-2 rounded border p-3"
    >
      <span className="text-xs">
        {t("parity:collections.selected", { count: ids.length })}
      </span>
      <select
        aria-label={t("parity:views.field")}
        className="h-8 rounded border bg-background text-xs"
        value={field}
        disabled={mutation.isPending}
        onChange={(event) => {
          const next = event.target.value as typeof field;
          setField(next);
          setValue(
            next === "updatePriority"
              ? "no-priority"
              : next === "updateStatus"
                ? ""
                : "",
          );
          mutation.reset();
        }}
      >
        {canUpdateTasks() && (
          <>
            <option value="updatePriority">
              {t("parity:planning.priority")}
            </option>
            <option value="updateStatus">{t("parity:planning.status")}</option>
            <option value="updateDueDate">
              {t("parity:views.propertyNames.due")}
            </option>
          </>
        )}
        {canAssign && (
          <option value="updateAssignee">
            {t("parity:views.propertyNames.assignee")}
          </option>
        )}
      </select>
      {field === "updateDueDate" ? (
        <input
          ref={dateInput}
          type="date"
          aria-label={t("parity:views.filterValue")}
          value={value}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onInput={(event) => setValue(event.currentTarget.value)}
          className="h-8 rounded border bg-background text-xs"
        />
      ) : (
        <select
          aria-label={t("parity:views.filterValue")}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={disabled}
          className="h-8 max-w-60 rounded border bg-background text-xs"
        >
          {field === "updateStatus" && (
            <option value="" disabled>
              {t("parity:collections.chooseStatus")}
            </option>
          )}
          {choices.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.name}
            </option>
          ))}
        </select>
      )}
      <Button
        size="sm"
        disabled={
          disabled ||
          (field !== "updateDueDate" &&
            !choices.some((choice) => choice.id === value))
        }
        onClick={() => mutation.mutate()}
      >
        {t("parity:planning.save")}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={mutation.isPending}
        onClick={clear}
      >
        {t("parity:planning.cancel")}
      </Button>
      {(mutation.error ||
        members.some((query) => query.isError) ||
        columns.some((query) => query.isError)) && (
        <p role="alert">
          {mutation.error?.message ??
            members.find((query) => query.error)?.error?.message ??
            columns.find((query) => query.error)?.error?.message}
        </p>
      )}
    </div>
  );
}
