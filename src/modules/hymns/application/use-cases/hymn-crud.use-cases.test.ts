import { describe, expect, it, vi } from "vitest";
import {
	CATEGORY_ID,
	HYMN_ID,
	hymnInput,
	InMemoryCategoryRepository,
	InMemoryHymnRepository,
	makeHymn,
	OTHER_CATEGORY_ID,
	OTHER_HYMN_ID,
} from "../../../../../tests/support/hymns";
import { CategoryNotFoundError } from "../errors/category-not-found.error";
import { HymnNotFoundError } from "../errors/hymn-not-found.error";
import { CreateHymnUseCase } from "./create-hymn.use-case";
import { DeleteHymnUseCase } from "./delete-hymn.use-case";
import { GetHymnUseCase } from "./get-hymn.use-case";
import { ListHymnsUseCase } from "./list-hymns.use-case";
import { UpdateHymnUseCase } from "./update-hymn.use-case";

function setup() {
	const hymns = new InMemoryHymnRepository();
	const categories = new InMemoryCategoryRepository();
	return {
		hymns,
		categories,
		create: new CreateHymnUseCase(hymns, categories, () => HYMN_ID),
		update: new UpdateHymnUseCase(hymns, categories),
		remove: new DeleteHymnUseCase(hymns),
		get: new GetHymnUseCase(hymns),
		list: new ListHymnsUseCase(hymns),
	};
}

