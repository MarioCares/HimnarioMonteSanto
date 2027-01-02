import { z } from "zod";
import { paginationSchema } from "@/shared/contracts/pagination";
export const listHymnTagsQuerySchema = z.strictObject({
	...paginationSchema.shape,
	search: z.string().trim().optional(),
});
export const hymnTagsResponseSchema = z.object({
	success: z.literal(true),
	data: z.object({
		items: z.array(z.string().min(1)),
		total: z.number().int().min(0),
		...paginationSchema.shape,
	}),
});
