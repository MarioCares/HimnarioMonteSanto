import { z } from "zod";
import { paginationSchema } from "@/shared/contracts/pagination";

const positiveInteger = z.number().int().min(1).max(2_147_483_647);
const title = z.string().trim().min(1, "El título es obligatorio.");
const lyrics = z
	.string()
	.refine((value) => value.trim().length > 0, "La letra es obligatoria.");
const tag = z.string().trim().min(1, "Una etiqueta no puede estar vacía.");
const uuid = z.uuid("El identificador debe ser un UUID válido.");

export const hymnIdParamsSchema = z.strictObject({ id: uuid });
export const createHymnBodySchema = z.strictObject({
	originalNumber: positiveInteger.nullable().optional(),
	title,
	lyrics,
	page: positiveInteger,
	categoryId: uuid,
	tags: z.array(tag).optional(),
});
export const updateHymnBodySchema = createHymnBodySchema
	.partial()
	.refine(
		(value) => Object.values(value).some((field) => field !== undefined),
		"Envía al menos un campo para editar.",
	);
export const listHymnsQuerySchema = z.strictObject({
	...paginationSchema.shape,
	search: z.string().trim().optional(),
	title: z.string().trim().optional(),
	originalNumber: z.coerce.number().int().min(1).max(2_147_483_647).optional(),
	categoryId: uuid.optional(),
	tags: z.array(tag).optional(),
});

export const hymnSchema = z.object({
	id: uuid,
	originalNumber: positiveInteger.nullable(),
	title,
	lyrics,
	page: positiveInteger,
	categoryId: uuid,
	tags: z.array(tag),
});
export const hymnResponseSchema = z.object({
	success: z.literal(true),
	data: hymnSchema,
});
export const hymnListResponseSchema = z.object({
	success: z.literal(true),
	data: z.object({
		items: z.array(hymnSchema),
		page: z.number().int().min(1),
		pageSize: z.number().int().min(1).max(100),
		total: z.number().int().min(0),
	}),
});

export type CreateHymnBody = z.infer<typeof createHymnBodySchema>;
export type UpdateHymnBody = z.infer<typeof updateHymnBodySchema>;
export type HymnDto = z.infer<typeof hymnSchema>;
