# Kairvexia Studio: foundation and build roadmap

Last updated: 2026-12-29

This document records what is already usable, what is intentionally manual, and the contracts that should guide the next development stages. It is a build plan, not a claim that future integrations are already active.

## Product structure

The administrative panel is organized into independent areas:

- **Overview**: account-level snapshot of products, saved campaigns, and manually recorded commissions.
- **Products**: account-scoped catalog with create, edit, delete, search, filters, sorting, CSV import/export, affiliate-link copy, and QR generation.
- **Store workspaces**: Mercado Livre, Shopee, Amazon, and SHEIN views over the shared account catalog. They filter by platform and provide shortcuts to create or review products.
- **Campaigns**: account-scoped local campaign drafts, scheduled dates, publication status, editing, and export.
- **Content studio**: prepares channel-specific content from catalog data. Generated copy must be reviewed before publication.
- **Sales and balance**: manual sales/commission ledger with pending, approved, paid, and cancelled states, summary totals, history, and CSV export.
- **Reports**: commission calculator and saved scenarios, clearly separated from confirmed sales.
- **Settings**: visual preferences, backgrounds, typography, and appearance controls.
- **Automation and AI**: visible workspaces with explicit capability boundaries. They must not imply that external publishing, marketplace APIs, or background automation are connected when they are not.

## Current persistence boundaries

| Data | Current storage | Scope |
|---|---|---|
| Products | Supabase `Products` table | Authenticated `user_id` |
| Sales ledger | Browser local storage | Authenticated UID on this device |
| Campaign drafts | Browser local storage | Authenticated UID on this device |
| Report scenarios | Browser local storage | Authenticated UID on this device |
| Appearance | Browser local storage; administrator cloud sync where configured | Account/device rules in the panel |

Local browser data is not cross-device synchronization. Users should export sales, campaigns, and report data before clearing browser or app storage. Do not display local estimates as confirmed platform balances.

## Integration contracts

1. Keep each feature in its own module (for example, `sales.js`, `campaigns.js`, `reports.js`, `catalog-tools.js`, and `qr.js`).
2. Keep account changes explicit through `kairvexia:account-changed`. A module must clear its prior account's in-memory state before loading the next account.
3. Keep catalog refreshes explicit through `kairvexia:products-updated`. Modules may rebuild product selectors from the active account's catalog.
4. Every asynchronous operation that can outlive an account switch must capture the initiating UID and discard stale results.
5. Dynamic user content must be rendered with safe DOM APIs and text nodes, not `innerHTML`.
6. CSV exports must neutralize spreadsheet formula prefixes.
7. Never place Supabase service-role keys, marketplace secrets, or private provider tokens in browser code or the Android bundle.

## Recommended backend shape for the next stage

Do not add these tables until their access policies and migration have been reviewed. The intended direction is:

- `Sales`: user-owned sale records, optional product reference, marketplace/source, external order reference, sale date, gross amount, commission amount, and commission state.
- `Campaigns`: user-owned campaign metadata and content references.
- `ReportScenarios`: user-owned saved assumptions and projection inputs.

For every user-owned table, enable row-level security and enforce `auth.uid() = user_id` for reads and writes. Validate ownership again in server-side operations. Use database constraints for non-negative monetary values and valid status values. Keep currency values as decimal/numeric types, not floating-point values.

Marketplace integrations should use provider-specific adapters behind server-side functions. Credentials must be stored in a secure server-side secret store, never in local storage, public JavaScript, or the APK. Each adapter should expose a small normalized contract for products, clicks, orders, commissions, and synchronization status. Only show a platform as connected after an authenticated provider handshake succeeds.

## Build sequence

### Stage 1: usable foundation
- Keep every navigation destination backed by a real section.
- Make shared catalog actions available from each store workspace.
- Keep dashboard totals tied to the active account's actual local/database state.
- Maintain explicit labels for manual, experimental, and unavailable capabilities.
- Run static checks, web deployment, and Android Lite build after changes.

### Stage 2: persistence and reporting
- Migrate sales, campaigns, and report scenarios to Supabase with per-user RLS.
- Add export/import backup and a migration path for existing local records.
- Add tests for account switching, duplicate records, invalid amounts, and status transitions.

### Stage 3: marketplace adapters
- Connect one provider at a time, starting with the provider whose official affiliate API and account permissions are available.
- Add read-only synchronization first; only then consider permitted write operations.
- Record sync time, errors, and source attribution.

### Stage 4: automation
- Add approval queues, scheduled jobs, retry policies, and audit history.
- Never auto-publish or change a marketplace listing without explicit account authorization and provider support.

### Stage 5: AI
- Revisit local text and image models only after the catalog, account isolation, persistence, and Android packaging are stable.
- Keep AI optional, disclose device requirements and download sizes, and ensure model failures cannot freeze the rest of the panel.

## Release gate

A release is not considered verified until:
- HTML structure and navigation targets pass the repository checks.
- All external and inline JavaScript passes syntax checks.
- The Pages deployment completes successfully.
- The Android Lite workflow completes and publishes a fresh artifact.
- Any feature-specific limitations are visible in the interface and in this document.
