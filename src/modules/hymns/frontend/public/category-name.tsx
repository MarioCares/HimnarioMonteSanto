import { usePublicCategory } from "../hooks/public-hymnal.queries";
export function PublicCategoryName({ id }: { id: string }) {
	const category = usePublicCategory(id);
	return (
		<p className="mt-2 text-sm text-muted-foreground">
			{category.data?.name ??
				(category.isError ? "Categoría no disponible" : "Cargando categoría…")}
		</p>
	);
}
