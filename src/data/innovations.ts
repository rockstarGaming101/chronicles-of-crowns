import { CourtPositionId } from '../types/game';

export type CulturalEraId = 'late_antiquity' | 'early_medieval' | 'high_medieval' | 'late_medieval';

export interface InnovationDef {
  id: string;
  name: string;
  era: CulturalEraId;
  eraLabel: string;
  minYear: number;
  description: string;
  effectSummary: string;
  taxMult?: number;
  levyMult?: number;
  siegeMult?: number;
  domainBonus?: number;
  authorityCap?: number;
}

export const INNOVATIONS: InnovationDef[] = [
  // Late Antiquity (452 AD+)
  {
    id: 'codex_juris',
    name: 'Codex of Written Law',
    era: 'late_antiquity',
    eraLabel: 'Late Antiquity',
    minYear: 400,
    description: 'Imperial legal compendiums standardizing provincial courts, wills, and charters.',
    effectSummary: '+6% Domain Tax · +5 Vassal Opinion',
    taxMult: 0.06,
  },
  {
    id: 'heavy_cataphracts',
    name: 'Heavy Cataphract Saddles',
    era: 'late_antiquity',
    eraLabel: 'Late Antiquity',
    minYear: 400,
    description: 'Reinforced wooden saddles and mail barding for shock cavalry charges.',
    effectSummary: '+8% Realm Levies · Stronger Cavalry',
    levyMult: 0.08,
  },
  {
    id: 'plenary_assemblies',
    name: 'Plenary Royal Assemblies',
    era: 'late_antiquity',
    eraLabel: 'Late Antiquity',
    minYear: 400,
    description: 'Formal councils of magnates ratifying crown decrees across frontier provinces.',
    effectSummary: 'Unlocks Crown Authority Level 3',
    authorityCap: 3,
  },
  // Early Medieval (750 AD+)
  {
    id: 'manorialism',
    name: 'Feudal Manorialism',
    era: 'early_medieval',
    eraLabel: 'Early Medieval',
    minYear: 750,
    description: 'Three-field crop rotation and heavy wheeled plows multiplying estate yields.',
    effectSummary: '+10% Domain Tax · Faster County Development',
    taxMult: 0.1,
  },
  {
    id: 'muster_rolls',
    name: 'Banner Muster Rolls',
    era: 'early_medieval',
    eraLabel: 'Early Medieval',
    minYear: 750,
    description: 'Parchment levy registries binding every knightly fee to rapid war mobilization.',
    effectSummary: '+12% Realm Levies · +1 Domain Limit',
    levyMult: 0.12,
    domainBonus: 1,
  },
  {
    id: 'battlements',
    name: 'Stone Keeps & Battlements',
    era: 'early_medieval',
    eraLabel: 'Early Medieval',
    minYear: 750,
    description: 'Quarried stone donjons and machicolations replacing wooden motte palisades.',
    effectSummary: '+1 Garrison Fort Level Across Realm',
  },
  // High Medieval (1050 AD+)
  {
    id: 'heraldry',
    name: 'Heraldic Chivalry',
    era: 'high_medieval',
    eraLabel: 'High Medieval',
    minYear: 1050,
    description: 'Codified coats of arms, tournament courts, and knightly banner etiquette.',
    effectSummary: '+0.6 Monthly Prestige · +4 Knight Prowess in Battle',
  },
  {
    id: 'royal_prerogative',
    name: 'Royal Prerogative',
    era: 'high_medieval',
    eraLabel: 'High Medieval',
    minYear: 1050,
    description: 'Jurists establish supreme indivisible sovereignty for the reigning crown.',
    effectSummary: 'Unlocks Crown Authority Level 4 & Designate Heir',
    authorityCap: 4,
  },
  {
    id: 'trebuchets',
    name: 'Counterweight Trebuchets',
    era: 'high_medieval',
    eraLabel: 'High Medieval',
    minYear: 1050,
    description: 'Colossal hinged timber engines hurling dressed stone against curtain walls.',
    effectSummary: '+35% Siege Speed Against Fortresses',
    siegeMult: 0.35,
  },
  // Late Medieval (1250 AD+)
  {
    id: 'banking_guilds',
    name: 'Banking Houses & Letters',
    era: 'late_medieval',
    eraLabel: 'Late Medieval',
    minYear: 1250,
    description: 'Bills of exchange, maritime insurance, and royal mint standardization.',
    effectSummary: '+14% Domain Tax · +1 Domain Limit',
    taxMult: 0.14,
    domainBonus: 1,
  },
  {
    id: 'primogeniture_law',
    name: 'Indivisible Primogeniture',
    era: 'late_medieval',
    eraLabel: 'Late Medieval',
    minYear: 1250,
    description: 'Feudal inheritance charters preventing royal domain fragmentation upon death.',
    effectSummary: 'Lowers Primogeniture Requirement & +8 Vassal Opinion',
  },
  {
    id: 'bombards',
    name: 'Cast Bronze Bombards',
    era: 'late_medieval',
    eraLabel: 'Late Medieval',
    minYear: 1320,
    description: 'Black-powder siege artillery capable of shattering ancient stone citadels.',
    effectSummary: '+60% Siege Speed · +15% Army Combat Strength',
    siegeMult: 0.6,
  },
];

