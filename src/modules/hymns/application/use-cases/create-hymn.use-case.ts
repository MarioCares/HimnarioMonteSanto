import { Hymn } from "../../domain/entities/hymn.entity";
import { CategoryNotFoundError } from "../errors/category-not-found.error";
import type { CreateHymnInput } from "../inputs/create-hymn.input";
import { type HymnOutput, toHymnOutput } from "../outputs/hymn.output";
import type { CategoryRepository } from "../ports/category.repository";
import type { HymnRepository } from "../ports/hymn.repository";

export class CreateHymnUseCase {
	constructor(
		private readonly hymns: HymnRepository,
		private readonly categories: CategoryRepository,
		private readonly generateId: () => string,
	) {}

	async execute(input: CreateHymnInput): Promise<HymnOutput> {
		const hymn = Hymn.create({ ...input, id: this.generateId() });
		if (!(await this.categories.exists(hymn.categoryId)))
			throw new CategoryNotFoundError();
		await this.hymns.create(hymn);
		return toHymnOutput(hymn);
	}
}
