import { useEffect, useState } from 'react';

// How big to draw the HTML overlay for the current window. The HUD and menus are designed at
// 1280 x 720 and scaled as a whole (CSS zoom), so a phone gets the same layout smaller and a big
// monitor gets it a little larger. Touch controls are sized separately: they must stay big enough
// for a thumb.

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;

export interface UiScale {
  /** HUD panels: score, clock, speedometer, corner buttons, controls panel, ring marker. */
  hud: number;
  /** Menus, which stop shrinking earlier so their text stays readable. */
  menu: number;
  /** Touch stick and buttons, sized from the screen's height. */
  touch: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function measure(): UiScale {
  const fit = Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT);
  return {
    hud: clamp(fit, 0.55, 1.3),
    menu: clamp(fit, 0.7, 1.2),
    touch: clamp(window.innerHeight / 480, 0.65, 1),
  };
}

export function useUiScale(): UiScale {
  const [scale, setScale] = useState(measure);
  useEffect(() => {
    const update = () => setScale(measure());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return scale;
}
