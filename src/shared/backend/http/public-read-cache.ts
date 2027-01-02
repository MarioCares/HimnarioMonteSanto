import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "@/app/backend/app-env";

export const PUBLIC_READ_CACHE_TTL_SECONDS = 60;
export const PUBLIC_READ_CACHE_CONTROL = "public, max-age=0, must-revalidate";
const REVISION_TTL_SECONDS = 86_400;

export interface PublicReadCacheStore {
	match(key: string): Promise<Response | undefined>;
	put(key: string, response: Response): Promise<void>;
}
export type OpenPublicReadCache = () => Promise<
	PublicReadCacheStore | undefined
>;

async function openWorkerCache(
	cacheName: string,
): Promise<PublicReadCacheStore | undefined> {
	return typeof caches === "undefined" ? undefined : caches.open(cacheName);
}

function revisionKey(origin: string, namespace: string): string {
	return new URL(`/__internal/${namespace}/v1/revision`, origin).href;
}

function responseKey(
	requestUrl: string,
	revision: string,
	namespace: string,
): string {
	const request = new URL(requestUrl);
	request.searchParams.sort();
	const key = new URL(`/__internal/${namespace}/v1/response`, request.origin);
	key.searchParams.set("url", request.pathname + request.search);
	key.searchParams.set("revision", revision);
	return key.href;
}

function hasDirective(value: string | undefined, directive: string): boolean {
	return (
		value
			?.split(",")
			.some((part) => part.trim().toLowerCase().split("=")[0] === directive) ??
		false
	);
}

async function makeEtag(response: Response): Promise<string> {
	const digest = await crypto.subtle.digest(
		"SHA-256",
		await response.clone().arrayBuffer(),
	);
	return `"${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}"`;
}

function matchesEtag(header: string | undefined, etag: string): boolean {
	return (
		header?.trim() === "*" ||
		(header?.split(",").some((value) => {
			const tag = value.trim();
			return (tag.startsWith("W/") ? tag.slice(2) : tag) === etag;
		}) ??
			false)
	);
}

function applyConditionalResponse(c: Context<AppEnv>, etag: string): void {
	if (!matchesEtag(c.req.header("If-None-Match"), etag)) return;
	const headers = new Headers(c.res.headers);
	headers.delete("Content-Length");
	headers.delete("Content-Type");
	void c.res.body?.cancel().catch(() => {});
	c.res = new Response(null, { status: 304, headers });
	c.header("Content-Length", undefined);
	c.header("Content-Type", undefined);
}

export function createPublicReadCache(options: {
	openCache?: OpenPublicReadCache;
	namespace: string;
	cacheName: string;
	header: string;
}) {
	const open = options.openCache ?? (() => openWorkerCache(options.cacheName));
	async function store(): Promise<PublicReadCacheStore | undefined> {
		try {
			return await open();
		} catch {
			console.warn("Public read cache unavailable", { operation: "open" });
			return undefined;
		}
	}

	const read = createMiddleware<AppEnv>(async (c, next) => {
		const directives = c.req.header("Cache-Control");
		const bypass =
			c.req.method !== "GET" ||
			c.req.raw.headers.has("Cookie") ||
			c.req.raw.headers.has("Authorization") ||
			c.req.raw.headers.has("Range") ||
			hasDirective(directives, "no-store");
		if (bypass) {
			await next();
			c.header("Cache-Control", "private, no-store");
			c.header(options.header, "BYPASS");
			return;
		}

		// Quitar el valor defensivo del montaje; respetar las directivas del handler.
		c.header("Cache-Control", undefined);
		let cache = await store();
		let key: string | undefined;
		const zeroMaxAge =
			directives?.split(",").some((part) => {
				const [name, value] = part
					.toLowerCase()
					.split("=")
					.map((value) => value.trim());
				return name === "max-age" && value === "0";
			}) ?? false;
		const refresh =
			hasDirective(directives, "no-cache") ||
			zeroMaxAge ||
			hasDirective(c.req.header("Pragma"), "no-cache");
		if (cache) {
			try {
				const revision = await cache.match(
					revisionKey(new URL(c.req.url).origin, options.namespace),
				);
				key = responseKey(
					c.req.url,
					revision ? await revision.text() : "initial",
					options.namespace,
				);
				const cached = refresh ? undefined : await cache.match(key);
				if (cached?.status === 200 && cached.headers.get("ETag")) {
					c.res = new Response(cached.body, cached);
					c.header("Cache-Control", PUBLIC_READ_CACHE_CONTROL);
					c.header(options.header, "HIT");
					applyConditionalResponse(c, c.res.headers.get("ETag") ?? "");
					return;
				}
			} catch {
				console.warn("Public read cache unavailable", { operation: "read" });
				cache = undefined;
			}
		}

		await next();
		if (c.res.status !== 200) return;
		if (
			c.res.headers.has("Set-Cookie") ||
			c.res.headers.has("Vary") ||
			hasDirective(
				c.res.headers.get("Cache-Control") ?? undefined,
				"private",
			) ||
			hasDirective(
				c.res.headers.get("Cache-Control") ?? undefined,
				"no-store",
			) ||
			hasDirective(c.res.headers.get("Cache-Control") ?? undefined, "no-cache")
		) {
			c.header("Cache-Control", "private, no-store");
			c.header(options.header, "BYPASS");
			return;
		}

		const etag = await makeEtag(c.res);
		c.header("ETag", etag);
		c.header("Cache-Control", PUBLIC_READ_CACHE_CONTROL);
		c.header(options.header, cache ? "MISS" : "BYPASS");
		if (cache && key) {
			const cached = c.res.clone();
			cached.headers.set(
				"Cache-Control",
				`public, max-age=${PUBLIC_READ_CACHE_TTL_SECONDS}`,
			);
			try {
				await cache.put(key, cached);
			} catch {
				console.warn("Public read cache unavailable", { operation: "write" });
			}
		}
		applyConditionalResponse(c, etag);
	});

	async function invalidate(c: Context<AppEnv>): Promise<void> {
		const cache = await store();
		if (!cache) return;
		try {
			// La revisión compartida en este centro invalida todas las variantes de consulta.
			// Lecturas ya iniciadas conservan su revisión: no pueden repoblar la versión nueva.
			await cache.put(
				revisionKey(new URL(c.req.url).origin, options.namespace),
				new Response(crypto.randomUUID(), {
					headers: { "Cache-Control": `max-age=${REVISION_TTL_SECONDS}` },
				}),
			);
		} catch {
			console.warn("Public read cache unavailable", {
				operation: "invalidate",
			});
		}
	}
	return { read, invalidate };
}
export type PublicReadCache = ReturnType<typeof createPublicReadCache>;
