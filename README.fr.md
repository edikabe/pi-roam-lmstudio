# LM Studio

[English](README.md) · [Autres plugins Pi Roam](https://edikabe.github.io/pi-roam-plugins/)

Consulte les modèles sur disque et les instances en mémoire. Charge un modèle avec une limite de contexte, compare ses réglages à ton profil Pi ou décharge une instance pour libérer de la mémoire. Ce plugin gère les **modèles locaux** : il ne télécharge aucun modèle, ne supprime aucun fichier et n’ajoute pas de fournisseur de modèles à Pi.

## Langue

Le panneau suit la langue de Pi Roam et les préférences du navigateur. La langue de repli est l’anglais. Tu peux passer du français à l’anglais ou inversement sans perdre le contexte sélectionné ni fermer une confirmation de déchargement. Les quantités, les limites en tokens et les tailles des modèles suivent les conventions locales. Les noms et les clés des modèles, les identifiants des instances et les détails d’erreurs fournis par LM Studio ne sont pas traduits.

## Démarrage rapide

1. Télécharge un modèle dans LM Studio. Démarre son serveur local sur `127.0.0.1:1234` avec l’API native `/api/v1/models` activée. Le plugin n’envoie pas de clé d’API. Utilise une machine de confiance réservée à une seule personne et limite l’écoute du serveur à l’interface de bouclage. Si l’authentification est obligatoire, cette version ne convient pas.
2. Dans **Plugins → Ajouter un plugin**, saisis `git:github.com/edikabe/pi-roam-lmstudio`. Active `pi.environments` et n’accorde le droit de travailler sur cet appareil (**Work** sur **This device**) qu’aux personnes et aux agents de confiance.
3. Dans une session locale, demande **« Crée un panneau LM Studio ici et ouvre-le à côté de notre conversation. »** Clique sur **Afficher les modèles**.
4. Choisis **Charger** pour mettre un modèle en mémoire. **Actualiser** met à jour la liste après les modifications effectuées dans d’autres applications. **Décharger → Confirmer** décharge une instance. **Annuler** permet de renoncer.

> Le déchargement affecte tous les clients du serveur LM Studio, y compris les conversations en cours. Vérifie d’abord que personne n’utilise l’instance. Le panneau demande confirmation, contrairement aux appels d’outils.

## Contexte et profils

Le chargement d’un LLM fixe `parallel` à `1`. Si un profil Pi correspond au modèle, il est prioritaire sur le sélecteur du panneau. Sinon, choisis un contexte de repli (32 768 tokens par défaut) ; le panneau le plafonne à la limite du modèle. La plage prise en charge va de 512 à 65 536 tokens. Le contexte influe sur la mémoire utilisée. Si une instance est déjà chargée, le plugin ne la remplace pas automatiquement.

Le plugin lit uniquement le fichier de profils du serveur Pi par défaut, `~/.config/pi/server/default/models.json`. Dans `providers.lmstudio`, il recherche une `baseUrl` égale à `http://127.0.0.1:1234/v1` ou `http://localhost:1234/v1`, puis associe l’identifiant de chaque modèle à sa clé LM Studio. Il utilise `contextWindow` et affiche `maxTokens` si cette valeur est disponible. Il ne modifie pas ce fichier et ne transmet ni ses clés ni ses en-têtes.

Pour discuter avec un modèle, configure séparément un fournisseur Pi compatible (OpenAI completions, `/v1`), puis sélectionne le modèle dans la session. Le charger dans ce panneau ne change pas le modèle de la conversation.

## Outils des agents

L’objet `edikabe.lmstudio.manager` accorde le droit de gérer les modèles locaux à partir du rôle Éditeur. La consultation, le chargement et le déchargement vérifient également l’accès à l’appareil. En Code Mode :

```js
const panel = await tools.edikabe__lmstudio__manager__make({});
await tools.pi__things__workspace__open(panel);
const { models } = await tools.edikabe__lmstudio__manager__list(panel);
return JSON.parse(models);
```

| Outil | Arguments | Comportement |
| --- | --- | --- |
| `make` | `{}` | Crée un panneau dans la session et renvoie `{ thing }`. |
| `list` | `thing` | Interroge le catalogue actuel. |
| `load` | `thing`, `model`, `context` | Utilise la clé du catalogue et non le nom affiché. Le contexte de repli est exprimé en tokens. |
| `unload` | `thing`, `instance` | Utilise `loaded_instances[].id`, pas la clé du modèle. Uniquement sur demande explicite. |

Les trois derniers outils renvoient `{ models }`, où `models` est une chaîne JSON. Les appels ne suivent pas les redirections. Le délai maximal est de huit secondes pour consulter la liste et de trois minutes pour charger ou décharger un modèle. Le plugin exécute ses modifications l’une après l’autre, sans contrôler celles des autres clients.

## Dépannage et confidentialité

- **Accès refusé :** vérifie ton rôle sur le panneau et le droit de travailler sur l’appareil. Une machine SSH n’est pas l’hôte local de Pi.
- **Catalogue absent :** vérifie le serveur, le port, l’authentification et la version de l’API. Un fichier `models.json` par défaut mal formé empêche aussi l’affichage.
- **Réglages différents :** actualise d’abord la liste. Si c’est sans risque, décharge le modèle et recharge-le depuis le panneau. D’autres clients peuvent utiliser des réglages différents.
- **Migration :** un nouvel identifiant de plugin ne reprend pas les anciens panneaux. Crée un nouveau panneau et mets à jour les noms d’outils enregistrés. Les modèles et les profils restent hors du plugin.

Garde le panneau privé. Les agents peuvent recevoir les données du catalogue et une partie des messages d’erreur de LM Studio. Ne publie jamais de secrets, de profils complets ni de journaux non expurgés dans un ticket. Consulte le [guide de contribution](CONTRIBUTING.fr.md) et le [journal des modifications](CHANGELOG.md).
