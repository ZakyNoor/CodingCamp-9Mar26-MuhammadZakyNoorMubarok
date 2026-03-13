import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { createTodoList } from '../js/todo.js';

/* ----------------------------------------------------------
   Test helpers
   ---------------------------------------------------------- */

/**
 * Creates an in-memory storage implementation for testing.
 * Mimics the loadFromStorage / saveToStorage interface.
 */
function makeStorage(initial = {}) {
  const store = Object.assign({}, initial);
  return {
    load(key, defaultValue) {
      if (!(key in store)) return defaultValue;
      try {
        return JSON.parse(JSON.stringify(store[key])); // deep clone
      } catch (_e) {
        return defaultValue;
      }
    },
    save(key, value) {
      store[key] = JSON.parse(JSON.stringify(value)); // deep clone
    },
    getRaw(key) {
      return store[key];
    }
  };
}

/** Arbitrary for a single valid task object — labels are pre-trimmed (as stored by addTask) */
const taskArb = fc.record({
  id: fc.uuid(),
  label: fc.string({ minLength: 1, maxLength: 50 })
    .map(s => s.trim())
    .filter(s => s.length > 0),
  completed: fc.boolean()
});

/** Arbitrary for an array of tasks with unique labels (case-insensitive) AND unique ids */
const uniqueTaskArrayArb = fc.array(taskArb, { minLength: 0, maxLength: 20 })
  .map(tasks => {
    const seenLabels = new Set();
    const seenIds = new Set();
    return tasks.filter(t => {
      const labelKey = t.label.trim().toLowerCase();
      if (seenLabels.has(labelKey) || seenIds.has(t.id)) return false;
      seenLabels.add(labelKey);
      seenIds.add(t.id);
      return true;
    });
  });

/* ----------------------------------------------------------
   Unit tests — addTask
   ---------------------------------------------------------- */
describe('TodoList.addTask — unit tests', () => {
  let storage, todo;

  beforeEach(() => {
    storage = makeStorage();
    todo = createTodoList(storage);
    todo.load();
  });

  it('rejects empty string', () => {
    const result = todo.addTask('');
    expect(result).toEqual({ ok: false, error: 'empty' });
    expect(todo.getTasks()).toHaveLength(0);
  });

  it('rejects whitespace-only string', () => {
    const result = todo.addTask('   ');
    expect(result).toEqual({ ok: false, error: 'empty' });
    expect(todo.getTasks()).toHaveLength(0);
  });

  it('adds a valid task', () => {
    const result = todo.addTask('Buy milk');
    expect(result).toEqual({ ok: true });
    expect(todo.getTasks()).toHaveLength(1);
    expect(todo.getTasks()[0].label).toBe('Buy milk');
    expect(todo.getTasks()[0].completed).toBe(false);
  });

  it('rejects case-insensitive duplicate', () => {
    todo.addTask('Buy milk');
    const result = todo.addTask('BUY MILK');
    expect(result).toEqual({ ok: false, error: 'duplicate' });
    expect(todo.getTasks()).toHaveLength(1);
  });

  it('trims whitespace from label', () => {
    todo.addTask('  Buy milk  ');
    expect(todo.getTasks()[0].label).toBe('Buy milk');
  });
});

/* ----------------------------------------------------------
   Unit tests — editTask
   ---------------------------------------------------------- */
describe('TodoList.editTask — unit tests', () => {
  let storage, todo;

  beforeEach(() => {
    storage = makeStorage();
    todo = createTodoList(storage);
    todo.load();
    todo.addTask('Task A');
    todo.addTask('Task B');
  });

  it('allows editing to the same label (self-edit)', () => {
    const id = todo.getTasks()[0].id;
    const result = todo.editTask(id, 'Task A');
    expect(result).toEqual({ ok: true });
  });

  it('rejects empty new label', () => {
    const id = todo.getTasks()[0].id;
    const result = todo.editTask(id, '');
    expect(result).toEqual({ ok: false, error: 'empty' });
  });

  it('rejects duplicate label (case-insensitive, different task)', () => {
    const id = todo.getTasks()[0].id;
    const result = todo.editTask(id, 'task b');
    expect(result).toEqual({ ok: false, error: 'duplicate' });
  });

  it('updates label on valid edit', () => {
    const id = todo.getTasks()[0].id;
    todo.editTask(id, 'Task A Updated');
    expect(todo.getTasks()[0].label).toBe('Task A Updated');
  });
});

/* ----------------------------------------------------------
   Unit tests — toggleTask / deleteTask
   ---------------------------------------------------------- */
describe('TodoList.toggleTask — unit tests', () => {
  let storage, todo;

  beforeEach(() => {
    storage = makeStorage();
    todo = createTodoList(storage);
    todo.load();
    todo.addTask('Task A');
  });

  it('toggles completed from false to true', () => {
    const id = todo.getTasks()[0].id;
    todo.toggleTask(id);
    expect(todo.getTasks()[0].completed).toBe(true);
  });

  it('toggles completed back to false', () => {
    const id = todo.getTasks()[0].id;
    todo.toggleTask(id);
    todo.toggleTask(id);
    expect(todo.getTasks()[0].completed).toBe(false);
  });
});

