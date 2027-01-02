import { DomainError } from "@/shared/domain/domain-error";

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateHymnId(value: string): string {
	return validateId(
		value,
		"INVALID_HYMN_ID",
		"El identificador del himno no es válido.",
	);
}

export function validateCategoryId(value: string): string {
	return validateId(
		value,
		"INVALID_CATEGORY_ID",
		"El identificador de categoría no es válido.",
	);
}

function validateId(value: string, code: string, message: string): string {
	if (typeof value !== "string" || !uuidPattern.test(value))
		throw new DomainError(code, message);
	return value.toLowerCase();
}

export function validatePositiveInteger(
	value: number,
	code: string,
	message: string,
): number {
	if (!Number.isInteger(value) || value < 1 || value > 2_147_483_647)
		throw new DomainError(code, message);
	return value;
}

export function normalizeHymnTags(tags: readonly string[] = []): string[] {
	if (
		!Array.isArray(tags) ||
		tags.some((tag) => typeof tag !== "string" || !tag.trim())
	) {
		throw new DomainError(
			"INVALID_HYMN_TAGS",
			"Las etiquetas deben ser textos no vacíos.",
		);
	}
	return [
		...new Set(
			tags.map((tag) => tag.normalize("NFC").trim().toLocaleLowerCase("es")),
		),
	];
}
