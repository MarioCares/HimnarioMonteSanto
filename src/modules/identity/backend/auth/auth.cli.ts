import "dotenv/config";
import { createDb } from "@/shared/backend/database/db";
import { createAuth } from "./auth";

// Valores sintéticos solo para generación offline. Nunca son usados por el Worker.
export const auth = createAuth(
	createDb("postgresql://schema:schema@localhost/schema"),
	{
		DATABASE_URL: "postgresql://schema:schema@localhost/schema",
		BETTER_AUTH_URL: "http://localhost:5173",
		BETTER_AUTH_SECRET: "schema-generation-only-not-a-runtime-secret",
	},
);
