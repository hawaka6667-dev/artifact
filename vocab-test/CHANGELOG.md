# Changelog

## v0.41.17 (2026-12-25)

- Fixed negated LaTeX commands such as \nrightarrow to render through MathML instead of falling back to a visually ambiguous plain glyph.
## v0.41.16 (2026-12-25)

- Fixed Deck Grid LaTeX command summaries so long cases / ligned snippets stay within a consistent two-line card layout.
## v0.41.15 (2026-12-23)

- Corrected the `parenthesized modulo` card so its main rendered symbol is only `\pmod{m}`, not the full `a \equiv b \pmod{m}` example formula.

## v0.41.14 (2026-12-23)

- Audited the missing trigonometric family exposed by `crd` and added 20 cards: the six circular functions, `arcsin/arccos/arctan`, `sinh/cosh/tanh`, plus versed, coversed, haversine, hacoversine, exsecant, excosecant, vercosine, and covercosine.
- Added renderer support, category classification, bilingual definitions/cues, historical relations, and two live identities per new function; the LaTeX deck now has 226 symbols (Cat 4: 53) and the full deck has 917 cards.

## v0.41.13 (2026-12-23)

- Added `chord function` (`\operatorname{crd}(\alpha)`) to LaTeX Category 4, including the historical identity `crd(alpha)=120 sin(alpha/2)`, the general-radius form, and a cosine-rule identity.
- Added English/Chinese definitions, examples, history, operator-name cloaking, live formula previews, and updated deck totals to 206 LaTeX symbols / 897 cards overall.

## v0.41.12 (2026-12-23)

- Moved Deck Grid/List negated notation out of the card title block into a dedicated line below the meaning, keeping the top line for the positive symbol, command, and name.
- Reused the compact History-style treatment for the Deck negation line and added wrapping-safe sizing for narrow cards.

## v0.41.11 (2026-12-23)

- Moved Study-view `neg` notation out of the crowded card header into a dedicated first row matching the History semantic-story presentation.
- Removed the redundant CSS `¬` prefix from negation chips and made `\not\<relation>` use native slash-overlay MathML even when a neg form has no explicit `symbol`.

## v0.41.10 (2026-12-23)

- Promoted each LaTeX `neg` form to the front of Study, Deck Grid/List, and the Word Forms row so the positive and negated symbols remain visually paired.
- Expanded audited negated forms from `6` to `16` cards, including `≤/≰`, `≥/≱`, `∼/≁`, `∃/∄`, `⟹/⇏`, `⟺/⇎`, `→/↛`, `↔/↮`, `∥/∦`, and `∣/∤`; existing standalone negation cards keep their original IDs.
- Added canonical negated MathML command mappings and native `\not` overlay rendering for formula previews.

## v0.41.9 (2026-12-23)

- Added a structured `neg` field for LaTeX relation cards and wired its word, symbol, command, and aliases into deck search, example cloaking, Study subprompts, Deck Grid/List, and the detail “Word Forms” panel.
- Registered negated forms for approximation, identical equivalence, congruence, membership, proper subset, and subset-or-equal cards (for example `\not\equiv` / `≢` and `\notin` / `∉`).

## v0.41.8 (2026-12-22)

- Expanded `.top-select` `max-width` from `175px` to `min(320px, 100%)` so `#book-select` (`Academic Research (110/135)`) and `#run-select` (`Cat 4 · Abbreviations & Latin`) display in full without ellipsis truncation.
- Stretched `.canvas-top-left` to full bar width and right-aligned the utility cluster (`.theme-cycle-btn` → `Settings`) at `>= 1180px` to eliminate trailing dead space on wide monitors.

## v0.41.7 (2026-12-22)

- Fixed `playCardAudio()` via `getCardSpokenTerm(card)` so pronunciation for abbreviation cards with `abbrSource` (`abbr = full form`) reads the **full original Latin term** (e.g., `exempli gratia`, `id est`, `confer`, `et alii`, `folio`) instead of reading the abbreviation (`e g`). Example sentence audio remains unchanged.

## v0.41.6 (2026-12-22)

- Swapped the Study view card header (`#card-prompt` / `#card-subprompt`) for abbreviation cards via `getDeckTitleAndAbbr()`: the **full original Latin word** is now the main title (`exempli gratia`, `id est`, `confer`, etc.) and the **abbreviation** sits in the inline `.abbr-chip` pill (`e.g.`, `i.e.`, `cf.`, etc.). Example sentences remain untouched.

## v0.41.5 (2026-12-22)

- Switched Academic Cat 4 Deck Grid & List headers to display the **original full word as the title** (`exempli gratia`, `id est`, `confer`, `versus`, `ibidem`, etc.) with the **abbreviation inline on the right** (`e.g.`, `i.e.`, `cf.`, `vs.`, `ibid.`)—no extra line and no `=` sign. Unabbreviated Latin phrases (`passim`, `ad hoc`, `a priori`, etc.) omit redundant pills.

## v0.41.4 (2026-12-22)

- Added the original-word / expansion pill (`getCardAbbrBadgeText()`, styled with `.deck-latex-cmd` / `.deck-tile-cmd` and no left square icon box) directly inside Deck Grid tiles and Deck List rows for abbreviation cards (`e.g. = exempli gratia`, `i.e. = id est`, `cf. = confer`, `dlPFC`, etc.).

## v0.41.3 (2026-12-22)

- Updated IPA for `21` abbreviated Academic Cat 4 entries (`e.g.`, `i.e.`, `cf.`, `et al.`, `etc.`, `vs.`, `ibid.`, `op. cit.`, `loc. cit.`, `viz.`, `N.B.`, `Q.E.D.`, `sic`, `ca.`, `p.`, `pp.`, `f.`, `ff.`, `q.v.`, `s.v.`, `sc.`) to use the full original Latin word pronunciation (e.g. `e.g.` → `/ɪɡˈzɛmpli ˈɡrɑːtiə/`, `cf.` → `/kɒnˈfɜː/`, `i.e.` → `/ɪd ˈɛst/`) instead of letter-by-letter spelling.

## v0.41.2 (2026-12-22)

- Removed hardcoded Chinese `card.host` strings from `academic_deck` (replaced with English category tags: `Epistemology & Methods`, `Stats & Empirical`, `Rhetoric & Peer Review`, `Abbreviations & Latin`).
- Aligned `#card-subprompt` for `abbrSource` cards (`e.g.`, `i.e.`, `cf.`, etc.) strictly with the project's `WORD_ABBR_INFO` badge convention—displaying only the clean `.abbr-chip` pill without redundant `Latin: ...` or Chinese text, and suppressed Chinese `host` values when `UI Language` = `English`.
- Added `'academic'` to `BOOK_ORDER` so category auto-advance reaches Academic Research.

## v0.41.1 (2026-12-22)

- Added `abbrSource` full-form badges (`e.g. = exempli gratia`, `cf. = confer`, `i.e. = id est`, etc.) via `getCardAbbrBadgeText()` and structured `lex[word].etym` (`Latin Etymology`) entries for all `30` Academic Cat 4 abbreviations so both Stage 1 and Stage 2 clearly display origin and expansion per project convention.

## v0.41.0 (2026-12-22)

- Added **Category 4 (`学术缩写与拉丁惯用语` / `Cat 4 · Abbreviations & Latin`, 30 cards)** to `academic_deck`:
  `e.g.`, `i.e.`, `cf.`, `et al.`, `etc.`, `vs.`, `ibid.`, `op. cit.`, `loc. cit.`, `viz.`, `N.B.`, `Q.E.D.`, `sic`, `ca.`, `p.`, `pp.`, `f.`, `ff.`, `q.v.`, `s.v.`, `sc.`, `passim`, `supra`, `infra`, `ante`, `post`, `ad hoc`, `a priori`, `a posteriori`, `post hoc`.
- Updated `Academic Research` to `135` cards across `4` categories (`896` total cards across `8` books). Each high-frequency abbreviation ships `5` curated scholarly style/usage examples (`4` primary > 3 sentences); specialist citation markers ship `3` cues.

## v0.40.4 (2026-12-22)

- Deduplicated the top `EN→EN Context` semantic-story strip in `renderEnglishSemanticStory()` against `card.en` / `lex.ee[0].tran`, keeping the strip hidden during async fetch until a distinct Wikipedia/etymology story loads (eliminates duplicate text above `English Definition · EN` and prevents Stage 1 definition spoilers).

## v0.40.3 (2026-12-22)

- Corrected the misleading `v0.40.2` "anime heroine" claim: that release only changed playback rate/pitch and did not contain an anime voice asset.
- Replaced it with a genuinely distinct offline Kokoro **Bella (`af_bella`)** pack, generated from the local Kokoro model. The UI now reports independent clip coverage and explicitly labels uncached fallback as original audio.

## v0.40.2 (2026-12-22)

- Added a selectable **Kokoro anime heroine voice** using the existing offline Bright pack with a lightly raised playback pitch and a faster, more energetic speech profile.
- Kept the anime treatment consistent when an offline clip is unavailable by applying the same pitch/rate profile to neural or system TTS instead of falling back to ordinary dictionary audio.

## v0.40.1 (2026-12-22)

- Fixed duplicate English definition rows in `getBaseMeaningRows()` / `buildUnifiedMeaningRows()` where `cleanEe[0]` was reused across secondary `ec` senses, and added per-language-mode deduplication + empty-row filtering (e.g., `EN` mode no longer repeats `acad.` and `n.` with identical text).

## v0.40.0 (2026-12-22)

- Added the **Academic Research Core (`学术研究核心`, 105 cards)** vocabulary book across 3 balanced categories (`35` each):
  1. **Epistemology & Methods (`研究方法与认识论`, 35)**: `epistemology`, `ontology`, `paradigm`, `falsifiability`, `empirical`, `hypothesis`, `operationalize`, `construct`, `methodology`, `heuristic`, `axiomatic`, `deductive`, `inductive`, `abductive`, `parsimony`, `taxonomy`, `typology`, `qualitative`, `quantitative`, `longitudinal`, `cross-sectional`, `ethnography`, `phenomenological`, `triangulation`, `protocol`, `baseline`, `cohort`, `sampling`, `validity`, `reliability`, `reproducibility`, `replicability`, `generalizability`, `confounder`, `artifact`.
  2. **Stats & Empirical (`统计推断与实证分析`, 35)**: `correlation`, `causation`, `variance`, `covariance`, `regression`, `inference`, `significance`, `p-value`, `confidence interval`, `effect size`, `statistical power`, `null hypothesis`, `bias`, `spurious`, `collinearity`, `heterogeneity`, `outlier`, `robustness`, `sensitivity analysis`, `calibration`, `normalization`, `benchmark`, `ablation`, `overfitting`, `cross-validation`, `stochastic`, `deterministic`, `Bayesian`, `posterior`, `likelihood`, `asymptotic`, `nonparametric`, `meta-analysis`, `stratification`, `proxy`.
  3. **Rhetoric & Peer Review (`学术写作、论证与同行评审`, 35)**: `abstract`, `premise`, `corollary`, `postulate`, `substantiate`, `corroborate`, `refute`, `mitigate`, `exacerbate`, `elucidate`, `delineate`, `salient`, `nuance`, `caveat`, `ambiguity`, `anomaly`, `consensus`, `preprint`, `peer review`, `rebuttal`, `retraction`, `erratum`, `bibliography`, `citation`, `nomenclature`, `synthesise`, `dichotomy`, `extrapolate`, `interpolate`, `ubiquitous`, `pervasive`, `concomitant`, `scrutiny`, `plausible`, `unequivocal`.
- Wired dedicated `academic` corpus profile (`OpenAlex · CrossValidated · Academia SE · Philosophy SE · Wikipedia`) in `src/corpora.js`, domain-relative cue budgets (`high`: 5–6 cached / 4 primary > 3 sentences; `domain`: 3 cached / 3 primary), and bilingual labels (`866` total cards across `8` books).

## v0.39.1 (2026-12-21)

- Added the matrix permanent operator `\operatorname{perm}(A)` with determinant comparison, combinatorial meaning, and a 2x2 formula.
- The LaTeX deck now contains 205 symbols.

## v0.39.0 (2026-12-21)

- Added upright `gcd`, `lcm`, and `adj` operator cards with identities, usage notes, and category-specific placement.
- The LaTeX deck now contains 204 symbols.

## v0.38.9 (2026-12-21)

- Added the number-theory function `\operatorname{rad}(n)` as the product of distinct prime factors, including the squarefree-kernel alias and abc-conjecture context.
- Disambiguated the `rad(n)` arithmetic function from the `rad` angular unit.

## v0.38.8 (2026-12-21)

- Added `\mathring{A}` and the related `\acute`, `\grave`, `\breve`, and `\check` accent family, bringing the LaTeX deck to 200 symbols.

## v0.38.7 (2026-12-21)

- Added Legendre, Jacobi, and Kronecker symbols with scalable parenthesized fractions and number-theory usage notes.
- Added a dedicated `\pmod{m}` congruence card, bringing the LaTeX deck to 195 symbols.

## v0.38.6 (2026-12-21)

