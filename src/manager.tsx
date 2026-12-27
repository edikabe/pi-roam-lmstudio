import { Button } from "@earendil-works/elanor-react";
import type { Context, MessageData } from "@earendil-works/pi-roam/v1";
import {
	ErrorLine,
	messageOf,
	type ThingViewProps,
	useAction,
	useMessages,
	useMessageText,
} from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import type { Model } from "./client.ts";
import { messages, type Server } from "./contract.ts";

export function Screen({ held }: ThingViewProps<typeof Server, []>) {
	const { t, locale } = useMessages(messages);
	const control = held.can.control;
	const action = useAction(held);
	const messageText = useMessageText();
	const [refusal, setRefusal] = useState<MessageData>();
	const [models, set] = useState<Model[] | null>(null);
	const [confirming, confirm] = useState<string | null>(null);
	const [context, choose] = useState(32768);
	if (!control) return <p>{t("access")}</p>;
	const number = new Intl.NumberFormat(locale ?? "en").format;
	const size = new Intl.NumberFormat(locale ?? "en", {
		style: "unit",
		unit: "gigabyte",
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	}).format;
	// useAction stores translated text. Keep the message too so a visible error follows a language switch.
	const update = (call: (ctx: Context) => Promise<string>) =>
		action.run(async (ctx) => {
			setRefusal(undefined);
			try {
				const json = await call(ctx);
				confirm(null);
				set(JSON.parse(json));
			} catch (error) {
				setRefusal(messageOf(error));
				throw error;
			}
		});
	return (
		<div style={{ padding: 18, overflow: "auto", height: "100%" }}>
			<div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
				<strong>{t("heading")}</strong>
				<Button pending={action.pending} onClick={() => update((ctx) => control.list({}, ctx))}>
					{models ? t("refresh") : t("show")}
				</Button>
			</div>
			<ErrorLine text={refusal && action.error ? messageText(refusal) : action.error} />
			{models && (
				<>
					<p>
						<output>
							{t(
								"summary",
								number(models.length),
								number(models.reduce((n, m) => n + m.loaded_instances.length, 0)),
							)}
						</output>
					</p>
					{models.some((m) => m.type === "llm" && !m.pi) && (
						<label>
							{t("fallback")}{" "}
							<select value={context} onChange={(e) => choose(Number(e.target.value))}>
								{[4096, 8192, 16384, 32768, 65536].map((n) => (
									<option key={n} value={n}>
										{number(n)}
									</option>
								))}
							</select>
						</label>
					)}
				</>
			)}
			{models?.map((m) => (
				<section
					key={m.key}
					aria-label={m.display_name}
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
						{m.type.toUpperCase()} · {size(m.size_bytes / 1e9)}
					</p>
					<code>{m.key}</code>
					{m.pi && (
						<p>
							{t("profile", number(m.pi.context))}
							{m.pi.output ? ` · ${t("output", number(m.pi.output))}` : ""}
						</p>
					)}
					{m.loaded_instances.length ? (
						m.loaded_instances.map((i) => (
							<div key={i.id}>
								<p style={{ color: "#16ad89" }}>
									<span aria-hidden="true">●</span> {t("loaded")}
									{i.config.context_length ? ` · ${t("context", number(i.config.context_length))}` : ""}
								</p>
								{i.config.parallel && <p>{t("parallel", number(i.config.parallel))}</p>}
								{m.pi && (m.pi.context !== i.config.context_length || i.config.parallel !== 1) && (
									<p role="alert">{t("mismatch")}</p>
								)}
								{confirming === i.id ? (
									<>
										<p role="alert">{t("question", i.id)}</p>
										<div style={{ display: "flex", gap: 10 }}>
											<Button pending={action.pending} onClick={() => confirm(null)}>
												{t("cancel")}
											</Button>
											<Button
												pending={action.pending}
												onClick={() => update((ctx) => control.unload({ instance: i.id }, ctx))}
											>
												{t("confirm")}
											</Button>
										</div>
									</>
								) : (
									<Button pending={action.pending} onClick={() => confirm(i.id)}>
										{t("unload")}
									</Button>
								)}
							</div>
						))
					) : (
						<p>
							<Button
								pending={action.pending}
								onClick={() =>
									update((ctx) =>
										control.load(
											{ model: m.key, context: Math.min(context, m.max_context_length || context) },
											ctx,
										),
									)
								}
							>
								{t("load")}
							</Button>
						</p>
					)}
				</section>
			))}
			<p>{t("help")}</p>
		</div>
	);
}