export interface CourtPositionDef {
  id: CourtPositionId;
  title: string;
  statKey: 'diplomacy' | 'martial' | 'stewardship' | 'intrigue' | 'learning';
  monthlySalary: number;
  bonusSummary: string;
}

export const COURT_POSITIONS_CATALOG: CourtPositionDef[] = [
  {
    id: 'physician',
    title: 'Court Physician',
    statKey: 'learning',
    monthlySalary: 1.5,
    bonusSummary: 'Heals wounds faster, extends sovereign health & shields court from Plague.',
  },
  {
    id: 'antiquarian',
    title: 'Royal Antiquarian',
    statKey: 'learning',
    monthlySalary: 1.2,
    bonusSummary: '+0.4 Prestige/mo, +0.2 Renown/mo & unlocks Masterwork Relic Commissions.',
  },
  {
    id: 'bodyguard',
    title: 'Sworn Bodyguard',
    statKey: 'prowess' as unknown as 'martial',
    monthlySalary: 1.3,
    bonusSummary: 'Guards royal chambers (+25% defense against Murder & Imprisonment plots).',
  },
  {
    id: 'master_of_horse',
    title: 'Master of the Horse',
    statKey: 'martial',
    monthlySalary: 1.4,
    bonusSummary: '+35% Army March Speed across provinces & +10% Cavalry effectiveness.',
  },
  {
    id: 'chronicler',
    title: 'Court Chronicler',
    statKey: 'diplomacy',
    monthlySalary: 1.1,
    bonusSummary: '+0.5 Prestige/mo, +0.4 Renown/mo & +1.0 Court Grandeur bonus.',
  },
];

export interface MercenaryCompanyDef {
  id: string;
  name: string;
  origin: string;
  hireCost: number;
  levies: number;
  maaName: string;
  maaCount: number;
  maaDamage: number;
  maaSiege: number;
  commanderMartial: number;
  commanderProwess: number;
  minYear: number;
}

export const MERCENARY_COMPANIES: MercenaryCompanyDef[] = [
  {
    id: 'merc_varangian',
    name: 'Varangian Axe-Band',
    origin: 'Northern Guard',
    hireCost: 140,
    levies: 650,
    maaName: 'Heavy Dane-Axe Huscarls',
    maaCount: 220,
    maaDamage: 42,
    maaSiege: 1.2,
    commanderMartial: 14,
    commanderProwess: 18,
    minYear: 400,
  },
  {
    id: 'merc_catalan',
    name: 'Great Catalan Company',
    origin: 'Western Mediterranean',
    hireCost: 190,
    levies: 950,
    maaName: 'Almogavar Crossbowmen',
    maaCount: 280,
    maaDamage: 38,
    maaSiege: 1.5,
    commanderMartial: 16,
    commanderProwess: 15,
    minYear: 900,
  },
  {
    id: 'merc_lombard',
    name: 'Lombard Siege Guild',
    origin: 'Northern Italy',
    hireCost: 175,
    levies: 600,
    maaName: 'Master Sappers & Mangonels',
    maaCount: 180,
    maaDamage: 26,
    maaSiege: 4.5,
    commanderMartial: 12,
    commanderProwess: 12,
    minYear: 400,
  },
  {
    id: 'merc_ghulam',
    name: 'Steppe Horse-Archers',
    origin: 'Pontic & Eastern Marches',
    hireCost: 155,
    levies: 800,
    maaName: 'Armored Horse-Archers',
    maaCount: 250,
    maaDamage: 36,
    maaSiege: 1.0,
    commanderMartial: 15,
    commanderProwess: 16,
    minYear: 400,
  },
];
