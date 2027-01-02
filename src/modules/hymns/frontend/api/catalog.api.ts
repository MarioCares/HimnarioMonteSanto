import { api } from "@/shared/frontend/http/api-client";
import {
	type CreateCategoryBody,
	categoryListResponseSchema,
	categoryResponseSchema,
} from "../../contracts/category.contracts";
import {
	type CreateHymnBody,
	hymnListResponseSchema,
	hymnResponseSchema,
	type UpdateHymnBody,
} from "../../contracts/hymn.contracts";
export type CategoryQuery = { page: number; pageSize: number; search?: string };
export type HymnQuery = CategoryQuery & {
	categoryId?: string;
	tags?: string[];
};
const fresh = (signal?: AbortSignal) => ({
	signal,
	headers: { "Cache-Control": "no-store" },
});
export const categoriesApi = {
	async list(params: CategoryQuery, signal?: AbortSignal) {
		return categoryListResponseSchema.parse(
			(await api.get<unknown>("/categories", { ...fresh(signal), params }))
				.data,
		).data;
	},
	async get(id: string, signal?: AbortSignal) {
		return categoryResponseSchema.parse(
			(await api.get<unknown>(`/categories/${id}`, fresh(signal))).data,
		).data;
	},
	async create(input: CreateCategoryBody) {
		return categoryResponseSchema.parse(
			(await api.post<unknown>("/categories", input)).data,
		).data;
	},
	async update(id: string, input: CreateCategoryBody) {
		return categoryResponseSchema.parse(
			(await api.patch<unknown>(`/categories/${id}`, input)).data,
		).data;
	},
	async delete(id: string) {
		await api.delete(`/categories/${id}`);
	},
};
export const hymnsApi = {
	async list(params: HymnQuery, signal?: AbortSignal) {
		return hymnListResponseSchema.parse(
			(
				await api.get<unknown>("/hymns", {
					...fresh(signal),
					params,
					paramsSerializer: { indexes: null },
				})
			).data,
		).data;
	},
	async get(id: string, signal?: AbortSignal) {
		return hymnResponseSchema.parse(
			(await api.get<unknown>(`/hymns/${id}`, fresh(signal))).data,
		).data;
	},
	async create(input: CreateHymnBody) {
		return hymnResponseSchema.parse(
			(await api.post<unknown>("/hymns", input)).data,
		).data;
	},
	async update(id: string, input: UpdateHymnBody) {
		return hymnResponseSchema.parse(
			(await api.patch<unknown>(`/hymns/${id}`, input)).data,
		).data;
	},
	async delete(id: string) {
		await api.delete(`/hymns/${id}`);
	},
};
