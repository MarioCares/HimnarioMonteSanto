import type { Hymn } from "../../domain/entities/hymn.entity";

export type HymnListQuery = {
	page: number;
	pageSize: number;
	search: string;
	categoryId?: string;
	originalNumber?: number;
	title?: string;
	tags: string[];
};
export interface HymnRepository {
	create(hymn: Hymn): Promise<void>;
	findById(id: string): Promise<Hymn | null>;
	update(hymn: Hymn): Promise<boolean>;
	delete(id: string): Promise<boolean>;
	list(query: HymnListQuery): Promise<{ items: Hymn[]; total: number }>;
}
