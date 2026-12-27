import { messages, modelError } from "./messages.ts";
import type { Profile } from "./profiles.ts";
export type Model = {
	key: string;
	pi?: Profile;
	display_name: string;
	type: string;
	size_bytes: number;
	max_context_length: number;
	loaded_instances: { id: string; config: { context_length?: number; parallel?: number } }[];
};
async function request(path: string, body?: object) {
	const res = await fetch(`http://127.0.0.1:1234/api/v1/models${path}`, {
		redirect: "error",
		signal: AbortSignal.timeout(body ? 180000 : 8000),
		...(body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
	});
	if (!res.ok) throw modelError(messages.message("httpError", res.status, (await res.text()).slice(0, 300)));
	return res.json();
}
export async function list(): Promise<Model[]> {
	return ((await request("")) as { models: Model[] }).models;
}
export async function load(model: string, fallback: number, profile?: Profile) {
	const context = profile?.context ?? fallback;
	if (context < 512 || context > 65536) throw modelError(messages.message("contextRange"));
	const m = (await list()).find((x) => x.key === model);
	if (!m || m.loaded_instances.length || context > m.max_context_length)
		throw modelError(messages.message("unavailable"));
	await request("/load", { model, ...(m.type === "llm" ? { context_length: context, parallel: 1 } : {}) });
}
export async function unload(instance: string) {
	if (!(await list()).some((m) => m.loaded_instances.some((i) => i.id === instance)))
		throw modelError(messages.message("missing"));
	await request("/unload", { instance_id: instance });
}
