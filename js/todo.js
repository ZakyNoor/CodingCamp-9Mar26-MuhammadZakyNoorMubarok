/**
 * Pure TodoList logic module — no DOM dependencies.
 * Exported as an ES module for testability.
 *
 * Usage:
 *   import { createTodoList } from './todo.js';
 *   const todo = createTodoList({ load: loadFromStorage, save: saveToStorage });
 */

'use strict';

/**
 * Factory that creates a TodoList instance with injected storage.
 *
 * @param {{ load: (key: string, def: any) => any, save: (key: string, val: any) => void }} storageImpl
 * @returns {{ load, addTask, editTask, toggleTask, deleteTask, getTasks }}
 */
export function createTodoList(storageImpl) {
  const STORAGE_KEY = 'todo_tasks';
  let _tasks = [];

  /**
   * Reads todo_tasks from storage and initialises the in-memory array.
   * Tasks already have ids; tasks without ids get a new UUID v4.
   * Requirements: 3.1, 6.1
   */
  function load() {
    const raw = storageImpl.load(STORAGE_KEY, []);
    _tasks = Array.isArray(raw)
      ? raw.map(function (t) {
          return {
            id: (t && typeof t.id === 'string' && t.id) ? t.id : crypto.randomUUID(),
            label: (t && typeof t.label === 'string') ? t.label : '',
            completed: (t && typeof t.completed === 'boolean') ? t.completed : false
          };
        })
      : [];
  }

  /**
   * Adds a new task.
   * Rejects empty/whitespace-only labels → { ok: false, error: 'empty' }
   * Rejects case-insensitive duplicates → { ok: false, error: 'duplicate' }
   * Otherwise appends, persists, and returns { ok: true }.
   * Requirements: 3.2, 3.3, 3.4
   *
   * @param {string} label
   * @returns {{ ok: boolean, error?: string }}
   */
  function addTask(label) {
    const trimmed = (typeof label === 'string') ? label.trim() : '';
    if (!trimmed) return { ok: false, error: 'empty' };

    const lower = trimmed.toLowerCase();
    const isDuplicate = _tasks.some(function (t) {
      return t.label.toLowerCase() === lower;
    });
    if (isDuplicate) return { ok: false, error: 'duplicate' };

    const task = { id: crypto.randomUUID(), label: trimmed, completed: false };
    _tasks.push(task);
    storageImpl.save(STORAGE_KEY, _tasks);
    return { ok: true };
  }

  /**
   * Edits an existing task's label.
   * Validates non-empty and non-duplicate (excluding the task being edited).
   * Requirements: 3.6, 3.7, 3.8
   *
   * @param {string} id
   * @param {string} newLabel
   * @returns {{ ok: boolean, error?: string }}
   */
  function editTask(id, newLabel) {
    const trimmed = (typeof newLabel === 'string') ? newLabel.trim() : '';
    if (!trimmed) return { ok: false, error: 'empty' };

    const lower = trimmed.toLowerCase();
    const isDuplicate = _tasks.some(function (t) {
      return t.id !== id && t.label.toLowerCase() === lower;
    });
    if (isDuplicate) return { ok: false, error: 'duplicate' };

    const task = _tasks.find(function (t) { return t.id === id; });
    if (!task) return { ok: false, error: 'not_found' };

    task.label = trimmed;
    storageImpl.save(STORAGE_KEY, _tasks);
    return { ok: true };
  }

  /**
   * Flips the completed boolean for the task with the given id.
   * Requirements: 3.5
   *
   * @param {string} id
   */
  function toggleTask(id) {
    const task = _tasks.find(function (t) { return t.id === id; });
    if (!task) return;
    task.completed = !task.completed;
    storageImpl.save(STORAGE_KEY, _tasks);
  }

  /**
   * Removes the task with the given id from the list and persists.
   * Requirements: 3.9
   *
   * @param {string} id
   */
  function deleteTask(id) {
    _tasks = _tasks.filter(function (t) { return t.id !== id; });
    storageImpl.save(STORAGE_KEY, _tasks);
  }

  /**
   * Returns a shallow copy of the current task array (for testability).
   * @returns {Array<{id: string, label: string, completed: boolean}>}
   */
  function getTasks() {
    return _tasks.slice();
  }

  return { load, addTask, editTask, toggleTask, deleteTask, getTasks };
}
