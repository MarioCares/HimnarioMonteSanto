import { DomainError } from "@/shared/domain/domain-error";
import {
	normalizeHymnTags,
	validateCategoryId,
	validateHymnId,
	validatePositiveInteger,
} from "../hymn-validation";

export type HymnData = {
	id: string;
	originalNumber: number | null;
	title: string;
	lyrics: string;
	page: number;
	categoryId: string;
	tags: string[];
};

export type HymnCreation = Omit<HymnData, "originalNumber" | "tags"> & {
	originalNumber?: number | null;
	tags?: readonly string[];
};
export type HymnChanges = Partial<Omit<HymnCreation, "id">>;

export class Hymn {
	private constructor(private readonly data: HymnData) {}

	static create(input: HymnCreation): Hymn {
		const id = validateHymnId(input.id);
		const categoryId = validateCategoryId(input.categoryId);
		if (typeof input.title !== "string" || !input.title.trim())
			throw new DomainError("INVALID_HYMN_TITLE", "El título es obligatorio.");
		if (typeof input.lyrics !== "string" || !input.lyrics.trim())
			throw new DomainError("INVALID_HYMN_LYRICS", "La letra es obligatoria.");
		const page = validatePositiveInteger(
			input.page,
			"INVALID_HYMN_PAGE",
			"La página debe ser un entero positivo.",
		);
		const originalNumber =
			input.originalNumber == null
				? null
				: validatePositiveInteger(
						input.originalNumber,
						"INVALID_HYMN_NUMBER",
						"El número original debe ser un entero positivo.",
					);
		return new Hymn({
			id,
			categoryId,
			page,
			originalNumber,
			title: input.title.trim(),
			lyrics: input.lyrics,
			tags: normalizeHymnTags(input.tags),
		});
	}

	get id(): string {
		return this.data.id;
	}
	get categoryId(): string {
		return this.data.categoryId;
	}

	withChanges(changes: HymnChanges): Hymn {
		const current = this.data;
		return Hymn.create({
			id: current.id,
			title: changes.title === undefined ? current.title : changes.title,
			lyrics: changes.lyrics === undefined ? current.lyrics : changes.lyrics,
			originalNumber:
				changes.originalNumber === undefined
					? current.originalNumber
					: changes.originalNumber,
			page: changes.page === undefined ? current.page : changes.page,
			categoryId:
				changes.categoryId === undefined
					? current.categoryId
					: changes.categoryId,
			tags: changes.tags === undefined ? current.tags : changes.tags,
		});
	}

	toPrimitives(): HymnData {
		return { ...this.data, tags: [...this.data.tags] };
	}
}
