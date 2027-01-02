export type CreateHymnInput = {
	originalNumber?: number | null;
	title: string;
	lyrics: string;
	page: number;
	categoryId: string;
	tags?: readonly string[];
};
