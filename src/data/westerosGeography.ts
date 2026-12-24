import { TerrainType } from '../types/game';
import type { RegionPreset } from './mapGeometry';

export interface WesterosProvinceTemplate {
  id: string;
  name: string;
  duchyId: string;
  duchyName: string;
  deJureKingdomId: string;
  deJureKingdom: string;
  deJureEmpireId: string;
  deJureEmpireName: string;
  terrain: TerrainType;
  isCoastal: boolean;
  /** World coordinates directly inside the 1000×620 SVG viewport */
  xy: [number, number];
  neighbors: string[];
}

/**
 * Hand-drawn SVG continent silhouette for Westeros (centered around x=490 so the
 * full Seven Kingdoms frame cleanly on both portrait mobile screens and widescreen desktop),
 * plus a decorative sliver of western Essos across the Narrow Sea.
 */
export const WESTEROS_LAND_PATH =
  // Main Westeros landmass (counter-clockwise from Lands Beyond the Wall -> Dorne -> Sunset Coast -> North)
  'M 412,24 L 468,18 L 542,22 L 598,38 L 622,66 L 605,94 L 580,104 L 586,120 L 616,134 L 622,158 L 602,178 L 575,188 L 580,206 L 598,218 L 596,242 L 576,256 L 552,262 L 538,278 L 556,288 L 614,284 L 664,296 L 680,318 L 656,334 L 618,340 L 608,358 L 626,374 L 624,400 L 612,424 L 594,438 L 604,458 L 624,480 L 608,504 L 578,510 L 560,522 L 578,536 L 642,542 L 664,562 L 638,582 L 580,588 L 516,584 L 468,576 L 434,588 L 398,578 L 372,548 L 368,512 L 386,482 L 380,454 L 352,438 L 342,404 L 354,376 L 382,360 L 384,344 L 346,336 L 336,314 L 358,292 L 398,284 L 412,268 L 410,248 L 392,232 L 376,204 L 362,174 L 372,140 L 398,116 L 392,94 L 400,66 Z ' +
  // Iron Islands (Pyke, Great Wyk, Harlaw)
  'M 328,334 L 344,326 L 356,338 L 346,356 L 328,352 Z ' +
  'M 310,350 L 322,344 L 328,360 L 316,368 L 306,360 Z ' +
  // Dragonstone Island
  'M 628,402 L 646,396 L 656,410 L 644,424 L 628,418 Z ' +
  // Tarth (Evenfall)
  'M 632,472 L 648,468 L 654,486 L 638,494 L 628,484 Z ' +
  // The Arbor
  'M 362,576 L 382,572 L 390,588 L 372,598 L 356,590 Z ' +
  // Bear Island
  'M 366,104 L 382,98 L 390,112 L 378,124 L 364,116 Z';

/** Decorative unplayable western edge of Essos across the Narrow Sea */
export const ESSOS_COAST_PATH =
  'M 998,90 L 930,104 L 876,128 L 832,168 L 818,214 L 844,264 L 836,320 L 814,368 L 792,418 L 810,468 L 842,506 L 882,538 L 932,578 L 998,596 Z';

/** The Wall — sheer blue-white glacial barrier across the far North */
export const WESTEROS_WALL_PATH = 'M 398,104 L 456,102 L 516,100 L 580,104';

export const WESTEROS_RIVERS: [number, number][][] = [
  // White Knife (North)
  [[476, 178], [506, 206], [534, 224], [552, 240]],
  // Trident: Green Fork, Red Fork, Blue Fork -> Bay of Crabs
  [[462, 290], [478, 326], [504, 348], [548, 358], [574, 366]],
  [[424, 348], [462, 352], [504, 348]],
  [[438, 316], [468, 336], [504, 348]],
  // Blackwater Rush
  [[472, 412], [520, 418], [568, 424], [596, 426]],
  // The Mander (Reach)
  [[498, 456], [456, 474], [412, 492], [382, 498]],
  // Honeywine (Oldtown)
  [[416, 520], [404, 548]],
  // Greenblood (Dorne)
  [[522, 558], [578, 560], [634, 562]],
];

