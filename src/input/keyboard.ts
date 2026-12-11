// Tracks which keys are held, plus one-shot "pressed" handlers. Keys are stored lower-cased
// (e.key), so Shift+W still reads as 'w'.
const held = new Set<string>();
const pressHandlers = new Map<string, Set<() => void>>();

/** Keys the game uses that the browser would otherwise act on (scrolling, pressing focused buttons). */
const CAPTURED_KEYS = new Set([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (CAPTURED_KEYS.has(key)) e.preventDefault();
  if (!e.repeat) pressHandlers.get(key)?.forEach((handler) => handler());
  held.add(key);
});

window.addEventListener('keyup', (e) => {
  const key = e.key.toLowerCase();
  if (CAPTURED_KEYS.has(key)) e.preventDefault();
  held.delete(key);
});

// Without this, a key released while the tab is unfocused stays "held" forever.
window.addEventListener('blur', () => {
  held.clear();
});

export function isKeyDown(key: string): boolean {
  return held.has(key);
}

/** Calls `handler` each time `key` goes down (not on auto-repeat). Returns an unsubscribe function. */
export function onKeyPress(key: string, handler: () => void): () => void {
  const handlers = pressHandlers.get(key) ?? new Set();
  handlers.add(handler);
  pressHandlers.set(key, handlers);
  return () => handlers.delete(handler);
}
