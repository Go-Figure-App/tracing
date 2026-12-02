import { MultiFilter } from "./multi-filter";
import { useInitiativeOptions } from "./use-initiative-options";
import { TeamFilter } from "../teams/team-filter";
import { uniquePageItems } from "./unique-page-items";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Import, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { TrialExpiredCallout } from "@/components/billing/trial-expired-callout";
import WorkspaceLayout from "@/components/common/workspace-layout";
import PageTitle from "@/components/page-title";
import CreateProjectModal from "@/components/shared/modals/create-project-modal";
import { Button } from "@/components/ui/button";
import { getProjectPlans } from "@/fetchers/parity/projects";
import { useCanImport } from "@/hooks/use-can-import";
import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { projectStatuses, usePlanningLabels } from "./labels";

import { ProjectsBoard } from "./projects-board";
import { ProjectsTable } from "./projects-table";
import { ProjectDisplayOptions } from "./project-display-options";
import {
  defaultProjectColumns,
  selectProjects,
  type ProjectColumn,
  type ProjectGrouping,
  type ProjectOrder,
} from "./project-collection";

export function PlanningProjectsPage({ workspaceId }: { workspaceId: string }) {
  const { t, i18n } = useTranslation();
  const labels = usePlanningLabels();
  const { canCreateProjects } = useWorkspacePermission();
  const { canImport } = useCanImport();
  const [creating, setCreating] = useState(false);
  const [groupBy, setGroupBy] = useState<ProjectGrouping>("none");
  const [orderBy, setOrderBy] = useState<ProjectOrder>("name");
  const [columns, setColumns] = useState<ProjectColumn[]>(
    defaultProjectColumns,
  );
  const [layout, setLayout] = useState<"list" | "board">("list");
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("");
  const [status, setStatus] = useState<string[]>([]);
  const [initiativeIds, setInitiativeIds] = useState<string[]>([]);
  const initiativeOptions = useInitiativeOptions(workspaceId);
  const query = useInfiniteQuery({
    queryKey: ["parity", "project-plans", workspaceId, team],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      getProjectPlans(workspaceId, pageParam, team || undefined),
    getNextPageParam: (page) => (page.hasMore ? page.page + 1 : undefined),
  });
  // Collection controls must include every authorized page, not only the first.
  const { hasNextPage, isFetching, isError, fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  const projects = query.isError ? [] : uniquePageItems(query.data?.pages);
  const visibleProjects = selectProjects(
    projects.filter(
      (project) =>
        !initiativeIds.length ||
        project.initiatives?.some((initiative) =>
          initiativeIds.includes(initiative.id),
        ),
    ),
    search,
    status,
    orderBy,
    i18n.language,
  );
  return (
    <WorkspaceLayout
      title={t("parity:planning.projects")}
      headerActions={
        <>
          {canImport && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={t("settings:workspaceImport.entry.projectsEmpty")}
              title={t("settings:workspaceImport.entry.projectsEmpty")}
              render={<Link to="/dashboard/settings/workspace/import" />}
            >
              <Import aria-hidden="true" className="size-4 sm:hidden" />
              <span className="hidden sm:inline">
                {t("settings:workspaceImport.entry.projectsEmpty")}
              </span>
            </Button>
          )}
          {canCreateProjects() && (
            <Button variant="ghost" size="sm" onClick={() => setCreating(true)}>
              <Plus className="size-4" />
              {t("parity:planning.newProject")}
            </Button>
          )}
        </>
      }
    >
      <PageTitle title={t("parity:planning.projects")} />
      <TrialExpiredCallout workspaceId={workspaceId} className="m-4" />
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border/60 px-4 py-2">
          <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium">
            {t("parity:cycles.allProjects")}
          </span>
          <label className="ml-auto flex min-w-32 max-w-64 flex-1 items-center gap-2 rounded-md px-2 focus-within:ring-2 focus-within:ring-ring">
            <Search
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
            <input
              aria-label={t("parity:planning.searchProjects")}
              placeholder={t("parity:planning.searchProjects")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-8 min-w-0 w-full bg-transparent text-xs outline-none"
            />
          </label>
          <TeamFilter
            workspaceId={workspaceId}
            value={team}
            onChange={setTeam}
          />
          <MultiFilter
            label={t("parity:planning.status")}
            choices={projectStatuses.map((id) => ({
              id,
              name: labels.status[id],
            }))}
            value={status}
            onChange={setStatus}
          />
          {initiativeOptions.enabled && (
            <MultiFilter
              label={t("parity:planning.initiatives")}
              choices={initiativeOptions.items}
              value={initiativeIds}
              onChange={setInitiativeIds}
            />
          )}
          {initiativeOptions.error && (
            <p role="alert">
              {initiativeOptions.error.message}
              <Button onClick={() => initiativeOptions.refetch()}>
                {t("parity:planning.retry")}
              </Button>
            </p>
          )}
          <ProjectDisplayOptions
            layout={layout}
            setLayout={setLayout}
            groupBy={groupBy}
            setGroupBy={setGroupBy}
            orderBy={orderBy}
            setOrderBy={setOrderBy}
            columns={columns}
            setColumns={setColumns}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-auto py-1">
          {query.isPending && (
            <p role="status">{t("parity:planning.loading")}</p>
          )}
          {query.error && (
            <div role="alert">
              {query.error.message}
              <Button variant="ghost" onClick={() => query.refetch()}>
                {t("parity:planning.retry")}
              </Button>
            </div>
          )}
          {!query.isPending &&
            !query.hasNextPage &&
            !query.error &&
            visibleProjects.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {t("parity:planning.noProjects")}
              </p>
            )}
          {layout === "board" ? (
            <ProjectsBoard
              projects={visibleProjects}
              columns={columns}
              status={status}
            />
          ) : (
            <ProjectsTable
              orderBy={orderBy}
              onOrderChange={setOrderBy}
              projects={visibleProjects}
              groupBy={groupBy}
              columns={columns}
            />
          )}
          {!query.isError && query.hasNextPage && (
            <Button
              variant="outline"
              disabled={query.isFetchingNextPage}
              onClick={() => query.fetchNextPage()}
            >
              {t("parity:planning.loadMore")}
            </Button>
          )}
        </div>
      </div>
      <CreateProjectModal
        open={creating}
        onClose={() => {
          setCreating(false);
          void query.refetch();
        }}
      />
    </WorkspaceLayout>
  );
}
