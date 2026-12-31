import { redirect } from "@tanstack/react-router";
import { authClient } from "../auth-client";
import { safeRedirect } from "./safe-redirect";

export async function requireSession({
	location,
}: {
	location: { href: string };
}) {
	const { data, error } = await authClient.getSession();
	if (error)
		throw new Error("No fue posible comprobar la sesión. Intenta nuevamente.");
	if (!data)
		throw redirect({
			to: "/login",
			search: { redirect: safeRedirect(location.href) },
		});
	return { session: data };
}
