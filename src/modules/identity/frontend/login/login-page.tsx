import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { authClient } from "../auth-client";
import { safeRedirect } from "../guards/safe-redirect";
import type { LoginValues } from "./login.schema";
import { LoginForm } from "./login-form";

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
	const navigate = useNavigate();
	const router = useRouter();
	const queryClient = useQueryClient();

	async function signIn(values: LoginValues) {
		const { error } = await authClient.signIn.email(values);
		if (error)
			throw new Error(error.message ?? "No fue posible iniciar sesión.");
		queryClient.clear();
		await router.invalidate();
		await navigate({ to: safeRedirect(redirectTo), replace: true });
	}
	return (
		<main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-6 py-16">
			<Link
				to="/"
				className="mb-10 flex items-center gap-2 text-sm text-muted-foreground"
			>
				<ArrowLeft size={16} aria-hidden="true" />
				Volver al inicio
			</Link>
			<p className="eyebrow">Himnario MonteSanto</p>
			<h1 className="mt-3 font-display text-4xl">Bienvenido de nuevo.</h1>
			<p className="mb-8 mt-3 text-muted-foreground">
				Ingresa con tu cuenta para continuar.
			</p>
			<LoginForm onSubmit={signIn} />
			<p className="mt-6 text-center text-sm text-muted-foreground">
				Si necesitas una cuenta, contacta al administrador.
			</p>
		</main>
	);
}
