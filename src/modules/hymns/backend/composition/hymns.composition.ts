import type { Database } from "@/shared/backend/database/db";
import { CreateHymnUseCase } from "../../application/use-cases/create-hymn.use-case";
import { DeleteHymnUseCase } from "../../application/use-cases/delete-hymn.use-case";
import { GetHymnUseCase } from "../../application/use-cases/get-hymn.use-case";
import { ListHymnTagsUseCase } from "../../application/use-cases/list-hymn-tags.use-case";
import { ListHymnsUseCase } from "../../application/use-cases/list-hymns.use-case";
import { UpdateHymnUseCase } from "../../application/use-cases/update-hymn.use-case";
import { DrizzleCategoryRepository } from "../persistence/drizzle-category.repository";
import { DrizzleHymnRepository } from "../persistence/drizzle-hymn.repository";

export function createHymnUseCases(db: Database) {
	const hymns = new DrizzleHymnRepository(db);
	const categories = new DrizzleCategoryRepository(db);
	return {
		createHymn: new CreateHymnUseCase(hymns, categories, () =>
			crypto.randomUUID(),
		),
		updateHymn: new UpdateHymnUseCase(hymns, categories),
		deleteHymn: new DeleteHymnUseCase(hymns),
		getHymn: new GetHymnUseCase(hymns),
		listHymns: new ListHymnsUseCase(hymns),
		listHymnTags: new ListHymnTagsUseCase(hymns),
	};
}
export type HymnUseCases = ReturnType<typeof createHymnUseCases>;
