import { z } from "zod";
import {
	createHymnBodySchema,
	type HymnDto,
} from "../../contracts/hymn.contracts";

const numberText = z
	.string()
	.refine(
		(value) => /^[1-9]\d*$/.test(value) && Number(value) <= 2_147_483_647,
		"Ingresa un entero positivo válido.",
	);
export const hymnFormSchema = z.object({
	title: z.string().trim().min(1, "Ingresa el título."),
	lyrics: z.string().refine((value) => !!value.trim(), "Ingresa la letra."),
	page: numberText,
	originalNumber: z.union([z.literal(""), numberText]),
	categoryId: z.uuid("Selecciona una categoría."),
	tags: z.string(),
});
export type HymnFormValues = z.infer<typeof hymnFormSchema>;
export function hymnFormDefaults(hymn?: HymnDto): HymnFormValues {
	return {
		title: hymn?.title ?? "",
		lyrics: hymn?.lyrics ?? "",
		page: hymn ? String(hymn.page) : "",
		originalNumber:
			hymn?.originalNumber == null ? "" : String(hymn.originalNumber),
		categoryId: hymn?.categoryId ?? "",
		tags: hymn?.tags.join("\n") ?? "",
	};
}
export function toHymnBody(values: HymnFormValues) {
	const parsed = hymnFormSchema.parse(values);
	return createHymnBodySchema.parse({
		...parsed,
		page: Number(parsed.page),
		originalNumber:
			parsed.originalNumber === "" ? null : Number(parsed.originalNumber),
		tags: parsed.tags
			.split(/\r?\n/)
			.map((tag) => tag.trim())
			.filter(Boolean),
	});
}
