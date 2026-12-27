import assert from "node:assert/strict";
import { test } from "node:test";
import { BACKGROUND_CONTEXT, Pi } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns, standIn } from "@earendil-works/pi-roam/v1/testing/page";
import { HostedView } from "@earendil-works/pi-roam/v1/web";
import { Preview, Server } from "../src/contract.ts";
import { messages, modelError } from "../src/messages.ts";
import web from "../src/web.tsx";

const workspace = ids.workspace("pi");
const thing = ids.thing("models", Server);
const catalog = JSON.stringify([
	{
		key: "q",
		display_name: "Local Q",
		type: "llm",
		size_bytes: 1250000000,
		pi: { context: 32768, output: 4096 },
		loaded_instances: [{ id: "q:1", config: { context_length: 8192, parallel: 2 } }],
	},
	{ key: "r", display_name: "Local R", type: "llm", size_bytes: 500000000, loaded_instances: [] },
]);

test("Switching languages keeps model keys, context values and inline unload approval intact", async (test) => {
	const page = await pageStandIns(
		{
			facets: [{ name: "edikabe.lmstudio", facet: web }],
			builtIns: ["things"],
			tree: {
				workspace,
				name: "Pi",
				kind: Pi.name,
				things: [{ thing, name: "LM Studio", kind: Server.name, ticks: ["control"] }],
			},
			kinds: [Server],
			serve: [
				standIn(Server, () => ({
					list: async () => catalog,
					load: async () => {
						throw modelError(messages.message("httpError", 409, "Model R busy"));
					},
					unload: async () => "[]",
				})),
			],
		},
		BACKGROUND_CONTEXT,
	);
	test.after(() => page.close(BACKGROUND_CONTEXT));
	page.render(
		<HostedView target={{ kind: "thing", thing, workspace }} view={Preview} piece={[]} onPiece={() => {}} />,
	);
	const { screen, user } = page;
	const click = async (name: string) => user.click(await screen.findByRole("button", { name }));
	await click("Show models");
	await screen.findByText("Models on disk: 2 · Instances in memory: 1");
	screen.getByText("LLM · 1.25 GB");
	screen.getByText("Pi profile · 32,768 tokens · Max. response: 4,096 tokens");
	await user.selectOptions(screen.getByRole("combobox", { name: /Context without/ }), "16384");
	await click("Load");
	await screen.findByText("LM Studio 409: Model R busy");
	await click("Unload");
	await screen.findByText("Unload q:1 for all apps?");
	page.behavior.setLanguage("fr");
	await screen.findByText("Décharger q:1 pour toutes les applications ?");
	screen.getByText("LM Studio 409 : Model R busy");
	screen.getByText("LLM · 1,25 Go");
	screen.getByText("Profil Pi · 32 768 tokens · Réponse max. : 4 096 tokens");
	screen.getByText("Requêtes simultanées : 2");
	screen.getByText(/Les réglages diffèrent/);
	screen.getByRole("option", { name: /16\s384/, selected: true });
	await click("Annuler");
	assert.equal(
		page.log.calls.some((call) => call.method === "unload"),
		false,
	);
	await click("Charger");
	await screen.findByText("LM Studio 409 : Model R busy");
	assert.deepEqual(
		page.log.calls.filter((call) => call.method === "load").map((call) => call.args),
		[
			{ model: "r", context: 16384 },
			{ model: "r", context: 16384 },
		],
	);
	await click("Décharger");
	await click("Confirmer");
	await screen.findByText("Modèles sur disque : 0 · Instances en mémoire : 0");
	assert.deepEqual(
		page.log.calls.filter((call) => call.method === "unload").map((call) => call.args),
		[{ instance: "q:1" }],
	);
});
