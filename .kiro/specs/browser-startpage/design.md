# Design Document: Browser Startpage

## Overview

The browser startpage is a single-page web application that serves as a customizable new tab dashboard. Built with vanilla HTML, CSS, and JavaScript, it provides essential productivity tools without requiring any backend infrastructure or build tooling.

The application consists of five primary UI components:
- **Greeting Widget**: Displays live time, date, and contextual greeting
- **Focus Timer**: Configurable Pomodoro-style countdown timer
- **To-Do List**: Task management with completion tracking
- **Quick Links**: Shortcut buttons to frequently visited websites
- **Theme Toggle**: Switch between light and dark visual themes

All user data persists client-side using the browser's Local Storage API, ensuring zero network dependency and instant load times.

## Architecture

### System Structure

The application follows a component-based architecture within a single-page application:

```
index.html (structure)
├── css/styles.css (presentation)
└── js/app.js (behavior + state management)
```

### Component Architecture

Each UI component is implemented as a JavaScript module pattern with:
- **State**: Component-specific data (in-memory)
- **Storage Interface**: Methods to read/write to Local Storage
- **Render**: DOM manipulation to display current state
- **Event Handlers**: User interaction callbacks

### Data Flow

```mermaid
graph TD
    A[User Interaction] --> B[Event Handler]
    B --> C[Update In-Memory State]
    C --> D[Persist to Local Storage]
    D --> E[Re-render Component]
    
    F[Page Load] --> G[Read from Local Storage]
    G --> H[Initialize Component State]
    H --> E
```

### Storage Strategy

Local Storage is used as a simple key-value store with JSON serialization:
- Each component owns its storage key
- Data is serialized to JSON before storage
- Deserialization includes validation and fallback to defaults
- No storage quotas are enforced (browser limits apply)

## Components and Interfaces

### 1. Greeting Widget

**Responsibilities:**
- Display current time (updated every second)
- Display current date in human-readable format
- Show contextual greeting based on time of day

**State:**
```javascript
{
  currentTime: Date,
  greeting: string
}
```

**Public Interface:**
- `init()`: Start the clock interval
- `destroy()`: Clean up interval timer

**Time-to-Greeting Mapping:**
- 05:00-11:59 → "Good morning"
- 12:00-17:59 → "Good afternoon"
- 18:00-21:59 → "Good evening"
- 22:00-04:59 → "Good night"

### 2. Focus Timer

**Responsibilities:**
- Display countdown in MM:SS format
- Control timer state (running, paused, stopped)
- Emit alert when countdown completes
- Persist session duration configuration

**State:**
```javascript
{
  sessionDuration: number,  // minutes (1-120)
  remainingSeconds: number,
  isRunning: boolean
}
```

**Storage Key:** `timer_config`

**Storage Format:**
```javascript
{
  sessionDuration: number
}
```

**Public Interface:**
- `start()`: Begin countdown
- `stop()`: Pause countdown
- `reset()`: Restore to session duration
- `setDuration(minutes)`: Update session duration (validates 1-120)

**Validation:**
- Session duration must be integer 1-120 inclusive
- Invalid input displays error, retains previous value

### 3. To-Do List

**Responsibilities:**
- Add, edit, delete, and complete tasks
- Prevent duplicate task labels (case-insensitive)
- Persist task list to storage
- Visually distinguish completed tasks

**State:**
```javascript
{
  tasks: Array<{
    id: string,
    label: string,
    completed: boolean
  }>
}
```

**Storage Key:** `todo_tasks`

**Storage Format:**
```javascript
[
  { id: "uuid", label: "Task text", completed: false },
  ...
]
```

**Public Interface:**
- `addTask(label)`: Add new task (validates non-empty, non-duplicate)
- `editTask(id, newLabel)`: Update task label (validates non-duplicate)
- `toggleTask(id)`: Toggle completion state
- `deleteTask(id)`: Remove task

**Validation:**
- Empty labels rejected
- Duplicate labels (case-insensitive comparison) rejected with error message
- Duplicate check excludes the task being edited

