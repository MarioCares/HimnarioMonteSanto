import type { CreateHymnInput } from "./create-hymn.input";

export type UpdateHymnInput = { id: string } & Partial<CreateHymnInput>;
