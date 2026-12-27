import assert from "node:assert/strict";
import { test } from "node:test";
import { load, unload } from "../src/client.ts";

test("Validates the local catalog before changing memory", async (t) => {
	const loaded_instances: { id: string }[] = [];
	const posts: unknown[] = [];
	t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
		if (options.body) posts.push([url, JSON.parse(String(options.body))]);
		return Response.json({ models: [{ key: "local", type: "llm", max_context_length: 8192, loaded_instances }] });
	});
	await assert.rejects(load("unknown", 512));
	await assert.rejects(load("local", 16384));
	await assert.rejects(unload("other"));
	await load("local", 8192);
	loaded_instances.push({ id: "local:1" });
	await assert.rejects(load("local", 8192));
	await unload("local:1");
	assert.deepEqual(posts, [
		["http://127.0.0.1:1234/api/v1/models/load", { model: "local", context_length: 8192, parallel: 1 }],
		["http://127.0.0.1:1234/api/v1/models/unload", { instance_id: "local:1" }],
	]);
});

import { limits } from "../src/profiles.ts";

test("Local Pi limits win, without forwarding credentials", async (t) => {
	const provider = {
		baseUrl: "http://127.0.0.1:1234/v1",
		apiKey: "mock",
		models: [{ id: "q", contextWindow: 32768, maxTokens: 4096 }],
	};
	const profile = limits(JSON.stringify({ providers: { lmstudio: provider } })).get("q");
	assert.deepEqual(profile, { context: 32768, output: 4096 });
	let post: unknown;
	t.mock.method(globalThis, "fetch", async (_url: string, options: RequestInit) => {
		if (options.body) post = JSON.parse(String(options.body));
		return Response.json({ models: [{ type: "llm", key: "q", loaded_instances: [], max_context_length: 65536 }] });
	});
	await load("q", 8192, profile);
	assert.deepEqual(post, { model: "q", parallel: 1, context_length: 32768 });
	await assert.rejects(load("q", 8192, { context: 131072 }));
});
