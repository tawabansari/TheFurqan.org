# TheFurqan.org

A multilingual Qur’an learning platform with concise reflections, interactive Arabic words, and root studies. Independent and noncommercial, promoting thoughtful understanding, peace, and interfaith coexistence. Built with Astro.

## Development

Static Astro site with shared English, Persian, and Arabic layouts. Content is in development.

Use Node.js 24.19.0 (also specified in `.node-version`).

```sh
npm ci
npm run dev
```

`npm run build` generates `dist/`. `npm run preview` previews that build.

## Cloudflare Pages

- Production branch: `main`
- Framework: Astro
- Build command: `npm run build`
- Output directory: `dist`
- Root directory: repository root
- Environment variables: none required

The initial page requests no search indexing. This is not access protection.
Licensing for original content and source code is pending; third-party dependencies retain their own licences.

## Homepage foundation

- `/en/`, `/fa/`, `/ar/`: shared homepage with localized draft copy.
- `src/data/locales.ts`: language names and UI/content strings.
- `src/styles/global.css`: shared semantic theme colors, typography and responsive layout.
- `src/components/Quotation.astro`: separate Qur’an, hadith and other quotation treatments, with mandatory labels and references.
- Theme and six text sizes (80–130%) persist locally in the browser; no account required.
- Search indexes the supplied Arabic Qur’an and published introduction/methodology prose. All 114 chapters display the master text; translations, verse commentary, root/topic studies, bookmarks and reading history remain in development.
- Homepage copy is a design draft and needs editorial review in each language.
- Fonts are self-hosted; their individual OFL notices are in `public/fonts/`.

Change shared theme variables rather than adding page-specific light/dark overrides. Keep quotation labels visible: color alone must never identify scripture.

## Search roadmap and editorial conventions

Search runs in the browser with locally hosted Pagefind indexes. The Arabic corpus is available from every interface; editorial prose is searched in the current page language. English and Persian editorial matches precede Arabic corpus matches in All; the Arabic interface starts with the Qur’an. Cross-language concept matching and parallel translated results require reviewed aliases and corresponding content. No automatic translation or semantic inference is claimed. Search aliases are discovery aids, not assertions of correct translations.

In English, the definite article is part of divine names: write **The God** and **The One God** with capitalized **The**.

The search panel presents chapter/verse navigation, filters (All initially selected), the query, then results. Filter hints change without clearing the query. Verse numbers are corrected to the chapter range on blur or submission, with a localized explanation.

## Introduction, methodology and verse references

The English and Farsi introduction and methodology were adapted from the original Forqan source files. Their prose is in `src/content/`; legacy styles and scripts were not imported. Arabic editions are adapted from the Farsi prose. In Arabic, Quran quotations use the master text directly without a translation beneath; commentary remains separate.

Keep the introduction address `/[lang]/introduction/`, with the descriptive heading “About The Furqan.” The methodology lives at `/[lang]/methodology/`; both lead to `/[lang]/chapters/`.

All 114 chapters display the supplied Arabic master, with every verse at `/[lang]/[chapter]/#verse-[verse]`. Search and the chapter/verse picker use these existing chapter anchors. The 11 cited standalone verse routes `/[lang]/[chapter]/[verse]/` remain compatible and now display the master text. Their list is `src/data/references.json`. Reference links are ordinary anchors enhanced with a preview dialog; modified clicks remain normal browser navigation. This change does not migrate URL formats. Translation/commentary notices describe content still to be added.

Invocation rule: English **By name of The God, The Merciful, The Compassionate**; Farsi **به نام آن معبود یگانه فرابخشاینده فرامهربان**.

Development `noindex` remains enabled. Review it before public launch; a page title alone does not make content indexable.

## Quran text source

All Arabic Quran quotations must come from `src/data/quran-uthmani.txt`, the user-supplied Tanzil Uthmani 1.1 master. Preserve spelling, marks, and its copyright block exactly. Use `quranText("3:7")` in Astro or `{{quran:3:7}}` in imported article HTML, rendered through `renderQuran`. Excerpts must be exact substrings of the master and labeled as excerpts. Never paste alternate Quran text into content or use quotation slots for Quran text. Some chapter-opening records include the basmala; do not silently remove it.

