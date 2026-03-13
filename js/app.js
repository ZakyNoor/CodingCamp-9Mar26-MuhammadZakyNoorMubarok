/* ============================================================
   Browser Startpage — app.js
   Component module stubs + DOMContentLoaded bootstrap
   ============================================================ */

'use strict';

/* ----------------------------------------------------------
   Utility Functions
   ---------------------------------------------------------- */

/**
 * Formats a total number of seconds into a zero-padded MM:SS string.
 * Minutes can exceed 59 (e.g., 3661s → "61:01").
 * @param {number} seconds - Total seconds (integer ≥ 0)
 * @returns {string} Formatted string like "MM:SS"
 */
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

/**
 * Returns a time-of-day greeting based on the given hour (0–23).
 * 05–11 → "Good morning", 12–17 → "Good afternoon",
 * 18–21 → "Good evening", 22–23 and 0–4 → "Good night"
 * @param {number} hour - Hour of day (integer 0–23)
 * @returns {string} Greeting string
 */
function getGreeting(hour) {
  if (hour >= 5 && hour <= 11) return 'Good morning';
  if (hour >= 12 && hour <= 17) return 'Good afternoon';
  if (hour >= 18 && hour <= 21) return 'Good evening';
  return 'Good night';
}

/**
 * Formats a Date object into a human-readable string.
 * Example: "Monday, July 14 2025"
 * @param {Date} date - The date to format
 * @returns {string} Formatted date string
 */
function formatDate(date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['January', 'February', 'March', 'April', 'May', 'June',
                  'July', 'August', 'September', 'October', 'November', 'December'];
  return days[date.getDay()] + ', ' + months[date.getMonth()] + ' ' + date.getDate() + ' ' + date.getFullYear();
}

/**
 * Loads and JSON-parses a value from localStorage.
 * Returns `defaultValue` if the key is absent or the stored value cannot be parsed.
 * @param {string} key - localStorage key
 * @param {*} defaultValue - Value to return on null or parse error
 * @returns {*} Parsed value or defaultValue
 */
function loadFromStorage(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw);
  } catch (_e) {
    return defaultValue;
  }
}

/**
 * JSON-serializes `value` and writes it to localStorage under `key`.
 * On QuotaExceededError, shows a brief non-blocking toast notification.
 * @param {string} key - localStorage key
 * @param {*} value - Value to persist
 */
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e instanceof DOMException && (
      e.name === 'QuotaExceededError' ||
      e.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    )) {
      _showStorageToast('Storage full — some data could not be saved.');
    }
  }
}

/**
 * Displays a brief non-blocking toast notification at the top of the page.
 * The element auto-removes after 4 seconds.
 * @param {string} message - Message to display
 */
function _showStorageToast(message) {
  const toast = document.createElement('div');
  toast.textContent = message;
  toast.style.cssText = [
    'position:fixed', 'top:1rem', 'left:50%', 'transform:translateX(-50%)',
    'background:#c0392b', 'color:#fff', 'padding:0.6rem 1.2rem',
    'border-radius:4px', 'font-size:0.9rem', 'z-index:9999',
    'box-shadow:0 2px 8px rgba(0,0,0,0.3)', 'pointer-events:none'
  ].join(';');
  document.body.appendChild(toast);
  setTimeout(function () {
    if (toast.parentNode) toast.parentNode.removeChild(toast);
  }, 4000);
}

/* ----------------------------------------------------------
   Greeting Widget
   ---------------------------------------------------------- */
const GreetingWidget = (function () {
  let _intervalId = null;

  function init() {
    function _update() {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      const s = String(now.getSeconds()).padStart(2, '0');

      const timeEl = document.getElementById('greeting-time');
      const dateEl = document.getElementById('greeting-date');
      const textEl = document.getElementById('greeting-text');

      if (timeEl) timeEl.textContent = h + ':' + m + ':' + s;
      if (dateEl) dateEl.textContent = formatDate(now);
      if (textEl) textEl.textContent = getGreeting(now.getHours());
    }

    _update();
    _intervalId = setInterval(_update, 1000);
  }

  function destroy() {
    if (_intervalId !== null) {
      clearInterval(_intervalId);
      _intervalId = null;
    }
  }

  return { init, destroy };
})();

/* ----------------------------------------------------------
   Focus Timer
   ---------------------------------------------------------- */
