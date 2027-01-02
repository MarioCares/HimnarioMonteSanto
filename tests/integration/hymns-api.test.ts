import { describe, expect, it, vi } from "vitest";
import { createApp } from "@/app/backend/app";
import type { AppServices } from "@/app/backend/composition";
import type { RuntimeBindings } from "@/app/backend/env";
import { CreateHymnUseCase } from "@/modules/hymns/application/use-cases/create-hymn.use-case";
import { DeleteHymnUseCase } from "@/modules/hymns/application/use-cases/delete-hymn.use-case";
import { GetHymnUseCase } from "@/modules/hymns/application/use-cases/get-hymn.use-case";
import { ListHymnsUseCase } from "@/modules/hymns/application/use-cases/list-hymns.use-case";
import { UpdateHymnUseCase } from "@/modules/hymns/application/use-cases/update-hymn.use-case";
import {
	hymnListResponseSchema,
	hymnResponseSchema,
} from "@/modules/hymns/contracts/hymn.contracts";
import type { AuthenticatedUser } from "@/modules/identity/domain/models/authenticated-user";
import { apiErrorSchema } from "@/shared/contracts/api-response";
import {
	CATEGORY_ID,
	HYMN_ID,
	hymnInput,
	InMemoryCategoryRepository,
	InMemoryHymnRepository,
	makeHymn,
	OTHER_CATEGORY_ID,
	OTHER_HYMN_ID,
} from "../support/hymns";

const env: RuntimeBindings = {
	DATABASE_URL: "postgresql://test:test@localhost/test",
	BETTER_AUTH_URL: "http://localhost:5173",
	BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters-long",
};
const admin: AuthenticatedUser = {
	id: "admin-1",
	email: "admin@example.com",
	name: "Administrador",
	role: "admin",
};
const member: AuthenticatedUser = { ...admin, id: "member-1", role: "member" };
const base = "/api/v1/hymns";
function setup(user: AuthenticatedUser | null = null) {
	const repository = new InMemoryHymnRepository();
	const categories = new InMemoryCategoryRepository();
	const services: AppServices = {
		categories: {
			createCategory: { execute: vi.fn() },
			updateCategory: { execute: vi.fn() },
			deleteCategory: { execute: vi.fn() },
			getCategory: { execute: vi.fn() },
			listCategories: { execute: vi.fn() },
		},
		sessions: { getCurrentUser: vi.fn().mockResolvedValue(user) },
		handleAuth: vi.fn(() => new Response()),
		hymns: {
			listHymnTags: {
				execute: vi
					.fn()
					.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 }),
			},
			createHymn: new CreateHymnUseCase(repository, categories, () => HYMN_ID),
			updateHymn: new UpdateHymnUseCase(repository, categories),
			deleteHymn: new DeleteHymnUseCase(repository),
			getHymn: new GetHymnUseCase(repository),
			listHymns: new ListHymnsUseCase(repository),
		},
	};
	return {
		app: createApp({ createServices: () => services }),
		services,
		repository,
	};
}
const jsonRequest = (method: string, body: unknown): RequestInit => ({
	method,
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});
const writes = [
	["POST", base],
	["PATCH", `${base}/${HYMN_ID}`],
	["DELETE", `${base}/${HYMN_ID}`],
] as const;

