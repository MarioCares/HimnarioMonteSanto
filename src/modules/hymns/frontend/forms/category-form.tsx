import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	type CreateCategoryBody,
	createCategoryBodySchema,
} from "../../contracts/category.contracts";
import { FieldError, RequestError } from "../components/catalog-ui";

const schema = createCategoryBodySchema.extend({
	name: z.string().trim().min(1, "Ingresa el nombre de la categoría."),
});
export function CategoryForm({
	name = "",
	busy,
	error,
	onSubmit,
	onCancel,
}: {
	name?: string;
	busy: boolean;
	error: unknown;
	onSubmit: (body: CreateCategoryBody) => Promise<void>;
	onCancel: () => void;
}) {
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<CreateCategoryBody>({
		resolver: zodResolver(schema),
		defaultValues: { name },
	});
	return (
		<form
			noValidate
			className="space-y-5"
			onSubmit={handleSubmit(async (body) => {
				try {
					await onSubmit(body);
				} catch {
					/* El error se muestra desde la mutación. */
				}
			})}
		>
			<div>
				<Label htmlFor="category-name">Nombre</Label>
				<Input
					id="category-name"
					autoFocus
					className="mt-2"
					{...register("name")}
					aria-invalid={!!errors.name}
					aria-describedby="category-name-error"
					disabled={busy || isSubmitting}
				/>
				<FieldError id="category-name-error" message={errors.name?.message} />
			</div>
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
					{busy || isSubmitting ? "Guardando…" : "Guardar categoría"}
				</Button>
			</div>
		</form>
	);
}
