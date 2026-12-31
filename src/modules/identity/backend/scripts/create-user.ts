import { eq } from "drizzle-orm";
import { z } from "zod";
import { validateEnv } from "@/app/backend/env";
import { createDb } from "@/shared/backend/database/db";
import { userRoles } from "../../domain/models/authenticated-user";
import { createAuth } from "../auth/auth";
import { user } from "../persistence/auth.schema";

// La contraseña se recibe por entorno, nunca por argumentos ni se imprime.
const inputSchema = z.object({
	email: z.email(),
	name: z.string().trim().min(2),
	password: z.string().min(12),
	role: z.enum(userRoles).default("member"),
});

try {
	const env = validateEnv(process.env);
	const input = inputSchema.parse({
		email: process.env.BOOTSTRAP_USER_EMAIL,
		name: process.env.BOOTSTRAP_USER_NAME,
		password: process.env.BOOTSTRAP_USER_PASSWORD,
		role: process.env.BOOTSTRAP_USER_ROLE,
	});
	const db = createDb(env.DATABASE_URL);
	// Solo este proceso local permite registrar usuarios; el Worker siempre lo deshabilita.
	const auth = createAuth(db, env, { allowSignUp: true });
	const result = await auth.api.signUpEmail({
		body: { email: input.email, name: input.name, password: input.password },
	});
	// Better Auth puede devolver una respuesta genérica para correos duplicados.
	// Confirmar que el usuario devuelto existe antes de informar un alta exitosa.
	const [provisioned] = await db
		.update(user)
		.set({ role: input.role })
		.where(eq(user.id, result.user.id))
		.returning({ id: user.id });
	if (!provisioned) throw new Error("User was not created");
	console.info(`Usuario creado con perfil ${input.role}.`);
} catch {
	console.error(
		"No se pudo crear el usuario. Revisa la configuración, las migraciones y los datos; el correo debe ser único y la contraseña debe tener al menos 12 caracteres.",
	);
	process.exitCode = 1;
} finally {
	delete process.env.BOOTSTRAP_USER_PASSWORD;
}
