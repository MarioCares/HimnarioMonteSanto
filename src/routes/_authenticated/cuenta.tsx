import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "@/modules/identity/frontend/account-page";

export const Route = createFileRoute("/_authenticated/cuenta")({
	component: () => (
		<AccountPage userId={Route.useRouteContext().session.user.id} />
	),
});
