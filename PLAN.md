# Global Modules Plan (`/artifact`)

> Persistent roadmap for defining, tracking, and gradually abstracting cross-artifact **Global Modules (`全局模块`)**.  
> Strategy: **Manage locally per artifact first, then extract common `/shared/` modules later (`先各自管理，以后再抽象出通用的模块`).**  
> Git Workflow: **Auto-managed** — commit verified changes cleanly and push to `origin/main` automatically without prompting each turn.  
> Baseline audit date: `2026-12-13` (22 artifacts registered in `index.html`; `mathlab` static frontend merged and its MCP server marked `deprecated`).

---

## 1. Concept Definition: What Is a "Global Module" (`全局模块`)?

In this static, multi-page repository, each `<slug>/` folder is an independent interactive artifact. A **Global Module** operates across three layers:

1. **Physical Shared Runtime (`/shared/`):** Reusable ES modules and CSS imported by sibling artifacts (currently `shared/artifact-link.js` and `shared/artifact-link.css`) plus standardized URL contracts (`?embed=1&lang=&theme=&from=`).
2. **Cross-Artifact Capability Spec (`跨作品通用能力`):** Core UX/engineering modules needed across multiple artifacts—even while currently implemented locally inside individual `index.html` files with separate `localStorage` keys.
3. **Root Portal Shell (`index.html` + `portal.js` + `portal.json`):** Catalog-level capabilities operating *across* all 22 cards (0.5★ rating, notes, custom drag-sort, `4.0★+` filter, JSON backup, dynamic `artifact.json` version hydration).

---

## 2. The 6 Target Global Modules & Baseline Status (22 Artifacts)

| Module | Purpose | `/shared/` Runtime | In-Artifact Coverage (of 22) | Notes & Current Implementations |
| :--- | :--- | :--- | :--- | :--- |
| **`hide` (Info Management)** | Hide/defer entries, study cues, or visual noise to manage information density | None (0) | **3 / 22** persistent (`+ 8 / 22` layer/panel toggles) | **Persistent:** `molecule-library` (`mol-hid`, `mol-showh`, `mol-sym`), `solar-orbits` (`so_hid` + `fpOf` version auto-unhide), `vocab-test` (`Smart Dim & Veil`: `zhTransMode` `hide`/`dim`/`veil`/`show`).<br>**Ephemeral layer/panel toggles:** `selenographic-globe`, `star-globe`, `lagrange-points` (`#chkDim`, `#chkContours`), `pfc-model`, `retrograde-motion`, `newton-cannon`, `maze-lab`, `mathlab` (collapsible drawers). |
| **`favorites` (`收藏夹`)** | Bookmark or save scenes, entries, and presets locally | None (0) | **2 / 22** implemented (`+ 2 / 22` planned/deferred) | **Implemented:** `lagrange-points` (`cr3bp-lagrange-favorites-v1`, up to 40 saved CR3BP scenarios), `mathlab` (`mathlab_favs_v2` + `favorites.json` 4-category mathematical bookmarks).<br>**Planned/Deferred:** `solar-orbits` (listed in `HACK · TODO`), `molecule-library` (Builder save marked `deferred`; `mol-fb` is feedback log, not favorites).<br>**Portal proxy:** `portal.js` `RatingStore` (`4.0★+` filter). |
| **`i18n` (Language & Semantics)** | Bilingual switching, `en-zh` mixed presentation, and semantic building | None (0) | **15 / 22** `en zh i18n` (`+ 7 / 22` mixed/monolingual) | **Sub-modes:**<br>1. **`en zh i18n` mode (`en zh i18n模式`):** Standard `zh` ↔ `en` toggle — `globe-painter`, `hill-sphere`, `mathlab` (`mathlab_locale`), `maze-lab`, `microbe-modeling-stack`, `molecule-library`, `periodic-table-evolution`, `pfc-model`, `platonic-solids`, `selenographic-globe`, `sky-clocks`, `solar-orbits` (UI only; prose zh-only), `star-globe`, `visible-cap-globe`, `vocab-test` (`src/i18n.js`).<br>2. **`en-zh mix` mode (`en-zh mix模式`):** Concurrent `en + zh` inline display (e.g., `vocab-test` `interpLang: 'zh_en'`, `mathlab` hover term glosses/density, portal `index.html` bilingual titles, and mixed-label sims such as `fixed-clock-sky`, `gravity-runtime`, `newton-cannon`, `retrograde-motion`).<br>3. **`en-en en-zh build` semantic mode (`en-en en-zh build语义模式`) `[deferred]`:** Layered semantic construction (`EN→EN` gloss/paraphrase + `EN→ZH` support; seeded in `vocab-test` via `EN→EN` Ruby + `Smart Dim & Veil`, deferred for global module extraction). |
| **`3d`** | Interactive 3D rendering, camera controls, or 3D→2D projection | None (0) | **9 / 22** interactive 3D (`+ 1 / 22` 3D→2D math) | **Three.js `r128` (4):** `pfc-model`, `microbe-modeling-stack`, `selenographic-globe`, `visible-cap-globe`.<br>**D3 `geoOrthographic` (1):** `globe-painter`.<br>**Custom 3D→2D Canvas (4):** `molecule-library`, `platonic-solids`, `solar-orbits`, `star-globe`.<br>**3D math → 2D plot (1):** `retrograde-motion`. |
| **`cross-artifact`** | Deep-linking & hover-preview cards across sibling artifacts | **Yes** (`shared/artifact-link.js`) | **2 / 22** (`1` consumer + `1` target) | **Consumer:** `vocab-test` (`initArtifactLinks`, `linkifyArtifactTerms`, `#card-artifact-link`).<br>**Target:** `molecule-library` (`?mol=&embed=1&theme=&lang=&from=`, `:root[data-embed="1"]`, placeholder fallback).<br>**Unconnected:** 20 / 22 artifacts. |
| **`audit`** | In-app data validation, runtime/geometry health checks, licensing & dev feedback | **Yes** (`shared/audit-panel.js` v0.1) | **7 / 22** | `molecule-library` (`#v-quality` + `mol-fb`), `microbe-modeling-stack` (`#review` + `#monitor` + `runCheck`), `solar-orbits` (`#ev` / `evData` + Kepler audit), `star-globe` (`#auditp` / `runAudit`), `selenographic-globe` (`#audModal`), `vocab-test` (`#view-ref` Dev Self-Audit), `mathlab` (`hud_logger.js` diagnostics console). |

