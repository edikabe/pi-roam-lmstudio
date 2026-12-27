import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { messages, modelError } from "./messages.ts";
// Only return the model limits; never expose keys, headers or other providers.
export type Profile = { context: number; output?: number };
export function limits(raw: string) {
	const result = new Map<string, Profile>();
	const p = JSON.parse(raw)?.providers?.lmstudio;
	if (!["http://127.0.0.1:1234/v1", "http://localhost:1234/v1"].includes(p?.baseUrl)) return result;
	for (const m of p.models ?? []) {
		if (typeof m.id === "string" && Number.isSafeInteger(m.contextWindow) && m.contextWindow > 0)
			result.set(m.id, {
				context: m.contextWindow,
				output: Number.isSafeInteger(m.maxTokens) ? m.maxTokens : undefined,
			});
	}
	return result;
}
export async function profiles() {
	let raw: string;
	try {
		raw = await readFile(join(homedir(), ".config/pi/server/default/models.json"), "utf8");
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === "ENOENT") return new Map<string, Profile>();
		throw modelError(messages.message("profileAccess"));
	}
	try {
		return limits(raw);
	} catch {
		throw modelError(messages.message("profileInvalid"));
	}
}
