import { PICTURE_CONFIG } from "@/constants/config";

// The pitch lines of PitchMarkings, in the same 300 x 400 box. Shared by the line-up picture,
// drawn on a canvas in the browser, and the plan link's preview picture, drawn on the server.
export const PITCH_BOX = { w: 300, h: 400 } as const;

export const PITCH_LINES = {
  rects: [
    [10, 10, 280, 380],
    [66, 10, 168, 62],
    [112, 10, 76, 24],
    [66, 328, 168, 62],
    [112, 366, 76, 24],
  ],
  halfway: [10, 200, 290, 200],
  circle: [150, 200, 42],
  spot: [150, 200, 2.5],
} as const;

/** Players sit in this share of the pitch height, from this offset, so the keeper's name stays on it. */
export const PLAYER_SPAN = 0.88;
export const PLAYER_OFFSET = 0.03;

/** Where a position (x and y from 0 to 100, y towards goal) sits on a pitch of this size, from its top left. */
export function pitchPoint(s: { readonly x: number; readonly y: number }, width: number, height: number) {
  return { x: (s.x / 100) * width, y: height * (PLAYER_OFFSET + PLAYER_SPAN * ((100 - s.y) / 100)) };
}

/** A hex colour at this opacity, as rgba(). */
export function hexAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Pitch lines are the kit colour at a low opacity, like --line on the board. */
export const pitchLineColour = (kit: string) => hexAlpha(kit, PICTURE_CONFIG.lineAlpha);
