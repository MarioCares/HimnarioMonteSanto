import { createFileRoute } from "@tanstack/react-router";
import { CategoriesAdminPage } from "@/modules/hymns/frontend/pages/categories-admin-page";
export const Route = createFileRoute("/_authenticated/admin/categorias")({
	component: () => (
		<CategoriesAdminPage userId={Route.useRouteContext().adminUser.id} />
	),
});
