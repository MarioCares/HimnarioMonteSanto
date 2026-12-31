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
