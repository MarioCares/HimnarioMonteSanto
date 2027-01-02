import { DomainError } from "@/shared/domain/domain-error";
import type {
	HymnTagListInput,
	HymnTagRepository,
} from "../ports/hymn-tag.repository";
export class ListHymnTagsUseCase {
	constructor(private readonly repository: HymnTagRepository) {}
	async execute(input: HymnTagListInput = {}) {
		const page = input.page ?? 1,
			pageSize = input.pageSize ?? 20;
		if (
			!Number.isInteger(page) ||
			page < 1 ||
			page > 1_000_000 ||
			!Number.isInteger(pageSize) ||
			pageSize < 1 ||
			pageSize > 100
		)
			throw new DomainError(
				"INVALID_TAG_PAGINATION",
				"La página o el tamaño de página no son válidos.",
			);
		if (input.search !== undefined && typeof input.search !== "string")
			throw new DomainError(
				"INVALID_TAG_SEARCH",
				"La búsqueda de etiquetas debe ser un texto.",
			);
		const result = await this.repository.listTags({
			page,
			pageSize,
			search: input.search?.trim() ?? "",
		});
		return { ...result, page, pageSize };
	}
}
