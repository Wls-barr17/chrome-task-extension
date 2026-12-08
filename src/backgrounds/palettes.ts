import type { BgPalette } from '../types';

export interface Palette {
  /** Fondo casi negro, teñido con el color principal. */
  ground: string;
  /** Colores de trazo, del principal al acento. */
  colors: string[];
}

export const PALETTES: Record<BgPalette, Palette> = {
  green: { ground: '#030a06', colors: ['#00ff88', '#00c46a', '#b6ffd8', '#2bd9ff'] },
  blue: { ground: '#02050d', colors: ['#2f8cff', '#00d0ff', '#9cc8ff', '#5b5bff'] },
  red: { ground: '#0c0204', colors: ['#ff2a4d', '#ff7a45', '#ffb3c0', '#c8002d'] },
  yellow: { ground: '#0b0902', colors: ['#ffd60a', '#ffaa00', '#fff3a8', '#ff7b00'] },
  purple: { ground: '#07030d', colors: ['#b44dff', '#ff4dd2', '#dcb3ff', '#6a3dff'] },
  rainbow: { ground: '#050507', colors: ['#ff2a4d', '#ffd60a', '#00ff88', '#2f8cff', '#b44dff'] },
};