describe("hymn HTTP API", () => {
	it("lists publicly without fetching a session", async () => {
		const { app, services } = setup();
		const response = await app.request(base, undefined, env);
		expect(response.status).toBe(200);
		expect(hymnListResponseSchema.parse(await response.json()).data).toEqual({
			items: [],
			total: 0,
			page: 1,
			pageSize: 20,
		});
		expect(services.sessions.getCurrentUser).not.toHaveBeenCalled();
	});
	it("reads one hymn publicly and preserves the lyrics", async () => {
		const { app, repository, services } = setup();
		const hymn = makeHymn();
		await repository.create(hymn);
		const response = await app.request(`${base}/${HYMN_ID}`, undefined, env);
		expect(response.status).toBe(200);
		expect(hymnResponseSchema.parse(await response.json()).data).toEqual(
			hymn.toPrimitives(),
		);
		expect(services.sessions.getCurrentUser).not.toHaveBeenCalled();
	});
	it("supports an administrator CRUD lifecycle through the actual use cases", async () => {
		const { app, repository } = setup(admin);
		const created = await app.request(
			base,
			jsonRequest("POST", hymnInput()),
			env,
		);
		expect(created.status).toBe(201);
		expect(created.headers.get("Location")).toBe(`${base}/${HYMN_ID}`);
		expect(hymnResponseSchema.parse(await created.json()).data.id).toBe(
			HYMN_ID,
		);
		const updated = await app.request(
			`${base}/${HYMN_ID}`,
			jsonRequest("PATCH", {
				title: "Editado",
				originalNumber: null,
				tags: [],
			}),
			env,
		);
		expect(updated.status).toBe(200);
		expect(hymnResponseSchema.parse(await updated.json()).data).toMatchObject({
			title: "Editado",
			originalNumber: null,
			tags: [],
			lyrics: hymnInput().lyrics,
			categoryId: CATEGORY_ID,
		});
		const removed = await app.request(
			`${base}/${HYMN_ID}`,
			{ method: "DELETE" },
			env,
		);
		expect(removed.status).toBe(204);
		expect(await removed.text()).toBe("");
		expect(repository.items.size).toBe(0);
		expect(
			(await app.request(`${base}/${HYMN_ID}`, undefined, env)).status,
		).toBe(404);
	});
	it.each(writes)(
		"rejects anonymous %s before processing the payload",
		async (method, url) => {
			const { app, repository, services } = setup();
			const operation =
				method === "POST"
					? services.hymns.createHymn
					: method === "PATCH"
						? services.hymns.updateHymn
						: services.hymns.deleteHymn;
			const execute = vi.spyOn(operation, "execute");
			const response = await app.request(
				url,
				{
					method,
					body: "invalid JSON",
					headers: { "Content-Type": "application/json" },
				},
				env,
			);
			expect(response.status).toBe(401);
			expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
				"UNAUTHENTICATED",
			);
			expect(execute).not.toHaveBeenCalled();
			expect(repository.items.size).toBe(0);
		},
	);
	it.each(writes)(
		"rejects member %s without executing a write",
		async (method, url) => {
			const { app, repository } = setup(member);
			await repository.create(makeHymn());
			const response = await app.request(
				url,
				jsonRequest(method, hymnInput()),
				env,
			);
			expect(response.status).toBe(403);
			expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
				"FORBIDDEN",
			);
			expect(repository.items.size).toBe(1);
			expect(repository.items.get(HYMN_ID)?.toPrimitives()).toEqual(
				makeHymn().toPrimitives(),
			);
		},
	);
	it.each(["GET", "PATCH", "DELETE"])(
		"returns 404 for missing resources on %s",
		async (method) => {
			const { app } = setup(admin);
			const request =
				method === "PATCH"
					? jsonRequest(method, { title: "Otro" })
					: { method };
			const response = await app.request(`${base}/${HYMN_ID}`, request, env);
			expect(response.status).toBe(404);
			expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
				"HYMN_NOT_FOUND",
			);
		},
	);
	it.each(["GET", "PATCH", "DELETE"])(
		"rejects malformed IDs on %s",
		async (method) => {
			const { app } = setup(admin);
			const request =
				method === "PATCH"
					? jsonRequest(method, { title: "Otro" })
					: { method };
			const response = await app.request(`${base}/invalid`, request, env);
			expect(response.status).toBe(400);
			expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
				"VALIDATION_ERROR",
			);
		},
	);
	it("returns 400 for malformed JSON and 415 for an unsupported body format", async () => {
		const { app } = setup(admin);
		const broken = await app.request(
			base,
			{
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: "{",
			},
			env,
		);
		expect(broken.status).toBe(400);
		expect(apiErrorSchema.parse(await broken.json()).error.code).toBe(
			"HTTP_400",
		);
		const form = await app.request(
			base,
			{
				method: "POST",
				headers: { "Content-Type": "text/plain" },
				body: JSON.stringify(hymnInput()),
			},
			env,
		);
		expect(form.status).toBe(415);
	});
	it.each([
		{ title: " " },
		{ lyrics: " " },
		{ page: 0 },
		{ page: "10" },
		{ originalNumber: 0 },
		{ categoryId: "invalid" },
		{ tags: "servicio" },
		{ tags: [""] },
		{ tags: null },
		{ id: HYMN_ID },
		{ role: "admin" },
	])("rejects an invalid create payload: %s", async (fields) => {
		const { app, repository } = setup(admin);
		const response = await app.request(
			base,
			jsonRequest("POST", { ...hymnInput(), ...fields }),
			env,
		);
		expect(response.status).toBe(400);
		expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
			"VALIDATION_ERROR",
		);
		expect(repository.items.size).toBe(0);
	});
	it.each([{}, { id: OTHER_HYMN_ID }, { lyrics: null }])(
		"rejects empty, unknown or invalid edits",
		async (body) => {
			const { app, repository } = setup(admin);
			await repository.create(makeHymn());
			const response = await app.request(
				`${base}/${HYMN_ID}`,
				jsonRequest("PATCH", body),
				env,
			);
			expect(response.status).toBe(400);
			expect(repository.items.get(HYMN_ID)?.toPrimitives()).toEqual(
				makeHymn().toPrimitives(),
			);
		},
	);
	it("returns a category error on create and edit without modifying stored hymns", async () => {
		const { app, repository } = setup(admin);
		const create = await app.request(
			base,
			jsonRequest("POST", hymnInput({ categoryId: OTHER_CATEGORY_ID })),
			env,
		);
		expect(create.status).toBe(404);
		expect(apiErrorSchema.parse(await create.json()).error.code).toBe(
			"HYMN_CATEGORY_NOT_FOUND",
		);
		await repository.create(makeHymn());
		const edit = await app.request(
			`${base}/${HYMN_ID}`,
			jsonRequest("PATCH", { categoryId: OTHER_CATEGORY_ID }),
			env,
		);
		expect(edit.status).toBe(404);
		expect(repository.items.get(HYMN_ID)?.categoryId).toBe(CATEGORY_ID);
	});
	it("accepts unnumbered hymns and normalizes tags through the use case", async () => {
		const { app } = setup(admin);
		const response = await app.request(
			base,
			jsonRequest(
				"POST",
				hymnInput({ originalNumber: null, tags: [" SERVICIO ", "servicio"] }),
			),
			env,
		);
		expect(response.status).toBe(201);
		expect(hymnResponseSchema.parse(await response.json()).data).toMatchObject({
			originalNumber: null,
			tags: ["servicio"],
		});
	});
	it("parses pagination and repeated tag parameters and filters before pagination", async () => {
		const { app, repository } = setup();
		await repository.create(
			makeHymn({ title: "A", tags: ["servicio", "comunidad"] }),
		);
		await repository.create(
			makeHymn({ title: "B", tags: ["servicio"] }, OTHER_HYMN_ID),
		);
		const query = new URLSearchParams({
			page: "1",
			pageSize: "1",
			search: "Texto de prueba",
			categoryId: CATEGORY_ID,
		});
		query.append("tags", " SERVICIO ");
		query.append("tags", "comunidad");
		const response = await app.request(`${base}?${query}`, undefined, env);
		expect(response.status).toBe(200);
		const result = hymnListResponseSchema.parse(await response.json()).data;
		expect(result).toMatchObject({ page: 1, pageSize: 1, total: 1 });
		expect(result.items.map((hymn) => hymn.id)).toEqual([HYMN_ID]);
	});
	it.each([
		"page=0",
		"pageSize=101",
		"page=bad",
		"page=1&page=2",
		"search=a&search=b",
		"tags=",
		"categoryId=invalid",
		"unknown=1",
	])("rejects invalid queries: %s", async (query) => {
		const { app } = setup();
		const response = await app.request(`${base}?${query}`, undefined, env);
		expect(response.status).toBe(400);
		expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
			"VALIDATION_ERROR",
		);
	});
	it("returns revalidation headers and 503 when required configuration is missing", async () => {
		const { app } = setup();
		const normal = await app.request(base, undefined, env);
		expect(normal.headers.get("Cache-Control")).toBe(
			"public, max-age=0, must-revalidate",
		);
		const unconfigured = await app.request(base);
		expect(unconfigured.status).toBe(503);
		expect(apiErrorSchema.parse(await unconfigured.json()).error.code).toBe(
			"SERVICE_UNAVAILABLE",
		);
	});
});

