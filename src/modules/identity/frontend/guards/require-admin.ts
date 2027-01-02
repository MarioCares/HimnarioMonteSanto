import { redirect } from "@tanstack/react-router";
import { ApiError } from "@/shared/frontend/http/api-error";
import { safeRedirect } from "./safe-redirect";
export async function requireAdmin({
	location,
}: {
	location: { href: string };
}) {
	try {
		const { getCurrentUser } = await import("../api/current-user.api");
		const user = await getCurrentUser();
		if (user.role !== "admin")
			throw new Error(
				"Esta sección está disponible solo para administradores.",
			);
		return { adminUser: user };
	} catch (error) {
		if (error instanceof ApiError && error.status === 401)
			throw redirect({
				to: "/login",
				search: { redirect: safeRedirect(location.href) },
			});
		throw error;
	}
}
