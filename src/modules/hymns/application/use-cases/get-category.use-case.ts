import { validateCategoryId } from "../../domain/hymn-validation";
import { CategoryNotFoundError } from "../errors/category-crud.errors";
import type { CategoryCrudRepository } from "../ports/category-crud.repository";
export class GetCategoryUseCase {
	constructor(private readonly categories: CategoryCrudRepository) {}
	async execute(input: { id: string }) {
		const category = await this.categories.findById(
			validateCategoryId(input.id),
		);
		if (!category) throw new CategoryNotFoundError();
		return category.toPrimitives();
	}
}
