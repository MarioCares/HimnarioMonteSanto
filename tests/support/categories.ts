import {
	CategoryInUseError,
	CategoryNameConflictError,
} from "@/modules/hymns/application/errors/category-crud.errors";
import type {
	CategoryCrudRepository,
	CategoryListQuery,
} from "@/modules/hymns/application/ports/category-crud.repository";
import { CreateCategoryUseCase } from "@/modules/hymns/application/use-cases/create-category.use-case";
import { DeleteCategoryUseCase } from "@/modules/hymns/application/use-cases/delete-category.use-case";
import { GetCategoryUseCase } from "@/modules/hymns/application/use-cases/get-category.use-case";
import { ListCategoriesUseCase } from "@/modules/hymns/application/use-cases/list-categories.use-case";
import { UpdateCategoryUseCase } from "@/modules/hymns/application/use-cases/update-category.use-case";
import type { Category } from "@/modules/hymns/domain/entities/category.entity";
export class MemoryCategoryCrudRepository implements CategoryCrudRepository {
	readonly items = new Map<string, Category>();
	readonly used = new Set<string>();
	async exists(id: string) {
		return this.items.has(id);
	}
	async findById(id: string) {
		return this.items.get(id) ?? null;
	}
	private checkName(category: Category) {
		if (
			[...this.items.values()].some(
				(item) =>
					item.id !== category.id &&
					item.name.toLowerCase() === category.name.toLowerCase(),
			)
		)
			throw new CategoryNameConflictError();
	}
	async create(category: Category) {
		this.checkName(category);
		this.items.set(category.id, category);
	}
	async update(category: Category) {
		if (!this.items.has(category.id)) return false;
		this.checkName(category);
		this.items.set(category.id, category);
		return true;
	}
	async delete(id: string) {
		if (this.used.has(id)) throw new CategoryInUseError();
		return this.items.delete(id);
	}
	async list(query: CategoryListQuery) {
		const items = [...this.items.values()]
			.filter((item) =>
				item.name.toLowerCase().includes(query.search.toLowerCase()),
			)
			.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
		return {
			items: items.slice(
				(query.page - 1) * query.pageSize,
				query.page * query.pageSize,
			),
			total: items.length,
		};
	}
}
export function categoryCases(
	repository: CategoryCrudRepository,
	generateId = () => crypto.randomUUID() as string,
) {
	return {
		createCategory: new CreateCategoryUseCase(repository, generateId),
		updateCategory: new UpdateCategoryUseCase(repository),
		deleteCategory: new DeleteCategoryUseCase(repository),
		getCategory: new GetCategoryUseCase(repository),
		listCategories: new ListCategoriesUseCase(repository),
	};
}
