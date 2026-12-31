import { z } from "zod";

export const paginationSchema = z.object({
	page: z.coerce.number().int().min(1).max(1_000_000).default(1),
	pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type Pagination = z.infer<typeof paginationSchema>;
export type Paginated<T> = {
	items: T[];
	page: number;
	pageSize: number;
	total: number;
};
