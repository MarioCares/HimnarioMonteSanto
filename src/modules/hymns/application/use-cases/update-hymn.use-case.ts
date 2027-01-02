import { validateHymnId } from "../../domain/hymn-validation";
import { CategoryNotFoundError } from "../errors/category-not-found.error";
import { HymnNotFoundError } from "../errors/hymn-not-found.error";
import type { UpdateHymnInput } from "../inputs/update-hymn.input";
import { type HymnOutput, toHymnOutput } from "../outputs/hymn.output";
import type { CategoryRepository } from "../ports/category.repository";
import type { HymnRepository } from "../ports/hymn.repository";

export class UpdateHymnUseCase {
	constructor(
		private readonly hymns: HymnRepository,
		private readonly categories: CategoryRepository,
	) {}

	async execute(input: UpdateHymnInput): Promise<HymnOutput> {
		const id = validateHymnId(input.id);
		const current = await this.hymns.findById(id);
		if (!current) throw new HymnNotFoundError();
		const updated = current.withChanges(input);
		if (
			updated.categoryId !== current.categoryId &&
			!(await this.categories.exists(updated.categoryId))
		)
			throw new CategoryNotFoundError();
		if (!(await this.hymns.update(updated))) throw new HymnNotFoundError();
		return toHymnOutput(updated);
	}
}
