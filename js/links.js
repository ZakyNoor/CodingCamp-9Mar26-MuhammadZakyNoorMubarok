/**
 * Pure QuickLinks logic module — no DOM dependencies.
 * Exported as an ES module for testability.
 *
 * Usage:
 *   import { createQuickLinks } from './links.js';
 *   const links = createQuickLinks({ load: loadFromStorage, save: saveToStorage });
 */

'use strict';

/**
 * Factory that creates a QuickLinks instance with injected storage.
 *
 * @param {{ load: (key: string, def: any) => any, save: (key: string, val: any) => void }} storageImpl
 * @returns {{ load, addLink, editLink, deleteLink, getLinks }}
 */
export function createQuickLinks(storageImpl) {
  const STORAGE_KEY = 'quick_links';
  const URL_PATTERN = /^https?:\/\//;
  let _links = [];

  /**
   * Reads quick_links from storage and initialises the in-memory array.
   * Requirements: 4.1, 6.1
   */
  function load() {
    const raw = storageImpl.load(STORAGE_KEY, []);
    _links = Array.isArray(raw)
      ? raw.map(function (l) {
          return {
            id: (l && typeof l.id === 'string' && l.id) ? l.id : crypto.randomUUID(),
            label: (l && typeof l.label === 'string') ? l.label : '',
            url: (l && typeof l.url === 'string') ? l.url : ''
          };
        })
      : [];
  }

  /**
   * Validates label and url, returning an error result if invalid.
   * @param {string} label
   * @param {string} url
   * @returns {{ ok: false, error: string } | null} null means valid
   */
  function _validate(label, url) {
    const trimmedLabel = (typeof label === 'string') ? label.trim() : '';
    const trimmedUrl = (typeof url === 'string') ? url.trim() : '';

    if (!trimmedLabel) return { ok: false, error: 'empty_label' };
    if (!trimmedUrl) return { ok: false, error: 'empty_url' };
    if (!URL_PATTERN.test(trimmedUrl)) return { ok: false, error: 'invalid_url' };
    return null;
  }

  /**
   * Adds a new link.
   * Rejects empty label → { ok: false, error: 'empty_label' }
   * Rejects empty URL → { ok: false, error: 'empty_url' }
   * Rejects URL not matching ^https?:// → { ok: false, error: 'invalid_url' }
   * Otherwise appends, persists, and returns { ok: true }.
   * Requirements: 4.2, 4.3, 4.4
   *
   * @param {string} label
   * @param {string} url
   * @returns {{ ok: boolean, error?: string }}
   */
  function addLink(label, url) {
    const err = _validate(label, url);
    if (err) return err;

    const link = {
      id: crypto.randomUUID(),
      label: label.trim(),
      url: url.trim()
    };
    _links.push(link);
    storageImpl.save(STORAGE_KEY, _links);
    return { ok: true };
  }

  /**
   * Edits an existing link's label and URL.
   * Same validation as addLink.
   * Requirements: 4.6, 4.7
   *
   * @param {string} id
   * @param {string} label
   * @param {string} url
   * @returns {{ ok: boolean, error?: string }}
   */
  function editLink(id, label, url) {
    const err = _validate(label, url);
    if (err) return err;

    const link = _links.find(function (l) { return l.id === id; });
    if (!link) return { ok: false, error: 'not_found' };

    link.label = label.trim();
    link.url = url.trim();
    storageImpl.save(STORAGE_KEY, _links);
    return { ok: true };
  }

  /**
   * Removes the link with the given id from the list and persists.
   * Requirements: 4.8
   *
   * @param {string} id
   */
  function deleteLink(id) {
    _links = _links.filter(function (l) { return l.id !== id; });
    storageImpl.save(STORAGE_KEY, _links);
  }

  /**
   * Returns a shallow copy of the current links array (for testability).
   * @returns {Array<{id: string, label: string, url: string}>}
   */
  function getLinks() {
    return _links.slice();
  }

  return { load, addLink, editLink, deleteLink, getLinks };
}
