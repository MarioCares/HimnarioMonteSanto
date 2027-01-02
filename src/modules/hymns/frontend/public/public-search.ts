import { z } from "zod";
export const publicSearchSchema = z.object({
	q: z.string().trim().max(200).catch(""),
	categoryId: z.uuid().optional().catch(undefined),
	tags: z
		.preprocess(
			(value) => (typeof value === "string" ? [value] : value),
			z.array(z.string().trim().min(1).max(100)).max(20),
		)
		.catch([])
		.transform((tags) =>
			[
				...new Set(
					tags.map((tag) => tag.normalize("NFC").toLocaleLowerCase("es")),
				),
			].sort(),
		),
	page: z.coerce.number().int().min(1).max(1_000_000).catch(1),
});
export type PublicSearch = z.infer<typeof publicSearchSchema>;
export const emptyPublicSearch: PublicSearch = { q: "", tags: [], page: 1 };
export function toPublicHymnQuery(search: PublicSearch): {
	page: number;
	pageSize: number;
	categoryId?: string;
	tags: string[];
	originalNumber?: number;
	title?: string;
} {
	const text = search.q.trim();
	const number = Number(text);
	const numeric =
		/^\d+$/.test(text) &&
		Number.isInteger(number) &&
		number >= 1 &&
		number <= 2_147_483_647;
	return {
		page: search.page,
		pageSize: 20,
		categoryId: search.categoryId,
		tags: search.tags,
		...(numeric ? { originalNumber: number } : { title: text }),
	};
}
