import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { SessionBoundary } from "@/modules/identity/frontend/session-boundary";
import { SiteHeader } from "@/shared/frontend/ui/site-header";

export const Route = createRootRoute({
	component: RootLayout,
	notFoundComponent: () => (
		<main className="mx-auto max-w-3xl px-6 py-20">
			<h1 className="font-display text-4xl">No encontramos esta página.</h1>
			<Link to="/" className="mt-6 inline-block underline">
				Volver al inicio
			</Link>
		</main>
	),
	errorComponent: ({ reset }) => (
		<main className="mx-auto max-w-3xl px-6 py-20">
			<h1 className="font-display text-4xl">No pudimos cargar la página.</h1>
			<button type="button" onClick={reset} className="mt-6 underline">
				Reintentar
			</button>
		</main>
	),
});
function RootLayout() {
	return (
		<>
			<SessionBoundary />
			<SiteHeader />
			<Outlet />
			<footer className="mx-auto mt-auto flex max-w-6xl justify-between gap-4 px-6 py-8 text-xs text-muted-foreground">
				<span>Himnario MonteSanto</span>
				<span>Unidos en alabanza.</span>
			</footer>
		</>
	);
}
