# Requirements Document

## Introduction

A browser startpage / new tab dashboard built with plain HTML, CSS, and Vanilla JavaScript. All data is stored client-side using the Local Storage API. The dashboard provides a greeting with live time and date, a configurable Pomodoro focus timer, a to-do list, and a quick-links panel. It supports light and dark themes and requires no backend or build tooling.

## Glossary

- **Dashboard**: The single-page web application rendered as the browser startpage or new tab page.
- **Storage**: The browser's Local Storage API used to persist all user data.
- **Greeting_Widget**: The UI component that displays the current time, date, and a time-of-day greeting.
- **Timer**: The Pomodoro-style countdown timer component.
- **Todo_List**: The UI component that manages the user's task list.
- **Task**: A single to-do item with a text label and a completion state.
- **Quick_Links**: The UI component that displays user-defined shortcut buttons to external URLs.
- **Link**: A single quick-link entry consisting of a label and a URL.
- **Theme**: The visual color scheme of the Dashboard, either "light" or "dark".
- **Session_Duration**: The configurable countdown duration for the Timer, expressed in whole minutes.

---

## Requirements

### Requirement 1: Live Greeting

**User Story:** As a user, I want to see the current time, date, and a contextual greeting when I open a new tab, so that I am immediately oriented to the time of day.

#### Acceptance Criteria

1. THE Greeting_Widget SHALL display the current time updated every second.
2. THE Greeting_Widget SHALL display the current date in a human-readable format (e.g., "Monday, July 14 2025").
3. WHEN the current hour is between 05:00 and 11:59, THE Greeting_Widget SHALL display the greeting "Good morning".
4. WHEN the current hour is between 12:00 and 17:59, THE Greeting_Widget SHALL display the greeting "Good afternoon".
5. WHEN the current hour is between 18:00 and 21:59, THE Greeting_Widget SHALL display the greeting "Good evening".
6. WHEN the current hour is between 22:00 and 04:59, THE Greeting_Widget SHALL display the greeting "Good night".

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a configurable countdown timer with start, stop, and reset controls, so that I can manage focused work sessions.

#### Acceptance Criteria

1. THE Timer SHALL display the remaining time in MM:SS format.
2. WHEN the Dashboard loads, THE Timer SHALL initialise the countdown to the stored Session_Duration.
3. WHEN the user activates the start control, THE Timer SHALL begin counting down one second per second.
4. WHEN the user activates the stop control, THE Timer SHALL pause the countdown without resetting it.
5. WHEN the user activates the reset control, THE Timer SHALL restore the countdown to the current Session_Duration.
6. WHEN the countdown reaches 00:00, THE Timer SHALL stop automatically and emit an audible alert.
7. WHEN the user sets a new Session_Duration, THE Timer SHALL accept whole-minute values between 1 and 120 inclusive.
8. WHEN the user saves a new Session_Duration, THE Timer SHALL persist the value to Storage and reset the countdown to the new duration.
9. IF the user enters a Session_Duration outside the range 1–120, THEN THE Timer SHALL display a validation error and retain the previous Session_Duration.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, and delete tasks that persist across sessions, so that I can track my work without losing progress on refresh.

#### Acceptance Criteria

1. THE Todo_List SHALL load all Tasks from Storage on Dashboard initialisation.
2. WHEN the user submits a new Task label, THE Todo_List SHALL add the Task to the list and persist the updated list to Storage.
3. IF the user submits a Task label that is identical (case-insensitive) to an existing Task label, THEN THE Todo_List SHALL reject the submission and display a duplicate-entry message.
4. IF the user submits an empty Task label, THEN THE Todo_List SHALL reject the submission without adding a Task.
5. WHEN the user marks a Task as done, THE Todo_List SHALL toggle the Task's completion state and persist the updated list to Storage.
6. WHEN the user activates the edit control for a Task, THE Todo_List SHALL allow the user to modify the Task label inline.
7. WHEN the user saves an edited Task label, THE Todo_List SHALL update the Task and persist the updated list to Storage.
8. IF the user saves an edited Task label that is identical (case-insensitive) to another existing Task label, THEN THE Todo_List SHALL reject the edit and display a duplicate-entry message.
9. WHEN the user activates the delete control for a Task, THE Todo_List SHALL remove the Task and persist the updated list to Storage.
10. THE Todo_List SHALL visually distinguish completed Tasks from incomplete Tasks.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to add, edit, and delete shortcut buttons to my favourite websites, so that I can navigate quickly from the new tab page.

#### Acceptance Criteria

1. THE Quick_Links SHALL load all Links from Storage on Dashboard initialisation.
2. WHEN the user submits a new Link with a label and a URL, THE Quick_Links SHALL add the Link and persist the updated list to Storage.
3. IF the user submits a Link with an empty label or an empty URL, THEN THE Quick_Links SHALL reject the submission and display a validation error.
4. IF the user submits a Link whose URL does not begin with "http://" or "https://", THEN THE Quick_Links SHALL reject the submission and display a URL format error.
5. WHEN the user activates a Link button, THE Quick_Links SHALL open the associated URL in a new browser tab.
6. WHEN the user activates the edit control for a Link, THE Quick_Links SHALL allow the user to modify the Link's label and URL.
7. WHEN the user saves an edited Link, THE Quick_Links SHALL update the Link and persist the updated list to Storage.
8. WHEN the user activates the delete control for a Link, THE Quick_Links SHALL remove the Link and persist the updated list to Storage.

---

### Requirement 5: Theme Switching

**User Story:** As a user, I want to toggle between light and dark themes, so that the Dashboard suits my environment and preference.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a light Theme by default when no Theme preference is stored.
2. WHEN the user activates the theme toggle control, THE Dashboard SHALL switch between the light and dark Theme.
3. WHEN the Theme changes, THE Dashboard SHALL persist the selected Theme to Storage.
4. WHEN the Dashboard loads, THE Dashboard SHALL restore the Theme from Storage before rendering visible content, preventing a flash of the wrong theme.

---

### Requirement 6: Data Persistence

**User Story:** As a user, I want all my settings and data to survive page refreshes and browser restarts, so that I never have to re-enter information.

#### Acceptance Criteria

1. THE Storage SHALL persist Tasks, Links, Session_Duration, and Theme across page reloads.
2. WHEN Storage data is absent or malformed, THE Dashboard SHALL initialise each component with safe default values without throwing an error.
3. THE Dashboard SHALL store all data exclusively in the browser's Local Storage API with no external network requests for data persistence.

---

### Requirement 7: Layout and Visual Design

**User Story:** As a user, I want a clean, readable, and responsive layout, so that the Dashboard is comfortable to use on any screen size.

#### Acceptance Criteria

1. THE Dashboard SHALL render all widgets in a single HTML file with one linked CSS file and one linked JavaScript file.
2. THE Dashboard SHALL present a clear visual hierarchy with the Greeting_Widget as the primary focal point.
3. WHILE the viewport width is 768 px or wider, THE Dashboard SHALL display widgets in a multi-column grid layout.
4. WHILE the viewport width is below 768 px, THE Dashboard SHALL display widgets in a single-column stacked layout.
5. THE Dashboard SHALL use a legible base font size of at least 16 px for body text.
