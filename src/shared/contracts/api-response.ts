import { z } from "zod";

export const apiErrorSchema = z.object({
	success: z.literal(false),
	error: z.object({
		code: z.string(),
		message: z.string(),
		details: z.unknown().optional(),
	}),
});
export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;
export type ApiSuccessResponse<T> = { success: true; data: T };

export function success<T>(data: T): ApiSuccessResponse<T> {
	return { success: true, data };
}
export function failure(
	code: string,
	message: string,
	details?: unknown,
): ApiErrorResponse {
	return {
		success: false,
		error: { code, message, ...(details === undefined ? {} : { details }) },
	};
}
