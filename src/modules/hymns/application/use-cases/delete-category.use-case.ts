import { validateCategoryId } from "../../domain/hymn-validation";
import { CategoryNotFoundError } from "../errors/category-crud.errors";
import type { CategoryCrudRepository } from "../ports/category-crud.repository";
export class DeleteCategoryUseCase {
	constructor(private readonly categories: CategoryCrudRepository) {}
	async execute(input: { id: string }): Promise<void> {
		if (!(await this.categories.delete(validateCategoryId(input.id))))
			throw new CategoryNotFoundError();
	}
}
