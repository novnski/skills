# UI SDK as an optional web behavior layer

Use [Vercel Labs UI SDK](https://github.com/vercel-labs/ui) when requested, present, or a good fit for the interaction. It offers headless behavior and optional agent operations. It supplies no reason to adopt a particular navigation structure. Use [components.md](components.md) to compare options. This guidance covers the web surface only.

## Integrate the parts you need

Check the installed package's docs and [current guides](https://ui-sdk.dev/docs). The beta API, supported adapters, peer requirements, registry coverage and distribution tags can change. Inspect lockfiles and package manifests. Resolve compatible core and adapter versions together. Keep the same core instance for interacting controls and any agent. Avoid mixing an unrelated CDN build with the local bundle. Record versions and license obligations.

Use the project's adapter and conventions. For plain HTML consider `@ui-sdk/web` with the required custom element registrations and local styles. Bundle only what is needed with the project's build tool. A static deliverable can ship a prepared local bundle. Keep assets, fonts and licenses available as promised. Read the specific part's markup, value events, keyboard and focus behavior. Verify upgrades completed, the control works and its selected or disabled state is visible. Use real links for destinations. A simple button can remain native when its behavior is enough.

A shadcn project may already expose these primitives through local components. Check the registry base and actual imports first. Keep accessible names, focus rings, dismissal and state semantics when changing tokens, slots, wrappers or portal placement. Test nested overlays, touch and keyboard. A matching tag or data attribute is insufficient evidence.

## Offer an agent interface only when the product needs it

Ordinary browser operation can use visible, named, semantic controls. An explicit local [agent API](https://ui-sdk.dev/docs/agents/connect-an-agent/reference) offers a structured snapshot and actions for participating components. [WebMCP registration](https://ui-sdk.dev/docs/agents/connect-an-agent/webmcp) separately advertises tools to a supporting host. Choose the required scope. Never add a global action surface or expose private state solely to pass review.

- Inspect the installed agent entry and types. In versions providing `createAgent`, create one scoped instance using the same resolved runtime as the controls. Read `snapshot()`, resolve actions by meaningful names and stable scope, then use the documented `act` shape. Verify which adapters and standalone elements participate. If a needed operation is absent, integrate the appropriate part or explicitly report the gap.
- Reuse normal application permissions, validation and command handling. Limit both visibility and allowed operations to the intended scope. Omit sensitive content. Ask for actual confirmation when an operation requires it, including through non-pointer paths. Never hardcode blanket approval. Denial, cancellation and stale selections must leave state consistent.
- Where browser registration is requested, feature-detect support, configure both action and registration policies as required by that version, and dispose registrations and listeners with the owning surface. Keep ordinary controls usable in unsupported hosts. Avoid duplicate registration after navigation or hot reload.

## Prove it

With harmless local data, compare a real snapshot to the current view. Exercise one permitted action, read the visible result and verify persistence where appropriate. Try a declined or ineligible action and confirm no change. Check narrow and wide variants, missing or ambiguous names, route changes, cleanup and the person-operated path. Do not test by sending, buying or deleting real data.

Only when testing WebMCP registration, `look.mjs <local-demo> --probe-bridge` adds an isolated reload with a simulated registration target. Missing registration fails that explicit probe. Recorded names establish registration attempts only. Test actual host discovery separately and disclose anything unavailable. A local agent can work without WebMCP. Ordinary reviews inject no bridge and do not grade library membership.
