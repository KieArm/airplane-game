import { useEffect } from 'react';
import { onGamepadPress } from '../../input/gamepad';

// Menus with a controller: up / down (or left / right) moves a highlight through the open menu's
// buttons, switches and links, A presses the highlighted one, B presses Back. The menu panel is
// found by its data-menu attribute, so every menu screen works without wiring of its own.

/** Class on the highlighted item (or the label around a switch); styled in index.css. */
const HIGHLIGHT = 'pad-focus';
const ITEMS = 'button:not([disabled]), input:not([disabled]), a[href]';

let highlighted: HTMLElement | null = null;

function menuItems(): HTMLElement[] {
  const menu = document.querySelector('[data-menu]');
  return menu ? [...menu.querySelectorAll<HTMLElement>(ITEMS)] : [];
}

/** The element that shows the highlight: a switch's input is invisible, so its label does. */
function marker(item: HTMLElement): HTMLElement {
  return item.closest<HTMLElement>('label') ?? item;
}

function highlight(item: HTMLElement | null): void {
  if (highlighted) marker(highlighted).classList.remove(HIGHLIGHT);
  highlighted = item;
  if (!item) return;
  marker(item).classList.add(HIGHLIGHT);
  item.scrollIntoView({ block: 'nearest' });
}

/** The highlighted item, if it's still in the open menu. */
function current(items: HTMLElement[]): HTMLElement | null {
  return highlighted && items.includes(highlighted) ? highlighted : null;
}

function move(step: number): void {
  const items = menuItems();
  if (items.length === 0) return;
  const now = current(items);
  // The first press after a menu opens just shows the highlight on its first item.
  if (!now) return highlight(items[0]);
  highlight(items[(items.indexOf(now) + step + items.length) % items.length]);
}

function press(): void {
  const items = menuItems();
  const item = current(items) ?? items[0];
  if (!item) return;
  item.click();
  // If that opened another screen, carry the highlight over to its first item.
  requestAnimationFrame(() => {
    const next = menuItems();
    if (!current(next) && next.length > 0) highlight(next[0]);
  });
}

function back(): void {
  const backButton = menuItems().find((item) => item.tagName === 'BUTTON' && item.textContent?.trim().toLowerCase() === 'back');
  if (backButton) {
    highlighted = backButton;
    press();
  }
}

/** Lets the controller drive whichever menu is open. Mount once, while menus can be shown. */
export function useGamepadMenu(): void {
  useEffect(() => {
    const unsubscribe = [
      onGamepadPress('up', () => move(-1)),
      onGamepadPress('left', () => move(-1)),
      onGamepadPress('down', () => move(1)),
      onGamepadPress('right', () => move(1)),
      onGamepadPress('a', press),
      onGamepadPress('b', back),
    ];
    // A mouse click hides the controller's highlight; the next pad press brings it back.
    const clear = () => highlight(null);
    window.addEventListener('pointerdown', clear);
    return () => {
      unsubscribe.forEach((stop) => stop());
      window.removeEventListener('pointerdown', clear);
      highlight(null);
    };
  }, []);
}
