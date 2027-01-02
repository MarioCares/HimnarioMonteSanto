import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/modules/hymns/frontend/components/admin-layout";
import { RequestError } from "@/modules/hymns/frontend/components/catalog-ui";
import { requireAdmin } from "@/modules/identity/frontend/guards/require-admin";
export const Route = createFileRoute("/_authenticated/admin")({
	beforeLoad: requireAdmin,
	component: () => (
		<AdminLayout userId={Route.useRouteContext().adminUser.id} />
	),
	errorComponent: ({ error, reset }) => (
		<main className="mx-auto max-w-3xl px-6 py-16">
			<h1 className="font-display text-3xl">Administración</h1>
			<RequestError error={error} retry={reset} />
			<a className="underline" href="/cuenta">
				Volver a mi cuenta
			</a>
		</main>
	),
});
