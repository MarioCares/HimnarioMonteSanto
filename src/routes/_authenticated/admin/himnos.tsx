import { createFileRoute } from "@tanstack/react-router";
import { HymnsAdminPage } from "@/modules/hymns/frontend/pages/hymns-admin-page";
export const Route = createFileRoute("/_authenticated/admin/himnos")({
	component: () => (
		<HymnsAdminPage userId={Route.useRouteContext().adminUser.id} />
	),
});
