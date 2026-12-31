import { describe, expect, it } from "vitest";
import { loginSchema } from "./login.schema";

describe("login input normalization", () => {
	it("trims and normalizes the email before validating while preserving the password", () => {
		expect(
			loginSchema.parse({
				email: "  MARIO@example.com  ",
				password: "  password  ",
			}),
		).toEqual({
			email: "mario@example.com",
			password: "  password  ",
		});
	});
});
