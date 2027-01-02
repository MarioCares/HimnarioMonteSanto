import { ApplicationError } from "@/shared/application/application-error";

export class HymnNotFoundError extends ApplicationError {
	constructor() {
		super("not_found", "HYMN_NOT_FOUND", "El himno solicitado no existe.");
	}
}
