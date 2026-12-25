/**
 * COSMOS expedition route — single source of truth for the Journey Map.
 *
 * Stage 1 ships with the two destinations that drive the first transition.
 * Planned chapters are appended here as their sections are built.
 *
 * mapX / mapY are coordinates in the chart viewBox (1000 × 600);
 * railY is the row on the left rail (0–360).
 */
export const ROUTE = [
  {
    id: 'home',
    index: '00',
    label: 'Earth',
    coord: 'ORBIT · 1 AU',
    mapX: 190,
    mapY: 410,
    railY: 320,
  },
  {
    id: 'cosmos-journey',
    index: '01',
    label: 'Departure',
    coord: 'OUTBOUND · T+00:12',
    mapX: 680,
    mapY: 180,
    railY: 40,
  },
];

export const MAP_VIEW = { width: 1000, height: 600 };
export const MAP_PATH = 'M 190 410 C 330 392 468 268 680 180';
export const RAIL_VIEW = { width: 60, height: 360 };
export const RAIL_PATH = 'M 30 320 C 12 250 48 170 30 40';
