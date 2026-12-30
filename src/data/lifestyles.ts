import { DynastyLegacyBranch, LifestyleBranch } from '../types/game';

export interface PerkDef {
  id: string;
  branch: LifestyleBranch;
  name: string;
  costXp: number;
  summary: string;
  statBonus?: Partial<Record<LifestyleBranch | 'prowess', number>>;
  vassalOpinion?: number;
  taxMult?: number;
  levyMult?: number;
  schemePower?: number;
  siegeBonus?: number;
  monthlyPrestige?: number;
  monthlyPiety?: number;
}

export const LIFESTYLE_INFO: Record<
  LifestyleBranch,
  { name: string; title: string; description: string; color: string }
> = {
  diplomacy: {
    name: 'Diplomacy',
    title: 'August & Family',
    description: 'Win vassal hearts, forge grand alliances, and swell dynastic prestige.',
    color: '#3B5C7A',
  },
  martial: {
    name: 'Martial',
    title: 'Strategist & Gallant',
    description: 'Command invincible levies, crush fortresses, and duel rival champions.',
    color: '#8E2920',
  },
  stewardship: {
    name: 'Stewardship',
    title: 'Architect & Avaricious',
    description: 'Fill royal coffers, accelerate county development, and raise grand keeps.',
    color: '#B58932',
  },
  intrigue: {
    name: 'Intrigue',
    title: 'Schemer & Torturer',
    description: 'Weave lethal plots, extract blackmail hooks, and rule through dread.',
    color: '#5B3D6B',
  },
  learning: {
    name: 'Learning',
    title: 'Scholar & Theologian',
    description: 'Preserve health, earn sacred piety, and accelerate realm innovations.',
    color: '#4E725A',
  },
};

export const LIFESTYLE_PERKS: PerkDef[] = [
  // Diplomacy
  {
    id: 'befriend_envoy',
    branch: 'diplomacy',
    name: 'Benevolent Envoy',
    costXp: 100,
    summary: '+10 Vassal Opinion · +2 Diplomacy',
    statBonus: { diplomacy: 2 },
    vassalOpinion: 10,
  },
  {
    id: 'dynastic_glory',
    branch: 'diplomacy',
    name: 'Sovereign Majesty',
    costXp: 140,
    summary: '+1.2 Monthly Prestige · +2 Diplomacy',
    statBonus: { diplomacy: 2 },
    monthlyPrestige: 1.2,
  },
  {
    id: 'court_peacemaker',
    branch: 'diplomacy',
    name: 'Peacemaker of the Realm',
    costXp: 180,
    summary: '+15 Vassal Opinion · Factions lose discontent faster',
    vassalOpinion: 15,
  },

  // Martial
  {
    id: 'bellicose_levies',
    branch: 'martial',
    name: 'Bellicose Levy Muster',
    costXp: 100,
    summary: '+20% Realm Levies · +2 Martial',
    statBonus: { martial: 2 },
    levyMult: 0.2,
  },
  {
    id: 'sapper_corps',
    branch: 'martial',
    name: 'Sapper & Battering Corps',
    costXp: 140,
    summary: '+35% Siege Speed · +3 Prowess',
    statBonus: { prowess: 3 },
    siegeBonus: 0.35,
  },
  {
    id: 'chivalric_vanguard',
    branch: 'martial',
    name: 'Chivalric Vanguard',
    costXp: 180,
    summary: '+3 Martial · +4 Prowess · +0.8 Prestige/mo',
    statBonus: { martial: 3, prowess: 4 },
    monthlyPrestige: 0.8,
  },

  // Stewardship
  {
    id: 'golden_obligations',
    branch: 'stewardship',
    name: 'Golden Obligations',
    costXp: 100,
    summary: '+15% Domain Tax · +2 Stewardship',
    statBonus: { stewardship: 2 },
    taxMult: 0.15,
  },
  {
    id: 'master_architect',
    branch: 'stewardship',
    name: 'Royal Architect',
    costXp: 140,
    summary: '+20% Domain Tax · Faster County Growth',
    statBonus: { stewardship: 2 },
    taxMult: 0.2,
  },
  {
    id: 'fearless_taxation',
    branch: 'stewardship',
    name: 'Exchequer Supreme',
    costXp: 180,
    summary: '+3 Stewardship · +15% Levies & +15% Tax',
    statBonus: { stewardship: 3 },
    taxMult: 0.15,
    levyMult: 0.15,
  },

  // Intrigue
  {
    id: 'truth_is_relative',
    branch: 'intrigue',
    name: 'Whispering Galleries',
    costXp: 100,
    summary: '+20% Scheme Power · +2 Intrigue',
    statBonus: { intrigue: 2 },
    schemePower: 20,
  },
  {
    id: 'fear_tax',
    branch: 'intrigue',
    name: 'Dreaded Regency',
    costXp: 140,
    summary: '+15% Scheme Power · +3 Intrigue · +10% Tax',
    statBonus: { intrigue: 3 },
    schemePower: 15,
    taxMult: 0.1,
  },
  {
    id: 'twice_schemed',
    branch: 'intrigue',
    name: 'Twice Schemed',
    costXp: 180,
    summary: '+30% Scheme Success · +4 Intrigue',
    statBonus: { intrigue: 4 },
    schemePower: 30,
  },

  // Learning
  {
    id: 'iron_constitution',
    branch: 'learning',
    name: 'Whole of Body',
    costXp: 100,
    summary: '+2 Learning · Stronger Health & Longevity',
    statBonus: { learning: 2 },
  },
  {
    id: 'clerical_patron',
    branch: 'learning',
    name: 'Monastic Patronage',
    costXp: 140,
    summary: '+1.2 Monthly Piety · +2 Learning',
    statBonus: { learning: 2 },
    monthlyPiety: 1.2,
  },
  {
    id: 'renaissance_mind',
    branch: 'learning',
    name: 'Illuminated Scholar',
    costXp: 180,
    summary: '+3 Learning · +1 Diplomacy · +1 Stewardship',
    statBonus: { learning: 3, diplomacy: 1, stewardship: 1 },
  },
];

