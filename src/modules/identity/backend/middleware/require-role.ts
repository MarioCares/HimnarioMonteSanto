import { createMiddleware } from "hono/factory";
import type { AppEnv } from "@/app/backend/app-env";
import { ApplicationError } from "@/shared/application/application-error";
import type { UserRole } from "../../domain/models/authenticated-user";

export function requireRole(allowedRoles: readonly UserRole[]) {
	return createMiddleware<AppEnv>(async (c, next) => {
		const user = c.get("user");
		if (!user)
			throw new ApplicationError(
				"unauthenticated",
				"UNAUTHENTICATED",
				"Inicia sesión para continuar.",
			);
		if (!allowedRoles.includes(user.role))
			throw new ApplicationError(
				"forbidden",
				"FORBIDDEN",
				"No tienes permisos para acceder.",
			);
		await next();
	});
}
