import { z } from "zod";

export const environmentSchema = z.object({
	DATABASE_URL: z
		.url()
		.refine((value) => /^(postgres|postgresql):/.test(value)),
	BETTER_AUTH_URL: z.url().refine((value) => /^https?:/.test(value)),
	BETTER_AUTH_SECRET: z
		.string()
		.min(32)
		.refine((value) => !value.startsWith("replace-with-")),
});
export type RuntimeBindings = z.infer<typeof environmentSchema>;

export class EnvironmentError extends Error {
	constructor() {
		super("Invalid server environment");
		this.name = "EnvironmentError";
	}
}
export function validateEnv(bindings: unknown): RuntimeBindings {
	const parsed = environmentSchema.safeParse(bindings);
	if (!parsed.success) throw new EnvironmentError();
	return parsed.data;
}
