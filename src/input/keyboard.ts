// Tracks which keys are held. Keys are stored lower-cased (e.key), so Shift+W still reads as 'w'.
const held = new Set<string>();

window.addEventListener('keydown', (e) => {
  held.add(e.key.toLowerCase());
});

window.addEventListener('keyup', (e) => {
  held.delete(e.key.toLowerCase());
});

// Without this, a key released while the tab is unfocused stays "held" forever.
window.addEventListener('blur', () => {
  held.clear();
});

export function isKeyDown(key: string): boolean {
  return held.has(key);
}
