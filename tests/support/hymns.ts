import type { CreateHymnInput } from "@/modules/hymns/application/inputs/create-hymn.input";
import type { CategoryRepository } from "@/modules/hymns/application/ports/category.repository";
import type {
	HymnListQuery,
	HymnRepository,
} from "@/modules/hymns/application/ports/hymn.repository";
import { Hymn } from "@/modules/hymns/domain/entities/hymn.entity";

export const HYMN_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const OTHER_HYMN_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
export const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
export const OTHER_CATEGORY_ID = "22222222-2222-4222-8222-222222222222";

export function hymnInput(
	overrides: Partial<CreateHymnInput> = {},
): CreateHymnInput {
	return {
		title: "Registro de prueba",
		lyrics: "Texto de prueba.\nSegunda línea.",
		page: 10,
		originalNumber: 1,
		categoryId: CATEGORY_ID,
		tags: ["adoración"],
		...overrides,
	};
}
export function makeHymn(
	overrides: Partial<CreateHymnInput> = {},
	id = HYMN_ID,
): Hymn {
	return Hymn.create({ ...hymnInput(overrides), id });
}

export class InMemoryCategoryRepository implements CategoryRepository {
	readonly ids = new Set([CATEGORY_ID]);
	async exists(id: string): Promise<boolean> {
		return this.ids.has(id);
	}
}

export class InMemoryHymnRepository implements HymnRepository {
	readonly items = new Map<string, Hymn>();
	async create(hymn: Hymn): Promise<void> {
		this.items.set(hymn.id, hymn);
	}
	async findById(id: string): Promise<Hymn | null> {
		return this.items.get(id) ?? null;
	}
	async update(hymn: Hymn): Promise<boolean> {
		if (!this.items.has(hymn.id)) return false;
		this.items.set(hymn.id, hymn);
		return true;
	}
	async delete(id: string): Promise<boolean> {
		return this.items.delete(id);
	}
	async list(query: HymnListQuery): Promise<{ items: Hymn[]; total: number }> {
		const matching = [...this.items.values()]
			.filter((hymn) => {
				const data = hymn.toPrimitives();
				return (
					(!query.categoryId || data.categoryId === query.categoryId) &&
					query.tags.every((tag) => data.tags.includes(tag)) &&
					(query.originalNumber === undefined ||
						data.originalNumber === query.originalNumber) &&
					(!query.title ||
						data.title
							.replace(/\s+/g, " ")
							.toLocaleLowerCase("es")
							.includes(query.title.toLocaleLowerCase("es"))) &&
					`${data.title} ${data.lyrics}`
						.toLocaleLowerCase("es")
						.includes(query.search.toLocaleLowerCase("es"))
				);
			})
			.sort(
				(a, b) =>
					a.toPrimitives().title.localeCompare(b.toPrimitives().title) ||
					a.id.localeCompare(b.id),
			);
		const offset = (query.page - 1) * query.pageSize;
		return {
			items: matching.slice(offset, offset + query.pageSize),
			total: matching.length,
		};
	}
}
