import { Button } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { ErrorLine, MonitoringIcon, type ThingViewProps, thingPage, useAction } from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import { messages, Preview, Server } from "./contract.ts";
export default defineFacet((_host, self) => {
	thingPage(self, Server, {
		title: messages.message("title"),
		icon: MonitoringIcon,
		views: [{ id: Preview, title: messages.message("view"), area: "main", component: Screen, read: [] }],
	});
	self.contribute(Translations, messages.translations);
});

import type { Model } from "./client.ts";

function Screen({ held }: ThingViewProps<typeof Server, []>) {
	const control = held.can.control;
	const action = useAction(held);
	const [models, set] = useState<Model[] | null>(null);
	const [confirming, confirm] = useState<string | null>(null);
	const [context, choose] = useState(32768);
	if (!control) return <p>Accès requis</p>;
	const update = (json: string) => {
		confirm(null);
		set(JSON.parse(json));
	};
	return (
		<div style={{ padding: 18, overflow: "auto", height: "100%" }}>
			<div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
				<strong>LM Studio · Local</strong>
				<Button
					pending={action.pending}
					onClick={() => action.run(async (ctx) => update(await control.list({}, ctx)))}
				>
					{models ? "Actualiser" : "Afficher les modèles"}
				</Button>
			</div>
			<ErrorLine text={action.error} />
			{models && (
				<>
					<p>
						{models.length} sur disque · {models.reduce((n, m) => n + m.loaded_instances.length, 0)} en mémoire
					</p>
					{models.some((m) => m.type === "llm" && !m.pi) && (
						<label>
							Contexte hors profil Pi{" "}
							<select value={context} onChange={(e) => choose(Number(e.target.value))}>
								{[4096, 8192, 16384, 32768, 65536].map((n) => (
									<option key={n}>{n}</option>
								))}
							</select>
						</label>
					)}
				</>
			)}
			{models?.map((m) => (
				<section
					key={m.key}
					style={{
						padding: 16,
						border: "1px solid #8885",
						borderRadius: 14,
						marginTop: 16,
						overflowWrap: "anywhere",
					}}
				>
					<strong>{m.display_name}</strong>
					<p>
						{m.type.toUpperCase()} · {(m.size_bytes / 1e9).toFixed(2)} Go
					</p>
					<code>{m.key}</code>
					{m.pi && (
						<p>
							Profil Pi · {m.pi.context.toLocaleString("fr-FR")} tokens
							{m.pi.output ? ` · réponse max. ${m.pi.output.toLocaleString("fr-FR")}` : ""}
						</p>
					)}
					{m.loaded_instances.length ? (
						m.loaded_instances.map((i) => (
							<div key={i.id}>
								<p style={{ color: "#16ad89" }}>
									● Chargé {i.config.context_length ? `· ${i.config.context_length} tokens` : ""}
								</p>
								{i.config.parallel && <p>Requêtes simultanées : {i.config.parallel}</p>}
								{m.pi && (m.pi.context !== i.config.context_length || i.config.parallel !== 1) && (
									<p role="alert">
										Réglages différents du profil Pi. Décharge puis recharge ici pour synchroniser.
									</p>
								)}
								{confirming === i.id ? (
									<>
										<p>Décharger {i.id} pour toutes les applications ?</p>
										<div style={{ display: "flex", gap: 10 }}>
											<Button pending={action.pending} onClick={() => confirm(null)}>
												Annuler
											</Button>
											<Button
												pending={action.pending}
												onClick={() =>
													action.run(async (ctx) => update(await control.unload({ instance: i.id }, ctx)))
												}
											>
												Confirmer
											</Button>
										</div>
									</>
								) : (
									<Button pending={action.pending} onClick={() => confirm(i.id)}>
										Décharger
									</Button>
								)}
							</div>
						))
					) : (
						<p>
							<Button
								pending={action.pending}
								onClick={() =>
									action.run(async (ctx) =>
										update(
											await control.load(
												{ model: m.key, context: Math.min(context, m.max_context_length || context) },
												ctx,
											),
										),
									)
								}
							>
								Charger
							</Button>
						</p>
					)}
				</section>
			))}
			<p>
				Le profil Pi s’applique au chargement depuis ce panneau. La jauge de contexte est dans la barre de saisie de
				la conversation. Le chargement est partagé entre les applications. Pour discuter, choisis un modèle
				configuré dans le sélecteur de ta session.
			</p>
		</div>
	);
}
