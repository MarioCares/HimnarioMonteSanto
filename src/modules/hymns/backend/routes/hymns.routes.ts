import { Hono } from "hono";
import type { AppEnv } from "@/app/backend/app-env";
import { requireAuth } from "@/modules/identity/backend/middleware/require-auth";
import { requireRole } from "@/modules/identity/backend/middleware/require-role";
import { readJson } from "@/shared/backend/http/read-json";
import { success } from "@/shared/contracts/api-response";
import {
	createHymnBodySchema,
	hymnIdParamsSchema,
	listHymnsQuerySchema,
	updateHymnBodySchema,
} from "../../contracts/hymn.contracts";
import { listHymnTagsQuerySchema } from "../../contracts/hymn-tag.contracts";
import {
	createHymnReadCache,
	type HymnReadCache,
} from "../cache/hymn-read-cache";

export function createHymnRoutes(cache: HymnReadCache = createHymnReadCache()) {
	const hymnRoutes = new Hono<AppEnv>();

	// Las lecturas públicas no consultan la sesión del visitante.
	hymnRoutes.get("/", cache.read, async (c) => {
		const parameters = Object.fromEntries(
			Object.entries(c.req.queries()).map(([key, values]) => [
				key,
				key === "tags" || values?.length !== 1 ? values : values[0],
			]),
		);
		const query = listHymnsQuerySchema.parse(parameters);
		const result = await c.get("services").hymns.listHymns.execute(query);
		return c.json(success(result));
	});

	hymnRoutes.get("/tags", cache.read, async (c) => {
		const params = Object.fromEntries(
			Object.entries(c.req.queries()).map(([key, values]) => [
				key,
				values?.length === 1 ? values[0] : values,
			]),
		);
		const query = listHymnTagsQuerySchema.parse(params);
		return c.json(
			success(await c.get("services").hymns.listHymnTags.execute(query)),
		);
	});
	hymnRoutes.get("/:id", cache.read, async (c) => {
		const params = hymnIdParamsSchema.parse(c.req.param());
		const hymn = await c.get("services").hymns.getHymn.execute(params);
		return c.json(success(hymn));
	});

	// La autorización ocurre antes de leer/validar el cuerpo o ejecutar un caso de uso.
	hymnRoutes.post("/", requireAuth, requireRole(["admin"]), async (c) => {
		const input = createHymnBodySchema.parse(await readJson(c));
		const hymn = await c.get("services").hymns.createHymn.execute(input);
		await cache.invalidate(c);
		c.header("Location", `/api/v1/hymns/${hymn.id}`);
		return c.json(success(hymn), 201);
	});

	hymnRoutes.patch("/:id", requireAuth, requireRole(["admin"]), async (c) => {
		const params = hymnIdParamsSchema.parse(c.req.param());
		const input = updateHymnBodySchema.parse(await readJson(c));
		const hymn = await c
			.get("services")
			.hymns.updateHymn.execute({ ...input, id: params.id });
		await cache.invalidate(c);
		return c.json(success(hymn));
	});

	hymnRoutes.delete("/:id", requireAuth, requireRole(["admin"]), async (c) => {
		const params = hymnIdParamsSchema.parse(c.req.param());
		await c.get("services").hymns.deleteHymn.execute(params);
		await cache.invalidate(c);
		return c.body(null, 204);
	});

	return hymnRoutes;
}
