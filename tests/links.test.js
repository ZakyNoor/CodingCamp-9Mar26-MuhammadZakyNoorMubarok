import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { createQuickLinks } from '../js/links.js';

/* ----------------------------------------------------------
   Test helpers
   ---------------------------------------------------------- */

function makeStorage(initial = {}) {
  const store = Object.assign({}, initial);
  return {
    load(key, defaultValue) {
      if (!(key in store)) return defaultValue;
      try {
        return JSON.parse(JSON.stringify(store[key]));
      } catch (_e) {
        return defaultValue;
      }
    },
    save(key, value) {
      store[key] = JSON.parse(JSON.stringify(value));
    },
    getRaw(key) {
      return store[key];
    }
  };
}

/** Arbitrary for a single valid link object */
const linkArb = fc.record({
  id: fc.uuid(),
  label: fc.string({ minLength: 1, maxLength: 50 })
    .map(s => s.trim())
    .filter(s => s.length > 0),
  url: fc.oneof(fc.constant('http://'), fc.constant('https://'))
    .chain(prefix =>
      fc.string({ minLength: 1, maxLength: 30 })
        .filter(s => s.trim().length > 0)
        .map(s => prefix + s)
    )
});

/** Arbitrary for an array of links with unique ids */
const uniqueLinkArrayArb = fc.array(linkArb, { minLength: 0, maxLength: 20 })
  .map(links => {
    const seenIds = new Set();
    return links.filter(l => {
      if (seenIds.has(l.id)) return false;
      seenIds.add(l.id);
      return true;
    });
  });

/** Arbitrary for a valid URL (starts with http:// or https://) */
const validUrlArb = fc.oneof(fc.constant('http://'), fc.constant('https://'))
  .chain(prefix =>
    fc.string({ minLength: 1, maxLength: 30 })
      .filter(s => s.trim().length > 0)
      .map(s => prefix + s)
  );

/** Arbitrary for a valid non-empty label */
const validLabelArb = fc.string({ minLength: 1, maxLength: 50 })
  .map(s => s.trim())
  .filter(s => s.length > 0);

/* ----------------------------------------------------------
   Unit tests — edge cases
   ---------------------------------------------------------- */