const Timer = (function () {
  // Task 5.1: Load persisted session duration on init
  const _config = loadFromStorage('timer_config', { sessionDuration: 25 });
  let _sessionDuration = (Number.isInteger(_config.sessionDuration) &&
    _config.sessionDuration >= 1 && _config.sessionDuration <= 120)
    ? _config.sessionDuration
    : 25;
  let _remainingSeconds = _sessionDuration * 60;
  let _isRunning = false;
  let _intervalId = null;

  /** Updates #timer-display with the current remaining time. */
  function _render() {
    const el = document.getElementById('timer-display');
    if (el) el.textContent = formatTime(_remainingSeconds);
  }

  /** Emits a short AudioContext beep (~440 Hz, ~0.5 s) with graceful fallback. */
  function _beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 440;
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
      osc.onended = function () { ctx.close(); };
    } catch (_e) {
      // AudioContext unavailable — silent fallback
    }
  }

  // Task 5.4: start — begin countdown via setInterval
  function start() {
    if (_isRunning) return;
    _isRunning = true;
    _intervalId = setInterval(function () {
      _remainingSeconds -= 1;
      _render();
      // Task 5.6: handle completion
      if (_remainingSeconds <= 0) {
        _remainingSeconds = 0;
        clearInterval(_intervalId);
        _intervalId = null;
        _isRunning = false;
        _render();
        _beep();
      }
    }, 1000);
  }

  // Task 5.4: stop — pause without resetting
  function stop() {
    if (_intervalId !== null) {
      clearInterval(_intervalId);
      _intervalId = null;
    }
    _isRunning = false;
    _render();
  }

  // Task 5.4: reset — restore to session duration
  function reset() {
    if (_intervalId !== null) {
      clearInterval(_intervalId);
      _intervalId = null;
    }
    _isRunning = false;
    _remainingSeconds = _sessionDuration * 60;
    _render();
  }

  // Task 5.1: setDuration — validate [1,120], persist, reset display
  function setDuration(minutes) {
    const errorEl = document.getElementById('timer-error');
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
      if (errorEl) {
        errorEl.hidden = false;
        errorEl.textContent = 'Duration must be a whole number between 1 and 120.';
      }
      return;
    }
    // Valid — clear error, update state, persist, reset display
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    _sessionDuration = minutes;
    saveToStorage('timer_config', { sessionDuration: minutes });
    reset();
  }

  /** Returns a snapshot of internal state (for testability). */
  function getState() {
    return {
      sessionDuration: _sessionDuration,
      remainingSeconds: _remainingSeconds,
      isRunning: _isRunning
    };
  }

  // Initial render
  _render();

  return { start, stop, reset, setDuration, getState };
})();

/* ----------------------------------------------------------
   To-Do List
   ---------------------------------------------------------- */
