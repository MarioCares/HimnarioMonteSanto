// Drizzle puede envolver el error PostgreSQL en `cause`.
export function isHymnCategoryConstraintViolation(error: unknown): boolean {
	let current = error;
	for (let depth = 0; depth < 5; depth++) {
		if (!current || typeof current !== "object") return false;
		if (
			"code" in current &&
			current.code === "23503" &&
			"constraint" in current &&
			current.constraint === "hymns_category_id_categories_id_fk"
		)
			return true;
		current = "cause" in current ? current.cause : undefined;
	}
	return false;
}
