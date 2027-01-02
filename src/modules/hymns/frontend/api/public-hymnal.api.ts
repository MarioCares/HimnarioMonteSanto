import { api } from "@/shared/frontend/http/api-client";
import {
	categoryListResponseSchema,
	categoryResponseSchema,
} from "../../contracts/category.contracts";
import {
	hymnListResponseSchema,
	hymnResponseSchema,
} from "../../contracts/hymn.contracts";
import { hymnTagsResponseSchema } from "../../contracts/hymn-tag.contracts";
import { type PublicSearch, toPublicHymnQuery } from "../public/public-search";
export type PublicOptionsQuery = {
	page: number;
	pageSize: number;
	search: string;
};
export const publicHymnalApi = {
	async list(search: PublicSearch, signal?: AbortSignal) {
		return hymnListResponseSchema.parse(
			(
				await api.get<unknown>("/hymns", {
					signal,
					params: toPublicHymnQuery(search),
					paramsSerializer: { indexes: null },
				})
			).data,
		).data;
	},
	async get(id: string, signal?: AbortSignal) {
		return hymnResponseSchema.parse(
			(await api.get<unknown>(`/hymns/${id}`, { signal })).data,
		).data;
	},
	async categories(query: PublicOptionsQuery, signal?: AbortSignal) {
		return categoryListResponseSchema.parse(
			(await api.get<unknown>("/categories", { signal, params: query })).data,
		).data;
	},
	async category(id: string, signal?: AbortSignal) {
		return categoryResponseSchema.parse(
			(await api.get<unknown>(`/categories/${id}`, { signal })).data,
		).data;
	},
	async tags(query: PublicOptionsQuery, signal?: AbortSignal) {
		return hymnTagsResponseSchema.parse(
			(await api.get<unknown>("/hymns/tags", { signal, params: query })).data,
		).data;
	},
};
