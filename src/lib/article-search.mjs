import { parseDocument, DomUtils } from 'htmlparser2';

// The same transformation is used by Astro and the search builder.
// Existing IDs take precedence; authored prose and quotation text are preserved.
export function articleSearch(source, pageId, lang, title) {
  const document = parseDocument(source, {decodeEntities:true});
  const records = [];
  function walk(node, excluded = false) {
    const classes = (node.attribs?.class || '').split(/\s+/);
    excluded ||= ['figure','blockquote','script','style','nav'].includes(node.name) || classes.includes('quote-label');
    if (!excluded && ['p','li'].includes(node.name) && !DomUtils.findAll(n => ['p','li'].includes(n.name), node.children || []).length) {
      const text = DomUtils.textContent(node).replace(/\s+/g, ' ').trim();
      if (text.length >= 25) {
        // Deterministic ID shared with rendered prose. Explicit IDs are recommended for future content.
        let hash = 2166136261;
        for (const char of text) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
        const base = `passage-${(hash >>> 0).toString(36)}`;
        let id = node.attribs.id || base, count = 2;
        while (records.some(r => r.anchor === id)) id = `${base}-${count++}`;
        node.attribs.id = id;
        records.push({id:`guide:${pageId}:${lang}:${id}`, entityId:`guide:${pageId}`, kind:'article', lang,
          title, text, anchor:id, url:`/${lang}/${pageId}/#${id}`, matchSource:'editorial', aliases:[], topicIds:[], rootIds:[], published:true});
      }
    }
    for (const child of node.children || []) walk(child, excluded);
  }
  walk(document);
  return {html:DomUtils.getOuterHTML(document, {encodeEntities:"utf8"}), records};
}