- Added the missing angle family: `rad` (`\mathrm{rad}`), `∠` (`\angle`), and `∡` (`\measuredangle`), plus the related TeX control-space command, bringing the LaTeX deck to 191 symbols.
- Added degree/radian conversion formulas and raw-symbol search coverage for the full family.
- Fixed native rendering of `\ ` control spaces instead of emitting a stray italic space identifier.

## v0.38.5 (2026-12-20)

- Added `cases`, `aligned`, and `\left\{...\right.` cards for piecewise functions, equation systems, and custom brace-grouped multiline formulas.
- Improved MathML rendering for `cases` fences and `aligned` column spacing.

## v0.38.4 (2026-12-20)

- Added the complete precedence relation family: `\prec`, `\succ`, `\preceq`, and `\succeq` (`≺ ≻ ⪯ ⪰`), bringing the LaTeX deck to 184 symbols.

## v0.38.3 (2026-12-20)

- Changed deck search to span every category in the active book, so exact symbols such as `Σ`, `σ`, `∑`, and `\diamond` are found even when another category is selected.
- Added standalone Unicode math symbols to search tokenization and disabled the category filter during active searches to clarify the global scope.

## v0.38.2 (2026-12-20)

- Reorganized the 180 LaTeX cards from four uneven categories into six semantic categories: letters/constants, arithmetic, relations/logic/sets, calculus/optimization, linear algebra/probability/ML, and typography/structure.
- Migrated active intraday review entries to their new LaTeX category so existing consolidation queues remain intact.

## v0.38.1 (2026-12-20)

- Added 8 typography cards covering `\,`, `\:`, `\;`, `\quad`, `\qquad`, `\!`, `\text{...}`, and `\textbf{...}`, bringing the LaTeX deck to 180 symbols.
- Corrected native MathML widths for explicit math spacing and added bold text wrapper rendering.

## v0.38.0 (2026-12-19)

- Added Nord Deep, Solarized Light, and Rosé Pine theme skins with synchronized first-paint and theme-cycle support.
- Refined the three recall grading buttons with stronger semantic color coding, theme-aware contrast, subtle gradients, and clearer hover/selection states.

## v0.37.9 (2026-12-19)

- Added 11 commonly used operator and relation cards adjacent to the `diamond` gap: division, star, bullet, circled minus/slash, disjoint union, lattice join/meet, natural join, and asymptotic similarity/order.
- Expanded native MathML symbol coverage and completed formulas plus bilingual lexicon notes for every new card, bringing the deck to 172 symbols.

## v0.37.8 (2026-12-19)

- Added the `x \diamond y` generic binary-operation card, bringing the LaTeX deck to 161 symbols.
- Audited all LaTeX cards and formula examples against the native MathML renderer; no other unsupported TeX commands were found.

## v0.37.7 (2026-12-19)

- Added explicit thin spacing to the second-time-derivative dynamics formula so adjacent symbols and equality signs remain readable.

## v0.37.6 (2026-12-19)

- Applied the saved VocabTest theme before first paint to prevent skin flashing when entering the artifact.

## v0.37.5 (2026-12-19)

- Corrected the calculus supplement to match the existing symbol-card format instead of adding theorem and equation concept cards.
- Added 11 focused LaTeX notation cards for derivatives, differentials, endpoint evaluation, differential operators, multiple integrals, divergence, curl, and Jacobian notation.

## v0.37.4 (2026-12-19)

- Added 11 calculus and differential-equation cards covering accumulation functions, the fundamental theorem of calculus, variable limits, ODEs, IVPs, BVPs, and PDEs.
- Added worked formulas, bilingual lexicon entries, and corrected the initial deck counters for 160 LaTeX cards.

## v0.37.3 (2026-12-19)
- Changed matrix symbol tiles from fixed 76–112px blocks to content-fit previews, preventing the blue background from crowding card titles.

## v0.37.2 (2026-12-19)
- Completed two curated, labeled examples for every matrix environment card so example areas no longer fall back to bare `EN→EN Definition` notes.

## v0.37.1 (2026-12-19)
- Fixed matrix grid overflow in dense layouts by constraining MathML preview width and clamping long `\begin{...}` command labels.
- Prevented deck/category grid containers and tile content from expanding beyond the viewport.

## v0.37.0 (2026-12-19)
- Added 8 LaTeX matrix-environment cards (`order: 142–149`) covering `matrix`, `pmatrix`, `bmatrix`, `Bmatrix`, `vmatrix`, `Vmatrix`, `smallmatrix`, and augmented `array`.
- Extended native MathML rendering for all standard matrix fences and custom `array` column rules, borders, and horizontal lines.

## v0.36.9 (2026-12-18)
- **Background Corpus Render Fence (`src/app.js`)**:
  - Moved `maybeAutoEnrichDomainCues` back to module scope so automatic enrichment cannot interrupt card rendering after the origin panel.
  - Preserves the full EN→EN example area while live Wikipedia/Math SE/Lean/OpenAlex enrichment remains asynchronous.

## v0.36.8 (2026-12-18)
- **EN→EN Semantic Sources & Recovery (`src/app.js`, `src/corpora.js`)**:
  - Restored semantic fallback for sparse cards using the card's structured English definition and English meaning, while keeping domain-specific astronomy templates isolated.
  - Automatically enriches note-only cards in the background and persists diversified live cues from Wikipedia, Math SE, Lean 4 Docs, OpenAlex/arXiv, and other domain sources.
  - Added Wikipedia term search fallback for alias pages such as “Laplacian operator → Laplace operator” and made source badges open their original pages.

## v0.36.7 (2026-12-18)
- **No Cross-Domain Example Fallback (`src/app.js`)**:
  - Prevented the astronomy-style “cataloged at magnitude —” fallback from being injected into LaTeX cards with fewer than two real examples.
  - LaTeX cards now show only their curated `Math Usage` / `LaTeX Spec` examples; `Math History` remains exclusively in the origin panel.

## v0.36.6 (2026-12-18)
- **LaTeX Scope Search (`src/deck_search.js`)**:
  - Restored command-style queries: `/latex`, `/math`, `/symbol`, and their non-slash aliases now select the full LaTeX symbol scope.
  - Scoped terms such as `/latex dim` combine scope selection with normal relevance-ranked search instead of returning an empty result.

## v0.36.5 (2026-12-18)
- **Ranked Deck Search (`src/deck_search.js`, `src/app.js`, `styles.css`)**:
  - Replaced broad substring matching with weighted relevance for exact symbols, LaTeX commands, headwords, localized meanings, metadata, and long-form examples/origins.
  - Short queries now avoid noisy matches inside examples and descriptions; active searches show a flat relevance-sorted result set instead of being obscured by category grouping.
  - Added matched-text highlighting plus `/` to focus search and `Escape` to clear it.

## v0.36.4 (2026-12-18)
- **Unified Origin & Lean 4 Corpus (`src/app.js`, `src/corpora.js`, `data/latex_deck.js`)**:
  - Removed LaTeX-only example-to-etymology promotion and kept one shared `lex.etym` render path for astronomy, mathematics, and all other books.
  - Kept `Math History` entries exclusively in etymology and ordinary usage text exclusively in examples, eliminating duplicated semantic content.
  - Added the official Lean 4 reference manual as a first-class sentence source for Math/CS enrichment, sourced from the Lean FRO reference-manual repository.

## v0.36.3 (2026-12-18)
- **Complete LaTeX Etymology (`src/app.js`, `data/latex_deck.js`)**:
  - Promoted `Math History` / notation-origin examples into the visible card etymology panel before falling back to live Wikipedia context.
  - Added bundled origin notes for every LaTeX card that still lacked one, including the number systems and all Cat 4 operators/scripts, so all 141 symbols now explain their notation or name origin without requiring an external search.

## v0.36.2 (2026-12-18)
- **MathML Core Fence & Typography Audit (`src/latex_formulas.js`, `data/latex_deck.js`)**:
  - Annotated opening/closing fences (`\lvert`/`\rvert`, `\lVert`/`\rVert`, `\langle`/`\rangle`, `\lfloor`/`\rfloor`, `\lceil`/`\rceil`, `\{`/`\}`, `(`/`)`, `[`/`]`, `\left`/`\right`, and paired bare `|` / `\|`) with explicit `form="prefix"`/`form="postfix"` and tight `lspace`/`rspace` attributes so expressions like `\lvert z \rvert` and `\frac{d}{dx}|x|` no longer render an infix whitespace gap (`|z |`).
  - Added `\mathfrak` glyph mapping (`FRAK_MAP`, fixing `\mathfrak{c}` in `aleph-null`), fixed leading/trailing space collapse inside `\text{...}` and `\pmod{...}`, and aligned `\operatorname{...}` with upright `<mo>` spacing.
  - Fixed the `Prefer \lvert x \rvert and \rvert` typo on `absolute value` in `LATEX_CAT4_LEXICON`.

## v0.36.1 (2026-12-18)
- **LaTeX Cat 4 Corner Scripts (`角标`) Supplement (`data/latex_deck.js`, `src/latex_formulas.js`, `src/app.js`)**:
  - Added 6 missing subscript/superscript/corner-script cards (`order: 136–141`, expanding `LaTeX Symbols` to 141 cards): `subscript` (`x_{i}`), `superscript` (`x^{n}`), `mixed tensor indices` (`T^{i}_{j}`), `prescript index` (`{}_{n}C_{k}`), `prime derivative` (`f^{\prime}`), and `degree symbol` (`\theta^{\circ}`).
  - Extended `renderLatexSymbolHtml` with `renderMathMl` support so corner-script cards render genuine MathML Core subscripts/superscripts inside Deck tiles, List badges, and Study hero cards.

## v0.36.0 (2026-12-18)
- **LaTeX Cat 4 Mathematical Supplement (`data/latex_deck.js`, `src/latex_formulas.js`)**:
  - Added 32 missing mathematical operators, number systems, and formal notations (`order: 104–135`, expanding `LaTeX Symbols` to 135 cards) led by `signum function` (`sgn` / `\operatorname{sgn}`).
  - Covered core scalar/complex operators (`\lvert x \rvert`, `\exp`, `\bmod`, `\arg\max`, `\operatorname{Re}`, `\operatorname{Im}`), blackboard bold sets (`\mathbb{N}`, `\mathbb{Z}`, `\mathbb{Q}`, `\mathbb{C}`, `\mathbb{1}_A`), calculus/probability (`\limsup`, `\liminf`, `\operatorname{Var}`, `\operatorname{Cov}`, `\Delta`), linear algebra (`\det`, `\operatorname{tr}`, `\operatorname{rank}`, `\ker`, `\dim`, `\top`, `\dagger`, `\odot`), and set/logic notation (`\bigcup`, `\bigcap`, `\supseteq`, `\aleph_0`, `\coloneqq`, `\models`, `\vdash`), each with live MathML Core formulas and bilingual examples.
- **Dynamic 4-Category Architecture (`src/srs.js`, `src/i18n.js`, `src/app.js`)**:
  - Replaced hardcoded `[1, 2, 3]` assumptions across `loadState`, `computeRunStats`, `normalizeRouteRun` (`#/latex/cat-4/deck`), `updateRunPills`, `syncDeckFilterLabels`, `buildDeckGroups`, `getNextCategoryTarget`, and `renderStats` bars so books dynamically support 3, 4, or more categories.

## v0.35.0 (2026-12-17)
- **GitHub Issue Reporter Module (`index.html`, `styles.css`, `src/app.js`, `src/i18n.js`)**:
  - Added a `⚑ Issue` trigger in the topbar (`#btn-issue-open`) and Dev Audit header (`#btn-audit-report-issue`), plus `?issue=1` / `#/issue` deep-link support.
  - Added an interactive `#issue-modal` with Issue Type (`Bug`, `Vocab/Content Fix`, `Feature Request`, `UI/Layout`), quick card-tag insertion, auto-captured environment/route/card context preview, `↗ Submit on GitHub Issues` (pre-filled `/issues/new` URL dynamically resolved for GitHub Pages repos), `📋 Copy Markdown`, and `View Issues ↗`.

## v0.34.1 (2026-12-16)
- **Compact Header & Unified Deck Control Strip (`index.html`, `styles.css`, `src/app.js`, `src/i18n.js`)**:
  - Hidden the Study-only HUD (`.canvas-top-right`) when viewing Deck, Stats, Import, or Dev Audit, keeping `.canvas-topbar` on a single slim line.
  - Unified `.deck-toolbar` and `#deck-mgmt-bar` inside `.deck-controls-bar` with concise button labels, compact matched pill (`Matched N/Total` with full breakdown tooltip), and tighter spacing to reclaim ~90px of vertical height for cards.

## v0.34.0 (2026-12-16)
- **Deck Grid Density Zoom Slider (`index.html`, `styles.css`, `src/app.js`, `src/srs.js`, `src/i18n.js`)**:
  - Added a `#deck-grid-zoom` range slider (`190px`–`360px`, default `250px`, double-click to reset) visible in Grid mode inside `#deck-mgmt-bar`.
  - Updates `--deck-tile-min` on `#deck-list` in real time to scale card width and column density smoothly without DOM rebuilds, persisted via `state.deckFilters.gridSize`.

