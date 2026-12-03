# Changelog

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
