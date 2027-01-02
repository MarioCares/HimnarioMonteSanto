import { useEffect, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCategories, useCategory } from "../hooks/catalog.queries";
import { Pagination, RequestError } from "./catalog-ui";
export function CategoryPicker({
	userId,
	value,
	onChange,
	optional = false,
	error,
}: {
	userId: string;
	value: string;
	onChange: (id: string) => void;
	optional?: boolean;
	error?: string;
}) {
	const id = useId();
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const list = useCategories(userId, { search, page, pageSize: 20 });
	useEffect(() => {
		if (list.data && page > 1 && list.data.items.length === 0)
			setPage(Math.max(1, Math.ceil(list.data.total / 20)));
	}, [list.data, page]);
	const current = useCategory(userId, value);
	const items = list.data?.items ?? [];
	return (
		<div className="space-y-2">
			<Label htmlFor={id}>
				{optional ? "Filtrar por categoría" : "Categoría"}
			</Label>
			<Input
				aria-label="Buscar categorías disponibles"
				placeholder="Buscar categorías…"
				value={search}
				onChange={(event) => {
					setSearch(event.target.value);
					setPage(1);
				}}
			/>
			<select
				id={id}
				className="admin-select"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				aria-invalid={!!error}
				aria-describedby={error ? `${id}-error` : undefined}
			>
				<option value="">
					{optional ? "Todas las categorías" : "Selecciona una categoría"}
				</option>
				{value && !items.some((item) => item.id === value) && (
					<option value={value}>
						{current.data?.name ?? "Categoría seleccionada"}
					</option>
				)}
				{items.map((item) => (
					<option key={item.id} value={item.id}>
						{item.name}
					</option>
				))}
			</select>
			{error && (
				<p id={`${id}-error`} role="alert" className="text-sm text-destructive">
					{error}
				</p>
			)}
			{list.isPending && (
				<p role="status" className="text-sm text-muted-foreground">
					Cargando categorías…
				</p>
			)}
			{list.isError && (
				<RequestError error={list.error} retry={() => void list.refetch()} />
			)}
			{current.isError && value && (
				<RequestError
					error={current.error}
					retry={() => void current.refetch()}
				/>
			)}
			{list.data && list.data.total === 0 && (
				<p className="text-sm text-muted-foreground">
					No hay categorías para esta búsqueda.
					{!optional && " Puedes crear una en la sección Categorías."}
				</p>
			)}
			{list.data && list.data.total > 20 && (
				<Pagination
					page={page}
					pageSize={20}
					total={list.data.total}
					busy={list.isFetching}
					onPage={setPage}
				/>
			)}
		</div>
	);
}
