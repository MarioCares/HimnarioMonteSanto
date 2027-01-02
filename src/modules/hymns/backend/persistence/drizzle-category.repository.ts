import { eq } from "drizzle-orm";
import type { Database } from "@/shared/backend/database/db";
import type { CategoryRepository } from "../../application/ports/category.repository";
import { categories } from "./categories.schema";

export class DrizzleCategoryRepository implements CategoryRepository {
	constructor(private readonly db: Database) {}

	async exists(id: string): Promise<boolean> {
		const [row] = await this.db
			.select({ id: categories.id })
			.from(categories)
			.where(eq(categories.id, id))
			.limit(1);
		return row !== undefined;
	}
}