describe("public title, number and tag HTTP reads", () => {
	it("searches exact number and title anonymously", async () => {
		const { app, repository, services } = setup();
		await repository.create(
			makeHymn({ title: "Registro público", originalNumber: 7 }),
		);
		await repository.create(
			makeHymn(
				{ title: "Otra", originalNumber: 70, lyrics: "Registro público" },
				OTHER_HYMN_ID,
			),
		);
		const numbered = await app.request(
			`${base}?originalNumber=7`,
			undefined,
			env,
		);
		expect(
			hymnListResponseSchema
				.parse(await numbered.json())
				.data.items.map((item) => item.originalNumber),
		).toEqual([7]);
		const titled = await app.request(`${base}?title=Registro`, undefined, env);
		expect(hymnListResponseSchema.parse(await titled.json()).data.total).toBe(
			1,
		);
		expect(services.sessions.getCurrentUser).not.toHaveBeenCalled();
	});
	it("serves the tag catalogue before the UUID detail route and caches it", async () => {
		const { app, services } = setup();
		const response = await app.request(`${base}/tags`, undefined, env);
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({
			success: true,
			data: { items: [] },
		});
		expect(response.headers.get("ETag")).toBeTruthy();
		expect(services.sessions.getCurrentUser).not.toHaveBeenCalled();
	});
	it.each([
		"originalNumber=0",
		"originalNumber=1.5",
		"originalNumber=7&originalNumber=8",
		"originalNumber=abc",
	])("validates number query %s", async (query) => {
		expect(
			(await setup().app.request(`${base}?${query}`, undefined, env)).status,
		).toBe(400);
	});
	it("validates tag-list pagination", async () => {
		expect(
			(await setup().app.request(`${base}/tags?pageSize=101`, undefined, env))
				.status,
		).toBe(400);
	});
});
