import { Hono } from "hono";
import type { AppEnv } from "@/app/backend/app-env";
import { success } from "@/shared/contracts/api-response";
import { requireAuth } from "../middleware/require-auth";
import { requireRole } from "../middleware/require-role";

export const identityRoutes = new Hono<AppEnv>();
identityRoutes.use("*", requireAuth);
identityRoutes.get("/me", (c) => c.json(success(c.get("user"))));
identityRoutes.get("/admin/status", requireRole(["admin"]), (c) =>
	c.json(success({ status: "ready" as const })),
);
