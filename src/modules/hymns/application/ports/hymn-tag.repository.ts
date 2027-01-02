export type HymnTagListInput = {
	page?: number;
	pageSize?: number;
	search?: string;
};
export type HymnTagListQuery = {
	page: number;
	pageSize: number;
	search: string;
};
export interface HymnTagRepository {
	listTags(
		query: HymnTagListQuery,
	): Promise<{ items: string[]; total: number }>;
}