const TodoList = (function () {
  // Inject real localStorage-backed storage
  const _storageImpl = {
    load: loadFromStorage,
    save: saveToStorage
  };

  // Core logic (pure, no DOM)
  let _tasks = [];

  /** Requirements: 3.1, 6.1 */
  function load() {
    const raw = loadFromStorage('todo_tasks', []);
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

  /** Requirements: 3.2, 3.3, 3.4 */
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
    saveToStorage('todo_tasks', _tasks);
    render();
    return { ok: true };
  }

  /** Requirements: 3.6, 3.7, 3.8 */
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
    saveToStorage('todo_tasks', _tasks);
    render();
    return { ok: true };
  }

  /** Requirements: 3.5 */
  function toggleTask(id) {
    const task = _tasks.find(function (t) { return t.id === id; });
    if (!task) return;
    task.completed = !task.completed;
    saveToStorage('todo_tasks', _tasks);
    render();
  }

  /** Requirements: 3.9 */
  function deleteTask(id) {
    _tasks = _tasks.filter(function (t) { return t.id !== id; });
    saveToStorage('todo_tasks', _tasks);
    render();
  }

  /** Returns a copy of the task array (for testability). */
  function getTasks() {
    return _tasks.slice();
  }

  /**
   * Renders the task list to #todo-list and wires per-task controls.
   * Requirements: 3.10
   */
  function render() {
    const ul = document.getElementById('todo-list');
    if (!ul) return;

    ul.innerHTML = '';

    _tasks.forEach(function (task) {
      const li = document.createElement('li');
      li.className = 'todo__item' + (task.completed ? ' todo__item--completed' : '');
      li.dataset.id = task.id;

      // Checkbox toggle
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'todo__checkbox';
      checkbox.checked = task.completed;
      checkbox.setAttribute('aria-label', 'Mark "' + task.label + '" as ' + (task.completed ? 'incomplete' : 'complete'));
      checkbox.addEventListener('change', function () {
        toggleTask(task.id);
      });

      // Label span
      const labelSpan = document.createElement('span');
      labelSpan.className = 'todo__label';
      labelSpan.textContent = task.label;

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'todo__btn todo__btn--edit';
      editBtn.innerHTML = '&#9998;';
      editBtn.setAttribute('aria-label', 'Edit task "' + task.label + '"');
      editBtn.addEventListener('click', function () {
        _startInlineEdit(li, task);
      });

      // Delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'todo__btn todo__btn--delete';
      deleteBtn.innerHTML = '&#128465;';
      deleteBtn.setAttribute('aria-label', 'Delete task "' + task.label + '"');
      deleteBtn.addEventListener('click', function () {
        deleteTask(task.id);
      });

      li.appendChild(checkbox);
      li.appendChild(labelSpan);
      li.appendChild(editBtn);
      li.appendChild(deleteBtn);
      ul.appendChild(li);
    });
  }

  /**
   * Replaces the label span with an inline text input + save/cancel buttons.
   * @param {HTMLElement} li - The list item element
   * @param {{ id: string, label: string }} task - The task being edited
   */
  function _startInlineEdit(li, task) {
    // Prevent double-editing
    if (li.querySelector('.todo__edit-input')) return;

    const labelSpan = li.querySelector('.todo__label');
    const editBtn = li.querySelector('.todo__btn--edit');
    const deleteBtn = li.querySelector('.todo__btn--delete');

    // Hide original controls
    if (labelSpan) labelSpan.hidden = true;
    if (editBtn) editBtn.hidden = true;
    if (deleteBtn) deleteBtn.hidden = true;

    // Inline input
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo__edit-input';
    input.value = task.label;
    input.setAttribute('aria-label', 'Edit label for task "' + task.label + '"');

    // Inline error
    const errorSpan = document.createElement('span');
    errorSpan.className = 'todo__edit-error';
    errorSpan.hidden = true;

    // Save button
    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'todo__btn todo__btn--save';
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', function () {
      const result = editTask(task.id, input.value);
      if (!result.ok) {
        errorSpan.hidden = false;
        errorSpan.textContent = result.error === 'duplicate'
          ? 'A task with that name already exists.'
          : 'Task label cannot be empty.';
        input.focus();
      }
      // On success, editTask calls render() which replaces the DOM
    });

    // Cancel button
    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'todo__btn todo__btn--cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', function () {
      render();
    });

    // Allow Enter to save, Escape to cancel
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cancelBtn.click();
    });

    li.insertBefore(input, labelSpan ? labelSpan.nextSibling : null);
    li.insertBefore(errorSpan, input.nextSibling);
    li.insertBefore(saveBtn, errorSpan.nextSibling);
    li.insertBefore(cancelBtn, saveBtn.nextSibling);

    input.focus();
    input.select();
  }

  return { load, addTask, editTask, toggleTask, deleteTask, getTasks, render };
})();

/* ----------------------------------------------------------
   Quick Links
   ---------------------------------------------------------- */