## v0.33.2 (2026-12-16)
- **Uniform Equal-Height Grid Tiles & Compact Action Rail (`styles.css`, `src/app.js`)**:
  - Restored `align-items: stretch` and `height: 100%` so all cards in each grid row share an identical uniform height.
  - Moved `word` and `\command` (or submeta) up beside the symbol badge inside `.deck-tile-head`, moved `[⧉][🔊][★]` into a vertical `24px` right-hand rail (`.deck-tile-quick`), and clamped `.deck-tile-meaning` cleanly to 2 lines (`-webkit-line-clamp: 2`).

## v0.33.1 (2026-12-16)
- **Deck Grid Tightening & Strict Language Separation (`styles.css`, `src/app.js`)**:
  - Removed `.deck-tile-foot` (`Learning` / `Next 3d`) and forced `min-height: 2.88em` / `space-between` gaps on `.deck-tile`, aligning `.deck-cat-rows.is-grid` to `start` so short-text tiles never show blank trailing rows.
  - Added `getDeckCardMeaning` and `getDeckCardHost` so Deck tiles, List rows, and TSV exports render pure English definitions/hosts in `en` mode and Chinese in `zh` mode with zero Chinese–English mixing.

## v0.33.0 (2026-12-16)
- **Shareable Sub-Page URL Routing (`index.html`, `styles.css`, `src/app.js`, `src/i18n.js`)**:
  - Added GitHub Pages-safe hash routing (`#/<book>/<cat>/deck`, `#/<book>/<cat>/study/<word>`, `#/favorites`, `#/<book>/stats`, `#/<book>/import`, `#/<book>/audit`) with query state (`?layout=grid&status=...&sort=...&q=...`) and browser Back/Forward (`hashchange` / `popstate`) support.
  - Added fallback query-parameter parsing (`?book=...&cat=...&view=...&layout=...&word=...&lang=...`) so shared links open directly to the intended book, category, layout, or card even with empty `localStorage`.
  - Added a topbar `🔗 Share` button (`#btn-share-url`) that copies the current deep-link URL with one click.

## v0.32.6 (2026-12-16)
- **Deck Grid Tile Polish & EN-Base i18n Cleanup (`index.html`, `styles.css`, `src/app.js`, `src/srs.js`)**:
  - Added a one-click `⧉` Copy button (`card.latexCmd || card.word`) on both Grid tiles and List rows with visual `✓` confirmation.
  - Redesigned `.deck-tile` into a clean two-band header + full-width title block (`minmax(min(100%, 236px), 1fr)`) with wrapped names and LaTeX commands so long entries like `bidirectional arrow` and `\langle x, y \rangle` are never truncated.
  - Removed the per-tile `↺` reset button, redundant `Study` button (tiles open Study on click/Enter), and duplicate `Cat X` badge inside category-grouped views.
  - Switched the default `uiLang` base to `'en'` across `srs.js`, `index.html`, and `app.js`, and localized remaining hardcoded Chinese strings in card tags, genitives, retention SVG, import feedback, backup/reset messages, and Dev Audit reference spec.

## v0.32.5 (2026-12-16)
- **Deck Grid / Tile View (`index.html`, `styles.css`, `src/app.js`, `src/srs.js`, `src/i18n.js`)**:
  - Added a `☰ List / ⊞ Grid` switcher in the Deck management bar (persisted in `state.deckFilters.layout`).
  - Added responsive multi-column `.deck-tile` cards showing large LaTeX math symbols / headwords, quick `🔊` / `★` actions, clamped bilingual meaning, status/category badges, and one-click tile inspection while keeping category grouping intact.

## v0.32.4 (2026-12-16)
- **Deck Scrollbar, Category Sync & Category Grouping (`styles.css`, `src/app.js`, `src/srs.js`)**:
  - Removed the global wildcard rule hiding scrollbars and restored subtle, theme-matched thin scrollbars across the app.
  - Constrained the Deck view to the viewport on desktop so the search/filter toolbar and summary bar stay fixed while `#deck-list` scrolls smoothly with a visible scrollbar.
  - Synced top-bar Book/Category (`#run-select`) selection with Deck filtering (`#deck-filter-run`), added category counts to filter options, and grouped Deck rows under sticky collapsible category (and cross-book Favorites) headers with quick `Only this` / `Study` actions.

## v0.32.3 (2026-12-14)
- **Stored Etymology & Story Data Quality Guard (`src/app.js`, `src/corpora.js`)**:
  - Validates bundled English etymology against the card kind and domain before display; rejects homonyms such as Ara's Old Tupi “bird” entry and corrupted encoding.
  - Falls back to the semantic English story pipeline for every card, including cards without bundled etymology, instead of leaving the old or wrong source path visible.
  - Preserves decimal points in Wikipedia extracts so narrative sentences cannot be truncated into orphan fragments.

## v0.32.2 (2026-12-14)
- **English-First Semantic Story Source (`src/corpora.js`, `src/app.js`, `src/srs.js`)**:
  - Replaced Chinese-only etymology stories in the primary card surface with English semantic stories from domain-matched Wikipedia pages.
  - Rejects disambiguation/index pages, scores candidates by card kind and domain, and falls back to an EN→EN definition while the source is loading or unavailable.
  - Stores validated English stories in local state and links the source for continued reading.

## v0.32.1 (2026-12-14)
- **Generic Illustration Relevance Gate (`src/corpora.js`, `src/app.js`)**:
  - Added source-independent candidate scoring using the title, Wikipedia extract, Commons metadata, Openverse description/tags, the card definition, and domain anchors.
  - Rejects low-evidence and person/entertainment false positives instead of displaying a merely top-ranked search hit; unrelated or uncertain terms now produce no image rather than a wrong image.
  - Bumped the illustration cache schema to `3`, automatically discarding legacy mismatched results across all domains.

## v0.32.0 (2026-12-14)
- **Cross-Book Favorites Collection (`src/srs.js`, `src/app.js`, `index.html`, `styles.css`, `src/i18n.js`)**:
  - Added persistent one-tap favorite toggles on every study card and deck row without affecting SRS progress.
  - Added a topbar Favorites entry with live count and a cross-book favorites filter, while category filtering is disabled in collection mode.
  - Favorites can be reviewed as a focused session through the existing filtered-study flow and remain included in JSON backup/restore.

## v0.31.5 (2026-12-14)
- **Domain-Matched Illustrations for Polysemous Terms (`src/corpora.js`, `src/app.js`)**:
  - Added meteorology-specific aliases for ambiguous cards such as `Ceiling`, `Ablation`, `Radiant`, `Transparency`, `Airmass`, and `Overcast`, so searches use the vocabulary definition rather than the common dictionary sense.
  - Meteorology searches now prioritize Wikimedia Commons bitmap results and Openverse, avoid the raw ambiguous Wikipedia query, and require actual bitmap files from Commons.
  - Bumped the illustration cache schema to `2`, automatically replacing previously cached mismatched images without requiring a manual refetch.

## v0.31.4 (2026-12-14)
- **Compact Module-Based Preferences UI (`index.html`, `styles.css`, `src/app.js`, `src/i18n.js`)**:
  - Replaced the long all-at-once settings list with a compact tab strip for Appearance, Hints, Card, Images, Audio, Study, and Dictionaries.
  - Only the selected module is mounted visibly, while all v0.31.3 controls retain their original IDs, state persistence, and behavior.
  - Added bilingual tab labels, responsive horizontal tab scrolling, keyboard-visible states, and a smaller 760px desktop surface.

## v0.31.3 (2026-12-14)
- **Configurable Illustration Timing (`Hint Layer` vs `Right Away / Front`) (`srs.js`, `app.js`, `i18n.js`, `index.html`)**:
  - Added `state.illusStage` (`'detail'` default Hint Layer vs `'recall'` Front right away) with a 2-pill selector (`#illus-stage-pills`) inside `⚙ 设置` synced with `#toggle-illustrations`.
  - Generalized `renderCardIllustration()` across `#stage1-illus-wrap` (visible immediately in Stage 1 when `illusStage === 'recall'`) and `#stage2-illus-wrap` (Stage 2), so background-prefetched images also render live on Stage 1 when Front mode is chosen.

## v0.31.2 (2026-12-14)
- **Larger Illustration Showcase + Mini-Gallery Strip & Stage 1 Background Prefetch (`styles.css`, `src/app.js`)**:
  - **Enlarged Featured Card & Mini-Gallery (`styles.css`, `src/app.js`)**: Scaled `.illus-thumb-btn` from `176×98px` up to `clamp(280px, 34%, 440px) × clamp(168px, 18vw, 240px)` and added `.illus-mini-strip` (up to `5` clickable candidate thumbnails directly in `.illus-body`) so illustrations look crisp and fill the Stage 2 row cleanly.
  - **Zero-Wait Background Prefetch & Bitmap Warming (`src/app.js`)**: Added deduplicated `prefetchCardIllustration()` and `scheduleQueueIllustrationPrefetch()`, automatically fetching & warming the current card's images right when Stage 1 loads plus looking ahead `2` upcoming queue cards so pressing `Space` displays the photo instantaneously without a loading spinner.

## v0.31.1 (2026-12-14)
- **Horizontal Illustration Strip Below Examples (`index.html`, `styles.css`)**:
  - Removed `.stage2-top-grid` split column layout and moved `#stage2-illus-wrap` directly below `#stage2-examples-wrap` as a compact horizontal card (`176x98px` thumbnail on the left + caption/actions beside it on desktop, stacking cleanly below `720px`), eliminating the vertical blank void underneath short `#core-meaning` definitions.

## v0.31.0 (2026-12-13)
- **New Book · Atmospheric Layers, WMO Clouds & Observing Meteorology (`meteo`, 52 terms)**:
  - **Structured 3-Category Curriculum (`data/meteo_deck.js`, `data/lexicon_enriched.js`)**:
    - **Cat 1 · 大气分层与流星物理 (`18` terms)**: `Troposphere`, `Tropopause`, `Stratosphere`, `Stratopause`, `Mesosphere`, `Mesopause`, `Thermosphere`, `Exosphere`, `Ionosphere`, `Kármán line`, `Ablation`, `Meteoroid`, `Meteor train`, `Bolide`, `Radiant`, `Lapse rate`, `ZHR`, `Limiting magnitude`.
    - **Cat 2 · WMO 云属与观星窗口 (`17` terms)**: All 10 WMO cloud genera with official abbreviations (`Nimbostratus` `Ns`, `Cumulonimbus` `Cb`, `Stratus` `St`, `Stratocumulus` `Sc`, `Altostratus` `As`, `Altocumulus` `Ac`, `Cirrus` `Ci`, `Cirrostratus` `Cs`, `Cirrocumulus` `Cc`, `Cumulus` `Cu`) plus `Cloud base`, `Ceiling` (`CIG · >4/8` polysemy warning vs indoor ceiling), `Overcast` (`OVC · 8/8`), `Cloud-free corridor`, `Low clouds`, `Virga`, and `Temperature inversion`.
    - **Cat 3 · 大气光学与气象判读 (`17` terms)**: `Optical depth` (`τ`), `Optical thickness`, `Mie scattering`, `Rayleigh scattering`, `Skyglow`, `Atmospheric extinction`, `Airmass` (`X = sec z`), `Astronomical seeing`, `Transparency`, `Bortle scale`, `Scintillation`, `Infrared imagery` (`IR`), `Visible imagery` (`VIS`), `Dew point` (`Td`), `Precipitable water` (`PWV`), `Oktas`, and `METAR`.
  - **Live Corpus & Illustration Integration (`src/corpora.js`, `src/app.js`, `src/i18n.js`, `index.html`)**: Added `meteo` domain profile (`WMO Cloud Atlas · NASA · Earth/Astro SE`), `ILLUS_QUERY_ALIASES` for live Stage 2 cloud/sky photos, bilingual category metadata, and example relevance scoring.

## v0.30.5 (2026-12-13)
- **MathML Core Parser, Accented Headwords & Flattened Wikipedia Math Cleanup**:
  - **Norm & Bar Delimiter Isolation (`src/latex_formulas.js`)**: Marked bare fences (`|`, `\|`, `(`, `)`, `[`, `]`, `{`, `}`, `\langle`, `\rangle`, `\lfloor`, `\rfloor`, `\lceil`, `\rceil`) with `stretchy="false"` so norms and absolute values inside equations (`\|x\|_1 = \sum_{i=1}^n |x_i|`, `x^* = \arg\min_{x \in \mathcal{C}} \|x - z\|_2`) never stretch unevenly to neighboring `\sum`/`\arg\min` height or trap subscripts; added `\left ... \right` `<mrow>` grouping so explicit stretchy delimiters scope cleanly.
  - **Wide `\overline{...}`, Crisp `\dot`/`\ddot`, Full `\mathcal`/`\mathbb`, & Word Operator Spacing (`src/latex_formulas.js`, `styles.css`)**: Rendered `\overline{A \cup B}` via CSS `border-top` `.vt-math-overline` spanning the entire group instead of a narrow centered `¯` (`A Ū B`), replaced faint `˙`/`¨` with crisp `.vt-math-dot` dots, completed uppercase `A–Z` in `CAL_MAP` and `BB_MAP` (`\mathcal{C}` -> `𝒞`), and tightened `inf`/`sup`/`arg`/`min` horizontal operator spacing.
  - **Accented MathML Hero & Deck Symbols (`src/app.js`, `styles.css`)**: Added `renderLatexSymbolHtml(card)` rendering `\hat{x}`, `\bar{x}`, `\tilde{x}`, `\dot{x}`, and `\vec{x}` via inline `<math display="inline" class="vt-math vt-hero-math">` instead of broken combining-diacritic text glyphs (`x⃗`).
  - **Cleaned Stripped-HTML Wikipedia Math Artifacts (`data/lexicon_enriched.js`)**: Fixed `sample mean bar[2]` (`X¯=1N∑i=1NXi` -> `x̄ = (1/N) ∑ᵢ₌₁ᴺ Xᵢ`), `inner product brackets[4]` (`theL 1`/`onL 2` -> `L¹`/`L²`), `tilde perturbation[2]` (`x~` -> `x̃`), and blank paren placeholders in `mu[0]`, `pi[3]`, `rho[3]`, `zeta[0]`.

