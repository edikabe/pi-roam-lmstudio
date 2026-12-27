import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { MonitoringIcon, thingPage } from "@earendil-works/pi-roam/v1/web";
import { messages, Preview, Server } from "./contract.ts";
import { Screen } from "./manager.tsx";

export default defineFacet((_host, self) => {
	thingPage(self, Server, {
		title: messages.message("title"),
		icon: MonitoringIcon,
		views: [{ id: Preview, title: messages.message("view"), area: "main", component: Screen, read: [] }],
	});
	self.contribute(Translations, messages.translations);
});
