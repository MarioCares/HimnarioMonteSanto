import type { Category } from "../../domain/entities/category.entity";
import type { CategoryRepository } from "./category.repository";
export type CategoryListInput = {
	page?: number;
	pageSize?: number;
	search?: string;
};
export type CategoryListQuery = {
	page: number;
	pageSize: number;
	search: string;
};
export interface CategoryCrudRepository extends CategoryRepository {
	create(category: Category): Promise<void>;
	findById(id: string): Promise<Category | null>;
	update(category: Category): Promise<boolean>;
	delete(id: string): Promise<boolean>;
	list(query: CategoryListQuery): Promise<{ items: Category[]; total: number }>;
}
