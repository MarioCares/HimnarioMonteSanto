import { FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	CategoryDto,
	CreateCategoryBody,
} from "../../contracts/category.contracts";
import { categoriesApi } from "../api/catalog.api";
import {
	DeleteDialog,
	EditorDialog,
	Pagination,
	RequestError,
	SearchForm,
} from "../components/catalog-ui";
import { CategoryForm } from "../forms/category-form";
import {
	useCatalogMutation,
	useCategories,
	useCategory,
} from "../hooks/catalog.queries";
export function CategoriesAdminPage({ userId }: { userId: string }) {
	const [text, setText] = useState("");
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [editor, setEditor] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<CategoryDto | null>(null);
	const [notice, setNotice] = useState("");
	const list = useCategories(userId, { page, pageSize: 20, search });
	const remove = useCatalogMutation(userId, categoriesApi.delete);
	useEffect(() => {
		if (list.data && page > 1 && list.data.items.length === 0)
			setPage(Math.max(1, Math.ceil(list.data.total / 20)));
	}, [list.data, page]);
	return (
		<section>
			<div className="flex flex-wrap items-end justify-between gap-5">
				<div>
					<h1 className="font-display text-4xl sm:text-5xl">Categorías</h1>
					<p className="mt-3 text-muted-foreground">
						Organiza los himnos en un catálogo claro y fácil de recorrer.
					</p>
				</div>
				<Button onClick={() => setEditor("new")}>
					<Plus size={17} aria-hidden="true" />
					Nueva categoría
				</Button>
			</div>
			{notice && (
				<p
					role="status"
					className="mt-5 rounded-lg bg-primary/10 p-3 text-sm text-primary"
				>
					{notice}
				</p>
			)}
			<div className="my-7">
				<SearchForm
					value={text}
					onChange={setText}
					onSearch={() => {
						setSearch(text.trim());
						setPage(1);
					}}
				/>
			</div>
			{list.isPending ? (
				<p role="status" className="py-12">
					Cargando categorías…
				</p>
			) : list.isError ? (
				<RequestError error={list.error} retry={() => void list.refetch()} />
			) : (
				<>
					<div className="overflow-x-auto rounded-2xl border bg-card">
						<table className="admin-table">
							<caption className="sr-only">Categorías del himnario</caption>
							<thead>
								<tr>
									<th scope="col">Nombre</th>
									<th scope="col" className="text-right">
										Acciones
									</th>
								</tr>
							</thead>
							<tbody>
								{list.data.items.map((category) => (
									<tr key={category.id}>
										<td>
											<div className="flex items-center gap-3 font-medium">
												<FolderOpen
													size={18}
													className="shrink-0 text-primary"
													aria-hidden="true"
												/>
												{category.name}
											</div>
										</td>
										<td>
											<div className="flex justify-end gap-1">
												<Button
													variant="ghost"
													size="sm"
													onClick={() => setEditor(category.id)}
													aria-label={`Editar ${category.name}`}
												>
													<Pencil size={16} aria-hidden="true" />
													<span className="hidden sm:inline">Editar</span>
												</Button>
												<Button
													variant="ghost"
													size="sm"
													className="text-destructive"
													onClick={() => {
														remove.reset();
														setDeleting(category);
													}}
													aria-label={`Eliminar ${category.name}`}
												>
													<Trash2 size={16} aria-hidden="true" />
													<span className="hidden sm:inline">Eliminar</span>
												</Button>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
						{list.data.items.length === 0 && (
							<div className="px-6 py-14 text-center">
								<FolderOpen
									size={30}
									className="mx-auto mb-4 text-primary"
									aria-hidden="true"
								/>
								<p className="font-medium">
									{search
										? "No encontramos categorías."
										: "Aún no hay categorías."}
								</p>
								<p className="mt-2 text-sm text-muted-foreground">
									{search
										? "Prueba con otro nombre."
										: "Crea la primera para comenzar a agregar himnos."}
								</p>
							</div>
						)}
					</div>
					<Pagination
						page={page}
						pageSize={20}
						total={list.data.total}
						busy={list.isFetching}
						onPage={setPage}
					/>
				</>
			)}
			{editor && (
				<CategoryEditor
					key={editor}
					id={editor}
					userId={userId}
					onClose={() => setEditor(null)}
					onSaved={() => {
						setNotice(
							editor === "new" ? "Categoría creada." : "Categoría actualizada.",
						);
						setEditor(null);
					}}
				/>
			)}
			{deleting && (
				<DeleteDialog
					name={deleting.name}
					kind="categoría"
					busy={remove.isPending}
					error={remove.error}
					onClose={() => setDeleting(null)}
					onDelete={() =>
						remove.mutate(deleting.id, {
							onSuccess: () => {
								setNotice("Categoría eliminada.");
								setDeleting(null);
							},
						})
					}
				/>
			)}
		</section>
	);
}
function CategoryEditor({
	id,
	userId,
	onClose,
	onSaved,
}: {
	id: string;
	userId: string;
	onClose: () => void;
	onSaved: () => void;
}) {
	const detail = useCategory(userId, id === "new" ? "" : id);
	const save = useCatalogMutation(userId, (body: CreateCategoryBody) =>
		id === "new" ? categoriesApi.create(body) : categoriesApi.update(id, body),
	);
	return (
		<EditorDialog
			title={id === "new" ? "Nueva categoría" : "Editar categoría"}
			description="El nombre debe ser único dentro del himnario."
			onClose={onClose}
			busy={save.isPending}
		>
			{id !== "new" && detail.isPending ? (
				<p role="status">Cargando categoría…</p>
			) : id !== "new" && detail.isError ? (
				<RequestError
					error={detail.error}
					retry={() => void detail.refetch()}
				/>
			) : (
				<CategoryForm
					name={detail.data?.name}
					busy={save.isPending}
					error={save.error}
					onCancel={onClose}
					onSubmit={async (body) => {
						await save.mutateAsync(body);
						onSaved();
					}}
				/>
			)}
		</EditorDialog>
	);
}
