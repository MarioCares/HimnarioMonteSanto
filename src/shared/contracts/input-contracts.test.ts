import { describe, expect, it } from "vitest";
import { optionalTextSchema } from "./optional-text";
import { paginationSchema } from "./pagination";

describe("input contracts", () => {
	it("normalizes empty optional text consistently", () => {
		expect(optionalTextSchema.parse("  ")).toBeUndefined();
		expect(optionalTextSchema.parse(undefined)).toBeUndefined();
		expect(optionalTextSchema.parse("  MonteSanto  ")).toBe("MonteSanto");
		expect(optionalTextSchema.safeParse(null).success).toBe(false);
	});
	it("provides bounded pagination defaults", () => {
		expect(paginationSchema.parse({})).toEqual({ page: 1, pageSize: 20 });
		expect(paginationSchema.parse({ page: "2", pageSize: "50" })).toEqual({
			page: 2,
			pageSize: 50,
		});
		expect(paginationSchema.safeParse({ pageSize: 1000 }).success).toBe(false);
		expect(paginationSchema.safeParse({ page: -1 }).success).toBe(false);
	});
});
