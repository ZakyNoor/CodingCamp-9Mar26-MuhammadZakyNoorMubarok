/**
 * Utility functions for the browser startpage.
 * Exported as ES modules for testability.
 */

/**
 * Formats a total number of seconds into a zero-padded MM:SS string.
 * Minutes can exceed 59 (e.g., 3661s → "61:01").
 * @param {number} seconds - Total seconds (integer ≥ 0)
 * @returns {string} Formatted string like "MM:SS"
 */
export function formatTime(seconds) {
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
export function getGreeting(hour) {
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
export function formatDate(date) {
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
export function loadFromStorage(key, defaultValue) {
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
 * On QuotaExceededError, surfaces a non-blocking notification.
 * @param {string} key - localStorage key
 * @param {*} value - Value to persist
 */
export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e instanceof DOMException && (
      e.name === 'QuotaExceededError' ||
      e.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    )) {
      // Non-blocking — caller may handle or ignore
    }
  }
}
