import { describe, expect, it } from "vitest";
import { publicSearchSchema, toPublicHymnQuery } from "./public-search";

describe("public hymnal URL search", () => {
	it("normalizes a shared URL and deduplicates tags", () => {
		expect(
			publicSearchSchema.parse({
				q: "  Prueba  ",
				tags: ["Todas", "todas"],
				page: "2",
			}),
		).toEqual({ q: "Prueba", tags: ["todas"], page: 2 });
	});
	it("accepts a single URL tag and recovers malformed optional filters", () => {
		expect(
			publicSearchSchema.parse({ tags: "Todas", categoryId: "bad", page: -1 }),
		).toEqual({ q: "", tags: ["todas"], page: 1 });
	});
	it("searches an exact number, with leading zeroes allowed", () => {
		expect(
			toPublicHymnQuery(publicSearchSchema.parse({ q: "007" })),
		).toMatchObject({ originalNumber: 7 });
		expect(
			toPublicHymnQuery(publicSearchSchema.parse({ q: "007" })),
		).not.toHaveProperty("title");
	});
	it("searches only the title for other text", () => {
		expect(
			toPublicHymnQuery(publicSearchSchema.parse({ q: "Registro" })),
		).toMatchObject({ title: "Registro" });
		expect(
			toPublicHymnQuery(publicSearchSchema.parse({ q: "Registro" })),
		).not.toHaveProperty("search");
	});
});
