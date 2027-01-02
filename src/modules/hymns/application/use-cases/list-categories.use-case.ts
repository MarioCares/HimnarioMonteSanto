import { DomainError } from "@/shared/domain/domain-error";
import type {
	CategoryCrudRepository,
	CategoryListInput,
} from "../ports/category-crud.repository";
export class ListCategoriesUseCase {
	constructor(private readonly categories: CategoryCrudRepository) {}
	async execute(input: CategoryListInput = {}) {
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
				"INVALID_CATEGORY_PAGINATION",
				"La página o el tamaño de página no son válidos.",
			);
		if (input.search !== undefined && typeof input.search !== "string")
			throw new DomainError(
				"INVALID_CATEGORY_SEARCH",
				"La búsqueda debe ser un texto.",
			);
		const result = await this.categories.list({
			page,
			pageSize,
			search: input.search?.trim() ?? "",
		});
		return {
			items: result.items.map((item) => item.toPrimitives()),
			total: result.total,
			page,
			pageSize,
		};
	}
}
