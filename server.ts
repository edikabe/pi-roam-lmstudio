import { type Ctx, defineFacet, forbidden, invalid, type PiRoamPrincipal } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing, Things, thingServer } from "@earendil-works/pi-roam/v1/server";
import { machineAnswer, machineAvailable } from "@earendil-works/pi-roam/v1/server/environments";
import * as api from "./client.ts";
import { Server } from "./contract.ts";
import { profiles } from "./profiles.ts";
export default defineFacet((host) => {
	let busy = false;
	thingServer(host, Server, {
		implement: ({ workspace, caller }) => {
			async function check(ctx: Ctx<PiRoamPrincipal>) {
				const id = (await ctx.get(OneThing, { kind: ThisDevice.name })).thing.value;
				if (
					!id ||
					!machineAvailable(
						caller,
						await machineAnswer(
							await ctx.get(Things, {}),
							caller.kind === "agent" ? caller.session : workspace,
							id,
							caller,
							ctx,
						),
					)
				)
					throw forbidden("Accès à cette machine requis");
			}

			async function run(ctx: Ctx<PiRoamPrincipal>, change?: () => Promise<void>) {
				await check(ctx);
				if (change && busy) throw invalid("args", "Opération en cours");
				if (change) busy = true;
				try {
					await change?.();
					const limits = await profiles();
					return JSON.stringify((await api.list()).map((m) => ({ ...m, pi: limits.get(m.key) })));
				} catch (e) {
					throw invalid("args", String(e));
				} finally {
					if (change) busy = false;
				}
			}
			return {
				list: (_, ctx) => run(ctx),
				load: ({ model, context }, ctx) =>
					run(ctx, async () => api.load(model, context, (await profiles()).get(model))),
				unload: ({ instance }, ctx) => run(ctx, () => api.unload(instance)),
			};
		},
	});
});
