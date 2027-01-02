import { useQuery } from "@tanstack/react-query";
import {
	type PublicOptionsQuery,
	publicHymnalApi,
} from "../api/public-hymnal.api";
import type { PublicSearch } from "../public/public-search";
export const publicHymnalKey = ["public-hymnal"] as const;
const policy = { staleTime: 60_000 };
export function usePublicHymns(search: PublicSearch) {
	return useQuery({
		...policy,
		queryKey: [...publicHymnalKey, "list", search],
		queryFn: ({ signal }) => publicHymnalApi.list(search, signal),
	});
}
export function usePublicHymn(id: string) {
	return useQuery({
		...policy,
		queryKey: [...publicHymnalKey, "hymn", id],
		queryFn: ({ signal }) => publicHymnalApi.get(id, signal),
	});
}
export function usePublicCategories(query: PublicOptionsQuery) {
	return useQuery({
		...policy,
		queryKey: [...publicHymnalKey, "categories", query],
		queryFn: ({ signal }) => publicHymnalApi.categories(query, signal),
	});
}
export function usePublicCategory(id: string) {
	return useQuery({
		...policy,
		queryKey: [...publicHymnalKey, "category", id],
		queryFn: ({ signal }) => publicHymnalApi.category(id, signal),
		enabled: !!id,
	});
}
export function usePublicTags(query: PublicOptionsQuery) {
	return useQuery({
		...policy,
		queryKey: [...publicHymnalKey, "tags", query],
		queryFn: ({ signal }) => publicHymnalApi.tags(query, signal),
	});
}
