import { describe, expect, it } from "vitest";
import {
	hymnFormDefaults,
	hymnFormSchema,
	toHymnBody,
} from "./hymn-form.schema";

const values = {
	title: "  Registro  ",
	lyrics: "  Texto de prueba.\n\nSegunda línea.  ",
	page: "12",
	originalNumber: "",
	categoryId: "11111111-1111-4111-8111-111111111111",
	tags: " primera \n\ncon, coma\nsegunda ",
};
describe("hymn form conversion", () => {
	it("preserves lyrics and converts optional number and newline separated tags", () => {
		expect(toHymnBody(values)).toEqual({
			title: "Registro",
			lyrics: values.lyrics,
			page: 12,
			originalNumber: null,
			categoryId: values.categoryId,
			tags: ["primera", "con, coma", "segunda"],
		});
	});
	it("round trips existing fields including tags with commas", () => {
		const dto = {
			id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
			...toHymnBody(values),
			tags: ["con, coma"],
			originalNumber: 5,
		};
		expect(toHymnBody(hymnFormDefaults(dto))).toEqual({
			...toHymnBody(values),
			tags: ["con, coma"],
			originalNumber: 5,
		});
	});
	it.each(["0", "-1", "1.5", "1e3", "2147483648", ""])(
		"rejects invalid page %s",
		(page) => {
			expect(hymnFormSchema.safeParse({ ...values, page }).success).toBe(false);
		},
	);
	it("requires a category and nonblank lyrics", () => {
		expect(
			hymnFormSchema.safeParse({ ...values, categoryId: "" }).success,
		).toBe(false);
		expect(hymnFormSchema.safeParse({ ...values, lyrics: "  " }).success).toBe(
			false,
		);
	});
	it("clears tags explicitly and keeps an absent original number null", () => {
		expect(toHymnBody({ ...values, tags: "" })).toMatchObject({
			tags: [],
			originalNumber: null,
		});
	});
});
