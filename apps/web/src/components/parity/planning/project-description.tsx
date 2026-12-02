import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { MarkdownRenderer } from "@/components/public-project/markdown-renderer";
import { Button } from "@/components/ui/button";
import { updateProjectPlan } from "@/fetchers/parity/projects";
import type { ProjectPlan } from "@/fetchers/parity/projects";
import { refreshPlanning } from "./queries";

export function ProjectDescription({
  project,
  canEdit,
}: {
  project: ProjectPlan;
  canEdit: boolean;
}) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const mutation = useMutation({
    mutationFn: () => updateProjectPlan(project.id, { description: draft }),
    onSuccess: async () => {
      await refreshPlanning(client);
      setEditing(false);
    },
  });
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">
          {t("parity:planning.description")}
        </h2>
        {canEdit && !editing && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setDraft(project.description ?? "");
              mutation.reset();
              setEditing(true);
            }}
          >
            {t("parity:planning.editDescription")}
          </Button>
        )}
      </div>
      {editing ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <textarea
            aria-label={t("parity:planning.description")}
            className="min-h-40 w-full rounded-md border bg-background p-3 text-sm"
            value={draft}
            maxLength={50000}
            disabled={mutation.isPending}
            onChange={(event) => setDraft(event.target.value)}
          />
          {mutation.error && <p role="alert">{mutation.error.message}</p>}
          <div className="flex gap-2">
            <Button disabled={mutation.isPending} type="submit">
              {t("parity:planning.save")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => setEditing(false)}
            >
              {t("parity:planning.cancel")}
            </Button>
          </div>
        </form>
      ) : project.description ? (
        <MarkdownRenderer content={project.description} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("parity:planning.noDescription")}
        </p>
      )}
    </section>
  );
}