---

## 3. Baseline Matrix (22 Artifacts)

| Artifact (`<slug>/`) | `hide` | `favorites` | `i18n` | `3d` | `cross-artifact` | `audit` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `chaos-lab` | — | — | — | — | — | — |
| `fixed-clock-sky` | — | — | — | — | — | — |
| `globe-painter` | — | — | local | D3 Ortho | — | — |
| `gravity-runtime` | — | — | — | — | — | — |
| `hill-sphere` | — | — | local | — | — | — |
| `lagrange-points` | layer/dim | local | — | — | — | — |
| `mathlab` | panels | local | local | — | — | local |
| `maze-lab` | layer | — | local | — | — | — |
| `microbe-modeling-stack` | — | — | local | Three.js | — | local |
| `molecule-library` | local | deferred | local | custom 3D | shared-target | local |
| `newton-cannon` | layer | — | — | — | — | — |
| `periodic-table-evolution` | — | — | local | — | — | — |
| `pfc-model` | layer/dim | — | local | Three.js | — | — |
| `platonic-solids` | — | — | local | custom 3D | — | — |
| `retrograde-motion` | layer | — | — | 3D→2D math | — | — |
| `selenographic-globe` | layer | — | local | Three.js | — | local |
| `sky-clocks` | — | — | local | — | — | — |
| `solar-analemma` | — | — | — | — | — | — |
| `solar-orbits` | local | planned | local (UI) | custom 3D | — | local |
| `star-globe` | layer | — | local | custom 3D | — | shared-consumer |
| `visible-cap-globe` | — | — | local | Three.js | — | — |
| `vocab-test` | local | — | local | — | shared-consumer | local |

---

## 4. Data Storage Strategy (SSOT vs. `README.md`)

**Decision:** Do **not** use `README.md` as the primary database for the 21 × 6 module table (manual Markdown tables go stale as individual artifacts evolve).

1. **Single Source of Truth (`<slug>/artifact.json`):**
   - Add an optional `"modules"` block inside each artifact's `artifact.json` alongside `version` / `note`.
   - `portal.js` (`hydrateArtifactVersions`) already fetches `./<slug>/artifact.json` on load, enabling future portal capability badges/filters with zero extra requests.
   - Example schema:
     ```json
     "modules": {
       "hide": { "state": "local", "scope": "entries+labels", "keys": ["mol-hid", "mol-showh", "mol-sym"] },
       "favorites": { "state": "deferred" },
       "i18n": {
         "state": "local",
         "modes": {
           "enZhI18n": "local",
           "enZhMix": "none",
           "enEnEnZhBuild": "deferred"
         },
         "locales": ["zh", "en"],
         "keys": ["mol-lang"]
       },
       "3d": { "state": "local", "engine": "custom-canvas" },
       "crossArtifact": { "state": "shared-target", "contract": "?mol=&embed=1&theme=&lang=&from=" },
       "audit": { "state": "local", "scope": "data+feedback", "keys": ["mol-fb"] }
     }
     ```
   - Allowed `"state"` values: `"none"` | `"planned"` | `"deferred"` | `"local"` | `"shared-consumer"` | `"shared-target"` | `"shared"`.
2. **Derived Human View (`README.md` / `PLAN.md`):**
   - Treat tables in Markdown docs as **derived snapshots**, eventually auto-generated from `*/artifact.json` by a lightweight script.