export const WESTEROS_MOUNTAINS: { x: number; y: number }[] = [
  // Frostfangs (Beyond the Wall)
  { x: 428, y: 54 }, { x: 444, y: 46 }, { x: 458, y: 60 },
  // Mountains of the Moon (The Vale)
  { x: 562, y: 314 }, { x: 576, y: 306 }, { x: 588, y: 320 }, { x: 568, y: 332 },
  // Westerlands Crags
  { x: 404, y: 382 }, { x: 416, y: 396 }, { x: 398, y: 410 },
  // Red Mountains of Dorne
  { x: 492, y: 534 }, { x: 512, y: 530 }, { x: 534, y: 534 }, { x: 552, y: 540 },
];

export const WESTEROS_SEA_LABELS: { label: string; x: number; y: number; size: number }[] = [
  { label: 'SUNSET SEA', x: 245, y: 410, size: 9.2 },
  { label: 'SHIVERING SEA', x: 705, y: 155, size: 8.4 },
  { label: 'NARROW SEA', x: 722, y: 385, size: 8.8 },
  { label: 'SUMMER SEA', x: 515, y: 610, size: 8.6 },
  { label: "IRONMAN'S BAY", x: 300, y: 308, size: 6.4 },
  { label: 'THE BITE', x: 606, y: 264, size: 6.2 },
  { label: 'BLACKWATER BAY', x: 668, y: 432, size: 6.0 },
  { label: 'SEA OF DORNE', x: 616, y: 525, size: 6.0 },
];

export const WESTEROS_REGION_PRESETS: RegionPreset[] = [
  { id: 'world', label: 'Seven Kingdoms', centerLonLat: [495, 320], zoom: 1.05 },
  { id: 'wall', label: 'The Wall & Beyond', centerLonLat: [490, 95], zoom: 2.35 },
  { id: 'north', label: 'The North', centerLonLat: [485, 195], zoom: 2.0 },
  { id: 'riverlands', label: 'Riverlands', centerLonLat: [485, 345], zoom: 2.65 },
  { id: 'vale', label: 'The Vale', centerLonLat: [595, 325], zoom: 2.75 },
  { id: 'iron', label: 'Iron Islands', centerLonLat: [338, 348], zoom: 3.3 },
  { id: 'westerlands', label: 'Westerlands', centerLonLat: [398, 412], zoom: 2.7 },
  { id: 'crownlands', label: "King's Landing", centerLonLat: [590, 418], zoom: 2.85 },
  { id: 'reach', label: 'The Reach', centerLonLat: [445, 505], zoom: 2.35 },
  { id: 'stormlands', label: 'Stormlands', centerLonLat: [575, 488], zoom: 2.6 },
  { id: 'dorne', label: 'Dorne', centerLonLat: [555, 560], zoom: 2.6 },
];

/** Compatible minimal projection wrapper mapping [x, y] directly into the 1000×620 canvas */
export const WESTEROS_PROJECTION = Object.assign(
  (pt: [number, number]): [number, number] => [pt[0], pt[1]],
  {
    invert: (pt: [number, number]): [number, number] => [pt[0], pt[1]],
  }
) as unknown as import('d3-geo').GeoProjection;