### 4. Quick Links

**Responsibilities:**
- Add, edit, and delete shortcut links
- Validate URL format (must start with http:// or https://)
- Open links in new tabs
- Persist links to storage

**State:**
```javascript
{
  links: Array<{
    id: string,
    label: string,
    url: string
  }>
}
```

**Storage Key:** `quick_links`

**Storage Format:**
```javascript
[
  { id: "uuid", label: "GitHub", url: "https://github.com" },
  ...
]
```

**Public Interface:**
- `addLink(label, url)`: Add new link (validates non-empty, URL format)
- `editLink(id, label, url)`: Update link (validates non-empty, URL format)
- `deleteLink(id)`: Remove link
- `openLink(id)`: Open URL in new tab

**Validation:**
- Empty label or URL rejected
- URL must match pattern: `^https?://`

### 5. Theme Manager

**Responsibilities:**
- Toggle between light and dark themes
- Apply theme before initial render (prevent flash)
- Persist theme preference

**State:**
```javascript
{
  currentTheme: "light" | "dark"
}
```

**Storage Key:** `theme_preference`

**Storage Format:**
```javascript
"light" | "dark"
```

**Public Interface:**
- `init()`: Load and apply theme before render
- `toggle()`: Switch theme and persist

**Implementation:**
- Theme applied via CSS class on `<body>` element
- Default theme: "light"
- Theme loaded synchronously before DOM content visible

## Data Models

### Task Model
```javascript
{
  id: string,           // UUID v4
  label: string,        // User-provided text (non-empty)
  completed: boolean    // Completion state
}
```

### Link Model
```javascript
{
  id: string,           // UUID v4
  label: string,        // Display text (non-empty)
  url: string          // Valid HTTP(S) URL
}
```

### Timer Configuration
```javascript
{
  sessionDuration: number  // Minutes (1-120 inclusive)
}
```

### Theme Preference
```javascript
"light" | "dark"
```

### Storage Schema

All data stored in Local Storage with these keys:

| Key | Type | Default |
|-----|------|---------|
| `todo_tasks` | Task[] | `[]` |
| `quick_links` | Link[] | `[]` |
| `timer_config` | TimerConfig | `{ sessionDuration: 25 }` |
| `theme_preference` | string | `"light"` |


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Time formatting produces valid MM:SS strings

*For any* number of remaining seconds in the range [0, 7200], the timer format function should produce a string matching the pattern `MM:SS` where both parts are zero-padded and the total value correctly represents the input seconds.

**Validates: Requirements 2.1**

---

### Property 2: Greeting is correct for any hour of day

*For any* hour value in [0, 23], the greeting function should return exactly one of the four greetings, and the returned greeting should correspond to the correct time range: hours 5–11 → "Good morning", hours 12–17 → "Good afternoon", hours 18–21 → "Good evening", hours 22–23 and 0–4 → "Good night".

**Validates: Requirements 1.3, 1.4, 1.5, 1.6**

---

### Property 3: Date formatting contains required components

*For any* Date object, the formatted date string should contain a recognizable day-of-week name, a month name, a day number, and a four-digit year.

**Validates: Requirements 1.2**

---

### Property 4: Timer reset restores session duration

*For any* timer state (running or paused, any remaining time), calling reset should set remaining seconds to exactly `sessionDuration * 60`.

**Validates: Requirements 2.5**

---

### Property 5: Timer duration validation enforces range

*For any* integer value outside [1, 120], calling `setDuration` should return an error and leave the session duration unchanged. *For any* integer value inside [1, 120], calling `setDuration` should succeed and update the session duration.

**Validates: Requirements 2.7, 2.9**

---

### Property 6: Timer duration storage round-trip

*For any* valid session duration in [1, 120], saving it should persist the value to storage such that re-reading storage returns the same duration.

**Validates: Requirements 2.2, 2.8**

---

### Property 7: Timer stops at zero

*For any* timer that reaches 0 remaining seconds, the timer's `isRunning` state should be `false`.

**Validates: Requirements 2.6**

---

### Property 8: Task list storage round-trip

*For any* array of tasks, persisting them to storage and then loading from storage should produce an array with the same tasks (same ids, labels, and completion states).

**Validates: Requirements 3.1, 6.1**

---

### Property 9: Adding a valid task grows the list

*For any* task list and any non-empty, non-duplicate task label, calling `addTask` should increase the list length by exactly 1 and the new task should appear in storage.

**Validates: Requirements 3.2**

---

### Property 10: Duplicate task labels are rejected

*For any* task list with at least one task, submitting a label that matches any existing task label (case-insensitive comparison) — whether adding a new task or saving an edit — should be rejected and the list should remain unchanged.

**Validates: Requirements 3.3, 3.8**

---

### Property 11: Empty task labels are rejected

*For any* string composed entirely of whitespace characters (including the empty string), calling `addTask` should be rejected and the task list should remain unchanged.

**Validates: Requirements 3.4**

---

### Property 12: Task completion toggle is a round-trip

*For any* task, toggling its completion state twice should return the task to its original completion state.

**Validates: Requirements 3.5**

---

### Property 13: Editing a task updates label in storage

*For any* task and any valid new label (non-empty, non-duplicate), calling `editTask` should update the task's label in both the in-memory list and in storage.

**Validates: Requirements 3.7**

---

### Property 14: Deleting a task removes it from list and storage

*For any* task list and any task in that list, calling `deleteTask` should decrease the list length by 1 and the deleted task's id should not appear in storage.

**Validates: Requirements 3.9**

---

### Property 15: Quick links storage round-trip

*For any* array of links, persisting them to storage and then loading from storage should produce an array with the same links (same ids, labels, and URLs).

**Validates: Requirements 4.1, 6.1**

---

### Property 16: Adding a valid link grows the list

*For any* link list and any valid label and URL (non-empty, starts with http:// or https://), calling `addLink` should increase the list length by exactly 1 and the new link should appear in storage.

**Validates: Requirements 4.2**

---

### Property 17: Invalid link submissions are rejected

*For any* link submission where the label is empty, the URL is empty, or the URL does not match `^https?://`, the submission should be rejected and the link list should remain unchanged.

**Validates: Requirements 4.3, 4.4**

---

### Property 18: Editing a link updates fields in storage

*For any* link and any valid new label and URL, calling `editLink` should update both fields in the in-memory list and in storage.

**Validates: Requirements 4.7**

---

### Property 19: Deleting a link removes it from list and storage

*For any* link list and any link in that list, calling `deleteLink` should decrease the list length by 1 and the deleted link's id should not appear in storage.

**Validates: Requirements 4.8**

---

### Property 20: Theme toggle is a round-trip

*For any* current theme ("light" or "dark"), toggling twice should return to the original theme. Toggling once should produce the opposite theme.

**Validates: Requirements 5.2**

---

### Property 21: Theme change persists to storage

*For any* theme toggle action, the new theme value should be written to storage immediately after the toggle.

**Validates: Requirements 5.3**

---

### Property 22: Malformed storage data produces safe defaults

*For any* malformed, corrupted, or absent storage value for any storage key, the initialization function for that component should return the component's default state without throwing an exception.

**Validates: Requirements 6.2**

---

## Error Handling

### Storage Errors

- **Missing data**: Each component's `load` function wraps `localStorage.getItem` in a try/catch. On `null` or parse failure, it returns the component's default state.
- **Malformed JSON**: `JSON.parse` errors are caught; defaults are returned.
- **Storage quota exceeded**: Write failures are caught and surfaced as a non-blocking UI notification.

### Validation Errors

- **Timer duration out of range**: Inline error message shown near the input; previous value retained.
- **Empty task label**: Submission silently blocked; input field retains focus.
- **Duplicate task label**: Inline error message shown; input field retains focus with current value.
- **Empty link field**: Inline error message shown near the offending field.
- **Invalid URL format**: Inline error message shown near the URL field.

### Timer Edge Cases

- **Timer reaches zero**: `clearInterval` called, `isRunning` set to `false`, `AudioContext` beep emitted (with graceful fallback if `AudioContext` is unavailable).
- **Page hidden while timer running**: Timer continues via `setInterval`; no special handling needed for this use case.

### Default Values

| Component | Default |
|-----------|---------|
| Tasks | `[]` |
| Links | `[]` |
| Session Duration | `25` minutes |
| Theme | `"light"` |

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- **Unit tests** verify specific examples, integration points, and edge cases
- **Property tests** verify universal correctness across all valid inputs

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript PBT library)

Each property-based test must:
- Run a minimum of **100 iterations**
- Include a comment tag referencing the design property:
  `// Feature: browser-startpage, Property N: <property_text>`
- Be implemented as a **single test per property**

**Properties to implement as PBT tests:**

| Property | Test Description |
|----------|-----------------|
| P1 | Generate random seconds [0,7200], verify MM:SS format |
| P2 | Generate random hours [0,23], verify correct greeting |
| P3 | Generate random Date objects, verify formatted string contains day/month/year |
| P4 | Generate random timer states, verify reset sets remainingSeconds = sessionDuration * 60 |
| P5 | Generate integers inside and outside [1,120], verify validation accepts/rejects correctly |
| P6 | Generate valid durations, save and reload, verify round-trip |
| P7 | Simulate countdown to 0, verify isRunning = false |
| P8 | Generate random task arrays, persist and reload, verify round-trip |
| P9 | Generate valid task labels, verify list grows by 1 |
| P10 | Generate task lists with duplicates (varying case), verify rejection |
| P11 | Generate whitespace-only strings, verify rejection |
| P12 | Generate tasks, toggle twice, verify original state restored |
| P13 | Generate tasks and valid new labels, verify edit updates storage |
| P14 | Generate task lists, delete random task, verify removal |
| P15 | Generate random link arrays, persist and reload, verify round-trip |
| P16 | Generate valid labels and URLs, verify list grows by 1 |
| P17 | Generate invalid submissions (empty fields, bad URLs), verify rejection |
| P18 | Generate links and valid new fields, verify edit updates storage |
| P19 | Generate link lists, delete random link, verify removal |
| P20 | Generate theme states, toggle twice, verify round-trip |
| P21 | Generate theme toggles, verify storage updated |
| P22 | Generate malformed/null storage values, verify defaults returned without error |

### Unit Tests

Unit tests focus on:
- **Specific examples**: Verify exact boundary values (e.g., hour=5 → "Good morning", hour=4 → "Good night")
- **Integration**: Verify that component initialization reads from storage correctly on page load
- **Edge cases**: Timer at exactly 00:00, task list with exactly one item being deleted, URL with uppercase HTTP://

**Example unit test cases:**
- `formatTime(0)` → `"00:00"`
- `formatTime(3661)` → `"61:01"`
- `getGreeting(5)` → `"Good morning"` (boundary)
- `getGreeting(4)` → `"Good night"` (boundary)
- `getGreeting(11)` → `"Good morning"` (boundary)
- `getGreeting(12)` → `"Good afternoon"` (boundary)
- `addTask("")` → rejected
- `addTask("  ")` → rejected
- Default theme when storage is empty → `"light"`
- `setDuration(1)` → accepted (lower boundary)
- `setDuration(120)` → accepted (upper boundary)
- `setDuration(0)` → rejected
- `setDuration(121)` → rejected

### Test File Structure

```
tests/
├── greeting.test.js      # P1, P2, P3 + unit tests
├── timer.test.js         # P4, P5, P6, P7 + unit tests
├── todo.test.js          # P8–P14 + unit tests
├── links.test.js         # P15–P19 + unit tests
├── theme.test.js         # P20, P21 + unit tests
└── storage.test.js       # P22 + unit tests
```

### Test Runner

**Vitest** (compatible with fast-check, zero-config for vanilla JS projects)

Run tests with:
```bash
npx vitest --run
```
