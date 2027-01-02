import { Button } from "@/components/ui/button";
export function RequestError({
	error,
	retry,
}: {
	error: unknown;
	retry?: () => void;
}) {
	return (
		<div
			role="alert"
			className="my-4 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"
		>
			<p>
				{error instanceof Error
					? error.message
					: "No fue posible completar la solicitud."}
			</p>
			{retry && (
				<Button
					type="button"
					size="sm"
					variant="outline"
					className="mt-3"
					onClick={retry}
				>
					Reintentar
				</Button>
			)}
		</div>
	);
}
export function Pagination({
	page,
	pageSize,
	total,
	busy,
	onPage,
}: {
	page: number;
	pageSize: number;
	total: number;
	busy?: boolean;
	onPage: (page: number) => void;
}) {
	const pages = Math.max(1, Math.ceil(total / pageSize));
	return (
		<div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
			<p className="text-muted-foreground">
				{total} {total === 1 ? "registro" : "registros"} · Página {page} de{" "}
				{pages}
			</p>
			<div className="flex gap-2">
				<Button
					type="button"
					size="sm"
					variant="outline"
					disabled={page <= 1 || busy}
					onClick={() => onPage(page - 1)}
				>
					Anterior
				</Button>
				<Button
					type="button"
					size="sm"
					variant="outline"
					disabled={page >= pages || busy}
					onClick={() => onPage(page + 1)}
				>
					Siguiente
				</Button>
			</div>
		</div>
	);
}
