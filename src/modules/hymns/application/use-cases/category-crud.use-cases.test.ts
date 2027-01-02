import { describe, expect, it } from "vitest";
import {
	categoryCases,
	MemoryCategoryCrudRepository,
} from "../../../../../tests/support/categories";
import { CATEGORY_ID } from "../../../../../tests/support/hymns";
import { Category } from "../../domain/entities/category.entity";

describe("category pure rules", () => {
	it("normalizes names to NFC and trims without changing capitalization", () => {
		expect(
			Category.create({ id: CATEGORY_ID, name: "  Adoracio\u0301n  " }).name,
		).toBe("Adoración");
	});
	it.each(["", " ", null, 123])("rejects invalid names %j", (name) => {
		expect(() =>
			Category.create({ id: CATEGORY_ID, name: name as string }),
		).toThrow();
	});
	it("validates IDs even outside HTTP", async () => {
		const cases = categoryCases(new MemoryCategoryCrudRepository());
		await expect(
			cases.getCategory.execute({ id: "invalid" }),
		).rejects.toMatchObject({ code: "INVALID_CATEGORY_ID" });
		await expect(
			cases.deleteCategory.execute({ id: "invalid" }),
		).rejects.toMatchObject({ code: "INVALID_CATEGORY_ID" });
	});
	it.each([
		{ page: 0 },
		{ pageSize: 101 },
		{ page: 1.2 },
		{ page: 1_000_001 },
		{ pageSize: -1 },
	])("rejects invalid pagination %j", async (input) => {
		await expect(
			categoryCases(new MemoryCategoryCrudRepository()).listCategories.execute(
				input,
			),
		).rejects.toMatchObject({ code: "INVALID_CATEGORY_PAGINATION" });
	});
	it("does not recreate a category that disappeared before update", async () => {
		const repo = new MemoryCategoryCrudRepository();
		await expect(
			categoryCases(repo).updateCategory.execute({
				id: CATEGORY_ID,
				name: "Nueva",
			}),
		).rejects.toMatchObject({ code: "CATEGORY_NOT_FOUND" });
		expect(repo.items.size).toBe(0);
	});
});
