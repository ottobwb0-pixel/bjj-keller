import type { IconId } from '../data/types.ts'

/** Einfache Strichsymbole, 32 x 32. Pfeile zeigen die Bewegungsrichtung. */
const paths: Record<IconId | 'camera' | 'pause' | 'lockSmall', string> = {
  grip: '<path d="M9 15v-4a2 2 0 0 1 4 0V9a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v7a8 8 0 0 1-8 8h-2a7 7 0 0 1-7-7v-3a2 2 0 0 1 4-1v3"/>',
  down: '<path d="M16 5v15M9 14l7 7 7-7M7 27h18"/>',
  up: '<path d="M16 27V12M9 18l7-7 7 7M7 5h18"/>',
  hook: '<path d="M8 6v10a8 8 0 0 0 16 0V9M19 13l5-5 5 5"/>',
  pull: '<path d="M27 8H15a7 7 0 0 0-7 7v11M3 21l5 5 5-5M18 26h10"/>',
  snap: '<circle cx="20" cy="8" r="4"/><path d="M7 5v14M2 14l5 5 5-5M16 15c-1 5-2 7-5 11M20 16l6 10"/>',
  drag: '<path d="M4 11h17a5 5 0 0 1 0 10H9M14 16l-5 5 5 5"/>',
  lock: '<path d="M16 5a11 11 0 1 0 10 6.500M13 16l3 3 3-3"/><circle cx="16" cy="16" r="5"/>',
  around: '<circle cx="16" cy="17" r="3.500"/><path d="M16 27A10 10 0 1 1 26 17M22 13l4 4 4-4"/>',
  tilt: '<path d="M9 27 20 7M5 27h20M22 14c3 2 5 5 5 8M23 20l4 3 3-4"/><circle cx="21.500" cy="5" r="2"/>',
  release: '<path d="M12 16H3M7 12l-4 4 4 4M20 16h9M25 12l4 4-4 4M16 6v20"/>',
  shot: '<path d="M4 8c3 9 9 13 22 13M20 15l6 6-6 6"/><circle cx="6" cy="5" r="2"/>',
  leg: '<path d="M12 4v10l5 6v7h6M23 8c-5 0-9 3-9 7M11 22l-6 3"/>',
  sweepLeg: '<path d="M17 4v14l-5 8M4 20c5 7 14 8 22 2M20 20l7 1-1 7"/>',
  lift: '<path d="M6 27h20M10 21c0-5 12-5 12 0M16 15V4M11 9l5-5 5 5"/>',
  mat: '<path d="M4 25h24M7 8c9-3 15 1 15 11M16 14l6 6 5-6"/>',
  camera: '<path d="M4 10h6l2-3h8l2 3h6v15H4z"/><circle cx="16" cy="17" r="5"/>',
  pause: '<path d="M11 7v18M21 7v18"/>',
  lockSmall: '<rect x="7" y="14" width="18" height="13" rx="2"/><path d="M11 14v-4a5 5 0 0 1 10 0v4"/>',
}

export const icon = (id: keyof typeof paths): string =>
  `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id]}</svg>`
