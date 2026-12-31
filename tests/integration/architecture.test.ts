import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../src");
function sourceFiles(directory: string): string[] {
	return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
		const path = join(directory, entry.name);
		return entry.isDirectory()
			? sourceFiles(path)
			: /\.tsx?$/.test(path) && !path.includes(".test.")
				? [path]
				: [];
	});
}
const imports = (source: string) =>
	[...source.matchAll(/(?:from\s+|import\s*)["']([^"']+)["']/g)].map(
		(match) => match[1] ?? "",
	);
const normalized = (path: string) => path.replaceAll("\\", "/");

describe("architecture boundaries", () => {
	it("keeps domain/application independent of HTTP, persistence and frontend", () => {
		const violations: string[] = [];
		for (const file of sourceFiles(root)) {
			const name = normalized(relative(root, file));
			if (!/(?:^|\/)(domain|application)\//.test(name)) continue;
			for (const dependency of imports(readFileSync(file, "utf8"))) {
				const target = dependency.startsWith("@/")
					? dependency.slice(2)
					: dependency.startsWith(".")
						? normalized(relative(root, resolve(dirname(file), dependency)))
						: dependency;
				if (!/(?:^|\/)(domain|application)\//.test(target))
					violations.push(`${name} -> ${dependency}`);
			}
		}
		expect(violations).toEqual([]);
	});
	it("keeps frontend imports away from server and domain implementations", () => {
		const violations: string[] = [];
		for (const file of sourceFiles(root)) {
			const name = normalized(relative(root, file));
			if (!name.includes("/frontend/")) continue;
			for (const dependency of imports(readFileSync(file, "utf8"))) {
				const target = dependency.startsWith("@/")
					? dependency.slice(2)
					: dependency.startsWith(".")
						? normalized(relative(root, resolve(dirname(file), dependency)))
						: dependency;
				if (/(?:^|\/)(backend|domain|application)\//.test(target))
					violations.push(`${name} -> ${dependency}`);
			}
		}
		expect(violations).toEqual([]);
	});
});
