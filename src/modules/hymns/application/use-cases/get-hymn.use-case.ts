import { validateHymnId } from "../../domain/hymn-validation";
import { HymnNotFoundError } from "../errors/hymn-not-found.error";
import { type HymnOutput, toHymnOutput } from "../outputs/hymn.output";
import type { HymnRepository } from "../ports/hymn.repository";

export class GetHymnUseCase {
	constructor(private readonly hymns: HymnRepository) {}

	async execute(input: { id: string }): Promise<HymnOutput> {
		const hymn = await this.hymns.findById(validateHymnId(input.id));
		if (!hymn) throw new HymnNotFoundError();
		return toHymnOutput(hymn);
	}
}
