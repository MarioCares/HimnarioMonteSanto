import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ZodError } from "zod";
import { EnvironmentError } from "@/app/backend/env";
import { ApplicationError } from "@/shared/application/application-error";
import { failure } from "@/shared/contracts/api-response";
import { DomainError } from "@/shared/domain/domain-error";

const statuses = {
	not_found: 404,
	conflict: 409,
	unauthenticated: 401,
	forbidden: 403,
} as const;

export function handleHttpError(error: Error, c: Context) {
	c.header("Cache-Control", "no-store");
	if (error instanceof EnvironmentError) {
		return c.json(
			failure(
				"SERVICE_UNAVAILABLE",
				"El servicio todavía no está configurado.",
			),
			503,
		);
	}
	if (error instanceof ZodError) {
		return c.json(
			failure(
				"VALIDATION_ERROR",
				"Revisa los datos ingresados.",
				error.flatten(),
			),
			400,
		);
	}
	if (error instanceof ApplicationError) {
		return c.json(failure(error.code, error.message), statuses[error.kind]);
	}
	if (error instanceof DomainError) {
		return c.json(failure(error.code, error.message), 400);
	}
	if (error instanceof HTTPException) {
		const message =
			error.status < 500 ? error.message : "Ocurrió un error interno.";
		return c.json(failure(`HTTP_${error.status}`, message), error.status);
	}
	// No registrar mensajes, SQL, headers ni bindings: pueden contener credenciales.
	console.error("Unhandled request error", {
		name: error.name,
		path: c.req.path,
	});
	return c.json(
		failure("INTERNAL_SERVER_ERROR", "Ocurrió un error interno."),
		500,
	);
}
