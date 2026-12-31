import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import type { RuntimeBindings } from "@/app/backend/env";
import type { Database } from "@/shared/backend/database/db";

export function createAuth(
	db: Database,
	env: RuntimeBindings,
	options: { allowSignUp?: boolean } = {},
) {
	return betterAuth({
		appName: "Himnario MonteSanto",
		baseURL: env.BETTER_AUTH_URL,
		basePath: "/api/v1/auth",
		secret: env.BETTER_AUTH_SECRET,
		trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin],
		database: drizzleAdapter(db, { provider: "pg", transaction: false }),
		emailAndPassword: {
			enabled: true,
			// El aprovisionamiento crea cuentas, pero no sesiones.
			autoSignIn: false,
			disableSignUp: !options.allowSignUp,
			minPasswordLength: 12,
		},
		user: {
			additionalFields: {
				role: {
					type: "string",
					required: true,
					defaultValue: "member",
					input: false,
				},
			},
		},
	});
}
export type Auth = ReturnType<typeof createAuth>;
