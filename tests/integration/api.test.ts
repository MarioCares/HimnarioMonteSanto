import { describe, expect, it, vi } from "vitest";
import { createApp } from "@/app/backend/app";
import type { AppServices } from "@/app/backend/composition";
import type { RuntimeBindings } from "@/app/backend/env";
import type { AuthenticatedUser } from "@/modules/identity/domain/models/authenticated-user";
import { apiErrorSchema } from "@/shared/contracts/api-response";

const env: RuntimeBindings = {
	DATABASE_URL: "postgresql://test:test@localhost/test",
	BETTER_AUTH_URL: "http://localhost:5173",
	BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters-long",
};
const member: AuthenticatedUser = {
	id: "user-1",
	name: "Mario",
	email: "mario@example.com",
	role: "member",
};
function setup(user: AuthenticatedUser | null = null) {
	const services: AppServices = {
		categories: {
			createCategory: { execute: vi.fn() },
			updateCategory: { execute: vi.fn() },
			deleteCategory: { execute: vi.fn() },
			getCategory: { execute: vi.fn() },
			listCategories: { execute: vi.fn() },
		},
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
			listHymns: { execute: vi.fn() },
		},
		sessions: { getCurrentUser: vi.fn().mockResolvedValue(user) },
		handleAuth: vi.fn(
			async () =>
				new Response(JSON.stringify({ native: true }), {
					headers: { "Content-Type": "application/json" },
				}),
		),
	};
	const createServices = vi.fn(() => services);
	return { app: createApp({ createServices }), services, createServices };
}

describe("API composition", () => {
	it("serves liveness without credentials or database initialization", async () => {
		const { app, createServices } = setup();
		const response = await app.request("/api/v1/health");
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			success: true,
			data: { status: "ok", service: "himnario-montesanto" },
		});
		expect(createServices).not.toHaveBeenCalled();
	});
	it("returns a consistent 404 without initializing services", async () => {
		const { app, createServices } = setup();
		const response = await app.request("/api/missing");
		expect(response.status).toBe(404);
		expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
			"NOT_FOUND",
		);
		expect(createServices).not.toHaveBeenCalled();
	});
	it("returns 503 for an unconfigured protected endpoint without exposing bindings", async () => {
		const { app } = setup();
		const response = await app.request("/api/v1/identity/me", undefined, {
			...env,
			DATABASE_URL: "secret-invalid-value",
		});
		expect(response.status).toBe(503);
		const body = await response.text();
		expect(body).not.toContain("secret-invalid-value");
		expect(apiErrorSchema.parse(JSON.parse(body)).error.code).toBe(
			"SERVICE_UNAVAILABLE",
		);
	});
	it("rejects missing sessions with 401", async () => {
		const { app } = setup();
		const response = await app.request("/api/v1/identity/me", undefined, env);
		expect(response.status).toBe(401);
		expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
			"UNAUTHENTICATED",
		);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});
	it("returns the current user and forwards request headers to the session adapter", async () => {
		const { app, services } = setup(member);
		const response = await app.request(
			"/api/v1/identity/me",
			{ headers: { Cookie: "test-session" } },
			env,
		);
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ success: true, data: member });
		expect(services.sessions.getCurrentUser).toHaveBeenCalledWith(
			expect.objectContaining({ cookie: "test-session" }),
		);
	});
	it("rejects a member on an admin endpoint", async () => {
		const { app } = setup(member);
		const response = await app.request(
			"/api/v1/identity/admin/status",
			undefined,
			env,
		);
		expect(response.status).toBe(403);
		expect(apiErrorSchema.parse(await response.json()).error.code).toBe(
			"FORBIDDEN",
		);
	});
	it("allows an admin on an admin endpoint", async () => {
		const { app } = setup({ ...member, role: "admin" });
		const response = await app.request(
			"/api/v1/identity/admin/status",
			undefined,
			env,
		);
		expect(response.status).toBe(200);
	});
	it("delegates auth to the official handler without altering its response contract", async () => {
		const { app, services } = setup();
		const response = await app.request(
			"/api/v1/auth/get-session",
			undefined,
			env,
		);
		expect(await response.json()).toEqual({ native: true });
		expect(services.handleAuth).toHaveBeenCalledWith(expect.any(Request));
	});
});
