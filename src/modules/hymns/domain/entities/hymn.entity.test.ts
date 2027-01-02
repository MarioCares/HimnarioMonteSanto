import { describe, expect, it } from "vitest";
import {
	CATEGORY_ID,
	HYMN_ID,
	hymnInput,
	makeHymn,
} from "../../../../../tests/support/hymns";
import { Hymn } from "./hymn.entity";

describe("Hymn", () => {
	it("preserves original lyrics including spaces and line breaks", () => {
		const lyrics = "  Texto de prueba.\n\nSegunda línea.  ";
		expect(
			makeHymn({ title: "  Título  ", lyrics }).toPrimitives(),
		).toMatchObject({ title: "Título", lyrics });
	});
	it("allows unnumbered hymns and defaults to an empty tag array", () => {
		const { originalNumber: _number, tags: _tags, ...input } = hymnInput();
		expect(Hymn.create({ ...input, id: HYMN_ID }).toPrimitives()).toMatchObject(
			{ originalNumber: null, tags: [] },
		);
	});
	it("normalizes tag whitespace, case and Unicode without duplicating tags", () => {
		expect(
			makeHymn({
				tags: [" Adoración ", "ADORACIO\u0301N", "Servicio"],
			}).toPrimitives().tags,
		).toEqual(["adoración", "servicio"]);
	});
	it("protects state against mutation of input and output arrays", () => {
		const tags = ["servicio"];
		const hymn = makeHymn({ tags });
		tags.push("external");
		hymn.toPrimitives().tags.push("also external");
		expect(hymn.toPrimitives().tags).toEqual(["servicio"]);
	});
	it.each([0, -1, 1.5, 2_147_483_648])(
		"rejects invalid original number %s",
		(originalNumber) => {
			expect(() => makeHymn({ originalNumber })).toThrow(
				expect.objectContaining({ code: "INVALID_HYMN_NUMBER" }),
			);
		},
	);
	it.each([0, -1, 1.5, Number.NaN])(
		"rejects invalid source page %s",
		(page) => {
			expect(() => makeHymn({ page })).toThrow(
				expect.objectContaining({ code: "INVALID_HYMN_PAGE" }),
			);
		},
	);
	it.each(["", "  "])("rejects empty titles and lyrics", (text) => {
		expect(() => makeHymn({ title: text })).toThrow(
			expect.objectContaining({ code: "INVALID_HYMN_TITLE" }),
		);
		expect(() => makeHymn({ lyrics: text })).toThrow(
			expect.objectContaining({ code: "INVALID_HYMN_LYRICS" }),
		);
	});
	it("rejects malformed identifiers and empty tags", () => {
		expect(() => makeHymn({}, "invalid")).toThrow(
			expect.objectContaining({ code: "INVALID_HYMN_ID" }),
		);
		expect(() => makeHymn({ categoryId: "invalid" })).toThrow(
			expect.objectContaining({ code: "INVALID_CATEGORY_ID" }),
		);
		expect(() => makeHymn({ tags: [" "] })).toThrow(
			expect.objectContaining({ code: "INVALID_HYMN_TAGS" }),
		);
	});
	it("normalizes UUID casing", () => {
		expect(
			Hymn.create({
				...hymnInput(),
				id: HYMN_ID.toUpperCase(),
				categoryId: CATEGORY_ID,
			}).id,
		).toBe(HYMN_ID);
	});
});
