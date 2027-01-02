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
			expect(sql.sql).toContain("unnest");
			expect(sql.sql).toContain("lower(btrim(");
			expect(sql.params).toContain("servicio");
			expect(sql.params).toContain(
				`%100${slash}%${slash}_${slash}${slash}done%`,
			);
		}
		expect(queries[0]?.toSQL().sql).toContain("order by");
		expect(queries[0]?.toSQL().params.slice(-2)).toEqual([5, 5]);
	});
});

describe("public catalogue SQL", () => {
	it("filters exact number, literal title and every normalized tag in rows and count", async () => {
		const db = createDb("postgresql://test:test@localhost/test");
		const batch = vi.spyOn(db, "batch").mockResolvedValue([[], [{ total: 0 }]]);
		await new DrizzleHymnRepository(db).list({
			page: 1,
			pageSize: 20,
			search: "",
			title: "A%_",
			originalNumber: 7,
			tags: ["todas", "otra"],
		});
		const queries = batch.mock.calls[0]?.[0] as unknown as {
			toSQL(): { sql: string; params: unknown[] };
		}[];
		for (const query of queries) {
			const compiled = query.toSQL();
			expect(compiled.sql.match(/unnest/g)).toHaveLength(2);
			expect(compiled.sql).toContain("regexp_replace(");
			expect(compiled.sql).toContain('"original_number" =');
			expect(compiled.params).toEqual(
				expect.arrayContaining([7, "todas", "otra", String.raw`%A\%\_%`]),
			);
			expect(compiled.sql).not.toContain('"lyrics" ilike');
		}
	});
	it("lists distinct normalized tags with SQL filtering and pagination", async () => {
		const db = createDb("postgresql://test:test@localhost/test");
		const batch = vi
			.spyOn(db, "batch")
			.mockResolvedValue([[{ name: "todas" }], [{ total: 1 }]]);
		expect(
			await new DrizzleHymnRepository(db).listTags({
				search: "To",
				page: 2,
				pageSize: 10,
			}),
		).toEqual({ items: ["todas"], total: 1 });
		const queries = batch.mock.calls[0]?.[0] as unknown as {
			toSQL(): { sql: string; params: unknown[] };
		}[];
		for (const query of queries) {
			expect(query.toSQL().sql).toContain("distinct lower(btrim(");
			expect(query.toSQL().params).toContain("%To%");
		}
		expect(queries[0]?.toSQL().params.slice(-2)).toEqual([10, 10]);
	});
});
