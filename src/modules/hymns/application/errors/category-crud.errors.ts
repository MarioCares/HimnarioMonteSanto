import { ApplicationError } from "@/shared/application/application-error";
export class CategoryNotFoundError extends ApplicationError {
	constructor() {
		super("not_found", "CATEGORY_NOT_FOUND", "La categoría no existe.");
	}
}
export class CategoryNameConflictError extends ApplicationError {
	constructor() {
		super(
			"conflict",
			"CATEGORY_NAME_CONFLICT",
			"Ya existe una categoría con ese nombre.",
		);
	}
}
export class CategoryInUseError extends ApplicationError {
	constructor() {
		super(
			"conflict",
			"CATEGORY_IN_USE",
			"La categoría tiene himnos asociados y no puede eliminarse.",
		);
	}
}
