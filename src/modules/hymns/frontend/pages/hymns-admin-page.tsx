import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { CreateHymnBody, HymnDto } from "../../contracts/hymn.contracts";
import { hymnsApi } from "../api/catalog.api";
import {
	DeleteDialog,
	EditorDialog,
	Pagination,
	RequestError,
	SearchForm,
} from "../components/catalog-ui";
import { CategoryPicker } from "../components/category-picker";
import { HymnForm } from "../forms/hymn-form";
import {
	useCatalogMutation,
	useCategory,
	useHymn,
	useHymns,
} from "../hooks/catalog.queries";
export function HymnsAdminPage({ userId }: { userId: string }) {
	const [text, setText] = useState("");
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [categoryId, setCategoryId] = useState("");
	const [editor, setEditor] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<HymnDto | null>(null);
	const [notice, setNotice] = useState("");
	const list = useHymns(userId, {
		page,
		pageSize: 20,
		search,
		categoryId: categoryId || undefined,
	});
	const remove = useCatalogMutation(userId, hymnsApi.delete);
	useEffect(() => {
		if (list.data && page > 1 && list.data.items.length === 0)
			setPage(Math.max(1, Math.ceil(list.data.total / 20)));
	}, [list.data, page]);
	return (
		<section>
			<div className="flex flex-wrap items-end justify-between gap-5">
				<div>
					<h1 className="font-display text-4xl sm:text-5xl">Himnos</h1>
					<p className="mt-3 text-muted-foreground">
						Cuida y organiza el contenido de nuestro himnario.
					</p>
				</div>
				<Button onClick={() => setEditor("new")}>
					<Plus size={17} aria-hidden="true" />
					Nuevo himno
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
			<div className="my-7 grid items-start gap-5 md:grid-cols-[1.2fr_1fr]">
				<div className="pt-7">
					<SearchForm
						value={text}
						onChange={setText}
						label="Buscar por título o letra"
						onSearch={() => {
							setSearch(text.trim());
							setPage(1);
						}}
					/>
				</div>
				<CategoryPicker
					userId={userId}
					value={categoryId}
					onChange={(id) => {
						setCategoryId(id);
						setPage(1);
					}}
					optional
				/>
			</div>
			{list.isPending ? (
				<p role="status" className="py-12">
					Cargando himnos…
				</p>
			) : list.isError ? (
				<RequestError error={list.error} retry={() => void list.refetch()} />
			) : (
				<>
					<div className="overflow-x-auto rounded-2xl border bg-card">
						<table className="admin-table">
							<caption className="sr-only">Himnos del catálogo</caption>
							<thead>
								<tr>
									<th scope="col">N.º</th>
									<th scope="col">Himno</th>
									<th scope="col">Categoría</th>
									<th scope="col">Página</th>
									<th scope="col" className="text-right">
										Acciones
									</th>
								</tr>
							</thead>
							<tbody>
								{list.data.items.map((hymn) => (
									<tr key={hymn.id}>
										<td className="tabular-nums text-muted-foreground">
											{hymn.originalNumber ?? "—"}
										</td>
										<td>
											<p className="font-medium">{hymn.title}</p>
											<div className="mt-1 flex flex-wrap gap-1">
												{hymn.tags.map((tag) => (
													<span
														key={tag}
														className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground"
													>
														{tag}
													</span>
												))}
											</div>
										</td>
										<td>
											<CategoryName userId={userId} id={hymn.categoryId} />
										</td>
										<td className="tabular-nums">{hymn.page}</td>
										<td>
											<div className="flex justify-end gap-1">
												<Button
													variant="ghost"
													size="sm"
													onClick={() => setEditor(hymn.id)}
													aria-label={`Editar ${hymn.title}`}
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
														setDeleting(hymn);
													}}
													aria-label={`Eliminar ${hymn.title}`}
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
								<BookOpen
									size={30}
									className="mx-auto mb-4 text-primary"
									aria-hidden="true"
								/>
								<p className="font-medium">
									{search || categoryId
										? "No encontramos himnos."
										: "Aún no hay himnos."}
								</p>
								<p className="mt-2 text-sm text-muted-foreground">
									{search || categoryId
										? "Prueba con otra búsqueda o categoría."
										: "Crea una categoría y agrega el primer himno."}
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
				<HymnEditor
					key={editor}
					id={editor}
					userId={userId}
					onClose={() => setEditor(null)}
					onSaved={() => {
						setNotice(
							editor === "new" ? "Himno creado." : "Himno actualizado.",
						);
						setEditor(null);
					}}
				/>
			)}
			{deleting && (
				<DeleteDialog
					name={deleting.title}
					kind="himno"
					busy={remove.isPending}
					error={remove.error}
					onClose={() => setDeleting(null)}
					onDelete={() =>
						remove.mutate(deleting.id, {
							onSuccess: () => {
								setNotice("Himno eliminado.");
								setDeleting(null);
							},
						})
					}
				/>
			)}
		</section>
	);
}
function CategoryName({ id, userId }: { id: string; userId: string }) {
	const query = useCategory(userId, id);
	return (
		<span className="text-sm text-muted-foreground">
			{query.data?.name ??
				(query.isError ? "Categoría no disponible" : "Cargando…")}
		</span>
	);
}
function HymnEditor({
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
	const detail = useHymn(userId, id === "new" ? "" : id);
	const save = useCatalogMutation(userId, (body: CreateHymnBody) =>
		id === "new" ? hymnsApi.create(body) : hymnsApi.update(id, body),
	);
	return (
		<EditorDialog
			title={id === "new" ? "Nuevo himno" : "Editar himno"}
			description="Completa los datos y conserva el formato de las estrofas."
			onClose={onClose}
			busy={save.isPending}
		>
			{id !== "new" && detail.isPending ? (
				<p role="status">Cargando himno…</p>
			) : id !== "new" && detail.isError ? (
				<RequestError
					error={detail.error}
					retry={() => void detail.refetch()}
				/>
			) : (
				<HymnForm
					userId={userId}
					hymn={detail.data}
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
