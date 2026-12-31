import { describe, expect, it } from "vitest";
import { safeRedirect } from "./safe-redirect";

describe("login redirect", () => {
	it.each([
		"https://external.example",
		"//external.example",
		"/\\external.example",
		"/login",
		"/api/v1/auth/sign-out",
		undefined,
		"/\n/external.example",
	])("rejects an unsafe destination: %s", (value) => {
		expect(safeRedirect(value)).toBe("/cuenta");
	});
	it("preserves local path and query", () => {
		expect(safeRedirect("/cuenta?section=profile#name")).toBe(
			"/cuenta?section=profile#name",
		);
	});
});
