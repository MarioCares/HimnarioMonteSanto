import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreateHymnBody, HymnDto } from "../../contracts/hymn.contracts";
import { FieldError, RequestError } from "../components/catalog-ui";
import { CategoryPicker } from "../components/category-picker";
import {
	type HymnFormValues,
	hymnFormDefaults,
	hymnFormSchema,
	toHymnBody,
} from "./hymn-form.schema";
export function HymnForm({
	userId,
	hymn,
	onSubmit,
	onCancel,
	busy,
	error,
}: {
	userId: string;
	hymn?: HymnDto;
	onSubmit: (body: CreateHymnBody) => Promise<void>;
	onCancel: () => void;
	busy: boolean;
	error: unknown;
}) {
	const {
		register,
		control,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<HymnFormValues>({
		resolver: zodResolver(hymnFormSchema),
		defaultValues: hymnFormDefaults(hymn),
	});
	return (
		<form
			noValidate
			onSubmit={handleSubmit(async (values) => {
				try {
					await onSubmit(toHymnBody(values));
				} catch {
					/* La mutación conserva el error para mostrarlo sin perder el formulario. */
				}
			})}
			className="space-y-5"
		>
			<fieldset
				disabled={busy || isSubmitting}
				className="space-y-5 disabled:opacity-70"
			>
				<div>
					<Label htmlFor="hymn-title">Título</Label>
					<Input
						id="hymn-title"
						{...register("title")}
						aria-invalid={!!errors.title}
						aria-describedby="hymn-title-error"
						className="mt-2"
						autoFocus
					/>
					<FieldError id="hymn-title-error" message={errors.title?.message} />
				</div>
				<div className="grid gap-4 sm:grid-cols-2">
					{(
						[
							["originalNumber", "Número original (opcional)"],
							["page", "Página"],
						] as const
					).map(([name, label]) => (
						<div key={name}>
							<Label htmlFor={`hymn-${name}`}>{label}</Label>
							<Input
								id={`hymn-${name}`}
								inputMode="numeric"
								{...register(name)}
								aria-invalid={!!errors[name]}
								aria-describedby={`hymn-${name}-error`}
								className="mt-2"
							/>
							<FieldError
								id={`hymn-${name}-error`}
								message={errors[name]?.message}
							/>
						</div>
					))}
				</div>
				<Controller
					name="categoryId"
					control={control}
					render={({ field }) => (
						<CategoryPicker
							userId={userId}
							value={field.value}
							onChange={field.onChange}
							error={errors.categoryId?.message}
						/>
					)}
				/>
				<div>
					<Label htmlFor="hymn-lyrics">Letra</Label>
					<textarea
						id="hymn-lyrics"
						rows={10}
						{...register("lyrics")}
						aria-invalid={!!errors.lyrics}
						aria-describedby="hymn-lyrics-error"
						className="admin-textarea mt-2 leading-relaxed"
					/>
					<FieldError id="hymn-lyrics-error" message={errors.lyrics?.message} />
					<p className="mt-1 text-xs text-muted-foreground">
						Los saltos de línea y espacios de la letra se conservan.
					</p>
				</div>
				<div>
					<Label htmlFor="hymn-tags">Etiquetas (una por línea)</Label>
					<textarea
						id="hymn-tags"
						rows={3}
						{...register("tags")}
						className="admin-textarea mt-2"
					/>
				</div>
			</fieldset>
			{!!error && <RequestError error={error} />}
			<div className="flex justify-end gap-3 border-t pt-5">
				<Button
					type="button"
					variant="outline"
					onClick={onCancel}
					disabled={busy || isSubmitting}
				>
					Cancelar
				</Button>
				<Button type="submit" disabled={busy || isSubmitting}>
					{busy || isSubmitting ? "Guardando…" : "Guardar himno"}
				</Button>
			</div>
		</form>
	);
}
