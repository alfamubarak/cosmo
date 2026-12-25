/**
 * COSMOS expedition route — single source of truth for the Journey Map.
 *
 * A node is live when a matching section id exists in the document; entries
 * without one render as locked/planned until their section is built.
 *
 * mapX / mapY are coordinates in the chart viewBox (1000 × 600);
 * railX / railY are coordinates on the left rail (60 × 360).
 */
export const ROUTE = [
  {
    id: 'home',
    index: '00',
    label: 'Earth',
    coord: 'ORBIT · 1 AU',
    mapX: 105,
    mapY: 500,
    railX: 30,
    railY: 332,
  },
  {
    id: 'cosmos-journey',
    index: '01',
    label: 'Departure',
    coord: 'OUTBOUND · T+00:12',
    mapX: 200,
    mapY: 450,
    railX: 24,
    railY: 292,
  },
  {
    id: 'galaxies',
    index: '02',
    label: 'Cosmic Journey',
    coord: 'NEBULAE · GALAXIES · DEEP SPACE',
    mapX: 310,
    mapY: 400,
    railX: 36,
    railY: 252,
  },
  {
    id: 'solar-system',
    index: '03',
    label: 'Solar System',
    coord: 'SOL · 8 WORLDS · ARTISTIC SCALE',
    mapX: 420,
    mapY: 350,
    railX: 26,
    railY: 212,
  },
  {
    id: 'planets',
    index: '04',
    label: 'Planets',
    coord: 'PLANET EXPLORER · PLANNED',
    mapX: 530,
    mapY: 300,
    railX: 34,
    railY: 172,
  },
  {
    id: 'missions',
    index: '05',
    label: 'Missions',
    coord: 'HUMAN EXPLORATION · PLANNED',
    mapX: 630,
    mapY: 250,
    railX: 25,
    railY: 132,
  },
  {
    id: 'deep-space',
    index: '06',
    label: 'Deep Space',
    coord: 'EVENT HORIZON · PLANNED',
    mapX: 720,
    mapY: 195,
    railX: 35,
    railY: 90,
  },
  {
    id: 'beyond',
    index: '07',
    label: 'Beyond',
    coord: 'FINAL TRANSMISSION · PLANNED',
    mapX: 780,
    mapY: 130,
    railX: 30,
    railY: 42,
  },
];

export const MAP_VIEW = { width: 1000, height: 600 };
export const RAIL_VIEW = { width: 60, height: 360 };
