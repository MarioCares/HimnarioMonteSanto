import { Link } from "@tanstack/react-router";
import {
	ArrowUpRight,
	BookOpen,
	Search,
	SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pagination, RequestError } from "@/shared/frontend/ui/query-feedback";
import { usePublicHymns } from "../hooks/public-hymnal.queries";
import { PublicCategoryName } from "../public/category-name";
import { PublicFilters } from "../public/public-filters";
import { emptyPublicSearch, type PublicSearch } from "../public/public-search";
export function PublicHymnalPage({
	search,
	onChange,
}: {
	search: PublicSearch;
	onChange: (patch: Partial<PublicSearch>) => void;
}) {
	const [text, setText] = useState(search.q);
	const [resetKey, setResetKey] = useState(0);
	const [filtersOpen, setFiltersOpen] = useState(false);
	const hymns = usePublicHymns(search);
	useEffect(() => setText(search.q), [search.q]);
	useEffect(() => {
		if (hymns.data && search.page > 1 && hymns.data.items.length === 0)
			onChange({ page: Math.max(1, Math.ceil(hymns.data.total / 20)) });
	}, [hymns.data, search.page, onChange]);
	const active = !!search.q || !!search.categoryId || search.tags.length > 0;
	function clear() {
		setText("");
		setResetKey((key) => key + 1);
		onChange({ ...emptyPublicSearch, categoryId: undefined });
	}
	return (
		<main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
			<div className="mb-9">
				<p className="eyebrow">Nuestra voz, nuestra alabanza</p>
				<h1 className="mt-3 font-display text-5xl tracking-tight sm:text-6xl">
					El himnario de <span className="text-primary">MonteSanto.</span>
				</h1>
				<p className="mt-4 max-w-2xl text-muted-foreground">
					Busca un himno, encuentra sus palabras y cantemos con un mismo sentir.
				</p>
			</div>
			<search>
				<form
					className="mb-9 flex flex-wrap gap-3 rounded-2xl border bg-card p-3 shadow-sm"
					onSubmit={(event) => {
						event.preventDefault();
						onChange({ q: text.trim(), page: 1 });
					}}
				>
					<div className="relative min-w-0 flex-1">
						<Search
							size={19}
							className="absolute left-3 top-3.5 text-muted-foreground"
							aria-hidden="true"
						/>
						<Input
							aria-label="Buscar por número o título"
							placeholder="Número o título del himno"
							value={text}
							onChange={(event) => setText(event.target.value)}
							className="border-0 bg-transparent pl-11 shadow-none"
							maxLength={200}
						/>
					</div>
					<Button type="submit">Buscar himno</Button>
				</form>
			</search>
			<div className="grid items-start gap-7 lg:grid-cols-[17rem_1fr]">
				<div className="lg:hidden">
					<Button
						type="button"
						variant="outline"
						aria-expanded={filtersOpen}
						aria-controls="public-filters"
						onClick={() => setFiltersOpen((open) => !open)}
					>
						<SlidersHorizontal size={16} aria-hidden="true" />
						{filtersOpen ? "Ocultar filtros" : "Mostrar filtros"}
					</Button>
				</div>
				<div
					id="public-filters"
					className={filtersOpen ? "block" : "hidden lg:block"}
				>
					<PublicFilters key={resetKey} search={search} onChange={onChange} />
				</div>
				<section aria-label="Resultados de himnos" className="min-w-0">
					<div className="mb-5 flex flex-wrap items-center justify-between gap-3">
						<h2 className="flex items-center gap-2 text-sm font-medium">
							<BookOpen size={17} aria-hidden="true" />
							{hymns.data
								? `${hymns.data.total} ${hymns.data.total === 1 ? "himno" : "himnos"}`
								: "Himnos"}
						</h2>
						{active && (
							<Button type="button" variant="ghost" size="sm" onClick={clear}>
								<SlidersHorizontal size={15} aria-hidden="true" />
								Limpiar búsqueda y filtros
							</Button>
						)}
					</div>
					{hymns.isPending ? (
						<p
							role="status"
							className="rounded-2xl border bg-card p-10 text-center text-muted-foreground"
						>
							Buscando himnos…
						</p>
					) : hymns.isError ? (
						<RequestError
							error={hymns.error}
							retry={() => void hymns.refetch()}
						/>
					) : (
						<>
							<div className="grid gap-4 sm:grid-cols-2">
								{hymns.data.items.map((hymn) => (
									<Link
										key={hymn.id}
										to="/himnario/$hymnId"
										params={{ hymnId: hymn.id }}
										search={search}
										className="group flex min-w-0 flex-col rounded-2xl border bg-card p-5 transition-colors hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-primary"
									>
										<div className="mb-4 flex items-center justify-between gap-3">
											<span className="rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-primary">
												{hymn.originalNumber === null
													? "Sin número"
													: `N.º ${hymn.originalNumber}`}
											</span>
											<ArrowUpRight
												size={18}
												className="shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
												aria-hidden="true"
											/>
										</div>
										<h3 className="break-words font-display text-xl leading-snug sm:text-2xl">
											{hymn.title}
										</h3>
										<PublicCategoryName id={hymn.categoryId} />
										<div className="mt-auto flex flex-wrap gap-1.5 pt-5">
											{hymn.tags.map((tag) => (
												<span
													key={tag}
													className="max-w-full break-words rounded-full bg-muted px-2.5 py-1 text-xs capitalize text-muted-foreground"
												>
													{tag}
												</span>
											))}
										</div>
										<span className="mt-5 text-sm font-medium text-primary">
											Leer letra
										</span>
									</Link>
								))}
							</div>
							{hymns.data.items.length === 0 && (
								<div className="rounded-2xl border bg-card px-6 py-16 text-center">
									<BookOpen
										size={35}
										className="mx-auto mb-5 text-primary"
										aria-hidden="true"
									/>
									<h3 className="font-display text-2xl">
										{active
											? "No encontramos himnos."
											: "El himnario aún está vacío."}
									</h3>
									<p className="mt-3 text-sm text-muted-foreground">
										{active
											? "Prueba otro número, título o combinación de filtros."
											: "Los himnos aparecerán aquí cuando estén disponibles."}
									</p>
									{active && (
										<Button
											type="button"
											variant="outline"
											className="mt-5"
											onClick={clear}
										>
											Ver todos los himnos
										</Button>
									)}
								</div>
							)}
							<Pagination
								page={search.page}
								pageSize={20}
								total={hymns.data.total}
								busy={hymns.isFetching}
								onPage={(page) => onChange({ page })}
							/>
						</>
					)}
				</section>
			</div>
		</main>
	);
}
