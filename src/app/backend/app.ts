import { Hono } from "hono";
import {
	createCategoryReadCache,
	type OpenCategoryCache,
} from "@/modules/hymns/backend/cache/category-read-cache";
import {
	createHymnReadCache,
	type OpenHymnCache,
} from "@/modules/hymns/backend/cache/hymn-read-cache";
import { createCategoryRoutes } from "@/modules/hymns/backend/routes/categories.routes";
import { createHymnRoutes } from "@/modules/hymns/backend/routes/hymns.routes";
import { identityRoutes } from "@/modules/identity/backend/routes/identity.routes";
import { handleHttpError } from "@/shared/backend/http/error-handler";
import { failure, success } from "@/shared/contracts/api-response";
import type { AppEnv } from "./app-env";
import { type AppServices, composeServices } from "./composition";
import { type RuntimeBindings, validateEnv } from "./env";

export function createApp(
	options: {
		createServices?: (env: RuntimeBindings) => AppServices;
		openHymnCache?: OpenHymnCache;
		openCategoryCache?: OpenCategoryCache;
	} = {},
) {
	const app = new Hono<AppEnv>();
	app.onError(handleHttpError);
	app.notFound((c) =>
		c.json(failure("NOT_FOUND", "La ruta solicitada no existe."), 404),
	);
	// Liveness no requiere base de datos, credenciales ni servicios externos.
	app.get("/api/v1/health", (c) =>
		c.json(success({ status: "ok", service: "himnario-montesanto" })),
	);

	app.use("/api/v1/auth/*", async (c, next) => {
		c.set(
			"services",
			(options.createServices ?? composeServices)(validateEnv(c.env)),
		);
		await next();
	});
	app.use("/api/v1/identity/*", async (c, next) => {
		c.header("Cache-Control", "no-store");
		c.set(
			"services",
			(options.createServices ?? composeServices)(validateEnv(c.env)),
		);
		await next();
	});
	app.use("/api/v1/hymns/*", async (c, next) => {
		c.header("Cache-Control", "no-store");
		c.set(
			"services",
			(options.createServices ?? composeServices)(validateEnv(c.env)),
		);
		await next();
	});
	app.use("/api/v1/categories/*", async (c, next) => {
		c.header("Cache-Control", "no-store");
		c.set(
			"services",
			(options.createServices ?? composeServices)(validateEnv(c.env)),
		);
		await next();
	});
	// Better Auth conserva su contrato nativo para funcionar con su SDK oficial.
	app.all("/api/v1/auth/*", (c) => c.get("services").handleAuth(c.req.raw));
	app.route("/api/v1/identity", identityRoutes);
	app.route(
		"/api/v1/hymns",
		createHymnRoutes(createHymnReadCache({ openCache: options.openHymnCache })),
	);
	app.route(
		"/api/v1/categories",
		createCategoryRoutes(
			createCategoryReadCache({ openCache: options.openCategoryCache }),
		),
	);
	return app;
}
