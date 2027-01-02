import { describe, expect, it, vi } from "vitest";
import { createDb, type Database } from "@/shared/backend/database/db";
import { makeHymn } from "../../../../../tests/support/hymns";
import { CategoryNotFoundError } from "../../application/errors/category-not-found.error";
import { isHymnCategoryConstraintViolation } from "./category-constraint";
import { DrizzleHymnRepository } from "./drizzle-hymn.repository";

describe("hymn persistence error mapping", () => {
	it("converts the FK race after category validation into a category error", async () => {
		const error = new Error("wrapped", {
			cause: {
				code: "23503",
				constraint: "hymns_category_id_categories_id_fk",
			},
		});
		const db = {
			insert: () => ({ values: vi.fn().mockRejectedValue(error) }),
		} as unknown as Database;
		await expect(
			new DrizzleHymnRepository(db).create(makeHymn()),
		).rejects.toBeInstanceOf(CategoryNotFoundError);
	});
	it("keeps unexpected infrastructure errors available to the HTTP error boundary", async () => {
		const error = new Error("infrastructure failure");
		const db = {
			insert: () => ({ values: vi.fn().mockRejectedValue(error) }),
		} as unknown as Database;
		await expect(new DrizzleHymnRepository(db).create(makeHymn())).rejects.toBe(
			error,
		);
	});
	it("does not misclassify unrelated constraints or recursively follow cyclic causes", () => {
		expect(
			isHymnCategoryConstraintViolation({
				code: "23503",
				constraint: "another_fk",
			}),
		).toBe(false);
		const cyclic: { cause?: unknown } = {};
		cyclic.cause = cyclic;
		expect(isHymnCategoryConstraintViolation(cyclic)).toBe(false);
	});
});

describe("hymn SQL queries", () => {
	it("uses literal search parameters and applies filters to rows and count", async () => {
		const db = createDb("postgresql://test:test@localhost/test");
		const batch = vi.spyOn(db, "batch").mockResolvedValue([[], [{ total: 0 }]]);
		const slash = String.fromCharCode(92);
		const search = `100%_${slash}done`;
		const result = await new DrizzleHymnRepository(db).list({
			page: 2,
			pageSize: 5,
			search,
			tags: ["servicio"],
		});
		expect(result).toEqual({ items: [], total: 0 });
		const queries = batch.mock.calls[0]?.[0] as unknown as {
			toSQL(): { sql: string; params: unknown[] };
		}[];
		expect(queries).toHaveLength(2);
		for (const query of queries) {
			const sql = query.toSQL();
			expect(sql.sql).toContain(" ilike ");
			expect(sql.sql).toContain(" @> ");
			expect(sql.params).toContain(
				`%100${slash}%${slash}_${slash}${slash}done%`,
			);
		}
		expect(queries[0]?.toSQL().sql).toContain("order by");
		expect(queries[0]?.toSQL().params.slice(-2)).toEqual([5, 5]);
	});
});
