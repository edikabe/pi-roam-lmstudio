import assert from "node:assert/strict";
import { test } from "node:test";
import { createLanguage } from "@earendil-works/pi-roam/v1";
import { list, load } from "../src/client.ts";
import { messages } from "../src/messages.ts";

const french = messages.in(
	createLanguage("fr", { catalogs: new Map(), own: new Map(), locales: [] }, (report) =>
		assert.fail(JSON.stringify(report)),
	),
);

test("A single context refusal renders in the reader’s language with English as fallback", async () => {
	const message = messages.message("contextRange");
	await assert.rejects(load("q", 512, { context: 131072 }), { details: { message } });
	assert.equal(messages.in(undefined).render(message), "The Pi context must be between 512 and 65,536 tokens.");
	assert.equal(french.render(message), "Le contexte Pi doit être compris entre 512 et 65 536 tokens.");
});

test("HTTP failures keep the original LM Studio detail within the existing 300-character limit", async (t) => {
	const detail = "External error: é".repeat(30);
	t.mock.method(globalThis, "fetch", async () => new Response(detail, { status: 503 }));
	const message = messages.message("httpError", 503, detail.slice(0, 300));
	await assert.rejects(list(), { details: { message } });
	assert.equal(messages.render(message), `LM Studio 503: ${detail.slice(0, 300)}`);
	assert.equal(french.render(message), `LM Studio 503 : ${detail.slice(0, 300)}`);
});