## v0.30.4 (2026-12-12)
- **Full-Width Sentence Flow & Unified Stage 1 Bottom Footer (`styles.css`, `src/app.js`)**:
  - **Fixed Half-Empty Right Gap (`styles.css`)**: Removed `max-width: 84ch` from `.stage1-ex-body` and `.example-en` so example sentences flow naturally across the full card width up to the `🔊` button instead of wrapping early and leaving dead space on the right.
  - **Consolidated Stage 1 Toolbar Into Bottom Footer (`src/app.js`, `styles.css`)**: Replaced the top `.stage1-ex-head` bar with `.stage1-ex-footer` at the bottom of `#stage1-example-box`, aligning `Show N extra clues ▾` + `Context Inference (...)` on the left and `Ruby G` + `Play Ex 1 S` on the right on a single row so primary examples sit cleanly at the top.

## v0.30.3 (2026-12-12)
- **Word -> Example Auto-Chain & Space Random Example Playback (`src/app.js`, `src/i18n.js`)**:
  - **Initial Study Audio Flow**: Every card start (`init`, `advanceNextWord`, `undoLastGrade`, book/category switches, filtered deck study, stubborn/weak drills) now runs `playStudyAudioSequence(card, { withExample: true })`, pronouncing the headword and chaining Example #1 (`240ms` after word finish) whenever `autoPlayExample` is enabled.
  - **Spacebar Random Example Trigger**: Added `playExampleAt(idx)` and `playRandomExample()` (no immediate repeat across visible cues while `primary.length > 1`, synced with `.playing` indicator across Stage 1 and Stage 2 rows); pressing `Space` toggles Recall/Hint and triggers a random example pronunciation.

## v0.30.2 (2026-12-12)
- **Inline Header TeX Code Placement & Visual Ergonomics Calibration**:
  - **Compact Formula Header (`src/app.js`, `styles.css`)**: Moved `.formula-tex-code` from `.formula-caption` up into `.formula-head` between `.formula-title` and `.formula-actions` so the source snippet fills dead whitespace and keeps the formula explanation uncluttered.
  - **Ergonomic Contrast & Anti-Glare Tuning (`styles.css`)**: Calibrated all 5 themes (`claude-dark`, `claude-light`, `paper-dict`, `linear-dark`, `everforest`) to reduce OLED halation (`#090a0f`/`#ffffff` extremes -> softened ink & paper luminance), raised `--muted` and `--accent` / `--accent-on` contrast across every theme to `>= 4.5:1` WCAG AA (fixing Everforest `--muted` from `3.48:1` -> `>= 4.7:1` and light/dark accent buttons from `~3.0:1` -> `>= 5.0:1`), and set `max-width: 84ch; line-height: 1.62` on `.stage1-ex-body` and `.example-en` for comfortable saccade return.

## v0.30.1 (2026-12-12)
- **LaTeX MathML Symbol Bug Fix, De-Boxed Workspace & 5-Skin Theme System**:
  - **MathML `\leftarrow` Fix (`src/latex_formulas.js`)**: Added `\leftarrow` / `\gets` (`←`), `\Leftarrow` (`⇐`), `\Rightarrow` (`⇒`), `\hookrightarrow` (`↪`), `\hookleftarrow` (`↩`), `\triangle` (`△`), `\bmod` (`mod`), `\pmod{...}`, and `ker` operator support in `texToMathML()` so expressions such as `w \leftarrow w - \eta \frac{\partial L}{\partial w}` render crisp `←` glyphs instead of literal `leftarrow`.
  - **5 Curated Light & Dark Skins (`styles.css`, `index.html`, `src/app.js`, `src/srs.js`, `src/i18n.js`)**: Parameterized all surfaces, text tiers, formula boxes, grade buttons, `kbd` caps, and sentence structure cues across `claude-dark` (default), `claude-light`, `paper-dict` (warm Oxford ivory), `linear-dark`, and `everforest`, with a 5-pill switcher in `⚙ 设置`, a 1-click topbar skin cycler (`#btn-cycle-theme`), and `localStorage` persistence.
  - **De-Boxed Tonal Hierarchy (`styles.css`)**: Replaced heavy `1px` wireframes around `.nav-tabs`, `.stage1-ex-row`, `.example-card`, `.core-meaning`, `.detail-item`, `.deck-row`, and `.wf-chip` with layered tonal surfaces and subtle hover hairlines.

## v0.30.0 (2026-12-12)
- **Claude Dark Editorial UI Redesign & Core Workspace Expansion**:
  - **Claude Dark Palette & Serif Typography (`styles.css`, `index.html`)**: Replaced cool navy/neon slate with Anthropic's warm charcoal (`#141413`), stone card surfaces (`#1d1c1a` / `#262522`), warm alabaster text (`#f3efe6`), subtle hairline borders, signature terracotta accent (`#d97757`), sage feedback (`#67b28a`), and `Newsreader`/`Georgia` editorial serif headwords.
  - **Eliminated Redundant Single-Line Rows & Expanded Core Area**:
    - Removed topbar `[HACK]` noise pill and tightened topbar geometry (`padding: 5px 12px`).
    - Eliminated the dedicated `.etym-head` row in `#card-etym-wrap` by folding `🧬` / `🏛` inline into the source badge (`app.js`).
    - Flattened Stage 1 nested card boxes so sentences sit cleanly inside the full-height `.flashcard` canvas (`flex: 1`) with wider text flow.
    - Added desktop 2-column `.stage2-top-grid` putting `#core-meaning` and `#stage2-illus-wrap` side-by-side (auto-expanding `#core-meaning` to `100%` width when illustration is hidden), and converted `#stage2-meta-wrap` rows to inline label-chip flow.
    - Compacted `.action-dock` so core card reading area fills noticeably more of the viewport.

## v0.29.5 (2026-12-11)
- **Live Runtime Web-Image Illustrations Module (Stage 2)**:
  - **Multi-Source Image Fetcher (`src/corpora.js`)**: Added `fetchWordIllustrations()` querying NASA Image Library (`astro` / `lunar`), Wikipedia Summary API, Wikimedia Commons Search API, and Openverse API with domain-smart alias normalization (`dlPFC` -> *Dorsolateral prefrontal cortex*, `REM Sleep`, `GABAergic`, etc.) and UI-chrome/icon filtering.
  - **Stage 2 Illustration Card & Lightbox (`index.html`, `styles.css`, `src/app.js`, `src/srs.js`)**: Automatically loads and caches candidates per word in `state.customIllustrations` on Stage 2 reveal (`#stage2-illus-wrap`), with **`🔄 换图`**, **`⚡ 重搜`**, **`✕ 屏蔽` / `恢复显示`**, click-to-enlarge `#illus-lightbox` modal, resilient `onerror` auto-advancing across image hosts, and Settings toggle `#toggle-illustrations` (default ON).

## v0.29.4 (2026-12-11)
- **Kokoro-82M Multi-Host Static Voice Packs (Test Slice) & TTS Pronunciation Fixes**:
  - **Offline Static Multi-Host Packs (`scripts/build_kokoro_audio.py`, `data/kokoro_manifest.js`)**: Pre-rendered 3 selectable `Kokoro-82M` (`kokoro-v1.0.int8.onnx`) host timbres at `48 kbps` mono MP3 (`kokoro-warm` `af_heart`, `kokoro-uk` `bf_emma`, `kokoro-bright` `af_sky`) across 19 curated multi-discipline showcase cards (`38` clips per pack: headwords + top examples covering `neuro`, `claude`, `latex`, `astro`, and `regions`).
  - **Speech Pipeline Fixes (`src/speech.js`, `src/srs.js`, `src/app.js`)**: Added synchronous SHA-1 canonical hash matching across raw/decoded cue text, decoded HTML entities and expanded `<N`, `>N`, `°`, `β`, `dlPFC`, `vmPFC`, `PGO`, `xi`, `varphi`, and `varepsilon` before TTS playback, upgraded default `voiceMode` to `kokoro-warm` with automatic fallback to Studio Sonia/Jenny + OS voices outside the test pack, and surfaced live clip coverage status in `⚙ 设置`.

## v0.29.3 (2026-12-11)
- **Colored + Wavy-Underline Sentence Structure Cues & Full Session Resume Across Refresh**:
  - **Richer Semantic Colors & Short Wavy Underlines (`reading.js`, `styles.css`)**: Distinguished contrastive discourse pivots (amber `#fcd34d` bold + wavy underline `.vt-conn`) from causal/additive connectors (mint `#6ee7b7` bold + dotted underline `.vt-conn-flow`), paired with sky-blue lead-in labels (`.vt-lead`), lavender italic Latin terms (`.vt-latin`), warm-peach italic quotes (`.vt-quote`), cool-slate parentheticals (`.vt-paren`), and ice-cyan tabular metrics (`.vt-num`), all toggleable via `#toggle-sentence-structure` (default ON).
  - **Seamless Reload / Refresh Resume (`srs.js`, `app.js`)**: Persisted `activeBook`, `activeRun`, `activeView`, `activeCardId`, `activeStage` (`recall` / `detail`), `starDirection`, `sessionOverrideIds`, and `deckFilters` in `localStorage` and restored the exact study position on page refresh.

## v0.29.2 (2026-12-11)
- **Clean HTML Entity Decoding & Default-ON Sentence Structure Readability Styling**:
  - **HTML Entity Rendering Fix (`reading.js`, `app.js`, `corpora.js`, `speech.js`)**: Added two-pass `decodeHtmlEntities()` across `renderRubySentenceHtml()`, `escapeHtml()`, `stripMarkup()`, and TTS sentence cleanup so raw entities in corpus/PubMed/OpenAlex/Math strings (e.g., `&lt;11`, `&#x202f;&lt;&#x202f;0.001`, `&#x3b2;`, `&quot;`, `&amp;sup2;`, `&equiv;`, `&#xb0;`) render cleanly as `<11`, `< 0.001`, `β`, `"`, `²`, `≡`, `°` without breaking bundled `AUDIO_MANIFEST` keys.
  - **Sentence Structure Styling Toggle (Default ON)**: Added `sentenceStructure: true` (`srs.js`) and `#toggle-sentence-structure` (`⚙ 设置 → 句子结构增强 (粗/斜体可读性)`) with typographic hierarchy for discourse/clause connectors (`.vt-conn`, semi-bold), Latin editorial phrases (`in vivo`, `et al.`, `i.e.`, `e.g.`, `.vt-latin`, italic), quoted terms (`.vt-quote`, italic), parenthetical clarifiers (`.vt-paren`, recessed cool tone), and quantitative comparisons/metrics (`.vt-num`, tabular medium weight).

## v0.29.1 (2026-12-11)
- **Next Category Shortcut, Stage 1 Acronym/Abbreviation Expansion, and Fuzzy-Driven Stubborn Words**:
  - **Next Category (`#btn-next-cat`)**: Added a one-click **`下一分类 → ...` / `Next Category → ...`** (or `下一词书 → ...` on final categories) button right beside `Review Category Early` in `#empty-queue`.
  - **Direct Abbreviation Expansion (`WORD_ABBR_INFO` + `card.abbr`)**: Rendered crisp abbreviation/expansion badges directly on Stage 1 (e.g., `dlPFC → Dorsolateral Prefrontal Cortex`, `vmPFC → Ventromedial Prefrontal Cortex`, `PGO Waves → Ponto-Geniculo-Occipital`, `REM Sleep → Rapid Eye Movement`, `GABAergic → Gamma-Aminobutyric Acid`, plus `Abbr · DMN / EEG / PFC / UAE / And`).
  - **Fuzzy Count Included in Stubborn Words (`srs.js`)**: Tracked cumulative `fuzzyCount` across both first-encounter and intraday fuzzy touches; words reaching `fuzzyCount ≥ 4` or `forgotCount × 2 + fuzzyCount ≥ 6` are now automatically surfaced in **Stubborn Words (`🧱 顽固词`)** and **Foundational Lexical Gap Analysis**.

