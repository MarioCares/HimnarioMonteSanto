import type { Hymn } from "../../domain/entities/hymn.entity";

export type HymnOutput = {
	id: string;
	originalNumber: number | null;
	title: string;
	lyrics: string;
	page: number;
	categoryId: string;
	tags: string[];
};
export type HymnListOutput = {
	items: HymnOutput[];
	page: number;
	pageSize: number;
	total: number;
};
export function toHymnOutput(hymn: Hymn): HymnOutput {
	return hymn.toPrimitives();
}
