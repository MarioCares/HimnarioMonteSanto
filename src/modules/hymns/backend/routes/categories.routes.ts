import { Hono } from "hono";
import type { AppEnv } from "@/app/backend/app-env";
import { requireAuth } from "@/modules/identity/backend/middleware/require-auth";
import { requireRole } from "@/modules/identity/backend/middleware/require-role";
import { readJson } from "@/shared/backend/http/read-json";
import { success } from "@/shared/contracts/api-response";
import {
	categoryIdParamsSchema,
	createCategoryBodySchema,
	listCategoriesQuerySchema,
	updateCategoryBodySchema,
} from "../../contracts/category.contracts";
import {
	type CategoryReadCache,
	createCategoryReadCache,
} from "../cache/category-read-cache";

export function createCategoryRoutes(
	cache: CategoryReadCache = createCategoryReadCache(),
) {
	const categoryRoutes = new Hono<AppEnv>();

	// Las lecturas públicas no consultan la sesión del visitante.
	categoryRoutes.get("/", cache.read, async (c) => {
		const parameters = Object.fromEntries(
			Object.entries(c.req.queries()).map(([key, values]) => [
				key,
				values?.length !== 1 ? values : values[0],
			]),
		);
		const query = listCategoriesQuerySchema.parse(parameters);
		const result = await c
			.get("services")
			.categories.listCategories.execute(query);
		return c.json(success(result));
	});

	categoryRoutes.get("/:id", cache.read, async (c) => {
		const params = categoryIdParamsSchema.parse(c.req.param());
		const category = await c
			.get("services")
			.categories.getCategory.execute(params);
		return c.json(success(category));
	});

	// La autorización ocurre antes de leer/validar el cuerpo o ejecutar un caso de uso.
	categoryRoutes.post("/", requireAuth, requireRole(["admin"]), async (c) => {
		const input = createCategoryBodySchema.parse(await readJson(c));
		const category = await c
			.get("services")
			.categories.createCategory.execute(input);
		await cache.invalidate(c);
		c.header("Location", `/api/v1/categories/${category.id}`);
		return c.json(success(category), 201);
	});

	categoryRoutes.patch(
		"/:id",
		requireAuth,
		requireRole(["admin"]),
		async (c) => {
			const params = categoryIdParamsSchema.parse(c.req.param());
			const input = updateCategoryBodySchema.parse(await readJson(c));
			const category = await c
				.get("services")
				.categories.updateCategory.execute({ ...input, id: params.id });
			await cache.invalidate(c);
			return c.json(success(category));
		},
	);

	categoryRoutes.delete(
		"/:id",
		requireAuth,
		requireRole(["admin"]),
		async (c) => {
			const params = categoryIdParamsSchema.parse(c.req.param());
			await c.get("services").categories.deleteCategory.execute(params);
			await cache.invalidate(c);
			return c.body(null, 204);
		},
	);

	return categoryRoutes;
}
