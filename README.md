# ssuite-ui

Shared UI kit for the **s-suite**. Built once here, consumed by every SaaS app — so components, the brand token scale, and the product registry stop being copied into 14 repos and drifting.

What it provides:

1. **Tailwind preset** (`tailwind-preset.js`) — the canonical brand token scale (`--color-brand-50…900`, themed per SaaS via CSS variables), shared theme, plugins, and content globs.
2. **Blade component library** (`resources/views/components/`) — `x-app-icon`, `x-breadcrumbs`, `x-card`, `x-button`, `x-input` / `x-select` (TomSelect), `x-modal`, `x-empty-state`, `x-password-strength`, `x-mail.layout`, and the table toolbar. Registered under the default namespace (so existing `<x-…>` references keep working) and under `ssuite::`.
3. **Base CSS** (`resources/css/base.css`) — default brand variables an app overrides to theme itself.
4. **Product registry** (`config/suite.php`) — the single source of truth for every product's icon (`svg` + `fill` + `viewBox`), name and colour.

## Install (per app)

`composer.json` (production uses the GitHub VCS repo; local dev uses a path repo):

```json
"repositories": [
    { "type": "vcs", "url": "git@github.com:neophyteheaven/ssuite-ui.git" }
],
"require": { "neophyteheaven/ssuite-ui": "^0.1" }
```

`tailwind.config.js`:

```js
module.exports = {
  presets: [require('./vendor/neophyteheaven/ssuite-ui/tailwind-preset')],
  content: [
    './resources/views/**/*.blade.php',
    './vendor/neophyteheaven/ssuite-ui/resources/views/**/*.blade.php',
  ],
};
```

Then **delete the per-app copies** (`config/suite.php`, the duplicated components, the TomSelect partial) — the package versions take over by fall-through.

## Versioning

Semver. **A breaking component change requires an ADR** in `docs/adr/` and a major bump. Treat this like any shared-shell change — list affected apps and coordinate per AGENTS.md.

## Shared dropdown standard (0.1.5+)

The package owns the component, light/dark theme, dependency loader, factory and dynamic-field lifecycle. The reference app demonstrates consumption; it does not keep a separate dropdown implementation.

```blade
<x-ssuite::select name="category_id" label="Category" required>
    <option value="">Choose category</option>
    <option value="association" @selected(old('category_id') === 'association')>Association</option>
</x-ssuite::select>
```

`<x-select>` remains a compatible alias. Existing `name`, `id`, label, attributes, slots, multiple values, validation, fixed-order/search flags, custom owners and native form events are supported. For a small fixed list use `:searchable="false"`. A pre-existing label/error owner or a compact filter can use `:wrap="false" :show-error="false"`; all defaults retain the original component behavior.

Include `ssuite::partials.dropdown-assets` once in the app head and `ssuite::partials.dropdown-init` after page scripts. The assets keep integrity hashes and the response nonce. The legacy `ssuite::partials.tomselect` include delegates to these same files. Load the lifecycle through a compatibility module:

```js
// App resources/js/dropdowns.js — imported by app.js and dynamic builders.
export * from '../../vendor/neophyteheaven/ssuite-ui/resources/js/dropdowns.mjs';
```

Import `createDropdown`, `initializeDropdowns`, `syncDropdowns` and `destroyDropdowns` from that app module for JavaScript-built fields. New inserted fields initialize automatically. Dependent pickers may retain `data-defer-tom`; their owner controls when to initialize. Call `syncDropdowns` after programmatic option/value changes; call `destroyDropdowns` before replacing enhanced markup. Alpine dependencies may use `window.SsuiteDropdowns.sync(element)` after `$nextTick`. No changes to source permissions, available options or form submissions are implied by styling.

For table filters use `class="ssuite-filter-row"` on the common parent, flat components and existing change/submit handlers. Controls share a compact row at desktop widths and wrap on smaller screens. Empty "All" options should retain `data-allow-empty`; fixed-order choices use `data-nosort`.

### Enforcing new dropdowns

Consumers run `node vendor/neophyteheaven/ssuite-ui/scripts/check-dropdowns.mjs` (normally `npm run check:dropdowns`) in CI. New or changed raw selects, direct constructors, native dynamic-field creation and local dropdown overrides fail the check. Use the package component/helper instead.

A reviewed `tests/Fixtures/dropdown-legacy.json` inventory preserves existing native/custom controls during adoption. Its exceptions are tied to source files, normalized opening-tag fingerprints and occurrence counts: copying a field into another file or adding another instance fails. Removed legacy controls need no new allowance. Unavoidable custom exceptions require an explicit review, a documented reason and a baseline diff. `--write-baseline` exists for the initial reviewed migration; never run it in CI or to silence a new failure.

The package's `npm test` checks factory compatibility, reset/empty values, dynamic controls and enforcement failures without a database. Consumers additionally render the component through Laravel and test their own page flows. Update the Composer lock to the reviewed release, install it and rebuild assets to deploy a package change; updating this repository alone does not update running apps.
