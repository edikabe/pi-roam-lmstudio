# LM Studio

[Français](README.fr.md) · [Browse all Pi Roam plugins by edikabe](https://edikabe.github.io/pi-roam-plugins/)

See which models are on disk and which instances are in memory. Load a model with a context limit, check its settings against your Pi profile, or unload an instance to free memory. This plugin manages **local models**; it does not download models, delete files or register a chat provider.

## Language

The panel follows Pi Roam’s language setting and browser preferences. English is the fallback. You can switch between English and French without losing the selected context or closing an unload confirmation. Counts, token limits and model sizes use local number formats. Model names, keys, instance IDs and error details supplied by LM Studio are not translated.

## Quick start

1. Download a model in LM Studio. Start its local server on `127.0.0.1:1234` with the native `/api/v1/models` API available. The plugin does not send an API key. Use a trusted, single-user host and keep the server bound to loopback. If you require authentication, this version is not suitable.
2. In **Plugins → Add plugin**, enter `git:github.com/edikabe/pi-roam-lmstudio`. Enable `pi.environments` and grant **Work** on **This device** only to trusted users and agents.
3. In a local session, ask **“Create an LM Studio panel here and open it beside our conversation.”** Click **Show models**.
4. Choose **Load** to put a model in memory. **Refresh** refreshes the list after changes made in other apps. **Unload → Confirm** unloads one instance. **Cancel** cancels.

> Unloading affects every client of the LM Studio server, including active conversations. Check that nobody is using the instance first. The panel asks for confirmation; tool calls do not show this dialog.

## Context and profiles

Loading an LLM sets `parallel: 1`. A matching Pi profile takes priority over the panel selector. Otherwise select a fallback context (default 32,768 tokens); the panel caps the fallback at the model limit. The supported range is 512–65,536 tokens. Context affects memory usage. If an instance is already loaded, the plugin does not replace it automatically.

The plugin reads only the default Pi server profile location, `~/.config/pi/server/default/models.json`. It looks under `providers.lmstudio` for a `baseUrl` of `http://127.0.0.1:1234/v1` or `http://localhost:1234/v1` and matches each model ID to its LM Studio key. It uses `contextWindow` and displays `maxTokens` when available. It does not write this file or forward keys or headers from it.

To chat with a model, configure a compatible Pi provider separately (OpenAI completions, `/v1`), then select the model in the session. Loading it in this panel alone does not change your conversation model.

## Agent tools

The `edikabe.lmstudio.manager` Thing grants Control from Editor up. Listing, loading and unloading also check device access. In Code Mode:

```js
const panel = await tools.edikabe__lmstudio__manager__make({});
await tools.pi__things__workspace__open(panel);
const { models } = await tools.edikabe__lmstudio__manager__list(panel);
return JSON.parse(models);
```

| Tool | Arguments | Behavior |
| --- | --- | --- |
| `make` | `{}` | Creates a session panel and returns `{ thing }`. |
| `list` | `thing` | Queries the current catalog. |
| `load` | `thing`, `model`, `context` | Uses the catalog key, not the display name. Context is the fallback in tokens. |
| `unload` | `thing`, `instance` | Uses `loaded_instances[].id`, not the model key. Only on explicit request. |

The last three return `{ models }` with a JSON string. Calls do not follow redirects. Listing times out after eight seconds; load and unload requests allow up to three minutes. The plugin serializes changes, not other clients.

## Troubleshooting and privacy

- **No access:** check the panel role and Work permission. An SSH machine is not the local Pi host.
- **No catalog:** verify the server, port, authentication and API version. A malformed default `models.json` also prevents display.
- **Settings differ:** refresh first. If safe, unload and reload from the panel. Outside clients can load different settings.
- **Migration:** a new plugin ID does not inherit old panels. Create a fresh panel and update saved tool names. Models and profiles live outside the plugin.

Keep the panel private. Catalog data and some LM Studio error text can reach agents. Never post credentials, full profiles or unredacted logs in issues. See [Contributing](CONTRIBUTING.md) and the [changelog](CHANGELOG.md).
