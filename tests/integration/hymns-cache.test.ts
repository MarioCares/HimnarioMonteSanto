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
	HYMN_CACHE_TTL_SECONDS,
	HYMN_PUBLIC_CACHE_CONTROL,
	type OpenHymnCache,
} from "@/modules/hymns/backend/cache/hymn-read-cache";
import {
	hymnListResponseSchema,
	hymnResponseSchema,
} from "@/modules/hymns/contracts/hymn.contracts";
import { FakeEdgeCache } from "../support/http-cache";
import {
	HYMN_ID,
	hymnInput,
	InMemoryCategoryRepository,
	InMemoryHymnRepository,
	makeHymn,
} from "../support/hymns";

const env: RuntimeBindings = {
	DATABASE_URL: "postgresql://test:test@localhost/test",
	BETTER_AUTH_URL: "http://localhost:5173",
	BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters-long",
};
const base = "/api/v1/hymns";
function setup(open?: OpenHymnCache) {
	const edge = new FakeEdgeCache();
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
		sessions: {
			getCurrentUser: vi.fn().mockResolvedValue({
				id: "admin",
				name: "Admin",
				email: "admin@example.com",
				role: "admin",
			}),
		},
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
	const options = {
		createServices: () => services,
		openHymnCache: open ?? (async () => edge),
	};
	return { edge, repository, services, app: createApp(options), options };
}
const write = (method: string, body: unknown): RequestInit => ({
	method,
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

describe("hymn HTTP cache", () => {
	it("serves a cached list without executing its use case again", async () => {
		const { app, services } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		const first = await app.request(base, undefined, env);
		expect(first.headers.get("X-Hymn-Cache")).toBe("MISS");
		expect(first.headers.get("Cache-Control")).toBe(HYMN_PUBLIC_CACHE_CONTROL);
		expect(first.headers.get("ETag")).toBeTruthy();
		const second = await app.request(base, undefined, env);
		expect(second.headers.get("X-Hymn-Cache")).toBe("HIT");
		expect(await second.json()).toEqual(await first.json());
		expect(execute).toHaveBeenCalledTimes(1);
	});
	it("shares entries and revision invalidation between application instances", async () => {
		const { app, options, services } = setup();
		const other = createApp(options);
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		await app.request(base, undefined, env);
		expect(
			(await other.request(base, undefined, env)).headers.get("X-Hymn-Cache"),
		).toBe("HIT");
		await other.request(base, write("POST", hymnInput()), env);
		const after = await app.request(base, undefined, env);
		expect(after.headers.get("X-Hymn-Cache")).toBe("MISS");
		expect(hymnListResponseSchema.parse(await after.json()).data.total).toBe(1);
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it("separates queries and canonicalizes parameter order", async () => {
		const { app, services } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		await app.request(`${base}?page=1&pageSize=5`, undefined, env);
		expect(
			(
				await app.request(`${base}?pageSize=5&page=1`, undefined, env)
			).headers.get("X-Hymn-Cache"),
		).toBe("HIT");
		expect(
			(
				await app.request(`${base}?page=2&pageSize=5`, undefined, env)
			).headers.get("X-Hymn-Cache"),
		).toBe("MISS");
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it("expires the shared entry after its TTL", async () => {
		const { app, services, edge } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		await app.request(base, undefined, env);
		edge.advance(HYMN_CACHE_TTL_SECONDS);
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Hymn-Cache"),
		).toBe("MISS");
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it.each(["exact", "weak", "multiple", "wildcard"])(
		"returns an empty 304 for matching %s ETags without querying the repository",
		async (kind) => {
			const { app, services } = setup();
			const execute = vi.spyOn(services.hymns.listHymns, "execute");
			const original = await app.request(base, undefined, env);
			const etag = original.headers.get("ETag");
			const condition =
				kind === "weak"
					? `W/${etag}`
					: kind === "multiple"
						? `"unrelated", ${etag}`
						: kind === "wildcard"
							? "*"
							: (etag ?? "");
			const response = await app.request(
				base,
				{ headers: { "If-None-Match": condition } },
				env,
			);
			expect(response.status).toBe(304);
			expect(await response.text()).toBe("");
			expect(response.headers.get("Content-Type")).toBeNull();
			expect(response.headers.get("ETag")).toBe(etag);
			expect(response.headers.get("Cache-Control")).toBe(
				HYMN_PUBLIC_CACHE_CONTROL,
			);
			expect(execute).toHaveBeenCalledTimes(1);
		},
	);
	it("stores the full response when fresh revalidation returns 304", async () => {
		const { app, edge, services } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		const first = await app.request(base, undefined, env);
		edge.advance(HYMN_CACHE_TTL_SECONDS);
		const response = await app.request(
			base,
			{ headers: { "If-None-Match": first.headers.get("ETag") ?? "" } },
			env,
		);
		expect(response.status).toBe(304);
		const full = await app.request(base, undefined, env);
		expect(full.status).toBe(200);
		expect(full.headers.get("X-Hymn-Cache")).toBe("HIT");
		expect(hymnListResponseSchema.parse(await full.json()).data.items).toEqual(
			[],
		);
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it.each([
		{ Cookie: "test-cookie" },
		{ Authorization: "Bearer test" },
		{ "Cache-Control": "no-store" },
		{ Range: "bytes=0-10" },
	])(
		"bypasses storage and returns no-store for request %s",
		async (headers) => {
			const { app, services } = setup();
			const execute = vi.spyOn(services.hymns.listHymns, "execute");
			await app.request(base, undefined, env);
			const requestHeaders = new Headers();
			for (const [name, value] of Object.entries(headers))
				if (value !== undefined) requestHeaders.set(name, value);
			const response = await app.request(
				base,
				{ headers: requestHeaders },
				env,
			);
			expect(response.headers.get("Cache-Control")).toBe("private, no-store");
			expect(response.headers.get("X-Hymn-Cache")).toBe("BYPASS");
			expect(execute).toHaveBeenCalledTimes(2);
		},
	);
	it("forces a fresh read on no-cache and refreshes the shared entry", async () => {
		const { app, repository, services } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		await app.request(base, undefined, env);
		await repository.create(makeHymn());
		const refresh = await app.request(
			base,
			{ headers: { "Cache-Control": "no-cache" } },
			env,
		);
		expect(refresh.headers.get("X-Hymn-Cache")).toBe("MISS");
		expect(hymnListResponseSchema.parse(await refresh.json()).data.total).toBe(
			1,
		);
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Hymn-Cache"),
		).toBe("HIT");
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it("invalidates all cached list variants after successful creation", async () => {
		const { app } = setup();
		const urls = [base, `${base}?pageSize=1`, `${base}?tags=servicio`];
		for (const url of urls) await app.request(url, undefined, env);
		const response = await app.request(
			base,
			write("POST", hymnInput({ tags: ["servicio"] })),
			env,
		);
		expect(response.status).toBe(201);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		for (const url of urls) {
			const result = await app.request(url, undefined, env);
			expect(result.headers.get("X-Hymn-Cache")).toBe("MISS");
			expect(hymnListResponseSchema.parse(await result.json()).data.total).toBe(
				1,
			);
		}
	});
	it("invalidates detail after edit/delete and never caches missing resources", async () => {
		const { app, repository, services } = setup();
		await repository.create(makeHymn());
		const execute = vi.spyOn(services.hymns.getHymn, "execute");
		const url = `${base}/${HYMN_ID}`;
		const first = await app.request(url, undefined, env);
		await app.request(url, write("PATCH", { title: "Editado" }), env);
		const updated = await app.request(
			url,
			{ headers: { "If-None-Match": first.headers.get("ETag") ?? "" } },
			env,
		);
		expect(updated.status).toBe(200);
		expect(updated.headers.get("X-Hymn-Cache")).toBe("MISS");
		expect(hymnResponseSchema.parse(await updated.json()).data.title).toBe(
			"Editado",
		);
		expect((await app.request(url, { method: "DELETE" }, env)).status).toBe(
			204,
		);
		for (let attempt = 0; attempt < 2; attempt++) {
			const missing = await app.request(url, undefined, env);
			expect(missing.status).toBe(404);
			expect(missing.headers.get("Cache-Control")).toBe("no-store");
		}
		expect(execute).toHaveBeenCalledTimes(4);
	});
	it("keeps cached content on validation failures without invalidating", async () => {
		const { app, services } = setup();
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		await app.request(base, undefined, env);
		expect((await app.request(base, write("POST", {}), env)).status).toBe(400);
		expect(
			(await app.request(base, undefined, env)).headers.get("X-Hymn-Cache"),
		).toBe("HIT");
		expect(execute).toHaveBeenCalledTimes(1);
	});
	it("does not repopulate the current revision from an older in-flight read", async () => {
		const { app, services } = setup();
		const original = services.hymns.listHymns.execute.bind(
			services.hymns.listHymns,
		);
		let release: () => void = () => {};
		const paused = new Promise<void>((resolve) => {
			release = resolve;
		});
		let ready: () => void = () => {};
		const started = new Promise<void>((resolve) => {
			ready = resolve;
		});
		const execute = vi.spyOn(services.hymns.listHymns, "execute");
		execute.mockImplementationOnce(async (input) => {
			const result = await original(input);
			ready();
			await paused;
			return result;
		});
		const pending = app.request(base, undefined, env);
		await started;
		await app.request(base, write("POST", hymnInput()), env);
		release();
		expect(
			hymnListResponseSchema.parse(await (await pending).json()).data.total,
		).toBe(0);
		expect(
			hymnListResponseSchema.parse(
				await (await app.request(base, undefined, env)).json(),
			).data.total,
		).toBe(1);
		expect(execute).toHaveBeenCalledTimes(2);
	});
	it("continues serving reads and successful writes when the cache provider fails", async () => {
		const log = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const { app } = setup(async () => {
				throw new Error("cache unavailable");
			});
			expect((await app.request(base, undefined, env)).status).toBe(200);
			expect(
				(await app.request(base, write("POST", hymnInput()), env)).status,
			).toBe(201);
		} finally {
			log.mockRestore();
		}
	});
});

describe("public tag cache invalidation", () => {
	it("caches tags and invalidates the tag list after a hymn write", async () => {
		const { app, services } = setup();
		const first = await app.request(`${base}/tags`, undefined, env);
		expect(first.headers.get("X-Hymn-Cache")).toBe("MISS");
		const second = await app.request(`${base}/tags`, undefined, env);
		expect(second.headers.get("X-Hymn-Cache")).toBe("HIT");
		expect(services.hymns.listHymnTags.execute).toHaveBeenCalledTimes(1);
		expect(
			(await app.request(base, write("POST", hymnInput()), env)).status,
		).toBe(201);
		expect(
			(await app.request(`${base}/tags`, undefined, env)).headers.get(
				"X-Hymn-Cache",
			),
		).toBe("MISS");
		expect(services.hymns.listHymnTags.execute).toHaveBeenCalledTimes(2);
	});
});