describe('QuickLinks — unit tests (edge cases)', () => {
  let storage, links;

  beforeEach(() => {
    storage = makeStorage();
    links = createQuickLinks(storage);
    links.load();
  });

  it('rejects empty label', () => {
    const result = links.addLink('', 'https://example.com');
    expect(result).toEqual({ ok: false, error: 'empty_label' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects whitespace-only label', () => {
    const result = links.addLink('   ', 'https://example.com');
    expect(result).toEqual({ ok: false, error: 'empty_label' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects empty URL', () => {
    const result = links.addLink('GitHub', '');
    expect(result).toEqual({ ok: false, error: 'empty_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects whitespace-only URL', () => {
    const result = links.addLink('GitHub', '   ');
    expect(result).toEqual({ ok: false, error: 'empty_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects URL without scheme', () => {
    const result = links.addLink('GitHub', 'github.com');
    expect(result).toEqual({ ok: false, error: 'invalid_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects URL with ftp:// scheme', () => {
    const result = links.addLink('FTP', 'ftp://example.com');
    expect(result).toEqual({ ok: false, error: 'invalid_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects uppercase HTTP:// (case-sensitive validation)', () => {
    const result = links.addLink('GitHub', 'HTTP://github.com');
    expect(result).toEqual({ ok: false, error: 'invalid_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('rejects uppercase HTTPS://', () => {
    const result = links.addLink('GitHub', 'HTTPS://github.com');
    expect(result).toEqual({ ok: false, error: 'invalid_url' });
    expect(links.getLinks()).toHaveLength(0);
  });

  it('accepts http:// URL', () => {
    const result = links.addLink('Example', 'http://example.com');
    expect(result).toEqual({ ok: true });
    expect(links.getLinks()).toHaveLength(1);
  });

  it('accepts https:// URL', () => {
    const result = links.addLink('GitHub', 'https://github.com');
    expect(result).toEqual({ ok: true });
    expect(links.getLinks()).toHaveLength(1);
    expect(links.getLinks()[0].label).toBe('GitHub');
    expect(links.getLinks()[0].url).toBe('https://github.com');
  });

  it('trims whitespace from label and url', () => {
    links.addLink('  GitHub  ', '  https://github.com  ');
    expect(links.getLinks()[0].label).toBe('GitHub');
    expect(links.getLinks()[0].url).toBe('https://github.com');
  });
});

/* ----------------------------------------------------------
   Property 15: Quick links storage round-trip
   Validates: Requirements 4.1, 6.1
   ---------------------------------------------------------- */
describe('Property 15: Quick links storage round-trip', () => {
  it('persisting then reloading produces the same links', () => {
    // Feature: browser-startpage, Property 15: Quick links storage round-trip
    fc.assert(
      fc.property(uniqueLinkArrayArb, (linkList) => {
        const storage = makeStorage({ quick_links: linkList });
        const links = createQuickLinks(storage);
        links.load();

        const loaded = links.getLinks();
        expect(loaded).toHaveLength(linkList.length);
        linkList.forEach((original, i) => {
          expect(loaded[i].id).toBe(original.id);
          expect(loaded[i].label).toBe(original.label);
          expect(loaded[i].url).toBe(original.url);
        });
      }),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 16: Adding a valid link grows the list
   Validates: Requirements 4.2
   ---------------------------------------------------------- */
describe('Property 16: Adding a valid link grows the list', () => {
  it('list length increases by 1 and link appears in storage', () => {
    // Feature: browser-startpage, Property 16: Adding a valid link grows the list
    fc.assert(
      fc.property(
        uniqueLinkArrayArb,
        validLabelArb,
        validUrlArb,
        (existingLinks, newLabel, newUrl) => {
          const storage = makeStorage({ quick_links: existingLinks });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          const result = links.addLink(newLabel, newUrl);
          expect(result.ok).toBe(true);
          expect(links.getLinks()).toHaveLength(before + 1);

          const stored = storage.getRaw('quick_links');
          expect(stored.some(l => l.label === newLabel.trim() && l.url === newUrl.trim())).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 17: Invalid link submissions are rejected
   Validates: Requirements 4.3, 4.4
   ---------------------------------------------------------- */
describe('Property 17: Invalid link submissions are rejected', () => {
  it('empty label is rejected and list unchanged', () => {
    // Feature: browser-startpage, Property 17: Invalid link submissions are rejected (empty label)
    fc.assert(
      fc.property(
        uniqueLinkArrayArb,
        fc.constant(''),
        validUrlArb,
        (existingLinks, emptyLabel, url) => {
          const storage = makeStorage({ quick_links: existingLinks });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          const result = links.addLink(emptyLabel, url);
          expect(result.ok).toBe(false);
          expect(result.error).toBe('empty_label');
          expect(links.getLinks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('empty URL is rejected and list unchanged', () => {
    // Feature: browser-startpage, Property 17: Invalid link submissions are rejected (empty URL)
    fc.assert(
      fc.property(
        uniqueLinkArrayArb,
        validLabelArb,
        fc.constant(''),
        (existingLinks, label, emptyUrl) => {
          const storage = makeStorage({ quick_links: existingLinks });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          const result = links.addLink(label, emptyUrl);
          expect(result.ok).toBe(false);
          expect(result.error).toBe('empty_url');
          expect(links.getLinks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('URL without http(s) prefix is rejected and list unchanged', () => {
    // Feature: browser-startpage, Property 17: Invalid link submissions are rejected (bad URL)
    fc.assert(
      fc.property(
        uniqueLinkArrayArb,
        validLabelArb,
        // Generate URLs that do NOT start with http:// or https://
        fc.string({ minLength: 1, maxLength: 40 })
          .filter(s => s.trim().length > 0 && !/^https?:\/\//.test(s.trim())),
        (existingLinks, label, badUrl) => {
          const storage = makeStorage({ quick_links: existingLinks });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          const result = links.addLink(label, badUrl);
          expect(result.ok).toBe(false);
          expect(result.error).toBe('invalid_url');
          expect(links.getLinks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('uppercase HTTP:// is rejected', () => {
    // Feature: browser-startpage, Property 17: Invalid link submissions are rejected (uppercase HTTP)
    fc.assert(
      fc.property(
        uniqueLinkArrayArb,
        validLabelArb,
        fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length > 0),
        (existingLinks, label, suffix) => {
          const storage = makeStorage({ quick_links: existingLinks });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          const result = links.addLink(label, 'HTTP://' + suffix);
          expect(result.ok).toBe(false);
          expect(result.error).toBe('invalid_url');
          expect(links.getLinks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 18: Editing a link updates fields in storage
   Validates: Requirements 4.7
   ---------------------------------------------------------- */
describe('Property 18: Editing a link updates fields in storage', () => {
  it('valid edit updates label and url in memory and storage', () => {
    // Feature: browser-startpage, Property 18: Editing a link updates fields in storage
    fc.assert(
      fc.property(
        linkArb,
        validLabelArb,
        validUrlArb,
        (link, newLabel, newUrl) => {
          const storage = makeStorage({ quick_links: [link] });
          const links = createQuickLinks(storage);
          links.load();

          const result = links.editLink(link.id, newLabel, newUrl);
          expect(result.ok).toBe(true);

          // In-memory update
          expect(links.getLinks()[0].label).toBe(newLabel.trim());
          expect(links.getLinks()[0].url).toBe(newUrl.trim());

          // Storage update
          const stored = storage.getRaw('quick_links');
          expect(stored[0].label).toBe(newLabel.trim());
          expect(stored[0].url).toBe(newUrl.trim());
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 19: Deleting a link removes it from list and storage
   Validates: Requirements 4.8
   ---------------------------------------------------------- */
describe('Property 19: Deleting a link removes it from list and storage', () => {
  it('list length decreases by 1 and id absent from storage', () => {
    // Feature: browser-startpage, Property 19: Deleting a link removes it from list and storage
    fc.assert(
      fc.property(
        fc.array(linkArb, { minLength: 1, maxLength: 20 }).map(linkList => {
          const seenIds = new Set();
          return linkList.filter(l => {
            if (seenIds.has(l.id)) return false;
            seenIds.add(l.id);
            return true;
          });
        }),
        fc.integer({ min: 0, max: 19 }),
        (linkList, idx) => {
          if (linkList.length === 0) return;
          const target = linkList[idx % linkList.length];

          const storage = makeStorage({ quick_links: linkList });
          const links = createQuickLinks(storage);
          links.load();

          const before = links.getLinks().length;
          links.deleteLink(target.id);

          expect(links.getLinks()).toHaveLength(before - 1);
          expect(links.getLinks().find(l => l.id === target.id)).toBeUndefined();

          const stored = storage.getRaw('quick_links');
          expect(stored.find(l => l.id === target.id)).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });
});
