# Shared dropdown ownership

Status: accepted, 2026-11-14. Release: 0.1.6 (additive).

`ssuite-ui` owns select components, styling, the dependency/factory and the JavaScript lifecycle. `ssuite-core` continues to own backend services. `starterkit-livewire` is the integration reference and all 14 product apps consume the same UI package.

The previous per-app copies could drift even when apps depended on the UI kit. Consumers now keep import/include compatibility shims, so existing report builders and custom picker handlers retain their API while package updates deliver the shared implementation. The original component defaults and legacy aliases/flags remain supported; optional flat rendering supports compact filter rows without adding wrappers to existing form layouts.

New dropdowns use the packaged component or dynamic helper. A database-free CI check rejects unmanaged additions and shadow implementations. Reviewed legacy fingerprints preserve pre-existing product controls; they are migration allowances, not a permission to introduce new raw selects. Native product controls should move to the component when touched, with dedicated dependency checks for reactive choices.

No role, permission, workspace coverage, gateway, provisioning, billing or stored-data changes are part of this extraction. Package publication, app lock updates, installation and frontend builds are separate required steps. The source release is covered by package behavior tests and Laravel consumer tests; production deployment is outside this task.

The 0.1.6 patch resolves CLI entry points through the real filesystem path so linked Composer packages and isolated worktrees receive the same enforcement as normal installs. A child-process regression test proves that a new unmanaged dropdown fails through a linked entry point.
