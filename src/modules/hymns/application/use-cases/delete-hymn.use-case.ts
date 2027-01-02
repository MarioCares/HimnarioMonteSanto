import { validateHymnId } from "../../domain/hymn-validation";
import { HymnNotFoundError } from "../errors/hymn-not-found.error";
import type { HymnRepository } from "../ports/hymn.repository";

export class DeleteHymnUseCase {
	constructor(private readonly hymns: HymnRepository) {}

	async execute(input: { id: string }): Promise<void> {
		if (!(await this.hymns.delete(validateHymnId(input.id))))
			throw new HymnNotFoundError();
	}
}
