import { betterAuth } from "better-auth";
import { describe, expect, it } from "vitest";
import type { RuntimeBindings } from "@/app/backend/env";
import { createDb } from "@/shared/backend/database/db";
import { createAuth } from "./auth";

const env: RuntimeBindings = {
	DATABASE_URL: "postgresql://test:test@localhost/test",
	BETTER_AUTH_URL: "http://localhost:5173",
	BETTER_AUTH_SECRET: "test-only-secret-at-least-32-characters-long",
};

describe("identity configuration", () => {
	it("disables public registration and prevents clients from assigning roles", () => {
		const auth = createAuth(createDb(env.DATABASE_URL), env);
		expect(auth.options.emailAndPassword?.disableSignUp).toBe(true);
		expect(auth.options.user?.additionalFields?.role?.input).toBe(false);
		expect(auth.options.user?.additionalFields?.role?.defaultValue).toBe(
			"member",
		);
	});
	it("allows registration only when explicitly requested by local provisioning", () => {
		const auth = createAuth(createDb(env.DATABASE_URL), env, {
			allowSignUp: true,
		});
		expect(auth.options.emailAndPassword?.disableSignUp).toBe(false);
		expect(auth.options.emailAndPassword?.autoSignIn).toBe(false);
	});
});

describe("authentication origin validation behind the Vite proxy", () => {
	it("accepts the configured frontend origin even when the Worker host differs", async () => {
		// Better Auth omite estas comprobaciones por defecto en modo test.
		const auth = betterAuth({
			...createAuth(createDb(env.DATABASE_URL), env).options,
			advanced: { disableOriginCheck: false, disableCSRFCheck: false },
			logger: { disabled: true },
		});
		const response = await auth.handler(
			new Request("http://127.0.0.1:8787/api/v1/auth/sign-out", {
				method: "POST",
				headers: {
					Cookie: "origin-test=1",
					Origin: "http://localhost:5173",
					"Content-Type": "application/json",
				},
				body: "{}",
			}),
		);
		expect(response.status).toBe(200);
	});
	it.each([
		"http://127.0.0.1:5173",
		"http://localhost:8787",
		"https://untrusted.example",
	])("rejects a different origin: %s", async (origin) => {
		// Better Auth omite estas comprobaciones por defecto en modo test.
		const auth = betterAuth({
			...createAuth(createDb(env.DATABASE_URL), env).options,
			advanced: { disableOriginCheck: false, disableCSRFCheck: false },
			logger: { disabled: true },
		});
		const response = await auth.handler(
			new Request("http://127.0.0.1:8787/api/v1/auth/sign-out", {
				method: "POST",
				headers: {
					Cookie: "origin-test=1",
					Origin: origin,
					"Content-Type": "application/json",
				},
				body: "{}",
			}),
		);
		expect(response.status).toBe(403);
		expect(await response.json()).toMatchObject({ code: "INVALID_ORIGIN" });
	});
});

describe("production authentication", () => {
	const productionEnv = { ...env, BETTER_AUTH_URL: "https://montesanto.cl" };
	it("uses the canonical HTTPS origin and secure host-only cookies", async () => {
		const auth = createAuth(createDb(env.DATABASE_URL), productionEnv);
		const context = await auth.$context;
		expect(auth.options.trustedOrigins).toEqual(["https://montesanto.cl"]);
		expect(context.authCookies.sessionToken.name).toMatch(/^__Secure-/);
		expect(context.authCookies.sessionToken.attributes).toMatchObject({
			secure: true,
			httpOnly: true,
			sameSite: "lax",
			path: "/",
		});
		expect(context.authCookies.sessionToken.attributes.domain).toBeUndefined();
	});
	it.each([
		"https://montesanto.cl",
		"http://localhost:5173",
		"https://www.montesanto.cl",
	])("validates production origin %s", async (origin) => {
		const auth = betterAuth({
			...createAuth(createDb(env.DATABASE_URL), productionEnv).options,
			advanced: { disableOriginCheck: false, disableCSRFCheck: false },
			logger: { disabled: true },
		});
		const response = await auth.handler(
			new Request("https://montesanto.cl/api/v1/auth/sign-out", {
				method: "POST",
				headers: {
					Origin: origin,
					Cookie: "origin-test=1",
					"Content-Type": "application/json",
				},
				body: "{}",
			}),
		);
		expect(response.status).toBe(
			origin === "https://montesanto.cl" ? 200 : 403,
		);
	});
});
