import { describe, expect, it } from "vitest";
import { rethrowCategoryWriteError } from "./category-write-error";

describe("category PostgreSQL error translation", () => {
	it.each([false, true])(
		"maps duplicate names including wrapped errors (%s)",
		(wrapped) => {
			const error = { code: "23505", constraint: "categories_name_unique" };
			expect(() =>
				rethrowCategoryWriteError(wrapped ? { cause: error } : error),
			).toThrow(
				expect.objectContaining({
					code: "CATEGORY_NAME_CONFLICT",
					kind: "conflict",
				}),
			);
		},
	);
	it("maps FK restriction including a concurrent hymn insert", () => {
		expect(() =>
			rethrowCategoryWriteError({
				cause: {
					code: "23503",
					constraint: "hymns_category_id_categories_id_fk",
				},
			}),
		).toThrow(
			expect.objectContaining({ code: "CATEGORY_IN_USE", kind: "conflict" }),
		);
	});
	it("preserves unrelated database errors", () => {
		const error = { code: "23505", constraint: "another_constraint" };
		try {
			rethrowCategoryWriteError(error);
		} catch (caught) {
			expect(caught).toBe(error);
		}
	});
});
