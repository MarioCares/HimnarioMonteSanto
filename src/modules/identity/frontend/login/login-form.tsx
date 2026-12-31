import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type LoginValues, loginSchema } from "./login.schema";

type LoginFormProps = { onSubmit(values: LoginValues): Promise<void> };

export function LoginForm({ onSubmit }: LoginFormProps) {
	const [error, setError] = useState<string | null>(null);
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

	async function submit(values: LoginValues) {
		setError(null);
		try {
			await onSubmit(values);
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message
					: "No fue posible iniciar sesión.",
			);
		}
	}

	return (
		<form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
			<div className="space-y-2">
				<Label htmlFor="email">Correo electrónico</Label>
				<Input
					id="email"
					type="email"
					autoComplete="username"
					aria-invalid={!!errors.email}
					aria-describedby={errors.email ? "email-error" : undefined}
					{...register("email")}
				/>
				{errors.email && (
					<p id="email-error" role="alert" className="text-sm text-destructive">
						{errors.email.message}
					</p>
				)}
			</div>
			<div className="space-y-2">
				<Label htmlFor="password">Contraseña</Label>
				<Input
					id="password"
					type="password"
					autoComplete="current-password"
					aria-invalid={!!errors.password}
					aria-describedby={errors.password ? "password-error" : undefined}
					{...register("password")}
				/>
				{errors.password && (
					<p
						id="password-error"
						role="alert"
						className="text-sm text-destructive"
					>
						{errors.password.message}
					</p>
				)}
			</div>
			{error && (
				<p
					role="alert"
					className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
				>
					{error}
				</p>
			)}
			<Button type="submit" disabled={isSubmitting} className="w-full">
				{isSubmitting ? "Ingresando…" : "Ingresar"}
			</Button>
		</form>
	);
}
