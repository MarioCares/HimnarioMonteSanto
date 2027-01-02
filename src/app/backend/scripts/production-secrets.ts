import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "dotenv";
import { environmentSchema } from "../env";

export function productionSecrets(databaseUrl: unknown, secret: unknown) {
	const result = environmentSchema.safeParse({
		DATABASE_URL: databaseUrl,
		BETTER_AUTH_SECRET: secret,
		BETTER_AUTH_URL: "https://montesanto.cl",
	});
	if (!result.success)
		throw new Error(
			"DATABASE_URL o BETTER_AUTH_SECRET de producción no están configurados correctamente.",
		);
	return {
		DATABASE_URL: result.data.DATABASE_URL,
		BETTER_AUTH_SECRET: result.data.BETTER_AUTH_SECRET,
	};
}

export function prepareProductionSecrets({
	fromEnv = false,
	output = ".secrets.production.json",
}: {
	fromEnv?: boolean;
	output?: string;
} = {}) {
	const target = resolve(output);
	if (fromEnv) {
		const secrets = productionSecrets(
			process.env.DATABASE_URL,
			process.env.BETTER_AUTH_SECRET,
		);
		writeFileSync(target, JSON.stringify(secrets), {
			encoding: "utf8",
			flag: "wx",
			mode: 0o600,
		});
		return { path: target, created: true };
	}
	const local = parse(readFileSync(resolve(".env"), "utf8"));
	if (existsSync(target)) {
		const existing = JSON.parse(readFileSync(target, "utf8"));
		const secrets = productionSecrets(
			existing.DATABASE_URL,
			existing.BETTER_AUTH_SECRET,
		);
		if (secrets.DATABASE_URL !== local.DATABASE_URL)
			throw new Error(
				"El archivo de producción apunta a otra base. Revisa su configuración antes de desplegar.",
			);
		if (secrets.BETTER_AUTH_SECRET === local.BETTER_AUTH_SECRET)
			throw new Error(
				"Producción debe usar un secreto de autenticación distinto del local.",
			);
		return { path: target, created: false };
	}
	const secrets = productionSecrets(
		local.DATABASE_URL,
		randomBytes(48).toString("base64url"),
	);
	writeFileSync(target, JSON.stringify(secrets), {
		encoding: "utf8",
		flag: "wx",
		mode: 0o600,
	});
	return { path: target, created: true };
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	try {
		const args = process.argv.slice(2);
		const outputIndex = args.indexOf("--output");
		if (
			args.some(
				(value, index) =>
					value !== "--from-env" &&
					value !== "--output" &&
					!(outputIndex >= 0 && index === outputIndex + 1),
			)
		)
			throw new Error("Argumentos no válidos.");
		if (outputIndex !== -1 && !args[outputIndex + 1])
			throw new Error("Falta la ruta de salida.");
		const result = prepareProductionSecrets({
			fromEnv: args.includes("--from-env"),
			output: outputIndex === -1 ? undefined : args[outputIndex + 1],
		});
		console.info(
			`${result.created ? "Preparado" : "Validado"}: ${result.path}. Contiene solo DATABASE_URL y BETTER_AUTH_SECRET; no se muestran valores.`,
		);
	} catch {
		console.error(
			"No se pudo preparar el archivo de secretos. Revisa .env, el archivo de producción y las variables requeridas. No se modificaron archivos existentes.",
		);
		process.exitCode = 1;
	}
}
