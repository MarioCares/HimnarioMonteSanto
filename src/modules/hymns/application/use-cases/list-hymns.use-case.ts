import { DomainError } from "@/shared/domain/domain-error";
import {
	normalizeHymnTags,
	validateCategoryId,
	validatePositiveInteger,
} from "../../domain/hymn-validation";
import type { ListHymnsInput } from "../inputs/list-hymns.input";
import { type HymnListOutput, toHymnOutput } from "../outputs/hymn.output";
import type { HymnRepository } from "../ports/hymn.repository";

export class ListHymnsUseCase {
	constructor(private readonly hymns: HymnRepository) {}

	async execute(input: ListHymnsInput = {}): Promise<HymnListOutput> {
		const page = input.page ?? 1;
		const pageSize = input.pageSize ?? 20;
		if (
			!Number.isInteger(page) ||
			page < 1 ||
			page > 1_000_000 ||
			!Number.isInteger(pageSize) ||
			pageSize < 1 ||
			pageSize > 100
		) {
			throw new DomainError(
				"INVALID_HYMN_PAGINATION",
				"La página y el tamaño de página no son válidos (máximo 100 elementos).",
			);
		}
		if (input.search !== undefined && typeof input.search !== "string")
			throw new DomainError(
				"INVALID_HYMN_SEARCH",
				"La búsqueda debe ser un texto.",
			);
		if (input.title !== undefined && typeof input.title !== "string")
			throw new DomainError(
				"INVALID_HYMN_TITLE_SEARCH",
				"El título a buscar debe ser texto.",
			);
		const result = await this.hymns.list({
			originalNumber:
				input.originalNumber === undefined
					? undefined
					: validatePositiveInteger(
							input.originalNumber,
							"INVALID_HYMN_NUMBER_SEARCH",
							"El número del himno debe ser un entero positivo.",
						),
			title: input.title?.trim().replace(/\s+/g, " "),
			page,
			pageSize,
			search: input.search?.trim() ?? "",
			categoryId:
				input.categoryId === undefined
					? undefined
					: validateCategoryId(input.categoryId),
			tags: normalizeHymnTags(input.tags),
		});
		return {
			items: result.items.map(toHymnOutput),
			total: result.total,
			page,
			pageSize,
		};
	}
}
