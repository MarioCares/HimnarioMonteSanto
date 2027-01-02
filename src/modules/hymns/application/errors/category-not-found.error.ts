import { ApplicationError } from "@/shared/application/application-error";

export class CategoryNotFoundError extends ApplicationError {
	constructor() {
		super(
			"not_found",
			"HYMN_CATEGORY_NOT_FOUND",
			"La categoría indicada no existe.",
		);
	}
}
