/** Research foundation. Scripture stays in the existing master; no copied Arabic. */
export function createResearch(catalog, verses) {
  catalog = structuredClone(catalog);
  verses = new Map(verses);
  const fail = message => { throw new Error(`Research catalog: ${message}`); };
  const required = (value, label) => {
    if (typeof value !== 'string' || !value.trim()) fail(`${label} is required`);
  };
  const reference = ref => { if (!verses.has(ref)) fail(`unknown verse ${ref}`); };
  if (catalog.schemaVersion !== 1) fail('unsupported schema version');
  for (const key of ['translations', 'reflections', 'works', 'relationships']) {
    if (!Array.isArray(catalog[key])) fail(`${key} must be an array`);
  }
  const records = new Map();
  for (const group of ['translations', 'reflections', 'works']) {
    for (const record of catalog[group]) {
      required(record.id, 'id');
      if (records.has(record.id) || verses.has(record.id)) fail(`duplicate/reserved id ${record.id}`);
      required(record.language, 'language');
      try { new Intl.Locale(record.language); } catch { fail(`invalid language ${record.language}`); }
      required(record.author, 'author');
      required(record.source, 'source provenance');
      required(record.revision, 'revision');
      if (!['draft', 'provisional', 'reviewed'].includes(record.status)) fail(`invalid status ${record.id}`);
      if (typeof record.published !== 'boolean') fail(`published flag required for ${record.id}`);
      if (record.published && record.status === 'draft') fail(`draft cannot be published: ${record.id}`);
      if (group === 'translations') {
        reference(record.verse);
        required(record.text, 'translation text');
      } else {
        required(record.text, 'editorial text');
        if (!Array.isArray(record.citations)) fail(`citations required for ${record.id}`);
        for (const citation of record.citations) {
          reference(citation.verse);
          if (!['full', 'excerpt'].includes(citation.form)) fail('citation form must be full or excerpt');
          if (citation.form === 'excerpt') {
            required(citation.excerpt, 'excerpt');
            if (!verses.get(citation.verse).includes(citation.excerpt)) fail('excerpt differs from Arabic master');
          } else if (citation.excerpt !== undefined) fail('full citation cannot contain an excerpt');
        }
        if (group === 'works' && !['article', 'principle', 'book', 'root', 'concept'].includes(record.kind)) fail('invalid work kind');
      }
      records.set(record.id, record);
    }
  }
  const canonical = new Map();
  for (const record of catalog.translations) {
    const key = `${record.language}:${record.verse}`;
    if (canonical.has(key)) fail(`multiple current translations for ${key}`);
    canonical.set(key, record);
  }
  const relationIds = new Set();
  for (const edge of catalog.relationships) {
    required(edge.id, 'relationship id');
    if (relationIds.has(edge.id)) fail(`duplicate relationship ${edge.id}`);
    relationIds.add(edge.id);
    reference(edge.from); reference(edge.to);
    if (edge.from === edge.to) fail('self relationship');
    if (!['shared-root', 'shared-topic', 'context', 'complementary-evidence'].includes(edge.type)) fail('invalid relationship type');
    required(edge.reason, 'relationship reason');
    required(edge.source, 'relationship provenance');
    if (!['draft', 'reviewed'].includes(edge.status)) fail('invalid relationship status');
    if (typeof edge.published !== 'boolean') fail('relationship published flag required');
    if (edge.published && edge.status !== 'reviewed') fail('unreviewed relationship cannot be published');
    if (edge.status === 'reviewed') required(edge.reviewer, 'relationship reviewer');
  }
  // Consumers cannot mutate the validated catalog through returned references.
  const copy = value => value === undefined ? undefined : structuredClone(value);
  return {
    verse(ref, language) {
      reference(ref);
      const translation = canonical.get(`${language}:${ref}`);
      return { id: ref, arabic: verses.get(ref), translation: translation?.published ? copy(translation) : null,
        reflections: copy(catalog.reflections.filter(r => r.published && r.language === language && r.citations.some(c => c.verse === ref))) };
    },
    referencedBy(ref) {
      reference(ref);
      return copy([...catalog.works, ...catalog.reflections].filter(r => r.published && r.citations.some(c => c.verse === ref)));
    },
    connections(ref) {
      reference(ref);
      // Preserve edge direction: incoming connections are not claims of equivalence.
      return copy(catalog.relationships.filter(e => e.published && (e.from === ref || e.to === ref)));
    },
    dependencies(ref) {
      reference(ref);
      // Includes drafts for editorial impact review, not public search.
      return [...catalog.works, ...catalog.reflections].filter(r => r.citations.some(c => c.verse === ref)).map(r => r.id);
    },
    searchDocuments() {
      return copy([
        ...catalog.translations.map(r => ({...r, layer: 'translation', verseIds: [r.verse]})),
        ...catalog.reflections.map(r => ({...r, layer: 'reflection', verseIds: r.citations.map(c => c.verse)})),
        ...catalog.works.map(r => ({...r, layer: 'editorial', verseIds: r.citations.map(c => c.verse)}))
      ].filter(r => r.published));
    }
  };
}
