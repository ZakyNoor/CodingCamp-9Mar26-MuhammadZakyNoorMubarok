# Implementation Plan: Browser Startpage

## Overview

Implement a single-page browser startpage dashboard using vanilla HTML, CSS, and JavaScript. The app is structured as three files (`index.html`, `css/styles.css`, `js/app.js`) with a component-based module pattern. All data persists to Local Storage. Tests live in `tests/` and use Vitest + fast-check.

## Tasks

- [x] 1. Scaffold project structure and HTML skeleton
  - Create `index.html` with semantic markup for all five widget sections (greeting, timer, todo, quick-links, theme toggle)
  - Create `css/styles.css` with CSS custom properties for light/dark themes, base typography (≥16px), and responsive grid layout (multi-column ≥768px, single-column below)
  - Create `js/app.js` with module-pattern stubs for each component and a `DOMContentLoaded` bootstrap call
  - Apply theme class to `<body>` synchronously in a `<script>` block in `<head>` before any content renders
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 5.4_

- [x] 2. Implement utility functions
  - [x] 2.1 Implement `formatTime(seconds)` — returns zero-padded `MM:SS` string
    - _Requirements: 2.1_
  - [ ]* 2.2 Write property test for `formatTime` (Property 1)
    - **Property 1: Time formatting produces valid MM:SS strings**
    - **Validates: Requirements 2.1**
    - File: `tests/greeting.test.js` — generate random integers in [0, 7200], assert output matches `/^\d{2,}:\d{2}$/` and round-trips correctly
  - [x] 2.3 Implement `getGreeting(hour)` — returns one of the four greeting strings based on hour [0–23]
    - _Requirements: 1.3, 1.4, 1.5, 1.6_
  - [ ]* 2.4 Write property test for `getGreeting` (Property 2)
    - **Property 2: Greeting is correct for any hour of day**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6**
    - File: `tests/greeting.test.js` — generate random integers in [0, 23], assert correct greeting range mapping
  - [x] 2.5 Implement `formatDate(date)` — returns human-readable date string (e.g., "Monday, July 14 2025")
    - _Requirements: 1.2_
  - [ ]* 2.6 Write property test for `formatDate` (Property 3)
    - **Property 3: Date formatting contains required components**
    - **Validates: Requirements 1.2**
    - File: `tests/greeting.test.js` — generate random Date objects, assert output contains day-of-week, month name, day number, and 4-digit year
  - [ ]* 2.7 Write unit tests for greeting utilities
    - Test boundary hours: 5 → "Good morning", 4 → "Good night", 11 → "Good morning", 12 → "Good afternoon", 17 → "Good afternoon", 18 → "Good evening", 21 → "Good evening", 22 → "Good night"
    - Test `formatTime(0)` → `"00:00"`, `formatTime(3661)` → `"61:01"`
    - _Requirements: 1.3, 1.4, 1.5, 1.6, 2.1_

- [x] 3. Implement storage utilities
  - [x] 3.1 Implement `loadFromStorage(key, defaultValue)` — wraps `localStorage.getItem` + `JSON.parse` in try/catch, returns default on null or parse error
    - [ ]* 3.2 Write property test for malformed storage (Property 22)
      - **Property 22: Malformed storage data produces safe defaults**
      - **Validates: Requirements 6.2**
      - File: `tests/storage.test.js` — generate arbitrary malformed strings for each storage key, assert default returned without throwing
  - [x] 3.3 Implement `saveToStorage(key, value)` — wraps `JSON.stringify` + `localStorage.setItem` in try/catch, surfaces quota errors as non-blocking UI notification
    - _Requirements: 6.1, 6.2, 6.3_

- [x] 4. Implement Greeting Widget
  - [x] 4.1 Implement `GreetingWidget.init()` — reads current time, calls `formatDate`, `getGreeting`, updates DOM, starts `setInterval` every 1000ms
  - [x] 4.2 Implement `GreetingWidget.destroy()` — clears the interval
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 5. Implement Focus Timer
  - [x] 5.1 Implement timer state and `setDuration(minutes)` — validates integer in [1, 120], shows inline error and retains previous value on failure, persists valid value to `timer_config`
    - _Requirements: 2.7, 2.8, 2.9_
  - [ ]* 5.2 Write property test for timer duration validation (Property 5)
    - **Property 5: Timer duration validation enforces range**
    - **Validates: Requirements 2.7, 2.9**
    - File: `tests/timer.test.js` — generate integers inside and outside [1, 120], assert accept/reject behavior and state unchanged on rejection
  - [ ]* 5.3 Write property test for timer duration storage round-trip (Property 6)
    - **Property 6: Timer duration storage round-trip**
    - **Validates: Requirements 2.2, 2.8**
    - File: `tests/timer.test.js` — generate valid durations, save then reload, assert same value returned
  - [x] 5.4 Implement `Timer.start()`, `Timer.stop()`, `Timer.reset()` — manage `setInterval`, `isRunning` flag, and `remainingSeconds`
    - _Requirements: 2.3, 2.4, 2.5_
  - [ ]* 5.5 Write property test for timer reset (Property 4)
    - **Property 4: Timer reset restores session duration**
    - **Validates: Requirements 2.5**
    - File: `tests/timer.test.js` — generate random timer states (any remainingSeconds, any isRunning), assert reset sets `remainingSeconds = sessionDuration * 60`
  - [x] 5.6 Implement timer completion — on reaching 0, call `clearInterval`, set `isRunning = false`, emit `AudioContext` beep with graceful fallback
    - _Requirements: 2.6_
  - [ ]* 5.7 Write property test for timer stops at zero (Property 7)
    - **Property 7: Timer stops at zero**
    - **Validates: Requirements 2.6**
    - File: `tests/timer.test.js` — simulate countdown reaching 0, assert `isRunning = false`
  - [ ]* 5.8 Write unit tests for timer boundaries
    - `setDuration(1)` → accepted, `setDuration(120)` → accepted, `setDuration(0)` → rejected, `setDuration(121)` → rejected
    - `formatTime` called with `sessionDuration * 60` produces correct display
    - _Requirements: 2.7, 2.9_

