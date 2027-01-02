import { describe, expect, it, vi } from "vitest";
import { createApp } from "@/app/backend/app";
import type { AppServices } from "@/app/backend/composition";
import type { RuntimeBindings } from "@/app/backend/env";
import {
	categoryListResponseSchema,
	categoryResponseSchema,
} from "@/modules/hymns/contracts/category.contracts";
import { Category } from "@/modules/hymns/domain/entities/category.entity";
import type { AuthenticatedUser } from "@/modules/identity/domain/models/authenticated-user";
import {
	categoryCases,
	MemoryCategoryCrudRepository,
} from "../support/categories";
import { FakeEdgeCache } from "../support/http-cache";
import { CATEGORY_ID, OTHER_CATEGORY_ID } from "../support/hymns";

const env: RuntimeBindings = {
	DATABASE_URL: "postgresql://test:test@localhost/test",
	BETTER_AUTH_URL: "http://localhost:5173",
	BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters-long",
};
const admin: AuthenticatedUser = {
	id: "admin",
	name: "Admin",
	email: "admin@example.com",
	role: "admin",
};
const base = "/api/v1/categories";
const writeRequest = (method: string, body?: unknown): RequestInit => ({
	method,
	headers: { "Content-Type": "application/json" },
	...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
function setup(user: AuthenticatedUser | null = admin) {
	const repository = new MemoryCategoryCrudRepository();
	const edge = new FakeEdgeCache();
	const services: AppServices = {
		categories: categoryCases(repository),
		hymns: {
			listHymnTags: {
				execute: vi
					.fn()
					.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
			},
			createHymn: { execute: vi.fn() },
			updateHymn: { execute: vi.fn() },
			deleteHymn: { execute: vi.fn() },
			getHymn: { execute: vi.fn() },
			listHymns: {
				execute: vi
					.fn()
					.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
			},
		},
		sessions: { getCurrentUser: vi.fn().mockResolvedValue(user) },
		handleAuth: vi.fn(() => new Response()),
	};
	const options = {
		createServices: () => services,
		openCategoryCache: async () => edge,
		openHymnCache: async () => edge,
	};
	return { repository, edge, services, options, app: createApp(options) };
}
describe("category HTTP CRUD", () => {
	it("allows an administrator to create, read, rename and delete a category", async () => {
		const { app } = setup();
		const created = await app.request(
			base,
			writeRequest("POST", { name: "  Categoría inicial  " }),
			env,
		);
		expect(created.status).toBe(201);
		const category = categoryResponseSchema.parse(await created.json()).data;
		expect(category.name).toBe("Categoría inicial");
		expect(created.headers.get("Location")).toBe(`${base}/${category.id}`);
		expect(created.headers.get("Cache-Control")).toBe("no-store");
		expect(
			(await app.request(`${base}/${category.id}`, undefined, env)).status,
		).toBe(200);
		const changed = await app.request(
			`${base}/${category.id}`,
			writeRequest("PATCH", { name: "Nuevo nombre" }),
			env,
		);
		expect(changed.status).toBe(200);
		expect(categoryResponseSchema.parse(await changed.json()).data.name).toBe(
			"Nuevo nombre",
		);
		expect(
			(await app.request(`${base}/${category.id}`, writeRequest("DELETE"), env))
				.status,
		).toBe(204);
		expect(
			(await app.request(`${base}/${category.id}`, undefined, env)).status,
		).toBe(404);
	});
	it("serves public lists and details without consulting sessions", async () => {
		const { app, repository, services } = setup(null);
		await repository.create(
			Category.create({ id: CATEGORY_ID, name: "Registro" }),
		);
		for (const path of [base, `${base}/${CATEGORY_ID}`])
			expect((await app.request(path, undefined, env)).status).toBe(200);
		expect(services.sessions.getCurrentUser).not.toHaveBeenCalled();
	});
	it.each([null, { ...admin, role: "member" as const }])(
		"rejects unauthorized writes before input validation: %j",
		async (user) => {
			const { app, services } = setup(user);
			const execute = vi.spyOn(services.categories.createCategory, "execute");
			for (const method of ["POST", "PATCH", "DELETE"]) {
				const response = await app.request(
					method === "POST" ? base : `${base}/bad-id`,
					{ method, body: method === "DELETE" ? undefined : "{" },
					env,
				);
				expect(response.status).toBe(user ? 403 : 401);
				expect(response.headers.get("Cache-Control")).toBe("no-store");
			}
			expect(execute).not.toHaveBeenCalled();
		},
	);
	it.each([
		{},
		{ name: "" },
		{ name: "   " },
		{ name: null },
		{ name: 32 },
		{ name: "Nombre", id: CATEGORY_ID },
	])("rejects invalid JSON fields: %j", async (body) => {
		const { app } = setup();
		expect(
			(await app.request(base, writeRequest("POST", body), env)).status,
		).toBe(400);
		expect(
			(
				await app.request(
					`${base}/${CATEGORY_ID}`,
					writeRequest("PATCH", body),
					env,
				)
			).status,
		).toBe(400);
	});
	it.each([
		"?page=0",
		"?pageSize=101",
		"?page=1&page=2",
		"?unknown=1",
		"?search=a&search=b",
	])("rejects invalid query %s", async (query) => {
		expect(
			(await setup().app.request(base + query, undefined, env)).status,
		).toBe(400);
	});
	it("validates UUIDs, media types and malformed JSON", async () => {
		const { app } = setup();
		expect((await app.request(`${base}/invalid`, undefined, env)).status).toBe(
			400,
		);
		expect(
			(await app.request(base, { method: "POST", body: "{}" }, env)).status,
		).toBe(415);
		expect(
			(
				await app.request(
					base,
					{
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: "{",
					},
					env,
				)
			).status,
		).toBe(400);
	});
	it("returns 404 on absent records for read/update/delete", async () => {
		const { app } = setup();
		for (const method of ["GET", "PATCH", "DELETE"]) {
			const response = await app.request(
				`${base}/${CATEGORY_ID}`,
				method === "GET" ? undefined : writeRequest(method, { name: "Nombre" }),
				env,
			);
			expect(response.status).toBe(404);
			expect(response.headers.get("Cache-Control")).toBe("no-store");
		}
	});
	it("returns 409 for duplicate names and categories in use, preserving data", async () => {
		const { app, repository } = setup();
		await repository.create(
			Category.create({ id: CATEGORY_ID, name: "Existente" }),
		);
		await repository.create(
			Category.create({ id: OTHER_CATEGORY_ID, name: "Segunda" }),
		);
		repository.used.add(CATEGORY_ID);
		expect(
			(
				await app.request(
					base,
					writeRequest("POST", { name: " EXISTENTE " }),
					env,
				)
			).status,
		).toBe(409);
		expect(
			(
				await app.request(
					`${base}/${OTHER_CATEGORY_ID}`,
					writeRequest("PATCH", { name: "existente" }),
					env,
				)
			).status,
		).toBe(409);
		const removed = await app.request(
			`${base}/${CATEGORY_ID}`,
			writeRequest("DELETE"),
			env,
		);
		expect(removed.status).toBe(409);
		expect(await removed.json()).toMatchObject({
			success: false,
			error: { code: "CATEGORY_IN_USE" },
		});
		expect(repository.items.size).toBe(2);
	});
	it("filters names and paginates with the total before pagination", async () => {
		const { app, repository } = setup();
		for (const [id, name] of [
			[CATEGORY_ID, "Alpha"],
			[OTHER_CATEGORY_ID, "Alpine"],
		] as const)
			await repository.create(Category.create({ id, name }));
		const result = categoryListResponseSchema.parse(
			await (
				await app.request(`${base}?search=AL&page=2&pageSize=1`, undefined, env)
			).json(),
		).data;
		expect(result).toMatchObject({ total: 2, page: 2, pageSize: 1 });
		expect(result.items.map((item) => item.name)).toEqual(["Alpine"]);
	});
});
describe("category read cache", () => {
	it("caches list and detail across app instances and supports ETag/304", async () => {
		const { app, repository, services, options } = setup();
		await repository.create(
			Category.create({ id: CATEGORY_ID, name: "Registro" }),
		);
		const execute = vi.spyOn(services.categories.listCategories, "execute");
		const first = await app.request(base, undefined, env);
		expect(first.headers.get("X-Category-Cache")).toBe("MISS");
		expect(first.headers.get("Cache-Control")).toBe(
			"public, max-age=0, must-revalidate",
		);
		const hit = await createApp(options).request(base, undefined, env);
		expect(hit.headers.get("X-Category-Cache")).toBe("HIT");
		expect(execute).toHaveBeenCalledTimes(1);
		const conditional = await app.request(
			base,
			{ headers: { "If-None-Match": first.headers.get("ETag") ?? "" } },
			env,
		);
		expect(conditional.status).toBe(304);
		expect(await conditional.text()).toBe("");
		await app.request(`${base}/${CATEGORY_ID}`, undefined, env);
		expect(
			(await app.request(`${base}/${CATEGORY_ID}`, undefined, env)).headers.get(
				"X-Category-Cache",
			),
		).toBe("HIT");
	});
	it("expires after 60 seconds and distinguishes query variants", async () => {
		const { app, edge } = setup();
		await app.request(base, undefined, env);
		expect(
			(await app.request(`${base}?page=2`, undefined, env)).headers.get(
				"X-Category-Cache",
			),
		).toBe("MISS");
		edge.advance(60);
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Category-Cache"),
		).toBe("MISS");
	});
	it.each(["Cookie", "Authorization", "Range"])(
		"bypasses shared caching for %s",
		async (header) => {
			const { app } = setup();
			const response = await app.request(
				base,
				{ headers: { [header]: "test" } },
				env,
			);
			expect(response.headers.get("X-Category-Cache")).toBe("BYPASS");
			expect(response.headers.get("Cache-Control")).toBe("private, no-store");
		},
	);
	it("invalidates all list/detail variants after create, rename and delete", async () => {
		const { app, repository } = setup();
		await repository.create(
			Category.create({ id: CATEGORY_ID, name: "Inicial" }),
		);
		const paths = [base, `${base}?search=Inicial`, `${base}/${CATEGORY_ID}`];
		for (const path of paths) await app.request(path, undefined, env);
		await app.request(base, writeRequest("POST", { name: "Segunda" }), env);
		for (const path of paths)
			expect(
				(await app.request(path, undefined, env)).headers.get(
					"X-Category-Cache",
				),
			).toBe("MISS");
		await app.request(
			`${base}/${CATEGORY_ID}`,
			writeRequest("PATCH", { name: "Renombrada" }),
			env,
		);
		const updated = await app.request(`${base}/${CATEGORY_ID}`, undefined, env);
		expect(updated.headers.get("X-Category-Cache")).toBe("MISS");
		expect(categoryResponseSchema.parse(await updated.json()).data.name).toBe(
			"Renombrada",
		);
		await app.request(`${base}/${CATEGORY_ID}`, writeRequest("DELETE"), env);
		expect(
			(await app.request(`${base}/${CATEGORY_ID}`, undefined, env)).status,
		).toBe(404);
	});
	it("does not cache errors or invalidate after rejected writes", async () => {
		const { app, repository, services } = setup();
		const get = vi.spyOn(services.categories.getCategory, "execute");
		for (let i = 0; i < 2; i++)
			expect(
				(await app.request(`${base}/${CATEGORY_ID}`, undefined, env)).status,
			).toBe(404);
		expect(get).toHaveBeenCalledTimes(2);
		await repository.create(
			Category.create({ id: CATEGORY_ID, name: "En uso" }),
		);
		repository.used.add(CATEGORY_ID);
		await app.request(base, undefined, env);
		expect(
			(await app.request(`${base}/${CATEGORY_ID}`, writeRequest("DELETE"), env))
				.status,
		).toBe(409);
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Category-Cache"),
		).toBe("HIT");
	});
	it("keeps category and hymn caches in separate namespaces", async () => {
		const { app } = setup();
		await app.request("/api/v1/hymns", undefined, env);
		await app.request(base, undefined, env);
		await app.request(base, writeRequest("POST", { name: "Nueva" }), env);
		expect(
			(await app.request("/api/v1/hymns", undefined, env)).headers.get(
				"X-Hymn-Cache",
			),
		).toBe("HIT");
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Category-Cache"),
		).toBe("MISS");
	});
});
