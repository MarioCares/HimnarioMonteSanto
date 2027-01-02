import { useQuery } from "@tanstack/react-query";
import { Link, Outlet } from "@tanstack/react-router";
import { BookOpen, FolderOpen, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/modules/identity/frontend/api/current-user.api";
import { authClient } from "@/modules/identity/frontend/auth-client";
import { RequestError } from "./catalog-ui";
export function AdminLayout({ userId }: { userId: string }) {
	const session = authClient.useSession();
	const user = useQuery({
		queryKey: ["identity", "me", userId],
		queryFn: getCurrentUser,
		staleTime: 0,
		refetchOnWindowFocus: true,
		refetchInterval: 60_000,
	});
	if (session.isPending || user.isPending)
		return (
			<p role="status" className="p-8">
				Comprobando acceso…
			</p>
		);
	if (user.isError)
		return (
			<main className="mx-auto max-w-3xl p-8">
				<RequestError error={user.error} retry={() => void user.refetch()} />
				<Link to="/login" search={{}}>
					Ir al inicio de sesión
				</Link>
			</main>
		);
	if (
		session.data?.user.id !== userId ||
		user.data.id !== userId ||
		user.data.role !== "admin"
	)
		return <AdminAccessDenied />;
	return (
		<main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
			<div className="mb-8 flex flex-wrap items-center justify-between gap-3">
				<p className="eyebrow flex items-center gap-2">
					<ShieldCheck size={15} aria-hidden="true" />
					Administración
				</p>
				<span className="text-sm text-muted-foreground">{user.data.name}</span>
			</div>
			<nav
				aria-label="Administración"
				className="mb-9 flex gap-2 border-b pb-4"
			>
				<Link
					to="/admin/himnos"
					className="admin-tab"
					activeProps={{ className: "admin-tab-active" }}
				>
					<BookOpen size={17} aria-hidden="true" />
					Himnos
				</Link>
				<Link
					to="/admin/categorias"
					className="admin-tab"
					activeProps={{ className: "admin-tab-active" }}
				>
					<FolderOpen size={17} aria-hidden="true" />
					Categorías
				</Link>
			</nav>
			<Outlet />
		</main>
	);
}
export function AdminAccessDenied() {
	return (
		<main className="mx-auto max-w-3xl px-6 py-20">
			<p className="eyebrow">Acceso restringido</p>
			<h1 className="mt-4 font-display text-4xl">Solo para administradores.</h1>
			<p className="my-6 text-muted-foreground">
				Tu cuenta no tiene acceso a la administración del himnario.
			</p>
			<Button asChild variant="outline">
				<Link to="/cuenta">Volver a mi cuenta</Link>
			</Button>
		</main>
	);
}
