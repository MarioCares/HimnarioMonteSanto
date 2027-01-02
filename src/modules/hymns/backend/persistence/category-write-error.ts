import {
	CategoryInUseError,
	CategoryNameConflictError,
} from "../../application/errors/category-crud.errors";
import { isHymnCategoryConstraintViolation } from "./category-constraint";
export function rethrowCategoryWriteError(error: unknown): never {
	if (isHymnCategoryConstraintViolation(error)) throw new CategoryInUseError();
	let current = error;
	for (let depth = 0; depth < 5; depth++) {
		if (!current || typeof current !== "object") break;
		if (
			"code" in current &&
			current.code === "23505" &&
			"constraint" in current &&
			current.constraint === "categories_name_unique"
		)
			throw new CategoryNameConflictError();
		current = "cause" in current ? current.cause : undefined;
	}
	throw error;
}
