import { registerHooks } from "node:module";

// A linked Pi SDK resolves its test-only dependencies from this project, not the Pi runtime.
const local = new Set(["@testing-library/dom", "@testing-library/user-event", "jsdom"]);
registerHooks({
	resolve(specifier, context, next) {
		return next(specifier, local.has(specifier) ? { ...context, parentURL: import.meta.url } : context);
	},
});
