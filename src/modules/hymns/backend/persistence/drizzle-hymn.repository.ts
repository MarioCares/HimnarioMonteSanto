import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import type { Database } from "@/shared/backend/database/db";
import { CategoryNotFoundError } from "../../application/errors/category-not-found.error";
import type {
	HymnListQuery,
	HymnRepository,
} from "../../application/ports/hymn.repository";
import type {
	HymnTagListQuery,
	HymnTagRepository,
} from "../../application/ports/hymn-tag.repository";
import type { Hymn } from "../../domain/entities/hymn.entity";
import { isHymnCategoryConstraintViolation } from "./category-constraint";
import { toDomainHymn, toPersistenceHymn } from "./hymn.mapper";
import { hymns } from "./hymns.schema";

export class DrizzleHymnRepository
	implements HymnRepository, HymnTagRepository
{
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
			query.originalNumber === undefined
				? undefined
				: eq(hymns.originalNumber, query.originalNumber),
			query.title
				? ilike(
						sql`regexp_replace(${hymns.title}, '[[:space:]]+', ' ', 'g')`,
						`%${query.title.replace(/[\\%_]/g, "\\$&")}%`,
					)
				: undefined,
			...query.tags.map(
				(tag) =>
					sql`exists (select 1 from unnest(${hymns.tags}) as hymn_tag(value) where lower(btrim(hymn_tag.value)) = ${tag})`,
			),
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

	async listTags(
		query: HymnTagListQuery,
	): Promise<{ items: string[]; total: number }> {
		const source = sql`(select distinct lower(btrim(tag.value)) as name from ${hymns} cross join lateral unnest(${hymns.tags}) as tag(value) where btrim(tag.value) <> '') as hymn_tags`;
		const name = sql<string>`hymn_tags.name`;
		const where = query.search
			? ilike(name, `%${query.search.replace(/[\\%_]/g, "\\$&")}%`)
			: undefined;
		const [rows, totals] = await this.db.batch([
			this.db
				.select({ name })
				.from(source)
				.where(where)
				.orderBy(asc(name))
				.limit(query.pageSize)
				.offset((query.page - 1) * query.pageSize),
			this.db.select({ total: count() }).from(source).where(where),
		]);
		return { items: rows.map((row) => row.name), total: totals[0]?.total ?? 0 };
	}
	private rethrowPersistenceError(error: unknown): never {
		if (isHymnCategoryConstraintViolation(error))
			throw new CategoryNotFoundError();
		throw error;
	}
}
