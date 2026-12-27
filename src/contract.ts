import { editor, type IdOf, int, method, obj, str } from "@earendil-works/pi-roam/v1";
import { lmstudio } from "./plugin.ts";
export const messages = lmstudio.messages({
	en: { title: "LM Studio", view: "Models", control: "Manage local models" },
	fr: { title: "LM Studio", view: "Modèles", control: "Gérer les modèles locaux" },
});
export const Preview = lmstudio.view("models");
export const Server = lmstudio.thing("manager", {
	version: 1,
	make: { atLeast: editor },
	input: obj({}),
	state: {},
	methods: {
		list: method(obj({}), str()),
		load: method(obj({ model: str(), context: int({ min: 512, max: 65536 }) }), str()),
		unload: method(obj({ instance: str() }), str()),
	},
	ticks: { control: { label: messages.message("control"), atLeast: editor, gives: ["list", "load", "unload"] } },
});
export const ServerId = str<IdOf<typeof Server>>();
