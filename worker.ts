import { defineFacet, int, obj, str } from "@earendil-works/pi-roam/v1";
import { chord } from "@earendil-works/pi-roam/v1/worker";
import {
	answered,
	defineTool,
	getThingWith,
	makeAsAgents,
	thingTools,
} from "@earendil-works/pi-roam/v1/worker/harness";
import { Server, ServerId } from "./contract.ts";
export default defineFacet((_host, self) => {
	thingTools(self, Server, {
		description: "Local LM Studio model manager. Requires Work on This device.",
		tools: ({ here }) => [
			defineTool({
				name: "make",
				description: "Create an LM Studio management panel in this session.",
				parameters: obj({}),
				structuredOutputSchema: obj({ thing: ServerId }),
				execute: async (_, __, context) =>
					answered({
						thing: await chord(
							(ctx) => makeAsAgents(here, undefined, Server, { name: "LM Studio", input: {} }, ctx),
							context,
						),
					}),
			}),
			defineTool({
				name: "list",
				description: "list; returns local models as JSON. ",
				parameters: obj({ thing: ServerId }),
				structuredOutputSchema: obj({ models: str() }),
				execute: async ({ thing, ...args }, _, context) =>
					answered({
						models: await chord(
							async (ctx) => (await getThingWith(Server, thing, "control", ctx)).list(args, ctx),
							context,
						),
					}),
			}),
			defineTool({
				name: "load",
				description:
					"load; returns local models as JSON. Use key and fallback context (512–65536). Pi profile overrides context. One parallel request.",
				parameters: obj({ thing: ServerId, model: str(), context: int() }),
				structuredOutputSchema: obj({ models: str() }),
				execute: async ({ thing, ...args }, _, context) =>
					answered({
						models: await chord(
							async (ctx) => (await getThingWith(Server, thing, "control", ctx)).load(args, ctx),
							context,
						),
					}),
			}),
			defineTool({
				name: "unload",
				description: "unload; returns local models as JSON. Disrupts all clients. Only on explicit request.",
				parameters: obj({ thing: ServerId, instance: str() }),
				structuredOutputSchema: obj({ models: str() }),
				execute: async ({ thing, ...args }, _, context) =>
					answered({
						models: await chord(
							async (ctx) => (await getThingWith(Server, thing, "control", ctx)).unload(args, ctx),
							context,
						),
					}),
			}),
		],
	});
});