describe("hymn use cases", () => {
	it("creates, reads, partially edits and physically deletes a hymn", async () => {
		const app = setup();
		const created = await app.create.execute(hymnInput());
		expect(created.id).toBe(HYMN_ID);
		expect(await app.get.execute({ id: HYMN_ID })).toEqual(created);
		const updated = await app.update.execute({
			id: HYMN_ID,
			title: "Nuevo título",
		});
		expect(updated).toEqual({ ...created, title: "Nuevo título" });
		await app.remove.execute({ id: HYMN_ID });
		await expect(app.get.execute({ id: HYMN_ID })).rejects.toBeInstanceOf(
			HymnNotFoundError,
		);
		expect(app.hymns.items.size).toBe(0);
	});
	it("rejects creation with an unknown category without persisting anything", async () => {
		const app = setup();
		await expect(
			app.create.execute(hymnInput({ categoryId: OTHER_CATEGORY_ID })),
		).rejects.toBeInstanceOf(CategoryNotFoundError);
		expect(app.hymns.items.size).toBe(0);
	});
	it("does not persist invalid creation input", async () => {
		const app = setup();
		await expect(
			app.create.execute(hymnInput({ title: " " })),
		).rejects.toMatchObject({ code: "INVALID_HYMN_TITLE" });
		expect(app.hymns.items.size).toBe(0);
	});
	it("can explicitly clear original number and tags", async () => {
		const app = setup();
		await app.create.execute(hymnInput());
		const result = await app.update.execute({
			id: HYMN_ID,
			originalNumber: null,
			tags: [],
		});
		expect(result).toMatchObject({ originalNumber: null, tags: [] });
	});
	it("changes to an existing category", async () => {
		const app = setup();
		app.categories.ids.add(OTHER_CATEGORY_ID);
		await app.create.execute(hymnInput());
		expect(
			await app.update.execute({ id: HYMN_ID, categoryId: OTHER_CATEGORY_ID }),
		).toMatchObject({ categoryId: OTHER_CATEGORY_ID });
	});
	it("preserves the stored hymn on invalid or unknown category changes", async () => {
		const app = setup();
		const original = await app.create.execute(hymnInput());
		await expect(
			app.update.execute({ id: HYMN_ID, categoryId: OTHER_CATEGORY_ID }),
		).rejects.toBeInstanceOf(CategoryNotFoundError);
		await expect(
			app.update.execute({ id: HYMN_ID, page: 0 }),
		).rejects.toMatchObject({ code: "INVALID_HYMN_PAGE" });
		expect(await app.get.execute({ id: HYMN_ID })).toEqual(original);
	});
	it("reports missing hymns for read, update and delete", async () => {
		const app = setup();
		await expect(app.get.execute({ id: HYMN_ID })).rejects.toBeInstanceOf(
			HymnNotFoundError,
		);
		await expect(
			app.update.execute({ id: HYMN_ID, title: "Otro" }),
		).rejects.toBeInstanceOf(HymnNotFoundError);
		await expect(app.remove.execute({ id: HYMN_ID })).rejects.toBeInstanceOf(
			HymnNotFoundError,
		);
	});
	it("handles deletion between reading and updating without recreating the hymn", async () => {
		const app = setup();
		await app.create.execute(hymnInput());
		vi.spyOn(app.hymns, "update").mockResolvedValue(false);
		await expect(
			app.update.execute({ id: HYMN_ID, title: "Otro" }),
		).rejects.toBeInstanceOf(HymnNotFoundError);
	});
	it("rejects invalid identifiers before repository operations", async () => {
		const app = setup();
		const get = vi.spyOn(app.hymns, "findById");
		const remove = vi.spyOn(app.hymns, "delete");
		await expect(app.get.execute({ id: "bad" })).rejects.toMatchObject({
			code: "INVALID_HYMN_ID",
		});
		await expect(app.update.execute({ id: "bad" })).rejects.toMatchObject({
			code: "INVALID_HYMN_ID",
		});
		await expect(app.remove.execute({ id: "bad" })).rejects.toMatchObject({
			code: "INVALID_HYMN_ID",
		});
		expect(get).not.toHaveBeenCalled();
		expect(remove).not.toHaveBeenCalled();
	});
	it("lists paginated results with a total before pagination", async () => {
		const app = setup();
		await app.hymns.create(makeHymn({ title: "A" }));
		await app.hymns.create(makeHymn({ title: "B" }, OTHER_HYMN_ID));
		const result = await app.list.execute({ page: 2, pageSize: 1 });
		expect(result).toMatchObject({ page: 2, pageSize: 1, total: 2 });
		expect(result.items.map((hymn) => hymn.id)).toEqual([OTHER_HYMN_ID]);
	});
	it("uses defaults and handles empty or out-of-range pages", async () => {
		const app = setup();
		expect(await app.list.execute()).toEqual({
			items: [],
			page: 1,
			pageSize: 20,
			total: 0,
		});
		await app.hymns.create(makeHymn());
		expect(await app.list.execute({ page: 99 })).toMatchObject({
			items: [],
			total: 1,
		});
	});
	it("combines category, normalized tags and text search", async () => {
		const app = setup();
		await app.hymns.create(
			makeHymn({ title: "Encuentro", tags: ["servicio", "comunidad"] }),
		);
		await app.hymns.create(
			makeHymn(
				{ title: "Otro", categoryId: OTHER_CATEGORY_ID, tags: ["servicio"] },
				OTHER_HYMN_ID,
			),
		);
		expect(
			(
				await app.list.execute({
					categoryId: CATEGORY_ID,
					tags: [" SERVICIO ", "COMUNIDAD"],
					search: " encuentro ",
				})
			).items.map((hymn) => hymn.id),
		).toEqual([HYMN_ID]);
		expect((await app.list.execute({ search: "Segunda línea" })).total).toBe(2);
	});
	it.each([
		{ page: 0 },
		{ page: 1.5 },
		{ page: 1_000_001 },
		{ pageSize: 0 },
		{ pageSize: 101 },
	])("rejects invalid pagination: %s", async (input) => {
		const app = setup();
		const list = vi.spyOn(app.hymns, "list");
		await expect(app.list.execute(input)).rejects.toMatchObject({
			code: "INVALID_HYMN_PAGINATION",
		});
		expect(list).not.toHaveBeenCalled();
	});
});
