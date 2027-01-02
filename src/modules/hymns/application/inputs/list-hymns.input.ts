export type ListHymnsInput = {
	page?: number;
	pageSize?: number;
	search?: string;
	categoryId?: string;
	tags?: readonly string[];
};
