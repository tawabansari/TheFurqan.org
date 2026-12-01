# Research content foundation (schema version 1)

This is preparation for a later reviewed migration from Forqan.co. Do not import,
normalize, or rewrite its authored material automatically. No new content or
relationships are supplied by this change, and no routes are changed.

## Sources and layers

- Arabic remains exclusively in `src/data/quran-uthmani.txt`, keyed by `chapter:verse`.
- `src/data/research/catalog.json` is the initial registry for translations,
  reflections, works and relationships. It is deliberately empty. It can later be
  generated from individual source files without changing the consumer interface.
- Translations have `id`, `verse`, `language`, `text`, `author`, `source`, `revision`,
  `status` (draft/provisional/reviewed) and `published`. There is only one current
  translation per language and verse. Keep historical revisions outside this
  current registry; do not overwrite approved material without editorial review.
- Reflections have the same editorial metadata, `text`, and `citations` rather
  than a translation's `verse`. Works additionally have `kind`: article,
  principle, book, root or concept. Explanations never become scripture.
- Citations are `{verse:"2:136", form:"full"}` or an explicit `excerpt` form with
  an exact Arabic `excerpt`. Quotations resolve through the canonical verse;
  translations are not copied into works. Existing legacy prose has not yet
  been migrated into this registry.
- Source records are trusted editorial data, not an upload API. Text is plain
  text; future rendering must escape it. Any rich-text import needs independent
  sanitization. Do not inject these fields as HTML.

## Relationships

Edges have `id`, `from`, `to` (verse IDs), `type`, `reason`, `source`, `status`,
`published`, and a `reviewer` when reviewed. Types: shared-root, shared-topic,
context, complementary-evidence. All published edges require review. They remain
explicitly directional even when found from either endpoint. Shared vocabulary
alone is not proof of complementary meaning. No automatic inference is enabled.

## Consumer interface

`research` exported by `src/lib/quran.ts` provides:

- `verse(ref, language)`: canonical Arabic, published translation or null, and
  published reflections in the requested language. No silent language fallback.
- `referencedBy(ref)`: published works/reflections citing the verse.
- `connections(ref)`: reviewed, published incoming and outgoing edges.
- `dependencies(ref)`: dependent IDs including drafts for editorial impact review.
  This is an internal method, not a public endpoint.
- `searchDocuments()`: published records explicitly labeled translation,
  reflection or editorial. Arabic remains in the existing original-text index.

Published research records now feed the generated search corpus. The registry
is empty until migration; test fixtures are never published. On Arabic pages, future quotation
rendering should show original text and separately labeled commentary, without
an Arabic translation beneath the original.

## Migration gate

Review principle-specific translation overrides before selecting a canonical
translation. Preserve provenance and review status. Later, use one versioned
export to supply both sites, regenerate dependent quotations/search/exports, and
flag explanatory prose for human review when the translation changes. Never
rewrite reasoning merely because its cited translation changed. Revision audit
history, cross-site synchronization and review dashboards are future work.

`npm run check:research` validates the real master and registry before development
and production builds. `npm test` checks layer separation, draft exclusion,
references, exact excerpts, translation uniqueness and relationship review.


## Research search

The browser searches generated local corpora (Arabic verses and published
editorial/research records), avoiding language-locking in a single Pagefind
instance. Existing Pagefind output remains generated for compatibility and
validation. Matching uses normalized whole words, or an exact normalized phrase;
typo suggestions require an explicit reader selection. Original display text is
never normalized. Larger future corpora should be sharded/lazily indexed while
preserving the same ranking contract.

Content language is independent of interface language; original Arabic remains
available in every language view. Separate layer filtering can restrict results
to Arabic, translation, reflection or editorial writing. Reference navigation
intentionally bypasses filters. Search settings survive copied URLs and interface
language changes. Exact titles precede phrase/word matches; language preference
breaks ties. Explore connections opts into reviewed aliases and published,
reviewed, directional verse edges. Exact-phrase mode does not expand connections.

All required corpus downloads must succeed before results are shown. Failures
have an explicit retry path; rejected caches are cleared. No AI requests or
external search services are used. Published non-translation research must
provide a local `url`; translations default to the corresponding verse anchor.
