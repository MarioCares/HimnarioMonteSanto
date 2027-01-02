import { Link } from "@tanstack/react-router";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/shared/frontend/http/api-error";
import { RequestError } from "@/shared/frontend/ui/query-feedback";
import { usePublicHymn } from "../hooks/public-hymnal.queries";
import { PublicCategoryName } from "../public/category-name";
import type { PublicSearch } from "../public/public-search";
export function PublicHymnPage({
	id,
	search,
}: {
	id: string;
	search: PublicSearch;
}) {
	const hymn = usePublicHymn(id);
	const [fontSize, setFontSize] = useState(20);
	return (
		<main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
			<Link
				to="/himnario"
				search={search}
				className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
			>
				<ArrowLeft size={16} aria-hidden="true" />
				Volver al himnario
			</Link>
			{hymn.isPending ? (
				<p role="status" className="py-12">
					Cargando himno…
				</p>
			) : hymn.isError ? (
				hymn.error instanceof ApiError && hymn.error.status === 404 ? (
					<section className="rounded-2xl border bg-card p-8">
						<h1 className="font-display text-3xl">
							Este himno no está disponible.
						</h1>
						<p className="mt-3 text-muted-foreground">
							Puede haber sido eliminado o el enlace es incorrecto.
						</p>
					</section>
				) : (
					<RequestError error={hymn.error} retry={() => void hymn.refetch()} />
				)
			) : (
				<article className="rounded-2xl border bg-card p-6 sm:p-10">
					<header className="border-b pb-7">
						<p className="eyebrow">
							{hymn.data.originalNumber === null
								? "Himno sin número"
								: `Himno ${hymn.data.originalNumber}`}
						</p>
						<h1 className="mt-4 break-words font-display text-3xl leading-tight sm:text-4xl">
							{hymn.data.title}
						</h1>
						<PublicCategoryName id={hymn.data.categoryId} />
						<div className="mt-5 flex flex-wrap gap-2">
							{hymn.data.tags.map((tag) => (
								<Link
									key={tag}
									to="/himnario"
									search={{ q: "", tags: [tag], page: 1 }}
									className="max-w-full break-words rounded-full bg-muted px-3 py-1 text-xs capitalize text-muted-foreground hover:bg-primary/10 hover:text-primary"
								>
									{tag}
								</Link>
							))}
						</div>
					</header>
					<fieldset
						aria-label="Tamaño de la letra"
						className="my-6 flex flex-wrap items-center justify-between gap-3"
					>
						<span className="text-xs text-muted-foreground">
							Ajusta la lectura a tu comodidad
						</span>
						<div className="flex items-center gap-2">
							<Button
								type="button"
								variant="outline"
								size="sm"
								aria-label="Reducir tamaño de letra"
								disabled={fontSize <= 16}
								onClick={() => setFontSize((size) => Math.max(16, size - 2))}
							>
								<Minus size={15} aria-hidden="true" />
								<span aria-hidden="true">A</span>
							</Button>
							<Button
								type="button"
								variant="outline"
								size="sm"
								aria-label="Aumentar tamaño de letra"
								disabled={fontSize >= 32}
								onClick={() => setFontSize((size) => Math.min(32, size + 2))}
							>
								<span aria-hidden="true">A</span>
								<Plus size={15} aria-hidden="true" />
							</Button>
						</div>
					</fieldset>
					<section
						aria-label="Letra del himno"
						className="whitespace-pre-wrap break-words font-display leading-[1.9]"
						style={{ fontSize: `${fontSize}px` }}
					>
						{hymn.data.lyrics}
					</section>
				</article>
			)}
		</main>
	);
}
