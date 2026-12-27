import { type CatalogShape, invalid, type MessageData } from "@earendil-works/pi-roam/v1";
import { lmstudio } from "./plugin.ts";

const en = {
	title: "LM Studio",
	view: "Models",
	control: "Manage local models",
	access: "You need permission to manage local models.",
	heading: "LM Studio · Local models",
	show: "Show models",
	refresh: "Refresh",
	summary: (models: string, instances: string) => `Models on disk: ${models} · Instances in memory: ${instances}`,
	fallback: "Context without a Pi profile (tokens)",
	profile: (context: string) => `Pi profile · ${context} tokens`,
	output: (limit: string) => `Max. response: ${limit} tokens`,
	loaded: "Loaded",
	context: (length: string) => `${length} tokens`,
	parallel: (count: string) => `Concurrent requests: ${count}`,
	mismatch: "Settings differ from the Pi profile. Unload the model and reload it here to apply the profile.",
	question: (instance: string) => `Unload ${instance} for all apps?`,
	cancel: "Cancel",
	confirm: "Confirm",
	unload: "Unload",
	load: "Load",
	help: "The Pi profile applies when you load a model from this panel. The context gauge is in the conversation input bar. Loaded models are shared across apps. To chat, choose a configured model in your session’s model picker.",
	deviceRequired: "You need Work access on This device.",
	busy: "An operation is already in progress.",
	contextRange: "The Pi context must be between 512 and 65,536 tokens.",
	unavailable: "The model is unavailable, already loaded, or the context is too large.",
	missing: "Instance not found.",
	profileAccess: "Cannot access the Pi configuration.",
	profileInvalid: "Cannot read the Pi configuration. Check models.json.",
	httpError: (status: number, detail: string) => `LM Studio ${status}: ${detail}`,
	failure: (detail: string) => `LM Studio operation failed: ${detail}`,
};

const fr = {
	title: "LM Studio",
	view: "Modèles",
	control: "Gérer les modèles locaux",
	access: "Tu dois avoir l’autorisation de gérer les modèles locaux.",
	heading: "LM Studio · Modèles locaux",
	show: "Afficher les modèles",
	refresh: "Actualiser",
	summary: (models: string, instances: string) =>
		`Modèles sur disque : ${models} · Instances en mémoire : ${instances}`,
	fallback: "Contexte hors profil Pi (tokens)",
	profile: (context: string) => `Profil Pi · ${context} tokens`,
	output: (limit: string) => `Réponse max. : ${limit} tokens`,
	loaded: "Chargé",
	context: (length: string) => `${length} tokens`,
	parallel: (count: string) => `Requêtes simultanées : ${count}`,
	mismatch: "Les réglages diffèrent du profil Pi. Décharge le modèle puis recharge-le ici pour appliquer le profil.",
	question: (instance: string) => `Décharger ${instance} pour toutes les applications ?`,
	cancel: "Annuler",
	confirm: "Confirmer",
	unload: "Décharger",
	load: "Charger",
	help: "Le profil Pi s’applique au chargement depuis ce panneau. La jauge de contexte est dans la barre de saisie de la conversation. Les modèles chargés sont partagés entre les applications. Pour discuter, choisis un modèle configuré dans le sélecteur de ta session.",
	deviceRequired: "Tu dois avoir le droit de travailler sur cet appareil.",
	busy: "Une opération est déjà en cours.",
	contextRange: "Le contexte Pi doit être compris entre 512 et 65 536 tokens.",
	unavailable: "Le modèle est indisponible, déjà chargé ou le contexte est trop grand.",
	missing: "Instance introuvable.",
	profileAccess: "Configuration Pi inaccessible.",
	profileInvalid: "Configuration Pi illisible. Vérifie models.json.",
	httpError: (status: number, detail: string) => `LM Studio ${status} : ${detail}`,
	failure: (detail: string) => `Échec de l’opération LM Studio : ${detail}`,
} satisfies CatalogShape<typeof en>;

export const messages = lmstudio.messages({ en, fr });

// Keep a diagnostic for tools and let each reader translate the refusal in useAction.
export function modelError(message: MessageData) {
	return invalid("args", messages.in(undefined).render(message), { message });
}