export interface LegacyBranchDef {
  branch: DynastyLegacyBranch;
  name: string;
  tiers: { tier: number; name: string; costRenown: number; effect: string }[];
}

export const DYNASTY_LEGACIES: LegacyBranchDef[] = [
  {
    branch: 'warfare',
    name: 'House of Swords',
    tiers: [
      { tier: 1, name: 'Squire Tradition', costRenown: 120, effect: '+2 Martial & +2 Prowess for all Dynasty members' },
      { tier: 2, name: 'Banneret Discipline', costRenown: 220, effect: '+15% Realm Levies & +15% Siege Speed' },
      { tier: 3, name: 'Kings of Steel', costRenown: 360, effect: '+4 Prowess & +1.0 Monthly Prestige' },
    ],
  },
  {
    branch: 'law',
    name: 'Charter of Crowns',
    tiers: [
      { tier: 1, name: 'Feudal Precedent', costRenown: 120, effect: '+8 Vassal Opinion for all Dynasty rulers' },
      { tier: 2, name: 'Treasury Guilds', costRenown: 220, effect: '+12% Domain Taxes across all holdings' },
      { tier: 3, name: 'Sovereign Compact', costRenown: 360, effect: '+15 Vassal Opinion & reduced Faction growth' },
    ],
  },
  {
    branch: 'guile',
    name: 'Velvet Dagger',
    tiers: [
      { tier: 1, name: 'Silent Letters', costRenown: 120, effect: '+2 Intrigue & +10% Scheme Success' },
      { tier: 2, name: 'Courtly Blackmail', costRenown: 220, effect: '+15% Scheme Secrecy & +10 Dread' },
      { tier: 3, name: 'Shadow Sovereign', costRenown: 360, effect: '+3 Intrigue & +20% Scheme Power' },
    ],
  },
  {
    branch: 'blood',
    name: 'Noble Bloodline',
    tiers: [
      { tier: 1, name: 'Robust Lineage', costRenown: 120, effect: '+10% Birth & Health resilience for Dynasty' },
      { tier: 2, name: 'Venerable Elders', costRenown: 220, effect: '+2 Diplomacy & +2 Learning' },
      { tier: 3, name: 'Aurelian Grace', costRenown: 360, effect: 'Higher chance for Genius & Herculean heirs' },
    ],
  },
];
