import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { clearCacheOnSessionChange } from "./session-cache";

describe("session cache isolation", () => {
	it.each([
		["user-a", null],
		["user-a", "user-b"],
		[null, "user-a"],
	] as const)("clears remote data on transition %s → %s", (previous, next) => {
		const client = new QueryClient();
		client.setQueryData(["private", "data"], { secret: "user-a-only" });
		clearCacheOnSessionChange(client, previous, next);
		expect(client.getQueryCache().getAll()).toHaveLength(0);
	});
	it("preserves data when the same user's session refreshes", () => {
		const client = new QueryClient();
		client.setQueryData(["private"], "value");
		clearCacheOnSessionChange(client, "user-a", "user-a");
		expect(client.getQueryData(["private"])).toBe("value");
	});
});
