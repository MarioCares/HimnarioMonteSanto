import { createFileRoute } from "@tanstack/react-router";
import { safeRedirect } from "@/modules/identity/frontend/guards/safe-redirect";
import { LoginPage } from "@/modules/identity/frontend/login/login-page";

export const Route = createFileRoute("/login")({
	validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
		search.redirect === undefined
			? {}
			: { redirect: safeRedirect(search.redirect) },
	component: () => <LoginPage redirectTo={Route.useSearch().redirect} />,
});