- [x] 6. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement To-Do List
  - [x] 7.1 Implement `TodoList.load()` — reads `todo_tasks` from storage, initializes in-memory task array with UUID v4 ids
    - _Requirements: 3.1, 6.1_
  - [ ]* 7.2 Write property test for task storage round-trip (Property 8)
    - **Property 8: Task list storage round-trip**
    - **Validates: Requirements 3.1, 6.1**
    - File: `tests/todo.test.js` — generate random task arrays, persist then reload, assert same ids/labels/completion states
  - [x] 7.3 Implement `TodoList.addTask(label)` — rejects empty/whitespace labels and case-insensitive duplicates with inline error; otherwise appends task and persists
    - _Requirements: 3.2, 3.3, 3.4_
  - [ ]* 7.4 Write property test for adding a valid task (Property 9)
    - **Property 9: Adding a valid task grows the list**
    - **Validates: Requirements 3.2**
    - File: `tests/todo.test.js` — generate non-empty non-duplicate labels, assert list length increases by 1 and task appears in storage
  - [ ]* 7.5 Write property test for duplicate task rejection (Property 10)
    - **Property 10: Duplicate task labels are rejected**
    - **Validates: Requirements 3.3, 3.8**
    - File: `tests/todo.test.js` — generate task lists with at least one task, submit matching label (varying case), assert rejection and list unchanged
  - [ ]* 7.6 Write property test for empty label rejection (Property 11)
    - **Property 11: Empty task labels are rejected**
    - **Validates: Requirements 3.4**
    - File: `tests/todo.test.js` — generate whitespace-only strings, assert `addTask` rejected and list unchanged
  - [x] 7.7 Implement `TodoList.toggleTask(id)` — flips `completed` boolean and persists
    - _Requirements: 3.5_
  - [ ]* 7.8 Write property test for task completion toggle round-trip (Property 12)
    - **Property 12: Task completion toggle is a round-trip**
    - **Validates: Requirements 3.5**
    - File: `tests/todo.test.js` — generate tasks with arbitrary completion state, toggle twice, assert original state restored
  - [x] 7.9 Implement `TodoList.editTask(id, newLabel)` — validates non-empty and non-duplicate (excluding self), updates label in memory and storage
    - _Requirements: 3.6, 3.7, 3.8_
  - [ ]* 7.10 Write property test for editing a task (Property 13)
    - **Property 13: Editing a task updates label in storage**
    - **Validates: Requirements 3.7**
    - File: `tests/todo.test.js` — generate tasks and valid new labels, assert label updated in memory and storage
  - [x] 7.11 Implement `TodoList.deleteTask(id)` — removes task from array and persists
    - _Requirements: 3.9_
  - [ ]* 7.12 Write property test for deleting a task (Property 14)
    - **Property 14: Deleting a task removes it from list and storage**
    - **Validates: Requirements 3.9**
    - File: `tests/todo.test.js` — generate task lists, delete a random task, assert list length decreases by 1 and id absent from storage
  - [x] 7.13 Implement `TodoList.render()` — renders task list to DOM, visually distinguishes completed tasks (e.g., strikethrough CSS class), wires edit/delete/toggle controls
    - _Requirements: 3.10_
  - [ ]* 7.14 Write unit tests for to-do edge cases
    - `addTask("")` → rejected, `addTask("  ")` → rejected
    - Duplicate detection is case-insensitive
    - Edit self-label (same value) is allowed
    - _Requirements: 3.3, 3.4, 3.8_

