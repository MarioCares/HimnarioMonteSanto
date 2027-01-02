import { Category } from "../../domain/entities/category.entity";
import { CategoryNotFoundError } from "../errors/category-crud.errors";
import type { CategoryCrudRepository } from "../ports/category-crud.repository";
export class UpdateCategoryUseCase {
	constructor(private readonly categories: CategoryCrudRepository) {}
	async execute(input: { id: string; name: string }) {
		const category = Category.create(input);
		if (!(await this.categories.update(category)))
			throw new CategoryNotFoundError();
		return category.toPrimitives();
	}
}
