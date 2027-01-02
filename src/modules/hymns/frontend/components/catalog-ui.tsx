import { Search, X } from "lucide-react";
import { Dialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
export function SearchForm({
	value,
	onChange,
	onSearch,
	label = "Buscar por nombre",
}: {
	value: string;
	onChange: (value: string) => void;
	onSearch: () => void;
	label?: string;
}) {
	return (
		<form
			className="flex w-full gap-2 sm:max-w-md"
			onSubmit={(event) => {
				event.preventDefault();
				onSearch();
			}}
		>
			<div className="relative min-w-0 flex-1">
				<Search
					size={17}
					className="absolute left-3 top-3.5 text-muted-foreground"
					aria-hidden="true"
				/>
				<Input
					aria-label={label}
					placeholder={label}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					className="pl-10"
				/>
			</div>
			<Button type="submit" variant="outline">
				Buscar
			</Button>
		</form>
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
export function EditorDialog({
	title,
	description,
	children,
	onClose,
	busy = false,
}: {
	title: string;
	description: string;
	children: ReactNode;
	onClose: () => void;
	busy?: boolean;
}) {
	return (
		<Dialog.Root
			open
			onOpenChange={(open) => {
				if (!open && !busy) onClose();
			}}
		>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-sm" />
				<Dialog.Content
					onInteractOutside={(event) => event.preventDefault()}
					onEscapeKeyDown={(event) => {
						if (busy) event.preventDefault();
					}}
					className="fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border bg-card p-5 shadow-2xl sm:p-8"
				>
					<Dialog.Title className="pr-10 font-display text-3xl">
						{title}
					</Dialog.Title>
					<Dialog.Description className="mb-6 mt-2 text-sm text-muted-foreground">
						{description}
					</Dialog.Description>
					<Dialog.Close asChild>
						<Button
							type="button"
							variant="ghost"
							size="sm"
							disabled={busy}
							className="absolute right-4 top-4"
							aria-label="Cerrar"
						>
							<X size={18} />
						</Button>
					</Dialog.Close>
					{children}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
export function DeleteDialog({
	name,
	kind,
	busy,
	error,
	onClose,
	onDelete,
}: {
	name: string;
	kind: "himno" | "categoría";
	busy: boolean;
	error: unknown;
	onClose: () => void;
	onDelete: () => void;
}) {
	return (
		<EditorDialog
			title={`Eliminar ${kind}`}
			description="Esta acción es permanente."
			onClose={onClose}
			busy={busy}
		>
			<p className="break-words">
				¿Quieres eliminar <strong>«{name}»</strong>?
			</p>
			{kind === "categoría" && (
				<p className="mt-3 text-sm text-muted-foreground">
					Solo puedes eliminar categorías que no tengan himnos asociados.
				</p>
			)}
			{!!error && <RequestError error={error} />}
			<div className="mt-6 flex justify-end gap-3">
				<Button
					type="button"
					variant="outline"
					disabled={busy}
					onClick={onClose}
				>
					Cancelar
				</Button>
				<Button
					type="button"
					className="bg-destructive hover:bg-destructive/90"
					disabled={busy}
					onClick={onDelete}
				>
					{busy ? "Eliminando…" : "Eliminar definitivamente"}
				</Button>
			</div>
		</EditorDialog>
	);
}
export function FieldError({ id, message }: { id: string; message?: string }) {
	return message ? (
		<p id={id} role="alert" className="mt-1 text-sm text-destructive">
			{message}
		</p>
	) : null;
}
