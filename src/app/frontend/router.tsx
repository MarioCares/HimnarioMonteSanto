import { createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";

export const router = createRouter({
	routeTree,
	defaultPendingComponent: () => (
		<p role="status" className="p-8">
			Cargando…
		</p>
	),
});
declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
