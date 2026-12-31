export function safeRedirect(value: unknown): string {
	if (
		typeof value !== "string" ||
		!value.startsWith("/") ||
		value.startsWith("//") ||
		value.includes("\\") ||
		[...value].some((char) => char.charCodeAt(0) < 32)
	)
		return "/cuenta";
	try {
		const url = new URL(value, "https://local.invalid");
		if (
			url.origin !== "https://local.invalid" ||
			url.pathname === "/login" ||
			url.pathname.startsWith("/api/")
		)
			return "/cuenta";
		return `${url.pathname}${url.search}${url.hash}`;
	} catch {
		return "/cuenta";
	}
}
