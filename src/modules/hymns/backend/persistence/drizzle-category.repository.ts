import { asc, count, eq, ilike } from "drizzle-orm";
import type { Database } from "@/shared/backend/database/db";
import type {
	CategoryCrudRepository,
	CategoryListQuery,
} from "../../application/ports/category-crud.repository";
import { Category } from "../../domain/entities/category.entity";
import { categories } from "./categories.schema";
import { rethrowCategoryWriteError } from "./category-write-error";
export class DrizzleCategoryRepository implements CategoryCrudRepository {
	constructor(private readonly db: Database) {}
	async exists(id: string): Promise<boolean> {
		return (await this.findById(id)) !== null;
	}
	async findById(id: string): Promise<Category | null> {
		const [row] = await this.db
			.select()
			.from(categories)
			.where(eq(categories.id, id))
			.limit(1);
		return row ? Category.create(row) : null;
	}
	async create(category: Category): Promise<void> {
		try {
			await this.db.insert(categories).values(category.toPrimitives());
		} catch (error) {
			rethrowCategoryWriteError(error);
		}
	}
	async update(category: Category): Promise<boolean> {
		try {
			const rows = await this.db
				.update(categories)
				.set({ name: category.name })
				.where(eq(categories.id, category.id))
				.returning({ id: categories.id });
			return rows.length > 0;
		} catch (error) {
			return rethrowCategoryWriteError(error);
		}
	}
	async delete(id: string): Promise<boolean> {
		try {
			const rows = await this.db
				.delete(categories)
				.where(eq(categories.id, id))
				.returning({ id: categories.id });
			return rows.length > 0;
		} catch (error) {
			return rethrowCategoryWriteError(error);
		}
	}
	async list(
		query: CategoryListQuery,
	): Promise<{ items: Category[]; total: number }> {
		const pattern = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
		const where = query.search ? ilike(categories.name, pattern) : undefined;
		const [rows, totals] = await this.db.batch([
			this.db
				.select()
				.from(categories)
				.where(where)
				.orderBy(asc(categories.name), asc(categories.id))
				.limit(query.pageSize)
				.offset((query.page - 1) * query.pageSize),
			this.db.select({ total: count() }).from(categories).where(where),
		]);
		return {
			items: rows.map((row) => Category.create(row)),
			total: totals[0]?.total ?? 0,
		};
	}
}
