import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	prepareProductionSecrets,
	productionSecrets,
} from "./production-secrets";

afterEach(() => vi.unstubAllEnvs());
describe("production secret preparation", () => {
	it("only serializes the two runtime secrets and rejects invalid data without exposing input", () => {
		expect(
			productionSecrets(
				"postgresql://test:test@localhost/database",
				"production-test-secret-longer-than-32-characters",
			),
		).toEqual({
			DATABASE_URL: "postgresql://test:test@localhost/database",
			BETTER_AUTH_SECRET: "production-test-secret-longer-than-32-characters",
		});
		expect(() =>
			productionSecrets(
				"sensitive-invalid-connection",
				"short-sensitive-password",
			),
		).toThrow("no están configurados correctamente");
	});
	it("writes only runtime values in CI and refuses to overwrite an existing file", () => {
		const directory = mkdtempSync(join(tmpdir(), "himnario-secrets-test-"));
		const output = join(directory, "runtime.json");
		try {
			vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost/database");
			vi.stubEnv(
				"BETTER_AUTH_SECRET",
				"production-test-secret-longer-than-32-characters",
			);
			vi.stubEnv("CLOUDFLARE_API_TOKEN", "test-token-must-not-be-exported");
			expect(prepareProductionSecrets({ fromEnv: true, output }).created).toBe(
				true,
			);
			expect(
				Object.keys(JSON.parse(readFileSync(output, "utf8"))).sort(),
			).toEqual(["BETTER_AUTH_SECRET", "DATABASE_URL"]);
			writeFileSync(output, "preserve-existing");
			expect(() =>
				prepareProductionSecrets({ fromEnv: true, output }),
			).toThrow();
			expect(readFileSync(output, "utf8")).toBe("preserve-existing");
		} finally {
			const target = resolve(directory);
			if (
				dirname(target) === resolve(tmpdir()) &&
				basename(target).startsWith("himnario-secrets-test-")
			) {
				rmSync(target, { recursive: true, force: true });
			}
		}
	});
});