Source: [Tanzil Project](https://tanzil.net), Copyright 2007–2026, Creative Commons Attribution 3.0 with the supplied verbatim-use notice. Article translations are separate editorial content.

## Local search development

`npm run dev` and `npm run build` generate `public/_search/` before Astro starts. Generated search files are ignored by Git and deployed as static assets. No external search service, account, database, API key, or environment variable is needed. Query data stays in this site’s URLs/browser; the application sends no searches to a third-party search API.

- `scripts/search-records.mjs`: published-record adapters for the master text and the six existing guide pages.
- `src/lib/article-search.mjs`: derives passage IDs identically for rendered HTML and search. Explicit paragraph IDs are preferred for stable long-term links; generated IDs change when text changes. Qur’an quotations and their translations are excluded from editorial records.
- `src/lib/search-core.mjs`: normalization, references, excerpt selection, typo suggestions, exact phrases, and reviewed alias lookup. Normalization affects matching only, never the displayed master.
- `src/data/search-catalog.json`: empty versioned registry for future root/term/topic IDs, labels and multilingual aliases. An entity with no published target produces no result. Cross-language aliases currently resolve to an existing target in the interface language; parallel-language ranking remains future work.
- `src/scripts/search.js`: lazy index loading, filters and hints, explicit spelling suggestions, verse previews, pagination, shareable queries, loading/empty/error states, and retry. Exact phrases use a separately loaded corpus and ignore vowel marks/diacritics while preserving word order and complete words. The full corpus is not loaded for ordinary searches.
- `src/pages/data/quran/[chapter].json.ts`: small per-chapter preview files, with text taken directly from the master.

Future concept shape (example only; do not publish unreviewed translations):

```json
{
  "id": "topic:stable-id",
  "kind": "topic",
  "labels": {"en": "Reviewed title"},
  "aliases": {"en": ["Reviewed alternate wording"]},
  "recordIds": []
}
```

When adding a new content type, extend the published-record adapter with its real page URL, stable record ID, shared `entityId`, language, kind, text, and reviewed root/topic IDs. Add those real record IDs to the catalog only after the pages exist. Update category availability from published records and extend destination checks. Tags cannot supply missing content or establish root associations by themselves.

Validation:

```sh
npm test
npm run build
npm run check:search
```

The checks cover Unicode/numeral equivalence, invalid references, verse ranges, explicit typo suggestions, unpublished alias targets, quotation/editorial separation, real generated indexes in all three interfaces, exact master text, and every verse/passage destination. The site’s development `noindex` policy remains unchanged.

## Reader preview (November 2026)

Chapter and standalone verse pages share `Reader.astro`. All 6,236 verses have standalone routes in each interface language. The original Tanzil file is unchanged; `splitOpening` separates the opening into an unnumbered presentation element in chapters other than 1 and 9, preserving source spelling variants. Chapter 1 keeps the basmala as verse 1; chapter 9 has no opening. Chapter JSON contains verse-only display text for previews and print.

Reader preferences use eleven integer steps (-5 through +5), browser-local bookmarks and reading position. Reflection remains a clearly labelled placeholder. Translation/transliteration layers and their size controls are unavailable until reviewed source data is connected; no synthetic content is inserted. Print/PDF uses the browser print dialog for a selected range. Audio remains a planned later feature: attach recordings and timings to stable chapter:verse identifiers, with separate opening-basmala handling. No audio controls or remote audio requests are installed.

Reader refinements: Persian modes are «رو خوانی» and «مطالعه و تاویل». Chapter and verse selectors share one form; previous/next verse and return controls are removed. Bookmarks remain in the main menu and per-verse icon. Display settings are nonmodal, reserving a desktop side column or using a mobile bottom panel; unavailable size controls are hidden until content exists. Shared control help supports pointer hover and keyboard focus across the site. Chapter search reuses central normalization, exact-phrase and spelling-suggestion helpers; matching, references and vocabulary are strictly chapter-scoped.

Latest reader review: one desktop toolbar row; chapter title remains accessible to screen readers without a repeated visible heading. Verse tools stay physically right and verse references left in every interface language. One copy dialog offers link, Arabic, Arabic+translation, and Arabic+translation+interpretation; unavailable content combinations remain disabled. Chapter input accepts Persian, Arabic and Western numerals. Printing and direct PDF downloads are separate. PDF rendering is browser-local and lazy-loaded: high-resolution Arabic page images preserve shaping and Quranic marks, with source text supplied via PDF ActualText. It is not a vector-font PDF; extraction support depends on the PDF reader. No audio implementation has been added.

Reader vowel colors use `public/fonts/FurqanQuran.woff2`, a renamed presentation derivative of Amiri Quran under the bundled `Amiri-OFL.txt`. Rebuild with `python scripts/build-reader-font.py` (fonttools + brotli). Original glyph outlines, metrics, shaping, and Quran text are retained; only vowel/shadda/sukun glyphs receive a COLR palette. Print/PDF use the original monochrome font. CSS palette interpolation is progressive enhancement; older browsers may switch mark colors instantly while other theme colors fade.

Cloudflare Pages deployment: the live search uses the compact JSON corpora in `public/_search`, not Pagefind fragments. `search:index` clears its generated output before rebuilding, and `npm run build` runs `check:deployment` afterward to enforce the 20,000-file deployment limit. All localized standalone verse URLs remain static.