## v0.29.0 (2026-12-11)
- **Enhanced Deck Manager (`词库管理`) & Scoped Reset Progress Options (`重置进度选项`)**:
  - **Deck Manager (`view-deck`)**: Added `#deck-sort` (`默认顺序`, `顽固/难度优先`, `字母 A → Z`, `到期时间优先`), live scoped stats summary (`#deck-mgmt-bar`), batch actions (**`▶ 专项背诵`**, **`📋 导出筛选词表`**, **`↺ 重置筛选范围`**), incremental pagination (`加载更多`), per-row single-card **`↺ 重置`** (`new`), and **`🗑 删除`** for custom imported cards.
  - **Scoped Reset Progress Options (`srs.js` + `view-import`)**: Replaced the single all-or-nothing nuke with `resetProgressScope()` and `#reset-scope-select` covering 6 clear scopes (`仅清空今日巩固队列`, `仅重置当前分类`, `仅重置当前词书`, `仅清空自定义导入词条`, `清空全部背词记录`, `完全恢复出厂设置`), plus a **`保留顽固词/遗忘次数记录`** checkbox (`keepStubborn`) so foundational gap history can survive deck resets.

## v0.28.4 (2026-12-11)
- **Optional Target-Word `<mark>` Highlight Toggle (Default OFF)**:
  - Added `highlightTargetInExamples` (`false` by default) in `src/srs.js` and `#toggle-highlight-target` (`例句高亮目标词` / `Highlight Target Word in Examples`) inside `⚙ 设置`.
  - Updated `renderRubySentenceHtml()` (`src/reading.js`) so example sentences no longer wrap the target word in a blue `<mark>` box by default (while still suppressing Ruby spoiler glosses on the target word), and live-toggles `<mark>` highlighting across Stage 1 and Stage 2 when enabled.

## v0.28.3 (2026-12-11)
- **Stubborn Words (`顽固词`) & Foundational Dictionary Gap Analyzer (`底层基础词参考`)**:
  - Tracked cumulative `forgotCount` across both first-encounter and intraday retries in `src/srs.js`, automatically flagging words marked **Forgot (`不认识 / 3`) ≥ 3 times** as **Stubborn Words (`🧱 顽固词`)** with card-hero pill `#card-stubborn-pill` and a `Deck` status filter (`顽固词 (🧱)`).
  - Built `analyzeStubbornLexicalGaps()` (`src/app.js`) to extract recurring English words from Stubborn Words' **EN definitions** (`释义底层`) and **example sentences** (`例句语境`), tagging whether each prerequisite token is missing from current books (`🆕 未入库 · 下版候选`) or already in a deck but unmastered (`📖 在库未熟`).
  - Added `#ref-stubborn-wrap` in `统计` (`Stats`) with one-click **`🧱 抽背顽固词`**, **`📋 复制建典候选词表 (TSV)`**, per-word dismiss controls, and Markdown report integration (`buildWordMemoryMarkdown`).

## v0.28.2 (2026-12-10)
- **Clear Source Category Badges (Websites vs. Academic vs. Dicts vs. Curated vs. Built-in Notes)**:
  - Replaced uniform blue inline source text (`cleanDisplaySource`) with color- and icon-coded category pills (`.ex-src-pill`):
    - **External Websites / Q&A (`src-web`)**: `🌐 Wikipedia`, `🌐 Math SE` (sky blue)
    - **Academic Papers / Agencies (`src-paper`)**: `📄 OpenAlex Math`, `📄 PubMed`, `🛰 NASA` (violet)
    - **Dictionaries (`src-dict`)**: `📘 Collins`, `📘 Youdao`, `📘 Bing` (teal)
    - **Curated Lore / History (`src-curated`)**: `✦ Math History`, `✦ Games · Culture` (amber)
    - **Built-in App Usage Notes (`src-note`)**: dashed muted-slate `📝 内置 · Math Usage` / `📝 内置 · LaTeX Spec` / `📝 内置 · Stem Context` (`Note · ...` in EN) with explicit tooltips so built-in templates are never confused with external websites.

## v0.28.1 (2026-12-10)
- **Symbol Etymology & Origin Lore (`🏛 符号考据`) Across All 103 LaTeX Cards + `\log`**:
  - Added historically verified English & Chinese origin lore (`History` / `符号考据`) directly in `#card-etym-wrap` for every symbol in `LaTeX 符号` (Napier 1614 / Kepler 1624 for `log`, Leibniz 1675 for `∫`, Euler 1755 for `∑`/`π`, Wallis 1655 for `∞`, Robertson Smith & Maxwell ~1870 for `∇`, Peano 1889/1897 for `∈`/`∃`/`∪`/`∩`, Gentzen 1935 for `∀`, André Weil 1939 for `∅`, Dirac 1930 for `ℏ`, Iverson 1962 for `⌊x⌋`/`⌈x⌉`, Rudolff 1525 for `√`, plus Semitic/Phoenician lineage across all Greek letters).
  - Added `logarithm` (`log`, `\log`) with formulas and historical origin directly to Run 3 (`102 → 103`).

## v0.28.0 (2026-12-10)
- **Random Formula Preview Module (`LaTeX 符号`)**:
  - Added offline native MathML formula rendering (`src/latex_formulas.js`) with 209 concrete domain equations covering **all 102 LaTeX symbols** (calculus, linear algebra, probability/ML, quantum physics, algorithms, logic, set theory).
  - Rendered `#card-formula-wrap` directly on Stage 1 & Stage 2 of LaTeX cards with a randomized initial equation, `🎲 随机公式` switcher, one-click `📋 复制 TeX`, raw copyable LaTeX code, and a veil-aware functional role caption explaining what the symbol does in context.

## v0.27.10 (2026-12-10)
- **Merged Redundant Capital Greek Cards into Unified Upper/Lowercase Cards (`110 → 102`)**:
  - Removed the 8 duplicate standalone `capital Gamma` .. `capital Omega` cards from `latex_deck` and merged their uppercase mathematical uses (`Γ(n)`, `Δ` Laplacian, `Θ` Big-Theta, `Λ` eigenvalues, `Π` product, `Σ` summation, `Φ` normal CDF, `Ω` sample space / ohms) into the primary dual-case Greek letter cards (`Γ / γ`, `Δ / δ`, etc.).

## v0.27.9 (2026-12-10)
- **Dual-Case Greek Letter Pairing (`Α / α` .. `Ω / ω`) & `xi` Audio Bug Fix**:
  - Updated Greek cards in `LaTeX 符号` to always show **both Uppercase + Lowercase symbols** (e.g., `Ξ / ξ`, `Γ / γ`, `Α / α`) alongside both typing commands (`\Xi / \xi`, `\Gamma / \gamma`, `A / \alpha`) directly on Stage 1.
  - Fixed the `xi` (`/saɪ/`) pronunciation bug where standalone `"xi"` resolved to Roman numeral `"eleven"` or Chinese pinyin in dictionary/OS TTS by aliasing `"xi"` audio synthesis/lookup cleanly to `/saɪ/`.

## v0.27.8 (2026-12-10)
- **Unified LaTeX Symbol Cards + Greek→English Mapping & Audio/Cloze Fixes**:
  - Removed the two-part `∇→\nabla` / `\nabla→∇` direction split so every LaTeX card displays **symbol + `\command` + English word + IPA/audio** directly on Stage 1 (no more `______` cloze blanks or muted audio on LaTeX cards).
  - Added clear Greek-to-Latin/English alphabet mapping badges (`EN: a ↔ alpha`, `EN: b ↔ beta`, `EN: g ↔ gamma`, etc.) on all lowercase and uppercase Greek letter cards.
  - Demoted noisy first-person forum chatter (`Edit:`, `alpha-maleness`, etc.) in cue ranking and fixed the `eta` `cloakRegex` typo.

## v0.27.7 (2026-12-10)
- **Vivid Real-World Scene Cues Across All 62 Countries/Regions & Unicode Tokenizer Fix**:
  - Enriched every entry in `regions_deck` (62/62) with concrete, memorable real-world cultural, gaming (`Kingdom Rush` -> Uruguay), film (`Star Wars` -> Tunisia, `GoldenEye`/`Contact` -> Puerto Rico, `Pirates of the Caribbean` -> Saint Vincent), tech (`.tv` -> Tuvalu, ultrafast lasers -> Lithuania), science (Oklo natural reactor -> Gabon), sports (Monaco/Baku/Bahrain F1), and wildlife hooks prioritized directly at the top of Context Inference.
  - Fixed `renderRubySentenceHtml()` (`src/reading.js`) Unicode tokenization so single-letter words (`a`, `I`) and accented proper nouns (`Río Paraguay`) never drop their leading letter (`is a landlocked...`, `Río Paraguay`).
  - Filtered non-etymology `Geo Atlas` rows out of `#card-etym-wrap` and demoted empty `"The origin of the word ... is uncertain."` boilerplate in cue scoring.

## v0.27.6 (2026-12-10)
- **Clean Word Family (`同根词族`) Without Redundant Translations**:
  - Removed noisy dictionary Chinese translations and `.zh-maskable` veil blocks from Stage 2 `同根词族` (`lex.rel`), rendering deduplicated cognate chips (`word (pos)`) alongside `词形变化`.
  - Localized Stage 2 metadata headers (`Word Forms` / `Word Family` / `Collocations` / `Usage Notes`) and scoped `.zh-maskable` directly to `.etym-text` so the source badge (`wiktionary`) stays clean next to veiled Chinese etymology text.

## v0.27.5 (2026-12-10)
- **Wikipedia Hover Previews, Moegirlpedia 黑幕 Veil, Space Audio Fix & Direct Etymology**:
  - **Wikipedia-Style Hovercards (`shared/artifact-link.js`)**: Removed the `Ctrl` modifier requirement so plain hover (`240ms` dwell, or `0ms` with `Ctrl`) opens the embedded cross-artifact preview card automatically while normal click still opens `_blank`.
  - **Moegirlpedia-Style 黑幕 Veil (`styles.css` + `src/app.js`)**: Changed `veil` mode from washed-out gray translucency to a solid dark ink bar (`#06080c`) hiding Chinese text completely at `100%` veil until hovered or tapped (`.zh-peeked` / `T`).
  - **No Repeat Audio on `Space` Toggle (`src/app.js`)**: Ignored key-repeat (`e.repeat`) on `Space` / study hotkeys and gated Stage 2 auto-example playback via `detailAutoPlayedCardId` so toggling `Space` (`Stage 1 ↔ Stage 2`) never re-pronounces the word or example repeatedly.
  - **Direct Etymology Module (`index.html` + `src/app.js`)**: Promoted `#card-etym-wrap` (`词源 / Etymology`) directly under the phonetic hero so etymology roots appear immediately on Stage 1 (not hidden inside the `Space` hint), removing duplication from `#stage2-meta-wrap`.

## v0.27.4 (2026-12-10)
- **Subtle Cross-Artifact Link Styling & Overall Study UI Polish**:
  - Replaced loud inline amber/purple text colors on `.al-link` with inherited text color + clean 1px dotted/dashed underline (harmonizing cleanly inside `<mark>` target highlights) and shortened the headword pill to `⬡ 3D 分子` / `⬡ 分子占位`.
  - Forwarded active UI language (`&lang=zh|en`) to embedded `molecule-library` hover previews.
  - Polished `.flashcard`, `.stage1-ex-row`, `.example-card`, `rt.vt-rt`, and `.grade-btn` spacing, hover transitions, and `overflow-wrap: anywhere` so long sentences never squeeze the right-hand `🔊` button.

## v0.27.3 (2026-12-10)
- **POC: Global `/artifact` Cross-Artifact Link & Obsidian `Ctrl+Hover` Preview (`shared/artifact-link.js`)**:
  - Added reusable `/artifact/shared/artifact-link.{js,css}` module supporting `_blank` click navigation and Obsidian-style `Ctrl+Hover` floating live iframe previews.
  - Added `?mol=<query>&embed=1&theme=dark` deep-link + dynamic placeholder card rendering to `molecule-library/index.html`.
  - Wired chemical headword pills and safe DOM-TextNode example linkification in `vocab-test` (`Dopamine`, `Serotonin`, `Ethanol`, `Methane`, `Water`, `Hydrogen`, `Oxygen`, etc., plus placeholders for `Acetylcholine`, `Norepinephrine`, `GABA`, `Anorthosite`, `Olivine`, `Basalt`, etc.).

## v0.27.2 (2026-12-10)
- **MaiMemo 3×3 Definition Quick-Settings (`⚙ 释义选项`, matching `popup_advanced_interpretation_setting`)**:
  - Added an inline 3-row quick selector inside Stage 2 `#core-meaning`: **释义描述 (`简 | 适中 | 详`)**, **义项数量 (`少 | 适中 | 多`)**, and **释义语言 (`中文 | 英文 | 中英`)**, live-updating definitions and persisting globally in `localStorage`.