export const WESTEROS_PROVINCES: WesterosProvinceTemplate[] = [
  // ================= BEYOND THE WALL (Empire 2: emp_beyond_wall) =================
  {
    id: 'ws_haunted_forest', name: 'Haunted Forest', duchyId: 'ws_d_wildlings', duchyName: 'Lands Beyond the Wall',
    deJureKingdomId: 'ws_k_free_folk', deJureKingdom: 'Beyond the Wall',
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'forest', isCoastal: false, xy: [500, 74],
    neighbors: ['ws_thenn', 'ws_hardhome', 'ws_frostfangs', 'ws_castle_black'],
  },
  {
    id: 'ws_thenn', name: 'Valley of Thenn', duchyId: 'ws_d_wildlings', duchyName: 'Lands Beyond the Wall',
    deJureKingdomId: 'ws_k_free_folk', deJureKingdom: 'Beyond the Wall',
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'mountains', isCoastal: true, xy: [512, 38],
    neighbors: ['ws_haunted_forest', 'ws_hardhome', 'ws_frostfangs'],
  },
  {
    id: 'ws_frostfangs', name: 'Frostfangs', duchyId: 'ws_d_wildlings', duchyName: 'Lands Beyond the Wall',
    deJureKingdomId: 'ws_k_free_folk', deJureKingdom: 'Beyond the Wall',
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'mountains', isCoastal: true, xy: [432, 60],
    neighbors: ['ws_thenn', 'ws_haunted_forest', 'ws_shadow_tower'],
  },
  {
    id: 'ws_hardhome', name: 'Hardhome', duchyId: 'ws_d_wildlings', duchyName: 'Lands Beyond the Wall',
    deJureKingdomId: 'ws_k_free_folk', deJureKingdom: 'Beyond the Wall',
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'coast', isCoastal: true, xy: [576, 62],
    neighbors: ['ws_thenn', 'ws_haunted_forest', 'ws_eastwatch'],
  },

  // ================= THE NIGHT'S WATCH (Iron Throne frontier watch) =================
  {
    id: 'ws_castle_black', name: 'Castle Black', duchyId: 'ws_d_wall', duchyName: "The Gift & The Wall",
    deJureKingdomId: 'ws_k_nights_watch', deJureKingdom: "The Night's Watch",
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'hills', isCoastal: false, xy: [492, 114],
    neighbors: ['ws_haunted_forest', 'ws_shadow_tower', 'ws_eastwatch', 'ws_last_hearth', 'ws_winterfell'],
  },
  {
    id: 'ws_shadow_tower', name: 'Shadow Tower', duchyId: 'ws_d_wall', duchyName: "The Gift & The Wall",
    deJureKingdomId: 'ws_k_nights_watch', deJureKingdom: "The Night's Watch",
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'mountains', isCoastal: true, xy: [426, 116],
    neighbors: ['ws_frostfangs', 'ws_castle_black', 'ws_bear_island', 'ws_winterfell'],
  },
  {
    id: 'ws_eastwatch', name: 'Eastwatch-by-the-Sea', duchyId: 'ws_d_wall', duchyName: "The Gift & The Wall",
    deJureKingdomId: 'ws_k_nights_watch', deJureKingdom: "The Night's Watch",
    deJureEmpireId: 'emp_beyond_wall', deJureEmpireName: 'The True North',
    terrain: 'coast', isCoastal: true, xy: [558, 118],
    neighbors: ['ws_hardhome', 'ws_castle_black', 'ws_last_hearth', 'ws_karhold'],
  },

  // ================= THE NORTH (House Stark) =================
  {
    id: 'ws_winterfell', name: 'Winterfell', duchyId: 'ws_d_winterfell', duchyName: 'Winterfell & Wolfswood',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [466, 174],
    neighbors: ['ws_castle_black', 'ws_shadow_tower', 'ws_bear_island', 'ws_deepwood', 'ws_dreadfort', 'ws_white_harbor', 'ws_torrhens_sq'],
  },
  {
    id: 'ws_deepwood', name: 'Deepwood Motte', duchyId: 'ws_d_winterfell', duchyName: 'Winterfell & Wolfswood',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'forest', isCoastal: true, xy: [404, 170],
    neighbors: ['ws_bear_island', 'ws_winterfell', 'ws_torrhens_sq'],
  },
  {
    id: 'ws_bear_island', name: 'Bear Island', duchyId: 'ws_d_winterfell', duchyName: 'Winterfell & Wolfswood',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [380, 116],
    neighbors: ['ws_shadow_tower', 'ws_deepwood', 'ws_winterfell'],
  },
  {
    id: 'ws_last_hearth', name: 'Last Hearth', duchyId: 'ws_d_dreadfort', duchyName: 'Dreadfort & Umber Marches',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'forest', isCoastal: false, xy: [524, 152],
    neighbors: ['ws_castle_black', 'ws_eastwatch', 'ws_karhold', 'ws_dreadfort', 'ws_winterfell'],
  },
  {
    id: 'ws_karhold', name: 'Karhold', duchyId: 'ws_d_dreadfort', duchyName: 'Dreadfort & Umber Marches',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [584, 156],
    neighbors: ['ws_eastwatch', 'ws_last_hearth', 'ws_dreadfort'],
  },
  {
    id: 'ws_dreadfort', name: 'The Dreadfort', duchyId: 'ws_d_dreadfort', duchyName: 'Dreadfort & Umber Marches',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: true, xy: [544, 198],
    neighbors: ['ws_winterfell', 'ws_last_hearth', 'ws_karhold', 'ws_white_harbor'],
  },
  {
    id: 'ws_white_harbor', name: 'White Harbor', duchyId: 'ws_d_neck', duchyName: 'White Harbor & The Neck',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [518, 240],
    neighbors: ['ws_winterfell', 'ws_dreadfort', 'ws_moat_cailin', 'ws_torrhens_sq'],
  },
  {
    id: 'ws_torrhens_sq', name: "Torrhen's Square", duchyId: 'ws_d_neck', duchyName: 'White Harbor & The Neck',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: true, xy: [426, 226],
    neighbors: ['ws_deepwood', 'ws_winterfell', 'ws_white_harbor', 'ws_moat_cailin'],
  },
  {
    id: 'ws_moat_cailin', name: 'Greywater Watch', duchyId: 'ws_d_neck', duchyName: 'White Harbor & The Neck',
    deJureKingdomId: 'ws_k_north', deJureKingdom: 'The North',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'forest', isCoastal: true, xy: [472, 266],
    neighbors: ['ws_torrhens_sq', 'ws_white_harbor', 'ws_twins', 'ws_seagard'],
  },

  // ================= THE RIVERLANDS (House Tully) =================
  {
    id: 'ws_twins', name: 'The Twins', duchyId: 'ws_d_twins', duchyName: 'The Crossing & Seagard',
    deJureKingdomId: 'ws_k_riverlands', deJureKingdom: 'The Riverlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [466, 304],
    neighbors: ['ws_moat_cailin', 'ws_seagard', 'ws_riverrun', 'ws_harrenhal', 'ws_eyrie'],
  },
  {
    id: 'ws_seagard', name: 'Seagard', duchyId: 'ws_d_twins', duchyName: 'The Crossing & Seagard',
    deJureKingdomId: 'ws_k_riverlands', deJureKingdom: 'The Riverlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [396, 314],
    neighbors: ['ws_moat_cailin', 'ws_twins', 'ws_riverrun', 'ws_pyke'],
  },
  {
    id: 'ws_riverrun', name: 'Riverrun', duchyId: 'ws_d_trident', duchyName: 'Riverrun & The Trident',
    deJureKingdomId: 'ws_k_riverlands', deJureKingdom: 'The Riverlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [452, 348],
    neighbors: ['ws_seagard', 'ws_twins', 'ws_harrenhal', 'ws_golden_tooth', 'ws_stoney_sept'],
  },
  {
    id: 'ws_harrenhal', name: 'Harrenhal', duchyId: 'ws_d_trident', duchyName: 'Riverrun & The Trident',
    deJureKingdomId: 'ws_k_riverlands', deJureKingdom: 'The Riverlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [518, 358],
    neighbors: ['ws_twins', 'ws_riverrun', 'ws_stoney_sept', 'ws_kings_landing', 'ws_duskendale', 'ws_eyrie'],
  },
  {
    id: 'ws_stoney_sept', name: 'Stoney Sept', duchyId: 'ws_d_trident', duchyName: 'Riverrun & The Trident',
    deJureKingdomId: 'ws_k_riverlands', deJureKingdom: 'The Riverlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: false, xy: [464, 396],
    neighbors: ['ws_riverrun', 'ws_harrenhal', 'ws_golden_tooth', 'ws_goldengrove', 'ws_kings_landing'],
  },

  // ================= THE VALE (House Arryn) =================
  {
    id: 'ws_eyrie', name: 'The Eyrie', duchyId: 'ws_d_eyrie', duchyName: 'The Eyrie & Moon Mountains',
    deJureKingdomId: 'ws_k_vale', deJureKingdom: 'The Vale',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'mountains', isCoastal: false, xy: [574, 318],
    neighbors: ['ws_twins', 'ws_harrenhal', 'ws_fingers', 'ws_runestone', 'ws_gulltown'],
  },
  {
    id: 'ws_fingers', name: 'The Fingers', duchyId: 'ws_d_eyrie', duchyName: 'The Eyrie & Moon Mountains',
    deJureKingdomId: 'ws_k_vale', deJureKingdom: 'The Vale',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [638, 304],
    neighbors: ['ws_eyrie', 'ws_runestone'],
  },
  {
    id: 'ws_gulltown', name: 'Gulltown', duchyId: 'ws_d_runestone', duchyName: 'Gulltown & Runestone',
    deJureKingdomId: 'ws_k_vale', deJureKingdom: 'The Vale',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [604, 352],
    neighbors: ['ws_eyrie', 'ws_runestone', 'ws_duskendale'],
  },
  {
    id: 'ws_runestone', name: 'Runestone', duchyId: 'ws_d_runestone', duchyName: 'Gulltown & Runestone',
    deJureKingdomId: 'ws_k_vale', deJureKingdom: 'The Vale',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: true, xy: [642, 336],
    neighbors: ['ws_eyrie', 'ws_fingers', 'ws_gulltown'],
  },

  // ================= IRON ISLANDS (House Greyjoy) =================
  {
    id: 'ws_pyke', name: 'Pyke', duchyId: 'ws_d_iron_isles', duchyName: 'Pyke & Great Wyk',
    deJureKingdomId: 'ws_k_iron_islands', deJureKingdom: 'Iron Islands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [340, 340],
    neighbors: ['ws_seagard', 'ws_harlaw', 'ws_casterly_rock'],
  },
  {
    id: 'ws_harlaw', name: 'Harlaw', duchyId: 'ws_d_iron_isles', duchyName: 'Pyke & Great Wyk',
    deJureKingdomId: 'ws_k_iron_islands', deJureKingdom: 'Iron Islands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [316, 356],
    neighbors: ['ws_pyke', 'ws_casterly_rock'],
  },

  // ================= WESTERLANDS (House Lannister) =================
  {
    id: 'ws_casterly_rock', name: 'Casterly Rock', duchyId: 'ws_d_rock', duchyName: 'Casterly Rock & Lannisport',
    deJureKingdomId: 'ws_k_westerlands', deJureKingdom: 'The Westerlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: true, xy: [374, 396],
    neighbors: ['ws_pyke', 'ws_harlaw', 'ws_golden_tooth', 'ws_crakehall'],
  },
  {
    id: 'ws_golden_tooth', name: 'Golden Tooth', duchyId: 'ws_d_rock', duchyName: 'Casterly Rock & Lannisport',
    deJureKingdomId: 'ws_k_westerlands', deJureKingdom: 'The Westerlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'mountains', isCoastal: false, xy: [418, 386],
    neighbors: ['ws_casterly_rock', 'ws_riverrun', 'ws_stoney_sept', 'ws_crakehall'],
  },
  {
    id: 'ws_crakehall', name: 'Crakehall', duchyId: 'ws_d_rock', duchyName: 'Casterly Rock & Lannisport',
    deJureKingdomId: 'ws_k_westerlands', deJureKingdom: 'The Westerlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'forest', isCoastal: true, xy: [386, 434],
    neighbors: ['ws_casterly_rock', 'ws_golden_tooth', 'ws_goldengrove', 'ws_highgarden'],
  },

  // ================= CROWNLANDS (House Baratheon of King's Landing) =================
  {
    id: 'ws_kings_landing', name: "King's Landing", duchyId: 'ws_d_crown', duchyName: "King's Landing & Blackwater",
    deJureKingdomId: 'ws_k_crownlands', deJureKingdom: 'The Crownlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [586, 424],
    neighbors: ['ws_harrenhal', 'ws_stoney_sept', 'ws_duskendale', 'ws_dragonstone', 'ws_storms_end', 'ws_goldengrove'],
  },
  {
    id: 'ws_duskendale', name: 'Duskendale', duchyId: 'ws_d_crown', duchyName: "King's Landing & Blackwater",
    deJureKingdomId: 'ws_k_crownlands', deJureKingdom: 'The Crownlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [596, 388],
    neighbors: ['ws_harrenhal', 'ws_gulltown', 'ws_kings_landing', 'ws_dragonstone'],
  },
  {
    id: 'ws_dragonstone', name: 'Dragonstone', duchyId: 'ws_d_dragonstone', duchyName: 'Dragonstone & Narrow Sea',
    deJureKingdomId: 'ws_k_crownlands', deJureKingdom: 'The Crownlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'mountains', isCoastal: true, xy: [640, 410],
    neighbors: ['ws_duskendale', 'ws_kings_landing', 'ws_tarth'],
  },

  // ================= THE REACH (House Tyrell) =================
  {
    id: 'ws_highgarden', name: 'Highgarden', duchyId: 'ws_d_highgarden', duchyName: 'Highgarden & The Mander',
    deJureKingdomId: 'ws_k_reach', deJureKingdom: 'The Reach',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [446, 488],
    neighbors: ['ws_crakehall', 'ws_goldengrove', 'ws_horn_hill', 'ws_oldtown', 'ws_arbor'],
  },
  {
    id: 'ws_goldengrove', name: 'Goldengrove', duchyId: 'ws_d_highgarden', duchyName: 'Highgarden & The Mander',
    deJureKingdomId: 'ws_k_reach', deJureKingdom: 'The Reach',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'plains', isCoastal: false, xy: [466, 444],
    neighbors: ['ws_crakehall', 'ws_stoney_sept', 'ws_kings_landing', 'ws_highgarden', 'ws_blackhaven'],
  },
  {
    id: 'ws_horn_hill', name: 'Horn Hill', duchyId: 'ws_d_oldtown', duchyName: 'Oldtown & The Arbor',
    deJureKingdomId: 'ws_k_reach', deJureKingdom: 'The Reach',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'hills', isCoastal: false, xy: [464, 526],
    neighbors: ['ws_highgarden', 'ws_oldtown', 'ws_blackhaven', 'ws_starfall'],
  },
  {
    id: 'ws_oldtown', name: 'Oldtown', duchyId: 'ws_d_oldtown', duchyName: 'Oldtown & The Arbor',
    deJureKingdomId: 'ws_k_reach', deJureKingdom: 'The Reach',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [404, 540],
    neighbors: ['ws_highgarden', 'ws_horn_hill', 'ws_arbor'],
  },
  {
    id: 'ws_arbor', name: 'The Arbor', duchyId: 'ws_d_oldtown', duchyName: 'Oldtown & The Arbor',
    deJureKingdomId: 'ws_k_reach', deJureKingdom: 'The Reach',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [374, 584],
    neighbors: ['ws_oldtown', 'ws_highgarden'],
  },

  // ================= STORMLANDS (House Baratheon of Storm's End) =================
  {
    id: 'ws_storms_end', name: "Storm's End", duchyId: 'ws_d_storms_end', duchyName: "Storm's End & Cape Wrath",
    deJureKingdomId: 'ws_k_stormlands', deJureKingdom: 'The Stormlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [596, 484],
    neighbors: ['ws_kings_landing', 'ws_tarth', 'ws_blackhaven', 'ws_sunspear'],
  },
  {
    id: 'ws_tarth', name: 'Tarth', duchyId: 'ws_d_storms_end', duchyName: "Storm's End & Cape Wrath",
    deJureKingdomId: 'ws_k_stormlands', deJureKingdom: 'The Stormlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [640, 480],
    neighbors: ['ws_dragonstone', 'ws_storms_end'],
  },
  {
    id: 'ws_blackhaven', name: 'Blackhaven', duchyId: 'ws_d_storms_end', duchyName: "Storm's End & Cape Wrath",
    deJureKingdomId: 'ws_k_stormlands', deJureKingdom: 'The Stormlands',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'mountains', isCoastal: false, xy: [534, 488],
    neighbors: ['ws_goldengrove', 'ws_horn_hill', 'ws_storms_end', 'ws_yronwood'],
  },

  // ================= DORNE (House Martell) =================
  {
    id: 'ws_sunspear', name: 'Sunspear', duchyId: 'ws_d_dorne_east', duchyName: 'Sunspear & Greenblood',
    deJureKingdomId: 'ws_k_dorne', deJureKingdom: 'Dorne',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [638, 560],
    neighbors: ['ws_storms_end', 'ws_yronwood'],
  },
  {
    id: 'ws_yronwood', name: 'Yronwood', duchyId: 'ws_d_dorne_east', duchyName: 'Sunspear & Greenblood',
    deJureKingdomId: 'ws_k_dorne', deJureKingdom: 'Dorne',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'mountains', isCoastal: true, xy: [554, 558],
    neighbors: ['ws_blackhaven', 'ws_sunspear', 'ws_starfall'],
  },
  {
    id: 'ws_starfall', name: 'Starfall', duchyId: 'ws_d_dorne_east', duchyName: 'Sunspear & Greenblood',
    deJureKingdomId: 'ws_k_dorne', deJureKingdom: 'Dorne',
    deJureEmpireId: 'emp_iron_throne', deJureEmpireName: 'The Iron Throne',
    terrain: 'coast', isCoastal: true, xy: [484, 566],
    neighbors: ['ws_horn_hill', 'ws_yronwood'],
  },
];
