import { DomainError } from "@/shared/domain/domain-error";
import { validateCategoryId } from "../hymn-validation";

export type CategoryData = { id: string; name: string };
export class Category {
	private constructor(
		readonly id: string,
		readonly name: string,
	) {}
	static create(input: CategoryData): Category {
		const id = validateCategoryId(input.id);
		if (typeof input.name !== "string" || !input.name.trim())
			throw new DomainError(
				"INVALID_CATEGORY_NAME",
				"El nombre de la categoría es obligatorio.",
			);
		return new Category(id, input.name.normalize("NFC").trim());
	}
	toPrimitives(): CategoryData {
		return { id: this.id, name: this.name };
	}
}
