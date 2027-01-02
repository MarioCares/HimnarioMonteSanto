export type ListHymnsInput = {
	page?: number;
	pageSize?: number;
	search?: string;
	categoryId?: string;
	originalNumber?: number;
	title?: string;
	tags?: readonly string[];
};