---

## 5. Phased Execution Roadmap

### Phase 1 — Local-First Standardization (Current)
- [ ] Populate `"modules"` metadata in `<slug>/artifact.json` as artifacts are touched (or batch-seed all 21 from the baseline above).
- [ ] Keep `hide`, `favorites`, `i18n`, `3d`, and `audit` self-contained inside individual artifacts when prototyping, while converging on consistent `localStorage` naming and URL query contracts (`?embed=1&lang=&theme=&from=`).
- [ ] Backfill high-value local gaps where needed (e.g., `solar-orbits` Favorites TODO; `i18n` for the remaining 7 artifacts).

### Phase 2 — Portal Visibility & Matrix Generation
- [ ] Add a small script (e.g., under `scripts/` or root tooling) to generate/verify the capability matrix directly from `*/artifact.json`.
- [ ] Update `portal.js` / `index.html` to optionally display module tags/filters (e.g., filter by `3D`, `i18n`, `cross-artifact`) from the already-fetched `artifact.json`.

### Phase 3 — Abstract Common Modules into `/shared/`
Extract only after patterns stabilize across multiple artifacts (preserving single-file Claude publishability where needed, or providing an inline/build step):
1. **`shared/artifact-link.js` expansion:** Register more targets in `ARTIFACT_TARGETS` (`star-globe`, `selenographic-globe`, `solar-orbits`, `pfc-model`, `periodic-table-evolution`) and add `?embed=1` compact mode to those targets.
2. **`shared/i18n.js`:** Tiny dictionary + `data-i18n` DOM binder + unified language persistence fallback, supporting `en zh i18n`, `en-zh mix`, and future `[deferred]` `en-en en-zh build` semantic modes.
3. **`shared/store.js` (for `hide` & `favorites`):** Namespaced `localStorage` adapter with JSON export/import and optional version-fingerprint auto-restore (generalizing `solar-orbits`'s `fpOf` + `lagrange-points`'s `favorites` + `portal.js`'s `RatingStore`).
4. **`shared/audit-panel.js`** `[v0.1 done]`: Common check-runner + panel + Markdown export (first consumer `star-globe` v1.19.1); feedback log and the other consumers follow in §5.
5. **`shared/canvas3d.js`:** Lightweight camera/quaternion/projection helpers for custom-canvas 3D artifacts (`platonic-solids`, `molecule-library`, `star-globe`, `solar-orbits`).

---

## 5. Audit module plan (`shared/audit-panel.js`)

**Purpose:** one small module that serves three needs — *evaluate* (run named checks → ok/warn/bad), *reference* (in-app panel + Markdown export to paste into issues/PRs/this plan), *engineering* (same checks runnable headless so a script can fail on `bad`).

**Boundary:** checks stay inside each artifact (they are domain data: star positions, Kepler orbits, molecule geometry). Only the runner, panel UI and export are shared. Plain script, no dependencies, no build step; loaded as `../shared/audit-panel.js` (works from `file://` and GitHub Pages).

**API (v0.1):** `AuditPanel.run(checks)` · `summary(results)` · `render(host, {title, results, footer, labels, md})` · `toMarkdown(results, meta)` · `fromTuples(rows)`. A check is `{id?, name, fn}` where `fn()` returns `{st:'ok'|'warn'|'bad', detail}`; exceptions become `bad`.

| Step | Scope | State |
| :-- | :-- | :-: |
| v0.1 | Runner + panel + Markdown copy; `star-globe` uses it (its `runAudit()` tuples via `fromTuples`) | done |
| v0.2 | Feedback log (namespaced `localStorage`, reuse `shared/store.js` when it exists); "download `.md`" button | next |
| v0.3 | Migrate consumers one by one: `vocab-test` (Dev Self-Audit), `molecule-library` (`#v-quality` + `mol-fb`), `solar-orbits` (Kepler audit), `microbe-modeling-stack` (`runCheck`), `selenographic-globe` (`#audModal`) | planned |
| v0.4 | Expose `window.__audit()` in each consumer; `scripts/audit.mjs` (Playwright) loads every `<slug>/`, collects results into one Markdown report, exits non-zero on any `bad` | planned |
| v0.5 | `artifact.json` gets `"audit": {"state":"shared","checks":N}`; portal can show a ✓/⚠/✗ badge | planned |

**Star-globe checks to add next:** Milky Way raster loaded and aligned (galactic centre near RA 266°, Dec −29°); `data/deep.js` count (32,537 faint stars, no duplicate HIP vs the ≤6.5 set); effective-magnitude limit stays ≤ 8; zh/en key parity (already present).

---

## Deferred (per artifact)

- `star-globe` **sky cultures** `[deferred]`: alternative constellation line schemes and non-Western sky cultures (IAU / Sky & Telescope, H.A. Rey, Stellarium, Chinese, ...). Lines stay on the current d3-celestial set until this is picked up.
