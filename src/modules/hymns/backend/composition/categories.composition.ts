import type { Database } from "@/shared/backend/database/db";
import { CreateCategoryUseCase } from "../../application/use-cases/create-category.use-case";
import { DeleteCategoryUseCase } from "../../application/use-cases/delete-category.use-case";
import { GetCategoryUseCase } from "../../application/use-cases/get-category.use-case";
import { ListCategoriesUseCase } from "../../application/use-cases/list-categories.use-case";
import { UpdateCategoryUseCase } from "../../application/use-cases/update-category.use-case";
import { DrizzleCategoryRepository } from "../persistence/drizzle-category.repository";
export function createCategoryUseCases(db: Database) {
	const repository = new DrizzleCategoryRepository(db);
	return {
		createCategory: new CreateCategoryUseCase(repository, () =>
			crypto.randomUUID(),
		),
		updateCategory: new UpdateCategoryUseCase(repository),
		deleteCategory: new DeleteCategoryUseCase(repository),
		getCategory: new GetCategoryUseCase(repository),
		listCategories: new ListCategoriesUseCase(repository),
	};
}
export type CategoryUseCases = ReturnType<typeof createCategoryUseCases>;
