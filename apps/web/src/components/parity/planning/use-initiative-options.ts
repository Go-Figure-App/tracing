import { useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { getInitiatives } from "@/fetchers/parity/initiatives";
import { usePlanningEnabled } from "./queries";
import { uniquePageItems } from "./unique-page-items";
export function useInitiativeOptions(workspaceId: string) {
  const enabled = usePlanningEnabled("initiatives");
  const query = useInfiniteQuery({
    queryKey: ["parity", "initiative-options", workspaceId],
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => getInitiatives(workspaceId, pageParam, true),
    getNextPageParam: (page) => (page.hasMore ? page.page + 1 : undefined),
  });
  const { hasNextPage, isFetching, isError, fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  return {
    ...query,
    items: query.isError ? [] : uniquePageItems(query.data?.pages),
    enabled,
  };
}