## v0.27.1 (2026-12-10)
- **Restored `Space` & `1/2/3` Direct Interaction + Upgraded MaiMemo Anti-Repeat Fuzzy/Forgot Recall Engine**:
  - **Direct Ergonomics Restored**: `Space` cleanly toggles Stage 1 (`recall`) ↔ Stage 2 (`detail`) without grading; `1` (`Know`), `2` (`Fuzzy`), `3` (`Forgot`) immediately grade and advance in 1 tap (keeping `✓ 熟知 [W]` and Stage 2 `✎ 调整释义`).
  - **MaiMemo-Aligned Intraday Fuzzy/Forgot Engine (`src/srs.js`)**:
    - Differentiated `Fuzzy` (`1×` consolidation pass, `5–8` card jittered gap, auto-graduates after `3` fuzzy touches via `允许模糊完成复习`) vs. `Forgot` (`2×` passes, `3–5` → `7–10` card escalating jittered gaps, widens to `6–9` after `≥3` misses).
    - Added **3-card anti-repeat cooldown (`minAntiRepeatCooldown: 3`)**, **`maxConsecutiveIntraday: 2`** cap so fresh/due cards keep interleaving instead of `A → B → A → B` ping-pong, and **`出词与复习穿插策略`** (`交叉均衡` / `先复习` / `随机`).

## v0.27.0 (2026-12-10)
- **MaiMemo-Aligned 1-2-3 Memory Interaction (`Recall → Verify → Advance`)**:
  - **Two-Step Verify Flow**: Pressing `1` (`Know`), `2` (`Fuzzy`), or `3` (`Forgot`) in Stage 1 expands Stage 2 in-place instead of skipping blind, highlighting the pending selection and advancing on `Space` / `Enter` / pressing the same grade again (or switching grades mid-verify); added Settings toggle **`极速过词` (`fastKnow`)** for 1-tap `1` pass.
  - **`👁 瞄一眼` (`Space`) & `✓ 熟知` (`W` / `4`)**: Non-committal Stage 1 quick-peek bar without grading, one-click `Well-Familiar` mastery graduation with full `← 上一词` undo rollback, toggleable pre-answer **Memory History** pill, and subtle Web Audio `1/2/3/熟知` tactile response chimes.
- **MaiMemo-Style Definition Adjustment (`✎ 调整释义`)**:
  - Added inline sense editor in Stage 2 allowing learners to toggle/adopt official senses (enforcing ≥1 active sense), add/delete custom definitions, restore official defaults, and switch POS labels between `n./v.` and `名/动` (`localStorage`-persisted & JSON-backup compatible).
- **Live Audit Bugfixes**: Fixed `#settings-pop` viewport clipping via dynamic bounded positioning, added sticky-dock scroll clearance, enforced a 9s timeout guard on `⚡ 动态扩充`, preserved expanded overflow cues across re-renders, and enforced single active `<main>` landmark visibility.

## v0.26.0 (2026-12-10)
- **New Domain Vocabulary Book: LaTeX Mathematical & Scientific Symbols (`LaTeX 符号`, 110 cards)**:
  - Curated 110 full-reference LaTeX & mathematical symbols across 3 categories:
    1. **Greek Letters & Special Constants (`希腊字母与常数`, 35)**: lowercase & script variants (`\alpha`–`\omega`, `\varepsilon`, `\vartheta`, `\varphi`), uppercase (`\Gamma`, `\Delta`, `\Theta`, `\Lambda`, `\Pi`, `\Sigma`, `\Phi`, `\Omega`), and `\infty`.
    2. **Operators, Relations, Logic & Sets (`算子、关系、逻辑与集合`, 40)**: big operators (`\sum`, `\prod`, `\int`, `\iint`, `\oint`), vector calculus (`\partial`, `\nabla`), algebra/tensors (`\times`, `\cdot`, `\circ`, `\otimes`, `\oplus`), order/scaling (`\leq`, `\geq`, `\neq`, `\approx`, `\equiv`, `\cong`, `\sim`, `\propto`, `\ll`, `\gg`), logic (`\forall`, `\exists`, `\nexists`, `\neg`, `\land`, `\lor`, `\implies`, `\iff`), and sets (`\in`, `\notin`, `\subset`, `\subseteq`, `\cup`, `\cap`, `\setminus`, `\emptyset`).
    3. **ML Notation, Delimiters & Formatting (`ML记号、定界符与排版`, 35)**: arrows (`\to`, `\mapsto`, `\leftrightarrow`), brackets (`\langle`, `\rangle`, `\lfloor`, `\rfloor`, `\lceil`, `\rceil`, `\lVert`, `\rVert`), geometry/proofs (`\perp`, `\parallel`, `\therefore`, `\because`, `\mid`, `\cdots`, `\vdots`, `\ddots`), blackboard/calligraphic fonts (`\mathbb{R}`, `\mathbb{E}`, `\mathbb{P}`, `\mathcal{O}`, `\mathcal{L}`, `\mathcal{N}`), constants (`\hbar`, `\ell`), and macros/accents (`\frac{a}{b}`, `\sqrt{x}`, `\binom{n}{k}`, `\lim`, `\sup`, `\inf`, `\arg\min`, `\hat{x}`, `\bar{x}`, `\tilde{x}`, `\dot{x}`, `\vec{x}`).
  - **Bidirectional Recall Switcher (`∇ → \nabla` vs `\nabla → ∇`)**: Default front renders large Unicode symbol glyph (anti-spoiler Stage 1 cloaking spoken macro names + muted spoiler audio until `Space`), while toggling `\nabla → ∇` drills LaTeX syntax first.
  - Enforced domain-relative cue budgets (`high` core symbols 4–6 cues, `domain` variants 3 cues), Math SE & OpenAlex Math/CS corpora, Edge Neural audio, and 20 formal math Ruby glosses (614 total cards).

## v0.25.1 (2026-12-09)
- **Domain-Relative Frequency Budgets & Deeper Neuro Corpora**:
  - Enforced the explicit cue budget convention calibrated to each book's domain: **`high` (Domain-Core / High-Freq / General) → `>3` sentences (`4` primary + overflow)**, **`domain` (Specialist / Domain-Niche) → `2–3` sentences (`3` primary)**, **`niche` (Ultra-Niche) → `2` sentences**.
  - Expanded `build_neuro_deck.py` across all 3 categories (`55` domain-core high-freq terms with `5–6` harvested cues; `15` specialist terms with `3` cues) using PubMed (`retmax=6`), OpenAlex (`field.id:28|32|17`, `per-page=8`), Wikipedia section/hub scans, stub filtering (`means "related to..."` stripped), and clean pure-Chinese glosses without English parenthetical leaks.
- **Full Settings EN Localization & Academic Neuro Ruby Glosses**:
  - Added 36 C1–C2 academic & neuro-journal words (`neurotransmitter`, `obliterated`, `lesions`, `forebrain`, `substrates`, `inhibitory`, `excitatory`, `phasic`, etc.) to `src/reading.js`.
  - Translated all remaining Display/Audio checkboxes, voice-source dropdown options, and external-dictionary headings in `#settings-pop` when `UI Language` = `English`.

## v0.25.0 (2026-12-09)
- **New Domain Vocabulary Book: Dreams, Neurobiology, Phenomenology & Systems (`梦境与神经`, 70 cards)**:
  - Curated 70 domain terms spanning 3 categories:
    1. **Neurobiology & Anatomy (`神经解剖与递质`, 24)**: `Neurobiology`, `Dopaminergic`, `Cholinergic`, `Norepinephrine`, `Serotonin`, `Acetylcholine`, `GABAergic`, `Glutamatergic`, `Prefrontal Cortex`, `dlPFC`, `vmPFC`, `Amygdala`, `Hippocampus`, `Thalamus`, `Default Mode Network`, `Anterior Cingulate Cortex`, `Locus Coeruleus`, `Ventral Tegmental Area`, `Suprachiasmatic Nucleus`, `Pons`, `REM Sleep`, `Slow-Wave Sleep`, `PGO Waves`, `Sleep Spindle`.
    2. **Cognition, Psychology & Phenomenology (`认知、心理与现象学`, 24)**: `Phenomenology`, `Cognitive Science`, `Working Memory`, `Episodic Memory`, `Memory Consolidation`, `Sharp-Wave Ripple`, `Metacognition`, `Lucid Dreaming`, `Oneirology`, `Hypnagogic`, `Hypnopompic`, `Sleep Paralysis`, `False Awakening`, `Threat Simulation`, `Activation-Synthesis`, `Memory Replay`, `Predictive Processing`, `Interoception`, `Proprioception`, `Salience Network`, `Affective Salience`, `Confabulation`, `Schema`, `Qualia`.
    3. **Systems Engineering & Computational Neuroscience (`系统工程与计算神经`, 22)**: `Systems Engineering`, `Active Inference`, `Free Energy Principle`, `Bayesian Brain`, `Generative Model`, `Latent Space`, `Attractor Network`, `Feedback Loop`, `Closed-Loop`, `Homeostasis`, `Allostasis`, `State Transition`, `Bifurcation`, `Neuromodulation`, `Synaptic Plasticity`, `Hebbian Learning`, `Neural Oscillation`, `Phase Locking`, `Polysomnography`, `Electroencephalography`, `Signal-to-Noise Ratio`, `Biomarker`.
  - Wired dynamic `neuro` domain routing (`PubMed · OpenAlex Neuro/Psych · CogSci/Biology/Medical SE · Wikipedia`) in `src/corpora.js`, Edge Studio Neural audio (`build_audio.py`), and EN→EN Ruby gloss entries in `src/reading.js` (504 total cards).

## v0.24.1 (2026-12-08)
- **Book Completion Progress Indicator (`#book-select`)**:
  - Updated `#book-select` options to display live `learned/total` progress (e.g. `257/257 ✓`, `80/80 ✓`, `16/62`, `35/35 ✓`) matching the adjacent category selector, making completed vs. in-progress books immediately clear.

## v0.24.0 (2026-12-07)
- **Clean Separation: `Space = Hint Toggle` & `1/2/3 = Dedicated Pass`**:
  - **`Space` (`💡 看提示`)**: Toggles full EN+ZH meaning, `Dim/Veil`-modulated cues, and etymology/word-family panels cleanly (`recall <-> detail`) without ever triggering a grade.
  - **`1 / 2 / 3`**: Always dedicated solely to grading (`Know` / `Fuzzy` / `Forgot`) and passing straight to the next card from either Stage 1 or expanded Stage 2.

## v0.23.0 (2026-12-07)
- **Linear Dim/Veil Controls & No-Space `1→Pass / 2·3→Expand→1·2·3→Pass` Flow**:
  - Replaced the `Space`-reveal barrier with direct 3-key triage on every card: press **`1` (`Know`)** to pass immediately without touching Stage 2; press **`2` (`Fuzzy`)** or **`3` (`Forgot`)** to expand details in-place, then confirm **`1` / `2` / `3`** to grade and advance.
  - Restored & upgraded **`Dim` (`0–100%`)** and **`Veil` (`0–100%`)** to continuously tunable linear sliders alongside 4 quick presets (`纯英 / 淡化 Dim / 遮罩 Veil / 清晰`) and unified `<ruby>` micro-glossing (`Off / EN→EN / ZH`).

## v0.22.0 (2026-12-07)
- **Clean Word-Top Ruby Superscripts Only (`背词轻量微上标`)**:
  - Removed syntactic backbone highlighting/dimming clutter from flashcard cues (`src/reading.js`, `styles.css`, `index.html`, `src/app.js`) so short flashcard sentences stay visually clean while preserving **non-spoiler `<ruby>` superscripts** (`EN→EN` plain-English default, `ZH 微注`, or `Off`).

## v0.21.0 (2026-12-07)
- **Unified Trans & EN→EN Micro-Gloss Redesign**:
  - Redesigned `⚙ 设置 -> 译文与微注音` replacing the redundant 5-level `Clear / Dim / Veil / Fold / EN` slider with 3 sharp states (**`纯英 Hide` / `遮罩 Veil` / `对照 Show`**) unified cleanly with inline `<ruby>` micro-glossing (**`关闭 Off` / `EN→EN` / `ZH 微注`**), 3-pill density (`极简` / `适中` / `密集`), 5 color swatches, and `句子主干高亮` (`Subject + Verb + Obj`).
  - Defaulted inline `<ruby>` to **`EN→EN`** plain-English synonyms (e.g., `colonial -> imperial`, `littoral -> coastal`, `sovereignty -> self-rule`) so learners build pure English comprehension directly inside Stage 1 & Stage 2 without ZH distraction (never spoiling target words).
  - Removed postponed Long-Article Reading Lab & BYOK API configuration (reserved for future Gemini integration).

