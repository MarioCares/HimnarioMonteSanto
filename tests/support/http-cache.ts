import type { HymnCacheStore } from "@/modules/hymns/backend/cache/hymn-read-cache";
export class FakeEdgeCache implements HymnCacheStore {
	private readonly entries = new Map<
		string,
		{ response: Response; expires: number }
	>();
	private time = 0;
	advance(seconds: number) {
		this.time += seconds * 1000;
	}
	async match(key: string): Promise<Response | undefined> {
		const item = this.entries.get(key);
		if (!item || item.expires <= this.time) return undefined;
		return item.response.clone();
	}
	async put(key: string, response: Response): Promise<void> {
		const maxAge = response.headers
			.get("Cache-Control")
			?.split(",")
			.map((part) => part.trim())
			.find((part) => part.startsWith("max-age="));
		const seconds = Number(maxAge?.split("=")[1] ?? 0);
		this.entries.set(key, {
			response: response.clone(),
			expires: this.time + seconds * 1000,
		});
	}
}
