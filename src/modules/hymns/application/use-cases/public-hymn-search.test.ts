import { describe, expect, it, vi } from "vitest";
import {
	InMemoryHymnRepository,
	makeHymn,
	OTHER_HYMN_ID,
} from "../../../../../tests/support/hymns";
import { ListHymnTagsUseCase } from "./list-hymn-tags.use-case";
import { ListHymnsUseCase } from "./list-hymns.use-case";

describe("public hymn search use cases", () => {
	it("combines exact original number and title without searching lyrics", async () => {
		const repo = new InMemoryHymnRepository();
		await repo.create(makeHymn({ originalNumber: 7, title: "Registro" }));
		await repo.create(
			makeHymn(
				{ originalNumber: 70, title: "Otra", lyrics: "Registro" },
				OTHER_HYMN_ID,
			),
		);
		const list = new ListHymnsUseCase(repo);
		expect((await list.execute({ originalNumber: 7 })).total).toBe(1);
		expect((await list.execute({ title: "registro" })).total).toBe(1);
		expect(
			(await list.execute({ title: "Registro", originalNumber: 70 })).total,
		).toBe(0);
	});
	it.each([0, -1, 1.2, 2_147_483_648])(
		"rejects invalid number %s outside HTTP",
		async (originalNumber) => {
			await expect(
				new ListHymnsUseCase(new InMemoryHymnRepository()).execute({
					originalNumber,
				}),
			).rejects.toMatchObject({ code: "INVALID_HYMN_NUMBER_SEARCH" });
		},
	);
	it("normalizes tag list pagination and search", async () => {
		const repository = {
			listTags: vi.fn().mockResolvedValue({ items: ["todas"], total: 1 }),
		};
		expect(
			await new ListHymnTagsUseCase(repository).execute({
				search: "  Todas  ",
			}),
		).toEqual({ items: ["todas"], total: 1, page: 1, pageSize: 20 });
		expect(repository.listTags).toHaveBeenCalledWith({
			search: "Todas",
			page: 1,
			pageSize: 20,
		});
	});
	it.each([{ page: 0 }, { pageSize: 101 }, { page: 1.5 }])(
		"rejects invalid tag pagination %j",
		async (input) => {
			await expect(
				new ListHymnTagsUseCase({ listTags: vi.fn() }).execute(input),
			).rejects.toMatchObject({ code: "INVALID_TAG_PAGINATION" });
		},
	);
});

it("matches layout whitespace without rewriting the original title", async () => {
	const repository = new InMemoryHymnRepository();
	await repository.create(makeHymn({ title: "Registro  de prueba" }));
	const result = await new ListHymnsUseCase(repository).execute({
		title: "Registro de   prueba",
	});
	expect(result.total).toBe(1);
	expect(result.items[0]?.title).toBe("Registro  de prueba");
});
