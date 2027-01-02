import { z } from "zod";
import { paginationSchema } from "@/shared/contracts/pagination";
export const categoryIdParamsSchema = z.strictObject({ id: z.uuid() });
export const createCategoryBodySchema = z.strictObject({
	name: z.string().trim().min(1),
});
export const updateCategoryBodySchema = createCategoryBodySchema;
export const listCategoriesQuerySchema = z.strictObject({
	...paginationSchema.shape,
	search: z.string().trim().optional(),
});
export const categorySchema = z.object({
	id: z.uuid(),
	name: z.string().min(1),
});
export const categoryResponseSchema = z.object({
	success: z.literal(true),
	data: categorySchema,
});
export const categoryListResponseSchema = z.object({
	success: z.literal(true),
	data: z.object({
		items: z.array(categorySchema),
		total: z.number().int().min(0),
		...paginationSchema.shape,
	}),
});
export type CategoryDto = z.infer<typeof categorySchema>;
export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;
export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;
