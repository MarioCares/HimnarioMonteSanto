import { and, arrayContains, asc, count, eq, ilike, or } from "drizzle-orm";
import type { Database } from "@/shared/backend/database/db";
import { CategoryNotFoundError } from "../../application/errors/category-not-found.error";
import type {
	HymnListQuery,
	HymnRepository,
} from "../../application/ports/hymn.repository";
import type { Hymn } from "../../domain/entities/hymn.entity";
import { isHymnCategoryConstraintViolation } from "./category-constraint";
import { toDomainHymn, toPersistenceHymn } from "./hymn.mapper";
import { hymns } from "./hymns.schema";

export class DrizzleHymnRepository implements HymnRepository {
	constructor(private readonly db: Database) {}

	async create(hymn: Hymn): Promise<void> {
		try {
			await this.db.insert(hymns).values(toPersistenceHymn(hymn));
		} catch (error) {
			this.rethrowPersistenceError(error);
		}
	}

	async findById(id: string): Promise<Hymn | null> {
		const [row] = await this.db
			.select()
			.from(hymns)
			.where(eq(hymns.id, id))
			.limit(1);
		return row ? toDomainHymn(row) : null;
	}

	async update(hymn: Hymn): Promise<boolean> {
		const { id, ...data } = toPersistenceHymn(hymn);
		try {
			const updated = await this.db
				.update(hymns)
				.set(data)
				.where(eq(hymns.id, hymn.id))
				.returning({ id: hymns.id });
			return updated.length > 0;
		} catch (error) {
			return this.rethrowPersistenceError(error);
		}
	}

	async delete(id: string): Promise<boolean> {
		const removed = await this.db
			.delete(hymns)
			.where(eq(hymns.id, id))
			.returning({ id: hymns.id });
		return removed.length > 0;
	}

	async list(query: HymnListQuery): Promise<{ items: Hymn[]; total: number }> {
		// % y _ del usuario se buscan literalmente, no como comodines de LIKE.
		const pattern = `%${query.search.replace(/[\\%_]/g, "\\$&")}%`;
		const where = and(
			query.search
				? or(ilike(hymns.title, pattern), ilike(hymns.lyrics, pattern))
				: undefined,
			query.categoryId ? eq(hymns.categoryId, query.categoryId) : undefined,
			query.tags.length ? arrayContains(hymns.tags, query.tags) : undefined,
		);
		const [rows, totals] = await this.db.batch([
			this.db
				.select()
				.from(hymns)
				.where(where)
				.orderBy(asc(hymns.title), asc(hymns.id))
				.limit(query.pageSize)
				.offset((query.page - 1) * query.pageSize),
			this.db.select({ total: count() }).from(hymns).where(where),
		]);
		return { items: rows.map(toDomainHymn), total: totals[0]?.total ?? 0 };
	}

	private rethrowPersistenceError(error: unknown): never {
		if (isHymnCategoryConstraintViolation(error))
			throw new CategoryNotFoundError();
		throw error;
	}
}
