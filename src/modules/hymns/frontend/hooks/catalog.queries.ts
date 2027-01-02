import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/shared/frontend/http/api-error";
import {
	type CategoryQuery,
	categoriesApi,
	type HymnQuery,
	hymnsApi,
} from "../api/catalog.api";
export const catalogKey = (userId: string) =>
	["admin-catalog", userId] as const;
export function useCategories(userId: string, query: CategoryQuery) {
	return useQuery({
		queryKey: [...catalogKey(userId), "categories", "list", query],
		queryFn: ({ signal }) => categoriesApi.list(query, signal),
		staleTime: 0,
	});
}
export function useCategory(userId: string, id: string) {
	return useQuery({
		queryKey: [...catalogKey(userId), "categories", id],
		queryFn: ({ signal }) => categoriesApi.get(id, signal),
		enabled: !!id,
		staleTime: 0,
	});
}
export function useHymns(userId: string, query: HymnQuery) {
	return useQuery({
		queryKey: [...catalogKey(userId), "hymns", "list", query],
		queryFn: ({ signal }) => hymnsApi.list(query, signal),
		staleTime: 0,
	});
}
export function useHymn(userId: string, id: string) {
	return useQuery({
		queryKey: [...catalogKey(userId), "hymns", id],
		queryFn: ({ signal }) => hymnsApi.get(id, signal),
		enabled: !!id,
		staleTime: 0,
	});
}
export function useCatalogMutation<T>(
	userId: string,
	mutationFn: (input: T) => Promise<unknown>,
) {
	const client = useQueryClient();
	return useMutation({
		mutationFn,
		onSuccess: async () => {
			await Promise.all([
				client.invalidateQueries({ queryKey: catalogKey(userId) }),
				client.invalidateQueries({ queryKey: ["public-hymnal"] }),
			]);
		},
		onError: async (error) => {
			if (
				error instanceof ApiError &&
				(error.status === 401 || error.status === 403)
			)
				await client.invalidateQueries({
					queryKey: ["identity", "me", userId],
				});
		},
	});
}
