import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React from "react";
import { createRoot } from "react-dom/client";

// Exercise the actual view with a host that suppresses native dialogs.
test("Unload requires explicit inline approval even without native dialogs", async (t) => {
	const { window } = new JSDOM('<div id="root"></div>');
	globalThis.IS_REACT_ACT_ENVIRONMENT = true;
	globalThis.window = window;
	globalThis.document = window.document;
	window.confirm = () => false;
	const dir = mkdtempSync(`${tmpdir()}/lm-view-`);
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	execFileSync("node_modules/.bin/tsc", [
		"--ignoreConfig",
		"--noCheck",
		"--jsx",
		"react",
		"--module",
		"esnext",
		"--outDir",
		dir,
		"src/manager.tsx",
	]);
	const source = readFileSync(`${dir}/manager.js`, "utf8");
	const js = source.slice(source.indexOf("function Screen("));
	const Screen = Function(
		"React",
		"useState",
		"useAction",
		"Button",
		"ErrorLine",
		`${js};return Screen`,
	)(
		React,
		React.useState,
		() => ({ run: (f) => f({}) }),
		({ onClick, children }) => React.createElement("button", { type: "button", onClick }, children),
		() => null,
	);
	const calls = [];
	const control = {
		list: async () =>
			JSON.stringify([
				{ key: "q", display_name: "Q", type: "llm", size_bytes: 1, loaded_instances: [{ id: "q:1", config: {} }] },
			]),
		unload: async (args) => {
			calls.push(args);
			return "[]";
		},
	};
	const root = createRoot(document.querySelector("#root"));
	t.after(() => {
		React.act(() => root.unmount());
		window.close();
	});
	await React.act(async () => root.render(React.createElement(Screen, { held: { can: { control } } })));
	const click = async (name) => {
		const b = [...document.querySelectorAll("button")].find((x) => x.textContent === name);
		assert.ok(b, `Missing ${name}`);
		await React.act(async () => b.click());
	};
	await click("Afficher les modèles");
	await click("Décharger");
	await click("Annuler");
	assert.deepEqual(calls, []);
	await click("Décharger");
	await click("Confirmer");
	assert.deepEqual(calls, [{ instance: "q:1" }]);
});
