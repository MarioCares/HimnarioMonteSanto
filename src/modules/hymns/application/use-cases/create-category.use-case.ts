import { Category } from "../../domain/entities/category.entity";
import type { CategoryCrudRepository } from "../ports/category-crud.repository";
export class CreateCategoryUseCase {
	constructor(
		private readonly categories: CategoryCrudRepository,
		private readonly generateId: () => string,
	) {}
	async execute(input: { name: string }) {
		const category = Category.create({
			id: this.generateId(),
			name: input.name,
		});
		await this.categories.create(category);
		return category.toPrimitives();
	}
}
