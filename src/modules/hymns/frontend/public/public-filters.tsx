import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Pagination, RequestError } from "@/shared/frontend/ui/query-feedback";
import {
	usePublicCategories,
	usePublicCategory,
	usePublicTags,
} from "../hooks/public-hymnal.queries";
import type { PublicSearch } from "./public-search";
export function PublicFilters({
	search,
	onChange,
}: {
	search: PublicSearch;
	onChange: (patch: Partial<PublicSearch>) => void;
}) {
	const id = useId();
	const [categoryText, setCategoryText] = useState("");
	const [categoryPage, setCategoryPage] = useState(1);
	const [tagText, setTagText] = useState("");
	const [tagPage, setTagPage] = useState(1);
	const categories = usePublicCategories({
		search: categoryText,
		page: categoryPage,
		pageSize: 10,
	});
	const category = usePublicCategory(search.categoryId ?? "");
	const tags = usePublicTags({ search: tagText, page: tagPage, pageSize: 10 });
	useEffect(() => {
		if (categories.data && categoryPage > 1 && !categories.data.items.length)
			setCategoryPage(Math.max(1, Math.ceil(categories.data.total / 10)));
	}, [categories.data, categoryPage]);
	useEffect(() => {
		if (tags.data && tagPage > 1 && !tags.data.items.length)
			setTagPage(Math.max(1, Math.ceil(tags.data.total / 10)));
	}, [tags.data, tagPage]);
	function toggle(tag: string) {
		onChange({
			tags: search.tags.includes(tag)
				? search.tags.filter((value) => value !== tag)
				: [...search.tags, tag].sort(),
			page: 1,
		});
	}
	return (
		<aside
			aria-label="Filtros del himnario"
			className="space-y-7 rounded-2xl border bg-card p-5 lg:sticky lg:top-6"
		>
			<div>
				<h2 className="font-semibold">Explora el himnario</h2>
				<p className="mt-1 text-xs leading-relaxed text-muted-foreground">
					Encuentra la alabanza que buscas.
				</p>
			</div>
			<div className="space-y-3">
				<Label htmlFor={`${id}-category`}>Categoría</Label>
				<Input
					aria-label="Buscar categorías"
					placeholder="Buscar categorías…"
					value={categoryText}
					onChange={(event) => {
						setCategoryText(event.target.value);
						setCategoryPage(1);
					}}
				/>
				<select
					id={`${id}-category`}
					className="admin-select"
					value={search.categoryId ?? ""}
					onChange={(event) =>
						onChange({ categoryId: event.target.value || undefined, page: 1 })
					}
				>
					<option value="">Todas las categorías</option>
					{search.categoryId &&
						!categories.data?.items.some(
							(item) => item.id === search.categoryId,
						) && (
							<option value={search.categoryId}>
								{category.data?.name ?? "Categoría seleccionada"}
							</option>
						)}
					{categories.data?.items.map((item) => (
						<option key={item.id} value={item.id}>
							{item.name}
						</option>
					))}
				</select>
				{categories.isPending && (
					<p role="status" className="text-xs text-muted-foreground">
						Cargando categorías…
					</p>
				)}
				{categories.isError && (
					<RequestError
						error={categories.error}
						retry={() => void categories.refetch()}
					/>
				)}
				{category.isError && search.categoryId && (
					<RequestError
						error={category.error}
						retry={() => void category.refetch()}
					/>
				)}
				{categories.data?.total === 0 && (
					<p className="text-xs text-muted-foreground">
						No se encontraron categorías.
					</p>
				)}
				{categories.data && categories.data.total > 10 && (
					<Pagination
						page={categoryPage}
						pageSize={10}
						total={categories.data.total}
						busy={categories.isFetching}
						onPage={setCategoryPage}
					/>
				)}
			</div>
			<fieldset className="space-y-3 border-t pt-5">
				<legend className="pt-5 text-sm font-medium">Etiquetas</legend>
				<Input
					aria-label="Buscar etiquetas"
					placeholder="Buscar etiquetas…"
					value={tagText}
					onChange={(event) => {
						setTagText(event.target.value);
						setTagPage(1);
					}}
				/>
				<p className="text-xs leading-relaxed text-muted-foreground">
					Puedes combinar etiquetas. El himno debe tener todas las
					seleccionadas.
				</p>
				{search.tags.length > 0 && (
					<div className="flex flex-wrap gap-2">
						{search.tags.map((tag) => (
							<Button
								key={tag}
								type="button"
								variant="outline"
								size="sm"
								onClick={() => toggle(tag)}
								aria-label={`Quitar etiqueta ${tag}`}
								className="h-auto min-h-9 max-w-full whitespace-normal break-words text-left capitalize"
							>
								{tag} ×
							</Button>
						))}
					</div>
				)}
				{tags.isPending && (
					<p role="status" className="text-xs text-muted-foreground">
						Cargando etiquetas…
					</p>
				)}
				{tags.isError && (
					<RequestError error={tags.error} retry={() => void tags.refetch()} />
				)}
				<div className="space-y-2">
					{tags.data?.items.map((tag) => (
						<label
							key={tag}
							className="flex cursor-pointer items-center gap-3 rounded-lg py-1 text-sm"
						>
							<input
								type="checkbox"
								className="size-4 shrink-0 accent-primary"
								checked={search.tags.includes(tag)}
								disabled={
									!search.tags.includes(tag) && search.tags.length >= 20
								}
								onChange={() => toggle(tag)}
							/>
							<span className="break-words capitalize">{tag}</span>
						</label>
					))}
				</div>
				{tags.data?.total === 0 && (
					<p className="text-xs text-muted-foreground">
						No se encontraron etiquetas.
					</p>
				)}
				{tags.data && tags.data.total > 10 && (
					<Pagination
						page={tagPage}
						pageSize={10}
						total={tags.data.total}
						busy={tags.isFetching}
						onPage={setTagPage}
					/>
				)}
			</fieldset>
		</aside>
	);
}
