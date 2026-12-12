import { CanvasTexture, SRGBColorSpace } from 'three';
import type { PopupKind } from '../../game/popups';

// The canvas texture behind one score pop-up: bold text with a dark outline so it reads against
// snow and sky alike. Redrawn in place whenever its slot shows a new label.

export const LABEL_WIDTH = 512;
export const LABEL_HEIGHT = 128;
const FONT = `900 64px system-ui, -apple-system, 'Segoe UI', sans-serif`;
const COLORS: Record<PopupKind, string> = {
  points: '#ffd34d',
  time: '#7fe3ff',
  clean: '#86ff8f',
};

export function createLabelTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = LABEL_WIDTH;
  canvas.height = LABEL_HEIGHT;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function drawLabel(texture: CanvasTexture, text: string, kind: PopupKind): void {
  const canvas = texture.image as HTMLCanvasElement;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.clearRect(0, 0, LABEL_WIDTH, LABEL_HEIGHT);
  context.font = FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.lineJoin = 'round';
  context.lineWidth = 12;
  context.strokeStyle = 'rgba(20, 24, 32, 0.85)';
  context.strokeText(text, LABEL_WIDTH / 2, LABEL_HEIGHT / 2);
  context.fillStyle = COLORS[kind];
  context.fillText(text, LABEL_WIDTH / 2, LABEL_HEIGHT / 2);
  texture.needsUpdate = true;
}
