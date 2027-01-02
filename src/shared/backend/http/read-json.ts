import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "@/app/backend/app-env";
export async function readJson(c: Context<AppEnv>): Promise<unknown> {
	const contentType = c.req
		.header("Content-Type")
		?.split(";")[0]
		?.trim()
		.toLowerCase();
	if (contentType !== "application/json")
		throw new HTTPException(415, {
			message: "El cuerpo debe enviarse como application/json.",
		});
	try {
		return await c.req.json<unknown>();
	} catch {
		throw new HTTPException(400, {
			message: "El cuerpo no contiene JSON válido.",
		});
	}
}
