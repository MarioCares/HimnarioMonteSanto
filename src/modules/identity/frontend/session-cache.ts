import type { QueryClient } from "@tanstack/react-query";

export function clearCacheOnSessionChange(
	queryClient: QueryClient,
	previousUserId: string | null | undefined,
	nextUserId: string | null,
) {
	if (previousUserId !== undefined && previousUserId !== nextUserId)
		queryClient.clear();
}
