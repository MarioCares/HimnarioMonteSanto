import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "./auth-client";
import { useCurrentUser } from "./hooks/use-current-user";

export function AccountPage({ userId }: { userId: string }) {
	const user = useCurrentUser(userId);
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const router = useRouter();
	const [isSigningOut, setIsSigningOut] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function signOut() {
		setIsSigningOut(true);
		setError(null);
		try {
			const result = await authClient.signOut();
			if (result.error)
				throw new Error(
					result.error.message ?? "No fue posible cerrar sesión.",
				);
			queryClient.clear();
			await router.invalidate();
			await navigate({ to: "/login", search: {}, replace: true });
		} catch (cause) {
			setError(
				cause instanceof Error
					? cause.message
					: "No fue posible cerrar sesión.",
			);
		} finally {
			setIsSigningOut(false);
		}
	}

	return (
		<main className="mx-auto max-w-3xl px-6 py-20">
			<p className="eyebrow">Tu cuenta</p>
			<h1 className="mt-3 font-display text-4xl">Tu espacio en MonteSanto.</h1>
			{user.isPending ? (
				<p role="status" className="mt-8">
					Cargando tu cuenta…
				</p>
			) : user.isError ? (
				<div className="mt-8">
					<p role="alert">{user.error.message}</p>
					<Button
						variant="outline"
						onClick={() => void user.refetch()}
						className="mt-4"
					>
						Reintentar
					</Button>
				</div>
			) : (
				<dl className="my-8 grid gap-6 rounded-2xl border border-border bg-card p-8 sm:grid-cols-2">
					<div>
						<dt className="text-sm text-muted-foreground">Nombre</dt>
						<dd className="mt-1 font-medium">{user.data.name}</dd>
					</div>
					<div>
						<dt className="text-sm text-muted-foreground">Correo</dt>
						<dd className="mt-1 break-all font-medium">{user.data.email}</dd>
					</div>
					<div>
						<dt className="text-sm text-muted-foreground">Perfil</dt>
						<dd className="mt-1 font-medium">
							{user.data.role === "admin" ? "Administrador" : "Miembro"}
						</dd>
					</div>
				</dl>
			)}
			{user.data?.role === "admin" && (
				<Button asChild className="mr-3 mt-6">
					<Link to="/admin/himnos">Administrar himnario</Link>
				</Button>
			)}
			{error && (
				<p role="alert" className="my-4 text-destructive">
					{error}
				</p>
			)}
			<Button
				variant="outline"
				className="mt-6"
				disabled={isSigningOut}
				onClick={() => void signOut()}
			>
				{isSigningOut ? "Cerrando sesión…" : "Cerrar sesión"}
			</Button>
		</main>
	);
}
