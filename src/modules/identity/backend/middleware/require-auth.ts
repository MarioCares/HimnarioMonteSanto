import { createMiddleware } from "hono/factory";
import type { AppEnv } from "@/app/backend/app-env";
import { ApplicationError } from "@/shared/application/application-error";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
	const user = await c.get("services").sessions.getCurrentUser(c.req.header());
	if (!user)
		throw new ApplicationError(
			"unauthenticated",
			"UNAUTHENTICATED",
			"Inicia sesión para continuar.",
		);
	c.set("user", user);
	await next();
});
