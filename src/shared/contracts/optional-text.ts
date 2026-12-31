import { z } from "zod";

// El contrato usa undefined para omitir valores; null se reserva para borrar valores.
export const optionalTextSchema = z.preprocess(
	(value) =>
		typeof value === "string" && value.trim() === "" ? undefined : value,
	z.string().trim().optional(),
);