- [~] 8. Implement Quick Links
  - [x] 8.1 Implement `QuickLinks.load()` — reads `quick_links` from storage, initializes in-memory links array
    - _Requirements: 4.1, 6.1_
  - [ ]* 8.2 Write property test for links storage round-trip (Property 15)
    - **Property 15: Quick links storage round-trip**
    - **Validates: Requirements 4.1, 6.1**
    - File: `tests/links.test.js` — generate random link arrays, persist then reload, assert same ids/labels/URLs
  - [~] 8.3 Implement `QuickLinks.addLink(label, url)` — rejects empty label, empty URL, or URL not matching `^https?://`; otherwise appends and persists
    - _Requirements: 4.2, 4.3, 4.4_
  - [ ]* 8.4 Write property test for adding a valid link (Property 16)
    - **Property 16: Adding a valid link grows the list**
    - **Validates: Requirements 4.2**
    - File: `tests/links.test.js` — generate valid labels and http(s) URLs, assert list grows by 1 and link appears in storage
  - [ ]* 8.5 Write property test for invalid link rejection (Property 17)
    - **Property 17: Invalid link submissions are rejected**
    - **Validates: Requirements 4.3, 4.4**
    - File: `tests/links.test.js` — generate empty labels, empty URLs, and URLs without http(s) prefix, assert rejection and list unchanged
  - [~] 8.6 Implement `QuickLinks.editLink(id, label, url)` — validates same rules as add, updates in memory and storage
    - _Requirements: 4.6, 4.7_
  - [ ]* 8.7 Write property test for editing a link (Property 18)
    - **Property 18: Editing a link updates fields in storage**
    - **Validates: Requirements 4.7**
    - File: `tests/links.test.js` — generate links and valid new label/URL pairs, assert both fields updated in memory and storage
  - [~] 8.8 Implement `QuickLinks.deleteLink(id)` — removes link from array and persists
    - _Requirements: 4.8_
  - [ ]* 8.9 Write property test for deleting a link (Property 19)
    - **Property 19: Deleting a link removes it from list and storage**
    - **Validates: Requirements 4.8**
    - File: `tests/links.test.js` — generate link lists, delete a random link, assert list length decreases by 1 and id absent from storage
  - [~] 8.10 Implement `QuickLinks.render()` — renders link buttons to DOM, opens URL in new tab on click, wires edit/delete controls
    - _Requirements: 4.5_
  - [ ]* 8.11 Write unit tests for quick links edge cases
    - Empty label → rejected, empty URL → rejected, URL without scheme → rejected, uppercase `HTTP://` → rejected
    - _Requirements: 4.3, 4.4_

- [~] 9. Implement Theme Manager
  - [~] 9.1 Implement `ThemeManager.init()` — reads `theme_preference` from storage synchronously, applies CSS class to `<body>`, defaults to `"light"` if absent
    - _Requirements: 5.1, 5.4, 6.2_
  - [~] 9.2 Implement `ThemeManager.toggle()` — switches theme, updates `<body>` class, persists to storage
    - _Requirements: 5.2, 5.3_
  - [ ]* 9.3 Write property test for theme toggle round-trip (Property 20)
    - **Property 20: Theme toggle is a round-trip**
    - **Validates: Requirements 5.2**
    - File: `tests/theme.test.js` — generate theme states ("light"/"dark"), toggle twice, assert original theme restored; toggle once, assert opposite theme
  - [ ]* 9.4 Write property test for theme persistence (Property 21)
    - **Property 21: Theme change persists to storage**
    - **Validates: Requirements 5.3**
    - File: `tests/theme.test.js` — generate toggle actions, assert storage updated immediately after each toggle
  - [ ]* 9.5 Write unit tests for theme defaults
    - Empty storage → default `"light"` applied
    - Stored `"dark"` → `"dark"` class applied on init
    - _Requirements: 5.1, 5.4_

- [~] 10. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [~] 11. Wire components and finalize integration
  - [~] 11.1 Wire all component `init()` / `load()` calls in the `DOMContentLoaded` handler in `js/app.js`
    - Ensure `ThemeManager.init()` runs before other components to prevent theme flash
    - _Requirements: 5.4, 6.1_
  - [~] 11.2 Connect timer UI controls (start/stop/reset buttons, duration input) to `Timer` module methods; display inline validation errors per design
    - _Requirements: 2.3, 2.4, 2.5, 2.7, 2.8, 2.9_
  - [~] 11.3 Connect to-do UI controls (add form, edit/delete/toggle per task) to `TodoList` module methods; display inline duplicate/empty error messages
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_
  - [~] 11.4 Connect quick-links UI controls (add form, edit/delete per link, link buttons) to `QuickLinks` module methods; display inline validation errors
    - _Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8_
  - [~] 11.5 Connect theme toggle button to `ThemeManager.toggle()`
    - _Requirements: 5.2, 5.3_

- [~] 12. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- `ThemeManager.init()` must always run first to prevent flash of wrong theme
- UUID v4 generation can use `crypto.randomUUID()` (available in all modern browsers)
- Property tests must include the comment tag `// Feature: browser-startpage, Property N: <property_text>` and run a minimum of 100 iterations
- Run tests with: `npx vitest --run`