const QuickLinks = (function () {
  const STORAGE_KEY = 'quick_links';
  const URL_PATTERN = /^https?:\/\//;
  let _links = [];

  /** Validates label and url; returns error result or null if valid. */
  function _validate(label, url) {
    const trimmedLabel = (typeof label === 'string') ? label.trim() : '';
    const trimmedUrl = (typeof url === 'string') ? url.trim() : '';
    if (!trimmedLabel) return { ok: false, error: 'empty_label' };
    if (!trimmedUrl) return { ok: false, error: 'empty_url' };
    if (!URL_PATTERN.test(trimmedUrl)) return { ok: false, error: 'invalid_url' };
    return null;
  }

  /** Requirements: 4.1, 6.1 */
  function load() {
    const raw = loadFromStorage(STORAGE_KEY, []);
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

  /** Requirements: 4.2, 4.3, 4.4 */
  function addLink(label, url) {
    const err = _validate(label, url);
    if (err) return err;
    const link = { id: crypto.randomUUID(), label: label.trim(), url: url.trim() };
    _links.push(link);
    saveToStorage(STORAGE_KEY, _links);
    render();
    return { ok: true };
  }

  /** Requirements: 4.6, 4.7 */
  function editLink(id, label, url) {
    const err = _validate(label, url);
    if (err) return err;
    const link = _links.find(function (l) { return l.id === id; });
    if (!link) return { ok: false, error: 'not_found' };
    link.label = label.trim();
    link.url = url.trim();
    saveToStorage(STORAGE_KEY, _links);
    render();
    return { ok: true };
  }

  /** Requirements: 4.8 */
  function deleteLink(id) {
    _links = _links.filter(function (l) { return l.id !== id; });
    saveToStorage(STORAGE_KEY, _links);
    render();
  }

  /** Returns a copy of the links array (for testability). */
  function getLinks() {
    return _links.slice();
  }

  /**
   * Renders link buttons to #links-grid and wires edit/delete controls.
   * Requirements: 4.5
   */
  function render() {
    const grid = document.getElementById('links-grid');
    if (!grid) return;

    grid.innerHTML = '';

    _links.forEach(function (link) {
      const item = document.createElement('div');
      item.className = 'links__item';
      item.dataset.id = link.id;

      // Link button — opens URL in new tab
      const btn = document.createElement('a');
      btn.href = link.url;
      btn.target = '_blank';
      btn.rel = 'noopener noreferrer';
      btn.className = 'links__btn';
      btn.textContent = link.label;
      btn.setAttribute('aria-label', 'Open ' + link.label);

      // Actions wrapper
      const actions = document.createElement('div');
      actions.className = 'links__actions';

      // Edit button
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'links__ctrl links__ctrl--edit';
      editBtn.innerHTML = '&#9998;';
      editBtn.setAttribute('aria-label', 'Edit link "' + link.label + '"');
      editBtn.addEventListener('click', function () {
        _startInlineEdit(item, link);
      });

      // Delete button
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'links__ctrl links__ctrl--delete';
      deleteBtn.innerHTML = '&#128465;';
      deleteBtn.setAttribute('aria-label', 'Delete link "' + link.label + '"');
      deleteBtn.addEventListener('click', function () {
        deleteLink(link.id);
      });

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);
      item.appendChild(btn);
      item.appendChild(actions);
      grid.appendChild(item);
    });
  }

  /**
   * Replaces the link button with inline edit inputs + save/cancel.
   * @param {HTMLElement} item - The link item element
   * @param {{ id: string, label: string, url: string }} link
   */
  function _startInlineEdit(item, link) {
    if (item.querySelector('.links__edit-label')) return;

    item.innerHTML = '';

    const labelInput = document.createElement('input');
    labelInput.type = 'text';
    labelInput.className = 'links__edit-label';
    labelInput.value = link.label;
    labelInput.setAttribute('aria-label', 'Edit label');

    const urlInput = document.createElement('input');
    urlInput.type = 'text';
    urlInput.className = 'links__edit-url';
    urlInput.value = link.url;
    urlInput.setAttribute('aria-label', 'Edit URL');

    const errorSpan = document.createElement('span');
    errorSpan.className = 'links__edit-error';
    errorSpan.hidden = true;

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'links__ctrl links__ctrl--save';
    saveBtn.textContent = 'Save';
    saveBtn.addEventListener('click', function () {
      const result = editLink(link.id, labelInput.value, urlInput.value);
      if (!result.ok) {
        errorSpan.hidden = false;
        errorSpan.textContent = result.error === 'empty_label' ? 'Label cannot be empty.'
          : result.error === 'empty_url' ? 'URL cannot be empty.'
          : 'URL must start with http:// or https://';
        (result.error === 'empty_url' || result.error === 'invalid_url' ? urlInput : labelInput).focus();
      }
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'links__ctrl links__ctrl--cancel';
    cancelBtn.textContent = 'Cancel';
    cancelBtn.addEventListener('click', function () { render(); });

    item.appendChild(labelInput);
    item.appendChild(urlInput);
    item.appendChild(errorSpan);
    item.appendChild(saveBtn);
    item.appendChild(cancelBtn);

    labelInput.focus();
    labelInput.select();
  }

  return { load, addLink, editLink, deleteLink, getLinks, render };
})();

/* ----------------------------------------------------------
   Theme Manager
   ---------------------------------------------------------- */
const ThemeManager = (function () {
  const STORAGE_KEY = 'theme_preference';
  const DEFAULT_THEME = 'light';
  let _currentTheme = DEFAULT_THEME;

  function init() {
    const stored = localStorage.getItem(STORAGE_KEY);
    _currentTheme = (stored === 'dark' || stored === 'light') ? stored : DEFAULT_THEME;
    _applyTheme(_currentTheme);
    // Sync button icon after DOM is ready
    document.addEventListener('DOMContentLoaded', function () {
      const btn = document.getElementById('theme-toggle');
      if (btn) btn.textContent = _currentTheme === 'dark' ? '☀️' : '🌙';
    });
  }

  function toggle() {
    _currentTheme = _currentTheme === 'light' ? 'dark' : 'light';
    _applyTheme(_currentTheme);
    localStorage.setItem(STORAGE_KEY, _currentTheme);
    const btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = _currentTheme === 'dark' ? '☀️' : '🌙';
  }

  function _applyTheme(theme) {
    document.documentElement.className = theme + '-theme';
    document.body.className = theme + '-theme';
  }

  return { init, toggle };
})();

/* ----------------------------------------------------------
   Bootstrap — DOMContentLoaded
   ---------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', function () {
  // ThemeManager must run first to prevent flash of wrong theme
  ThemeManager.init();

  GreetingWidget.init();

  // Focus Timer
  const timerStartBtn = document.getElementById('timer-start');
  const timerStopBtn  = document.getElementById('timer-stop');
  const timerResetBtn = document.getElementById('timer-reset');
  const timerDurationInput = document.getElementById('timer-duration-input');
  const timerDurationSave  = document.getElementById('timer-duration-save');

  if (timerStartBtn) timerStartBtn.addEventListener('click', function () { Timer.start(); });
  if (timerStopBtn)  timerStopBtn.addEventListener('click',  function () { Timer.stop(); });
  if (timerResetBtn) timerResetBtn.addEventListener('click', function () { Timer.reset(); });

  if (timerDurationSave && timerDurationInput) {
    // Sync input to whatever duration was loaded from storage
    timerDurationInput.value = Timer.getState().sessionDuration;

    timerDurationSave.addEventListener('click', function () {
      Timer.setDuration(parseInt(timerDurationInput.value, 10));
    });
    timerDurationInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') Timer.setDuration(parseInt(timerDurationInput.value, 10));
    });
  }

  // Re-render timer display now that DOM is ready
  Timer.reset();

  // To-Do List
  TodoList.load();
  TodoList.render();

  const todoForm = document.getElementById('todo-form');
  const todoInput = document.getElementById('todo-input');
  const todoError = document.getElementById('todo-error');

  if (todoForm) {
    todoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const label = todoInput ? todoInput.value : '';
      const result = TodoList.addTask(label);
      if (result && result.ok) {
        if (todoInput) todoInput.value = '';
        if (todoError) { todoError.hidden = true; todoError.textContent = ''; }
      } else if (result) {
        if (todoError) {
          todoError.hidden = false;
          todoError.textContent = result.error === 'duplicate'
            ? 'A task with that name already exists.'
            : 'Task label cannot be empty.';
        }
        if (todoInput) todoInput.focus();
      }
    });
  }

  QuickLinks.load();
  QuickLinks.render();

  const linksForm = document.getElementById('links-form');
  const linksLabelInput = document.getElementById('links-label-input');
  const linksUrlInput = document.getElementById('links-url-input');
  const linksError = document.getElementById('links-error');

  if (linksForm) {
    linksForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const label = linksLabelInput ? linksLabelInput.value : '';
      const url = linksUrlInput ? linksUrlInput.value : '';
      const result = QuickLinks.addLink(label, url);
      if (result && result.ok) {
        if (linksLabelInput) linksLabelInput.value = '';
        if (linksUrlInput) linksUrlInput.value = '';
        if (linksError) { linksError.hidden = true; linksError.textContent = ''; }
      } else if (result) {
        if (linksError) {
          linksError.hidden = false;
          linksError.textContent = result.error === 'empty_label' ? 'Label cannot be empty.'
            : result.error === 'empty_url' ? 'URL cannot be empty.'
            : 'URL must start with http:// or https://';
        }
        if (result.error === 'empty_label' && linksLabelInput) linksLabelInput.focus();
        else if (linksUrlInput) linksUrlInput.focus();
      }
    });
  }

  // Wire theme toggle button
  const themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function () {
      ThemeManager.toggle();
    });
  }
});