## v0.20.0 (2026-12-07)
- **Cognitive Long-Text Reading & EN-First Scaffolding Engine (`src/reading.js`)**:
  - Solved *"reading ZH while skipping EN training"* by adapting [`immersive-translate-mod`](file:///F:/antigravity/extensions/immersive-translate-mod)'s dual-track inline scaffolding directly into VocabTest (`v0.20.0`):
    - **Syntactic Backbone Highlighting (`.vt-spine` / `.vt-mod`)**: Surfaces core Subject + Finite Verb + Complement structure inline while softening peripheral modifiers so dense 25–45 word encyclopedic sentences (`Wikipedia` / `NASA` / `OpenAlex` / `PubMed`) parse rapidly.
    - **Precision Word-Top Ruby (`<ruby class="vt-ruby"><rt class="vt-rt">`)**: Attaches 2–4 Chinese char glosses strictly over rare C1/C2/domain terms using tuned zero-stretch CSS (`ruby-align: center`, `text-align-last: center`, `0.62em`, `line-height: 1.98`) and strict target-word anti-spoiler filtering (`excludeWords`) across Stage 1 & Stage 2 (`G` / `📖 精读脚手架`).
    - **Dedicated `精读` (Long Reading Lab) View**: Fetches multi-section Wikipedia articles via `fetchWikiArticle()` (`origin=*`) or accepts pasted long English passages; renders SRS Deck Radar underlines, progressive `IntersectionObserver` + `AbortController` annotation queue, click-to-inspect micro-dictionary + UK speech + 1-click `+ 加入生词本`, plus full `Offline NLP` default and optional `BYOK` (`DeepSeek / Gemini / OpenAI`) in `⚙ 设置`.

## v0.19.0 (2026-12-07)
- **Dynamic Domain-Driven Corpus Routing Engine**:
  - Replaced generic dictionary scraping (`Youdao` anecdotes) in **Countries & Regions (`国家与地区`, 62)** with domain-matched **Wikipedia (`Etymology` / `Geography` / `History` / `Economy`) + Wikivoyage** corpora so geopolitical entries carry authentic origin, border, sovereignty, and regional context.
  - Generalized `src/corpora.js` (`BOOK_TO_DOMAIN` + `DOMAIN_PROFILES` adding `regions`, `history`, `econ`, and per-domain Wikipedia sections & StackExchange/PubMed/PubChem/NASA routing) and added live **`⚡ 动态拉取`** inside Study Stage 2 so any card can dynamically fetch fresh cues from its active domain's authoritative sources in the browser.
  - Upgraded `scoreExampleCue()` from astronomy-only regexes to full domain-aware cue scoring across Geography/History, Astronomy/Lunar, STEM, and Rhetoric.

## v0.18.0 (2026-12-07)
- Added **Countries & Regions (`国家与地区`, 62 canonical geopolitical & geographical cards covering 100% of the 75 unselected `DRAFT_WORD` tokens from the user's MaiMemo cloud notepad)** across 3 balanced categories (`非洲与中东` 23 / `欧亚与拉美` 19 / `加勒比与大洋洲` 20):
  - Enriched 62/62 cards with IPA phonetics (`ukphone`/`usphone`), region & capital subprompts, Wikipedia + Youdao bilingual sentences, and offline Sonia UK / Jenny US Studio Neural MP3 audio (`data/regions_deck.{json,js}`, `data/audio_manifest.js`).
  - Integrated explicit frequency profiling (`High` / `Domain` / `Niche`) and Stage 1/2 `4 / 3 / 2` context cue budgeting across the new 434-card library.

## v0.17.2 (2026-12-05)
- **Stage 1 Context Inference Budget Sync (`4 / 3 / 2`)**: Synced Stage 1 blind-recall cue count directly to the Stage 2 frequency budget (`4` for Core High-Freq, `3` for Domain, `2` for Niche) plus an expandable extra-inference toggle so learners always have sufficient multi-angle context during word guessing.
- Boosted structural selenographic markers (`concentric`, `scarp`, `multiring`) ahead of generic photo captions (`Nearer the horizon...`).

## v0.17.1 (2026-12-05)
- Rebalance Stage 2 frequency cue budgets to **`4 / 3 / 2`** (`★ 核心高频` 4 cues, `◆ 学科常用` 3 cues, `◇ 专业低频` 2 complementary scientific/cultural cues) so specialized low-frequency entries still provide multi-angle context without overflowing.

## v0.17.0 (2026-12-05)
- **Frequency-Tiered Information Budget & High-Signal Corpus Curation**:
  - **Explicit Frequency Hierarchy**: Every word now surfaces a semantic tier badge (`★ 核心高频 · Core Freq` -> **3 cues**, `◆ 学科常用 · Domain` -> **2 cues**, `◇ 专业低频 · Niche` -> **1 primary anchor cue**) across both the Study card hero and Deck Browser so rare specialized names never bloat with walls of repetitive text.
  - **High-Signal Cue Ranker & Collapsible Overflow**: Automatically scores scientific mechanism, geological epoch, cultural/etymological origin, and authoritative sources (`Selenography`, `Apollo`, `IAU`, `Etymology`, `Icarus`) ahead of bland filler, tucking extra sentences inside a 1-line collapsed `展开其余 N 条补充线索` toggle.
  - **Surgical Corpus Cleanup**: Removed 57 corrupted/mistranslated/homograph sentences (`Mare Nectaris` `"TB anomalies/结核病"` & `"蜜月海"`, `Tycho` OCR `"Suin/农历夜晚"`, `regolith` truncated `"Neil A."`, `Peacock`/`Algol`/`Alcor`/`Alphard` non-astro homographs, `Lupus`/`Norma` `"天狼星"` mistranslations, `Gienah` broken fragments).

## v0.16.0 (2026-12-05)
- Ergonomic **Eye-Safe Anti-ZH Overhaul** eliminating multi-line dark-mode `filter: blur()` glare/accommodation strain:
  - **EN-First Meaning Hierarchy**: When anti-dependency mode is enabled (`level > 0`), bilingual senses automatically invert visual priority so sharp English definitions lead on top/left while masked Chinese shifts quietly secondary.
  - **5 Zero-Glare Ergonomic Tiers**: `0 Clear` -> `1 Crisp Dim` (sharp vector font at low contrast) -> `2 Spoiler Veil` (default Anki/Obsidian matte slate block) -> `3 Clean Fold` (Trancy-style EN-only layout + compact `译` / `ZH` reveal pill) -> `4 Strict EN` (hidden until toggled).
  - **Keyboard & Hover Ergonomics**: Added **`T`** hotkey (and inline `👁 译文 T` card toggle) to reveal/hide all Chinese on the current card at once (auto-resets on next card), plus optional desktop **Hover-to-Peek** (`toggle-zh-hover`) alongside tap-to-reveal.

## v0.15.0 (2026-12-05)
- Completely separate **Personal Knowledge Analytics (`统计` tab)** from **Software Self-Audit & Dev Management (`软件审计` / `Dev Audit` tab)**:
  - **`统计` (`#view-stats`)**: Houses all personal learning metrics, category progress bars, retention curve, and **`单词记忆分析与学习建议 [HACK]`** (initial know rate, holds, lapses, study advisory, weak hotspots, and `抽背易错词`).
  - **`软件审计` (`#view-ref`)**: Strictly scoped to product development & software engineering quality — automated 4-point runtime checks + software audit/changelog log + **`Ref` Algorithm & Architecture Reference**.

## v0.14.0 (2026-12-05)
- Normalize study grouping terminology from `"周目"` (`run`) to **`分类` (`Category`)** across book selectors, Deck Browser filters, Stats curve heading, and Reference docs (preserving internal `localStorage` keys for zero data loss).
- Add **UI Language Manager (`src/i18n.js`)** inside `⚙ 设置`: instant live switching between **`简体中文`** (`zh`) and **`English`** (`en`) across navigation tabs, categories, Stage 1/2 grade hints, Deck Browser, Stats, and Analytics/Audit cards.
- Strictly separate the overloaded feedback view (`#view-ref`, now `记忆与审计`) into three unmixed panels:
  1. **`单词记忆分析与学习建议 [HACK]`**: initial recognition %, active holds, lapse totals, auto-computed study prescription (`buildWordAdvisory`), hard-word hotspots & `抽背易错词` drill.
  2. **`软件自审计与工程迭代反馈`**: automated 4-point runtime health audit (`runAppSelfAudit` checking corpus coverage, non-Wiki scientific ratio, bundled audio asset count, and SRS queue consistency) + dedicated software engineering audit log (`state.appAuditNotes`).
  3. **`Ref · 核心算法、快捷键与多源语料参考`**: clean full-width reference guide below.

## v0.13.0 (2026-12-05)
- Add **non-Wikipedia open scientific example sources** (`NASA`, `OpenAlex` journals such as *Science* / *Icarus* / *JGR Planets* / *ApJ* / *MNRAS*, `Astronomy SE`, and `FreeDict`) via `enrich_science_corpora.py`, adding +225 verified scientific sentences across Lunar Topography (`3.99` avg examples/card) and Astronomy decks with cached EN→ZH backfill.
- Add **Extensible STEM Category Auto-Enriching Importer** (`src/corpora.js` + `#view-import`): select any discipline profile (**Lunar Geology, Astronomy, Mathematics, Biology, Medicine, Chemistry, CS/AI, General**) to route live CORS queries across `NASA`, `PubChem`, `NCBI PubMed`, `StackExchange` (`math`/`biology`/`chemistry`/`medicalsciences`/`astronomy`/`stackoverflow`), `OpenAlex`, `FreeDict`, and `Wikipedia`, persisting enriched definitions & examples in `state.customLexicon` with one-click **`立刻背诵本批新词`**.

## v0.12.0 (2026-12-05)
- Add **configurable anti-dependency Chinese blur (`防依赖 · 中文虚化程度`)** inside `⚙ 设置`:
  - 5-tier intensity selector (`0 清晰`, `1 淡化`, `2 轻糊` default, `3 磨砂`, `4 深遮`) driven seamlessly via HTML `data-zh-blur` and CSS `blur()/opacity`, dimming/veiling Chinese definitions, example translations, and bilingual glosses while keeping all English sentences, IPA, and sources sharp.
  - Added optional **click-to-peek (`点击虚化中文可临时看清`)** toggling `.zh-peeked` per individual span so users train English comprehension first without accidental mouseover spoilers.

## v0.11.0 (2026-12-04)
- Add **3rd Vocabulary Book: `月球地形 (80)` (`book: 'lunar'`)**, aligned with Selenography & `selenographic-globe-v3`:
  - **Run 1 (`地形通名与地质`, 26 cards)**: IAU Latin descriptor classes (`selenography`, `mare`, `oceanus`, `lacus`, `palus`, `sinus`, `crater`, `mons`, `vallis`, `rima`, `rupes`, `promontorium`, `dorsum`, `catena`) + lunar geology/observation (`regolith`, `ejecta`, `highlands`, `anorthosite`, `basalt`, `breccia`, `mascon`, `albedo`, `terminator`, `libration`, `selenoid`, `central peak`).
  - **Run 2 (`月海盆地与山脉`, 26 cards)**: 14 maria + `Oceanus Procellarum`, `South Pole–Aitken Basin`, `Apollo Basin`, `Hertzsprung Basin`, `Montes Apenninus/Caucasus/Alpes`, `Vallis Alpes/Schröteri`, `Rupes Recta`, `Rima Hadley`, `Sinus Iridum`, `Sinus Medii`.
  - **Run 3 (`标志环形山`, 28 cards)**: `Tycho`, `Copernicus`, `Kepler`, `Plato`, `Clavius`, `Aristarchus`, `Grimaldi`, `Riccioli`, `Hevelius`, `Galilaei`, `Langrenus`, `Petavius`, `Archimedes`, `Ptolemaeus`, `Aristoteles`, `Eudoxus`, `Posidonius`, `Tsiolkovskiy`, `Von Kármán`, `Eratosthenes`, `Anaxagoras`, `Shackleton`, `Alphonsus`, `Theophilus`, `Gassendi`, `Albategnius`, `Bailly`, `Atlas`.
  - Includes UK/US IPA, phonetic respelling, bilingual ZH-EN meanings, coordinates/diameters, 160 bespoke selenography examples, and bundled Edge neural MP3s (`Sonia` / `Jenny`).

## v0.10.1 (2026-12-04)
- Upgrade previous-word navigation (`返回前一个单词`) without touching the bottom 3-grade action dock (`#stage2-actions`):
  - Replace the single-step `↩` icon in topbar `.canvas-top-right` (`#btn-undo`) with a crisp **`← 上一词`** control backed by a 30-step `actionHistory` snapshot stack (`ArrowLeft` / `Z`).
  - Returning to a previous word lands cleanly on its Stage 2 detail card (preserving `sessionOverrideQueue`, `progress`, `intraday`, and `dailyLogs` rollback) so you can inspect or immediately re-grade.

## v0.10.0 (2026-12-03)
- Redesign **`模糊` (`fuzzy`) and `忘记` (`forgot`) SRS consolidation flow** aligned with **MaiMemo (墨墨背单词)**:
  - Separate **first-encounter long-term scheduling** from **intraday queue repetition**: clicking `模糊`/`忘记` during intraday consolidation only updates intraday card-gap spacing (`passesDone` toward 2 required clean passes; `gap = 1 / 3 / 4 / 6`), never corrupting `reps`, inflating `intervalDays` (`×0.65` instead of erroneous `×1.2`), or double-counting daily word goals.
  - Persist `state.intraday` queue across reloads/run switches in `localStorage`, add immediate-repeat guard (`lastGradedId`), full snapshot `↩ 撤销 (Z)` rollback (`progress + dailyLogs + intraday`), and live UI feedback (`#card-consolidate-pill` + dynamic Stage 2 button sublabels + `固` queue counter).
- Add dedicated **`反馈 · Ref` view module** (`#view-ref`):
  - **Self-Feedback & Diagnostics**: real-time lapse/hard-word hotspots (clickable to inspect or launch one-click **`抽背易错词`** sprint), persistent structured improvement notes (`localStorage` + backup JSON), and one-click Markdown report copy/export.
  - **System Reference (`Ref`)**: concise MaiMemo-aligned intraday/long-term rule table, keyboard shortcut legend, and deck/corpus/TTS specification.

## v0.9.9 (2026-12-03)
- Consolidate font scaling and secondary UI controls inside the **`⚙ 设置`** menu (`#settings-pop`):
  - Add real-time reading font size controls (`#font-size-range` `12px–19px`, `A-`/`A+`/reset) scaling headword, definitions, and bilingual examples live.
  - Move external dictionaries (`词典 ▾`), topbar badge tags (`#card-tags`), example source badges (`toggle-ex-source`), phonetic respell (`toggle-respell`), bottom etymology/inflections (`toggle-stage2-meta`), and example-header autoplay toggle cleanly into `⚙ 设置` for a zero-clutter study workspace.

## v0.9.8 (2026-12-03)
- Add explicit `HACK` badge (`.hack-tag`) next to `VocabTest` in the topbar, document title, and Artifact gallery entry (`VocabTest [HACK]`).

## v0.9.7 (2026-12-03)
- Move automatic Example #1 playback cleanly to Stage 2 reveal (`下一层再读例句`): Stage 1 reads only the headword (`withExample: false`), and confirming to Stage 2 (`Space` / click) automatically plays Example #1 (`playFirstExample()`, or Word + Example #1 if initial load audio awaited first user gesture).

## v0.9.6 (2026-12-03)
- Eliminate remaining speech failures (`发音有bug`) across Chrome/Edge in China and worldwide by bundling 442 studio `Microsoft Sonia` (`en-GB-SoniaNeural`) and `Microsoft Jenny` (`en-US-JennyNeural`) MP3 files (`audio/` + `data/audio_manifest.js`) covering 100% of Youdao-uncovered headwords (`prestidigitate`, `quantumize`, `Alpheratz`, `Camelopardalis`, etc.) and every card's auto-played Example #1.
- Fix `pickFemaleVoice()` voice ranking so local Windows voices (`Microsoft Hazel Desktop` / `Microsoft Zira Desktop`, `localService: true`) always precede remote `Google UK/US English` voices (which stall silently without firing `onstart`/`onerror` behind GFW), and handle `not-allowed` TTS events cleanly via `onBlocked` gesture unlock.

## v0.9.5 (2026-12-03)
- Fix source attribution placement & synthetic labels: remove bogus `"Context"` / `"Astro Ref"` labels cleanly (`""` hidden) and render real dictionary source badges (`Bing`, `Youdao`, `iCIBA`, `Collins`, `Cambridge`, `Dict.cn`, `Wikipedia`) only at the end of English sentences — never after Chinese translations.
- Remove Stage 2 right reference sidebar (`#stage2-ref-col`) so the reading card reclaims **100% full canvas width**; move external dictionaries (`Bing`, `Collins`, `Cambridge`, `Oxford`, `Etymonline`, `iCIBA`, `Youdao`, `Dict.cn`, `Merriam`, `Longman`) into a clean topbar `词典 ▾` popover (`#dict-pop`).
- Fix remaining Chrome/Windows TTS bugs in `src/speech.js`: enforce strict English-only voice selection (never falling back to `zh-CN`/`de-DE` `voices[0]` or re-selecting banned Google remote voices), delay `speechSynthesis.speak()` cleanly (`30ms`) after `cancel()` to prevent Windows Chromium silent utterance drops, cache failed audio URLs to eliminate HTTP 500 latency on neologisms (`prestidigitate`, `quantumize`), and skip pointless MP3 fetches for non-Youdao sentences.

## v0.9.4 (2026-12-03)
- Remove the unrequested 4th `"斩 · 牢记 4"` button and `Key 4` shortcut completely, restoring the clean 3-button grading bar (`认识 1` / `模糊 2` / `不认识 3`).
- Restore single-column (`1fr`) example reading flow across Stage 1 & Stage 2 with comfortable study typography (`14.5px` EN sentences, `13px` ZH translations, `14px` unified definitions), preserving 100% of examples with zero truncation and zero vertical page scrollbar via a Stage 2 left-reading / right-reference split on desktop.
- Replace the separate bare `zh` header box + redundant `词典详释` section with a single unified `双解释义 · Bilingual` (`ZH–EN`) definition block across Collins, EC+WordNet, and enriched Claude/Astronomy bilingual fallbacks.
- Strip all Chinese characters from example source labels (`Bing`, `Youdao`, `iCIBA`, `Collins`, `Cambridge`, `Dict.cn`, `Wikipedia`, `Astro Ref`, `Context`) and remove scraped `http://` spam from `ee` entries.

## v0.9.3 (2026-12-03)
- Fix word pronunciation bug in `src/speech.js` & `src/srs.js`: stop passing broken respell hints (`"HY pur spays"`, `"an DROM ih duh"`) to TTS (`usePhoneticHintSpeech: false`); always pronounce actual English spelling, protect `SpeechSynthesisUtterance` from Chrome GC, add 900ms watchdog against GFW-stalled Google remote TTS, and exclude offline robotic Hazel voices from strict neural checks so Youdao UK studio MP3 runs cleanly when Edge/macOS neural voices aren't loaded.
- Add automatic example sentence playback (`autoPlayExample: true`): advancing to any card automatically speaks the headword and then reads Example #1 after a short natural pause, with subtle `.playing` highlight, inline `自动例句 ✓/✕` + `🔊 读例句 S` controls, and clean `stopAllAudio()` sequence cancellation on rapid card switches.

## v0.9.2 (2026-12-03)
- Remove Stage 1 `换一批` example pagination completely: render all available examples immediately in a full-width 2-column desktop grid.
- Eliminate vertical page scrollbars (`scrollbar-width: none` / compact desktop multi-column layout fitting full cards inside `100vh`): merge 4-char standalone example source lines (`有道双语`, `必应 Bing`, `柯林斯 Collins`) inline onto the translation line, pair dictionary senses and etymology/phrases side-by-side (`stage2-two-col`), and pack external 10-dict links onto one horizontal bar.
- Remove redundant shallow `zh` summary and trivial `card.note` lines when real Youdao `ec` senses exist (`claude-verb` shows authoritative EC senses directly, falling back to clean `zh` only when EC is absent).

## v0.9.1 (2026-12-03)
- Confirm-then-grade order fixed strictly per user spec: Stage 1 shows Word + IPA + untranslated examples + single `确认回忆 · 查看释义 Space` button; Stage 2 reveals Core Meaning + FULL open dictionary info (ALL bilingual examples without 4-item pagination, Collins/WordNet, Etymology/Collocations, External 10-Dict links) + anchored bottom `认识 1` / `模糊 2` / `忘记 3` / `斩 4` buttons with zero empty mid-screen void.
- Clean Claude & core Chinese meanings (`build_claude_deck.py`): replace sloppy joke/meta parentheticals (`（趣味/科幻造词）`, `终端形态`, `（米尔沃基机场...）`) with clean POS + accurate definitions, strip human-name homograph clauses from Youdao EC senses.
- Remove fake dictionary sources (`AI 造词`, `IAU 星座百科`, `拜耳星图`, etc.) and remove the unwanted `星图联动` tab completely; keep real dictionary sources (`Collins`, `Bing`, `Cambridge`, `Youdao`, `iCIBA`, `Dict.cn`, `Wikipedia`) with honest `语境参考`/`天文参考` labels only when real corpora have `<3` hits.
- Change Chinese contrast gloss mark (`.example-zh mark`) from italic/bold back to plain crisp underline only (`font-weight: normal; font-style: normal; text-decoration: underline`).

## v0.9.0 (2026-12-03)
- Abstract top navigation, book/run/Bayer selectors, `⚙` audio settings, daily/memory telemetry, `↩`, and card badges into a single slim `canvas-topbar` integrated at the top layer of `.main-canvas` instead of a width-eating side column.
- Remove fixed container width caps (`max-width: none; width: 100%`) across `.app-shell`, `.main-canvas`, and `.study-stage-wrap` so the card expands across the full viewport width.
- Compact typography (`18–21px` horizontal `.word-hero`, `12.5px` EN examples, `11.5px` ZH translations, `11px` controls) and merge fragmented micro-bars (Word + Respell + Subprompt + IPA on one row, inline source tags, inline `wfs` chips in `#core-meaning`, unified `星图 & 词典` tab).
- Remove redundant EN target `<mark>` boxes in Stage 1/Stage 2 sentences and restyle `.example-zh mark` with subtle italic bold + underline.
- Restore proper two-stage order: Stage 1 displays Word + IPA + unboxed EN examples + `[认识 1 | 模糊/不确定 2 | 忘记/不认识 3]`; Stage 2 reveals Core Meaning + bilingual examples + `[改判忘记 | 斩 · 牢记 4 | 下一个词 Space]`.

## v0.8.0 (2026-12-03)
- Redesign study workspace back into a calm, centered single-column reading flow (`740px` max width) matching real vocabulary apps: Stage 1 (hero + 3 concise untranslated examples) fits comfortably inside a `1280x800` viewport without scrolling; Stage 2 opens core Chinese meaning followed by `双语例句` (default tab), `柯林斯 / 英英`, `词源 / 同根`, `星图联动`, and `十大词典`.
- Eliminate severe lexicon pollution: require exact target-word match inside every example (removing Youdao fuzzy-fallback errors such as `Libra -> Thank you`, `Cassiopeia -> U-turn`, `Coma Berenices -> A dove cooed`, `fiddle-faddle -> salient`), strip HTML `& 1 &` artifacts, filter medical/horoscope/biblical/APU homographs on astronomy entries, remove human-name matches (`Claude`, `Julienne Stroeve`), and backfill bilingual Chinese translations for Wikipedia examples.
- Fix dark-mode `<mark>` styling inside `.example-zh` (`rgba(245, 158, 11, 0.22)` / `#fde68a`) instead of glaring default neon `#ffff00`.
- Fix malignant SRS & UI bugs: rescue stranded `intradayQueue` forgot/fuzzy cards when the main queue hits zero, eliminate `改判忘记` / `Key 4` double-counting and corrupted `dailyLogs`, persist `showIpaFront` and `fastKnow` toggles in `localStorage`, add auto-fallback to Youdao UK female audio when browser lacks native `en-GB` voices, and guard `reset`, JSON import errors, and button `Enter` double-triggers.

## v0.7.0 (2026-12-03)
- Center Stage 1 study card cleanly on desktop and group word + `英/美` IPA + speaker controls together without left-right split void.
- Remove Stage 1 category spoiler (`Claude · Cooking`, `IAU星座`) and display up to 5 untranslated English examples per page (`换一批`) with strict proper-noun/noise filtering (`Julienne Stroeve`, etc.) and curated context backfills.
- Rework Stage 2 desktop layout into a 2-column grid (left: definitions/etymology/star links/10-dict hub; right: bilingual examples) and remove bottom sticky overlap.
- Add Chinese contrast highlighting (`<mark>`) on target Chinese glosses in Stage 2 bilingual example translations.

## v0.6.1 (2026-12-03)
- Collapse top book/cycle/settings UI into a single compact 38px header bar + `⚙` popover.
- Remove inner scrollbars from Stage 1 examples and Stage 2 panels so example sentences display cleanly without cramped scrolling.

## v0.6.0 (2026-12-03)
- Enrich 292 active words with 1,981 multi-source examples from Bing, iCIBA, Collins, Cambridge, Dict.cn, Youdao, and BBC/WSJ/Forbes.
- Render up to 3 untranslated English examples simultaneously on Stage 1 (with `↻` batch rotation and per-sentence UK audio) and full 12-example bilingual list in Stage 2.

## v0.5.0 (2026-12-03)
- Restore authentic Stage 1 untranslated English example recall + intraday re-queueing for Fuzzy/Forgot cards.
- Add SemVer version management (`src/version.js`), UI version badge, and Git release tags.

## v0.4.0 (2026-12-03)
- Switch default pronunciation to British English (`en-GB`) female voices (`Sonia` / `Libby` / `Google UK Female` / `Susan` / `Hazel`) with live voice engine picker.

## v0.3.0 (2026-12-03)
- Compress UI to single-viewport zero-scroll layout, remove personal notes textarea, scope Claude deck to 35 unsupported verbs, and rebrand to `VocabTest Prototype`.

## v0.2.0 (2026-12-03)
- Enrich 444 words with Collins, WordNet/Wiktionary, Etymology, bilingual/authority examples, US/UK IPA, and 10-dictionary hub.

## v0.1.0 (2026-12-03)
- Initial vocabulary prototype with 257 astronomy entries (88 IAU constellations, 90 Bayer/mag stars, 79 celestial objects) and SRS engine.
