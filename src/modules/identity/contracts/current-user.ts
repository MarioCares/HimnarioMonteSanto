import { z } from "zod";

export const currentUserSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.email(),
	role: z.enum(["admin", "member"]),
});
export const currentUserResponseSchema = z.object({
	success: z.literal(true),
	data: currentUserSchema,
});
export type CurrentUser = z.infer<typeof currentUserSchema>;
