import { BuildingType, MenAtArmsType } from '../types/game';

export interface BuildingDef {
  type: BuildingType;
  name: string;
  description: string;
  baseCost: number;
  buildMonths: number;
  taxBonusPerLevel: number;
  leviesBonusPerLevel: number;
  fortBonusPerLevel: number;
  devGrowthPerLevel: number;
  pietyPerLevel: number;
}

export const BUILDINGS: Record<BuildingType, BuildingDef> = {
  castle_keep: {
    type: 'castle_keep',
    name: 'Castra & Curtain Wall',
    description: 'Fortified late-antique ramparts strengthening garrison defense.',
    baseCost: 110,
    buildMonths: 6,
    taxBonusPerLevel: 0.2,
    leviesBonusPerLevel: 150,
    fortBonusPerLevel: 2,
    devGrowthPerLevel: 0,
    pietyPerLevel: 0,
  },
  barracks: {
    type: 'barracks',
    name: 'Limitanei Muster Camp',
    description: 'Trains frontier soldiers and retinue guards for imperial or tribal hosts.',
    baseCost: 90,
    buildMonths: 5,
    taxBonusPerLevel: 0,
    leviesBonusPerLevel: 260,
    fortBonusPerLevel: 0,
    devGrowthPerLevel: 0,
    pietyPerLevel: 0,
  },
  guildhall: {
    type: 'guildhall',
    name: 'Forum & Caravan Emporium',
    description: 'Boosts Mediterranean & Silk Road tolls, minting solidi and drachms.',
    baseCost: 100,
    buildMonths: 5,
    taxBonusPerLevel: 1.5,
    leviesBonusPerLevel: 0,
    fortBonusPerLevel: 0,
    devGrowthPerLevel: 0.08,
    pietyPerLevel: 0,
  },
  monastery: {
    type: 'monastery',
    name: 'Basilica & Fire Temple',
    description: 'Produces liturgical codices, sacred piety, and civic harmony.',
    baseCost: 95,
    buildMonths: 5,
    taxBonusPerLevel: 0.4,
    leviesBonusPerLevel: 40,
    fortBonusPerLevel: 0,
    devGrowthPerLevel: 0.05,
    pietyPerLevel: 0.55,
  },
  granary: {
    type: 'granary',
    name: 'Annona Imperial Granaries',
    description: 'Stores grain shipments, sustaining dense populations and development.',
    baseCost: 85,
    buildMonths: 4,
    taxBonusPerLevel: 0.85,
    leviesBonusPerLevel: 95,
    fortBonusPerLevel: 0,
    devGrowthPerLevel: 0.1,
    pietyPerLevel: 0,
  },
  siege_works: {
    type: 'siege_works',
    name: 'Armamentaria & Siege Yard',
    description: 'Forges scale armor, composite bows, and torsion ballistae.',
    baseCost: 120,
    buildMonths: 6,
    taxBonusPerLevel: 0.5,
    leviesBonusPerLevel: 115,
    fortBonusPerLevel: 1,
    devGrowthPerLevel: 0.04,
    pietyPerLevel: 0,
  },
};

export interface MenAtArmsDef {
  type: MenAtArmsType;
  name: string;
  description: string;
  recruitCost: number;
  damage: number;
  toughness: number;
  siegePower: number;
  monthlyUpkeep: number;
  menPerRank: number;
}

export const MEN_AT_ARMS_CATALOG: Record<MenAtArmsType, MenAtArmsDef> = {
  armored_footmen: {
    type: 'armored_footmen',
    name: 'Comitatenses Heavy Infantry',
    description: 'Disciplined shield-wall infantry armed with spatha, plumbatae, and oval shields.',
    recruitCost: 75,
    damage: 34,
    toughness: 30,
    siegePower: 1,
    monthlyUpkeep: 1.8,
    menPerRank: 100,
  },
  light_horsemen: {
    type: 'light_horsemen',
    name: 'Clibanarii & Savaran Cataphracts',
    description: 'Barded heavy shock cavalry and swift steppe lancers crushing skirmish lines.',
    recruitCost: 100,
    damage: 42,
    toughness: 24,
    siegePower: 0,
    monthlyUpkeep: 2.4,
    menPerRank: 100,
  },
  crossbowmen: {
    type: 'crossbowmen',
    name: 'Composite Horse & Foot Archers',
    description: 'High-velocity recurve bowmen decimating unshielded flanks.',
    recruitCost: 88,
    damage: 44,
    toughness: 16,
    siegePower: 1,
    monthlyUpkeep: 2.1,
    menPerRank: 100,
  },
  mangonels: {
    type: 'mangonels',
    name: 'Torsion Onagers & Ballistae',
    description: 'Late Roman and Sasanian siege artillery built to breach city walls.',
    recruitCost: 115,
    damage: 10,
    toughness: 12,
    siegePower: 18,
    monthlyUpkeep: 2.5,
    menPerRank: 25,
  },
};