describe('TodoList.deleteTask — unit tests', () => {
  let storage, todo;

  beforeEach(() => {
    storage = makeStorage();
    todo = createTodoList(storage);
    todo.load();
    todo.addTask('Task A');
    todo.addTask('Task B');
  });

  it('removes the task from the list', () => {
    const id = todo.getTasks()[0].id;
    todo.deleteTask(id);
    expect(todo.getTasks()).toHaveLength(1);
    expect(todo.getTasks().find(t => t.id === id)).toBeUndefined();
  });
});

/* ----------------------------------------------------------
   Property 8: Task list storage round-trip
   Validates: Requirements 3.1, 6.1
   ---------------------------------------------------------- */
describe('Property 8: Task list storage round-trip', () => {
  it('persisting then reloading produces the same tasks', () => {
    // Feature: browser-startpage, Property 8: Task list storage round-trip
    fc.assert(
      fc.property(uniqueTaskArrayArb, (tasks) => {
        const storage = makeStorage({ todo_tasks: tasks });
        const todo = createTodoList(storage);
        todo.load();

        const loaded = todo.getTasks();
        expect(loaded).toHaveLength(tasks.length);
        tasks.forEach((original, i) => {
          expect(loaded[i].id).toBe(original.id);
          expect(loaded[i].label).toBe(original.label);
          expect(loaded[i].completed).toBe(original.completed);
        });
      }),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 9: Adding a valid task grows the list
   Validates: Requirements 3.2
   ---------------------------------------------------------- */
describe('Property 9: Adding a valid task grows the list', () => {
  it('list length increases by 1 and task appears in storage', () => {
    // Feature: browser-startpage, Property 9: Adding a valid task grows the list
    fc.assert(
      fc.property(
        uniqueTaskArrayArb,
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        (existingTasks, newLabel) => {
          // Ensure newLabel is not a duplicate of existing tasks
          const trimmedLower = newLabel.trim().toLowerCase();
          const isDup = existingTasks.some(t => t.label.toLowerCase() === trimmedLower);
          if (isDup) return; // skip this combination

          const storage = makeStorage({ todo_tasks: existingTasks });
          const todo = createTodoList(storage);
          todo.load();

          const before = todo.getTasks().length;
          const result = todo.addTask(newLabel);
          expect(result.ok).toBe(true);
          expect(todo.getTasks()).toHaveLength(before + 1);

          // Verify it's in storage
          const stored = storage.getRaw('todo_tasks');
          expect(stored.some(t => t.label === newLabel.trim())).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 10: Duplicate task labels are rejected
   Validates: Requirements 3.3, 3.8
   ---------------------------------------------------------- */
describe('Property 10: Duplicate task labels are rejected', () => {
  it('submitting a matching label (any case) is rejected and list unchanged', () => {
    // Feature: browser-startpage, Property 10: Duplicate task labels are rejected
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }).map(tasks => {
          // Deduplicate labels AND ids
          const seenLabels = new Set();
          const seenIds = new Set();
          return tasks.filter(t => {
            const key = t.label.trim().toLowerCase();
            if (seenLabels.has(key) || seenIds.has(t.id)) return false;
            seenLabels.add(key);
            seenIds.add(t.id);
            return true;
          });
        }),
        fc.integer({ min: 0, max: 19 }),
        fc.boolean(), // whether to uppercase the duplicate
        (tasks, idx, upper) => {
          if (tasks.length === 0) return;
          const target = tasks[idx % tasks.length];
          const dupLabel = upper ? target.label.toUpperCase() : target.label.toLowerCase();

          const storage = makeStorage({ todo_tasks: tasks });
          const todo = createTodoList(storage);
          todo.load();

          const before = todo.getTasks().length;
          const result = todo.addTask(dupLabel);
          expect(result).toEqual({ ok: false, error: 'duplicate' });
          expect(todo.getTasks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('editing to a duplicate label (any case) is rejected', () => {
    // Feature: browser-startpage, Property 10: Duplicate task labels are rejected (edit)
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 2, maxLength: 20 }).map(tasks => {
          const seenLabels = new Set();
          const seenIds = new Set();
          return tasks.filter(t => {
            const key = t.label.trim().toLowerCase();
            if (seenLabels.has(key) || seenIds.has(t.id)) return false;
            seenLabels.add(key);
            seenIds.add(t.id);
            return true;
          });
        }),
        fc.boolean(),
        (tasks, upper) => {
          if (tasks.length < 2) return;
          const storage = makeStorage({ todo_tasks: tasks });
          const todo = createTodoList(storage);
          todo.load();

          const loaded = todo.getTasks();
          const editId = loaded[0].id;
          const dupLabel = upper ? loaded[1].label.toUpperCase() : loaded[1].label.toLowerCase();

          const before = todo.getTasks().length;
          const result = todo.editTask(editId, dupLabel);
          expect(result).toEqual({ ok: false, error: 'duplicate' });
          expect(todo.getTasks()).toHaveLength(before);
          // Original label unchanged
          expect(todo.getTasks()[0].label).toBe(loaded[0].label);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 11: Empty task labels are rejected
   Validates: Requirements 3.4
   ---------------------------------------------------------- */
describe('Property 11: Empty task labels are rejected', () => {
  it('whitespace-only strings are rejected and list unchanged', () => {
    // Feature: browser-startpage, Property 11: Empty task labels are rejected
    fc.assert(
      fc.property(
        uniqueTaskArrayArb,
        // Generate whitespace-only strings (spaces, tabs, newlines)
        fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 0, maxLength: 20 }),
        (existingTasks, whitespaceLabel) => {
          const storage = makeStorage({ todo_tasks: existingTasks });
          const todo = createTodoList(storage);
          todo.load();

          const before = todo.getTasks().length;
          const result = todo.addTask(whitespaceLabel);
          expect(result).toEqual({ ok: false, error: 'empty' });
          expect(todo.getTasks()).toHaveLength(before);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 12: Task completion toggle is a round-trip
   Validates: Requirements 3.5
   ---------------------------------------------------------- */
describe('Property 12: Task completion toggle is a round-trip', () => {
  it('toggling twice restores original completion state', () => {
    // Feature: browser-startpage, Property 12: Task completion toggle is a round-trip
    fc.assert(
      fc.property(taskArb, (task) => {
        const storage = makeStorage({ todo_tasks: [task] });
        const todo = createTodoList(storage);
        todo.load();

        const original = todo.getTasks()[0].completed;
        todo.toggleTask(task.id);
        todo.toggleTask(task.id);
        expect(todo.getTasks()[0].completed).toBe(original);
      }),
      { numRuns: 100 }
    );
  });

  it('toggling once produces the opposite state', () => {
    // Feature: browser-startpage, Property 12: Task completion toggle is a round-trip (single)
    fc.assert(
      fc.property(taskArb, (task) => {
        const storage = makeStorage({ todo_tasks: [task] });
        const todo = createTodoList(storage);
        todo.load();

        const original = todo.getTasks()[0].completed;
        todo.toggleTask(task.id);
        expect(todo.getTasks()[0].completed).toBe(!original);
      }),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 13: Editing a task updates label in storage
   Validates: Requirements 3.7
   ---------------------------------------------------------- */
describe('Property 13: Editing a task updates label in storage', () => {
  it('valid edit updates label in memory and storage', () => {
    // Feature: browser-startpage, Property 13: Editing a task updates label in storage
    fc.assert(
      fc.property(
        taskArb,
        fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
        (task, newLabel) => {
          // Ensure newLabel is not the same as existing (to avoid self-edit ambiguity in test)
          // Self-edit is allowed, but we want to test actual label change
          const storage = makeStorage({ todo_tasks: [task] });
          const todo = createTodoList(storage);
          todo.load();

          const result = todo.editTask(task.id, newLabel);
          expect(result.ok).toBe(true);

          // In-memory update
          expect(todo.getTasks()[0].label).toBe(newLabel.trim());

          // Storage update
          const stored = storage.getRaw('todo_tasks');
          expect(stored[0].label).toBe(newLabel.trim());
        }
      ),
      { numRuns: 100 }
    );
  });
});

/* ----------------------------------------------------------
   Property 14: Deleting a task removes it from list and storage
   Validates: Requirements 3.9
   ---------------------------------------------------------- */
describe('Property 14: Deleting a task removes it from list and storage', () => {
  it('list length decreases by 1 and id absent from storage', () => {
    // Feature: browser-startpage, Property 14: Deleting a task removes it from list and storage
    fc.assert(
      fc.property(
        fc.array(taskArb, { minLength: 1, maxLength: 20 }).map(tasks => {
          const seenLabels = new Set();
          const seenIds = new Set();
          return tasks.filter(t => {
            const key = t.label.trim().toLowerCase();
            if (seenLabels.has(key) || seenIds.has(t.id)) return false;
            seenLabels.add(key);
            seenIds.add(t.id);
            return true;
          });
        }),
        fc.integer({ min: 0, max: 19 }),
        (tasks, idx) => {
          if (tasks.length === 0) return;
          const target = tasks[idx % tasks.length];

          const storage = makeStorage({ todo_tasks: tasks });
          const todo = createTodoList(storage);
          todo.load();

          const before = todo.getTasks().length;
          todo.deleteTask(target.id);

          expect(todo.getTasks()).toHaveLength(before - 1);
          expect(todo.getTasks().find(t => t.id === target.id)).toBeUndefined();

          // Verify id absent from storage
          const stored = storage.getRaw('todo_tasks');
          expect(stored.find(t => t.id === target.id)).toBeUndefined();
        }
      ),
      { numRuns: 100 }
    );
  });
});
