import { County, TradeCommodityId, TradeCorridorId } from '../types/game';

export interface TradeCommodityDef {
  id: TradeCommodityId;
  name: string;
  baseValue: number;
  color: string;
  description: string;
}

export const TRADE_COMMODITIES: Record<TradeCommodityId, TradeCommodityDef> = {
  silk: {
    id: 'silk',
    name: 'Samite & Raw Silk',
    baseValue: 6.4,
    color: '#A8327D',
    description: 'Priceless Persian and Sogdian silk bolts prized across imperial courts and cathedrals.',
  },
  spices: {
    id: 'spices',
    name: 'Pepper & Frankincense',
    baseValue: 5.8,
    color: '#D4832A',
    description: 'Malabar pepper, cloves, myrrh, and frankincense carried up the Red Sea and Syrian deserts.',
  },
  gold_ivory: {
    id: 'gold_ivory',
    name: 'Gold Dust & Ivory',
    baseValue: 6.0,
    color: '#D6A82E',
    description: 'Trans-Saharan alluvial gold ingots, rock alum, and carved ivory from Maghrebi entrepôts.',
  },
  amber: {
    id: 'amber',
    name: 'Baltic Amber & Furs',
    baseValue: 4.9,
    color: '#C96828',
    description: 'Resin gems, sable pelts, and beeswax traded down the Varangian and Hanseatic rivers.',
  },
  parchment_glass: {
    id: 'parchment_glass',
    name: 'Glassware & Codices',
    baseValue: 4.6,
    color: '#3B7EA8',
    description: 'Syrian natron glass, Alexandrian papyrus/vellum, and enamelled reliquaries.',
  },
  wine: {
    id: 'wine',
    name: 'Vintage Wine',
    baseValue: 3.9,
    color: '#8E2920',
    description: 'Amphorae and casks from Gascony, Burgundy, the Rhine, and Aegean islands.',
  },
  olive_oil: {
    id: 'olive_oil',
    name: 'Olive Oil & Saffron',
    baseValue: 3.8,
    color: '#6E8538',
    description: 'Mediterranean lamp oil, Castilian saffron, and Iberian cured goods.',
  },
  wool: {
    id: 'wool',
    name: 'Broadcloth & Wool',
    baseValue: 4.1,
    color: '#3668A3',
    description: 'Fine English fleeces woven in Flemish and Tuscan guild looms.',
  },
  iron: {
    id: 'iron',
    name: 'Noric Steel & Arms',
    baseValue: 4.2,
    color: '#5C646D',
    description: 'High-carbon bog iron, Toledo blades, and Rhineland mail shirts.',
  },
  salt: {
    id: 'salt',
    name: 'Rock & Sea Salt',
    baseValue: 3.5,
    color: '#9BA3A8',
    description: 'Essential preservation salt from Venice, Lüneburg, and Atlantic pans.',
  },
  timber: {
    id: 'timber',
    name: 'Shipbuilding Timber & Pitch',
    baseValue: 3.3,
    color: '#2D6B48',
    description: 'Tall oaks, pine tar, and Levantine cedar powering war galleys and cogs.',
  },
  grain: {
    id: 'grain',
    name: 'Imperial Annona Grain',
    baseValue: 3.1,
    color: '#B89B34',
    description: 'Nile Delta, Sicilian, and Danubian wheat sustaining great capitals.',
  },
};

export interface TradeCorridorDef {
  id: TradeCorridorId;
  name: string;
  mode: 'land' | 'sea';
  color: string;
  bonusMultiplier: number;
  stops: string[];
  description: string;
}

export const TRADE_CORRIDORS: TradeCorridorDef[] = [
  {
    id: 'silk_road',
    name: 'Great Silk & Egnatian Road',
    mode: 'land',
    color: '#E5B84B',
    bonusMultiplier: 1.45,
    stops: ['merv', 'khorasan', 'rayy', 'azerbaijan', 'armenia', 'trebizond', 'thracia', 'thessalonica', 'apulia', 'roma'],
    description: 'Overland caravans carrying Samite silk, lapis, and Persian brocade from Khorasan to Constantinople and Rome.',
  },
  {
    id: 'incense_spice',
    name: 'Red Sea Spice & Incense Way',
    mode: 'land',
    color: '#DF8A32',
    bonusMultiplier: 1.4,
    stops: ['hejaz', 'medina', 'petra_arabia', 'damascus', 'aleppo', 'antioch', 'acre', 'alexandria', 'cairo'],
    description: 'Frankincense, Eastern spices, and Damascene steel feeding Levantine ports and the Nile Delta.',
  },
  {
    id: 'mare_nostrum',
    name: 'Mare Nostrum Maritime League',
    mode: 'sea',
    color: '#63D2FF',
    bonusMultiplier: 1.35,
    stops: ['venice', 'romagna', 'sicilia', 'tunis', 'alexandria', 'rhodes', 'thracia', 'genoa', 'provence', 'aragon_barcelona'],
    description: 'Lateen-rigged merchant galleys linking Venice, Genoa, Tunis, Constantinople, and Alexandria.',
  },
  {
    id: 'hanseatic_atlantic',
    name: 'North Sea Wool & Amber Lane',
    mode: 'sea',
    color: '#7EC489',
    bonusMultiplier: 1.3,
    stops: ['lusitania', 'aquitania', 'wessex_london', 'flanders', 'holland', 'holstein', 'denmark', 'gotland', 'pomerelia', 'novgorod'],
    description: 'Atlantic cogs trading Gascon wine, English wool, Flemish broadcloth, Baltic amber, and Novgorod furs.',
  },
  {
    id: 'trans_saharan',
    name: 'Maghrebi Gold & Salt Track',
    mode: 'land',
    color: '#D6A82E',
    bonusMultiplier: 1.32,
    stops: ['marrakech', 'mauretania', 'cordoba', 'sevilla', 'algiers', 'kairouan', 'tripolitania'],
    description: 'Desert camel trains bringing gold dust, salt cakes, and Andalusian leatherwork to Mediterranean ports.',
  },
  {
    id: 'danube_rus',
    name: 'Danube & Varangian Fur Road',
    mode: 'land',
    color: '#C78BFF',
    bonusMultiplier: 1.28,
    stops: ['novgorod', 'smolensk', 'kyiv', 'crimea', 'thracia', 'bulgaria', 'hungary', 'austria', 'bavaria', 'cologne'],
    description: 'River barges and fortified toll-towns carrying silver, sable pelts, amber, and Danubian timber.',
  },
];

const COUNTY_COMMODITY_OVERRIDES: Record<string, TradeCommodityId> = {
  merv: 'silk',
  khorasan: 'silk',
  rayy: 'silk',
  persia_fars: 'silk',
  shiraz: 'wine',
  azerbaijan: 'silk',
  baghdad: 'parchment_glass',
  al_hirah: 'spices',
  hejaz: 'spices',
  medina: 'spices',
  petra_arabia: 'spices',
  damascus: 'iron',
  antioch: 'spices',
  aleppo: 'silk',
  acre: 'spices',
  jerusalem: 'olive_oil',
  alexandria: 'parchment_glass',
  cairo: 'grain',
  damietta: 'grain',
  thebes_aswan: 'gold_ivory',
  thracia: 'silk',
  trebizond: 'silk',
  armenia: 'iron',
  venice: 'parchment_glass',
  genoa: 'parchment_glass',
  flanders: 'wool',
  brabant: 'wool',
  wessex_london: 'wool',
  winchester: 'wool',
  east_anglia: 'wool',
  aquitania: 'wine',
  burgundy: 'wine',
  champagne: 'wine',
  cologne: 'wine',
  gotland: 'amber',
  novgorod: 'amber',
  pomerelia: 'amber',
  denmark: 'amber',
  marrakech: 'gold_ivory',
  mauretania: 'gold_ivory',
  tunis: 'olive_oil',
  cordoba: 'olive_oil',
  sevilla: 'gold_ivory',
  toledo: 'iron',
  bohemia: 'iron',
  austria: 'iron',
  bavaria: 'salt',
  sicilia: 'grain',
  apulia: 'olive_oil',
};

export function getCountyTradeCommodity(county: County): TradeCommodityId {
  const override = COUNTY_COMMODITY_OVERRIDES[county.id];
  if (override && TRADE_COMMODITIES[override]) return override;
  if (county.id === 'armenia' || county.id === 'georgia') return 'iron';
  if (county.terrain === 'coast') return 'salt';
  if (county.terrain === 'mountains') return 'iron';
  if (county.terrain === 'forest') return 'timber';
  if (county.terrain === 'hills') return county.capitalLonLat[1] < 44 ? 'olive_oil' : 'wool';
  return county.capitalLonLat[1] < 38 ? 'spices' : 'grain';
}

export function getCountyCorridors(countyId: string): TradeCorridorDef[] {
  return TRADE_CORRIDORS.filter((c) => c.stops.includes(countyId));
}

export function getCountyTradeHubScore(county: County): number {
  const corridors = getCountyCorridors(county.id).length;
  const guildLvl = county.buildings.find((b) => b.type === 'guildhall')?.level || 0;
  const granaryLvl = county.buildings.find((b) => b.type === 'granary')?.level || 0;
  const comm = TRADE_COMMODITIES[getCountyTradeCommodity(county)];
  return Number(
    (
      comm.baseValue * (1 + corridors * 0.45) +
      county.development * 0.25 +
      (county.isCoastal ? 1.8 : 0) +
      guildLvl * 2.4 +
      granaryLvl * 0.9
    ).toFixed(1)
  );
}

export interface MerchantCandidateTemplate {
  name: string;
  originTitle: string;
  culture: string;
  stewardship: number;
  specialty: TradeCommodityId;
}

export const MERCHANT_TEMPLATES: MerchantCandidateTemplate[] = [
  { name: 'Marco Dandolo', originTitle: 'Venetian Bailo & Shipmaster', culture: 'Italian', stewardship: 15, specialty: 'parchment_glass' },
  { name: 'Vahram of Ani', originTitle: 'Armenian Caravan Master', culture: 'Armenian', stewardship: 14, specialty: 'silk' },
  { name: 'Hildebrand of Lübeck', originTitle: 'Hanseatic Alderman', culture: 'German', stewardship: 14, specialty: 'amber' },
  { name: 'Mina al-Iskandari', originTitle: 'Alexandrian Spice Factor', culture: 'Egyptian-Greek', stewardship: 16, specialty: 'spices' },
  { name: 'Tariq al-Fasi', originTitle: 'Trans-Saharan Caravan Broker', culture: 'Berber', stewardship: 13, specialty: 'gold_ivory' },
  { name: 'Baudouin of Bruges', originTitle: 'Flemish Cloth Guildmaster', culture: 'Dutch', stewardship: 14, specialty: 'wool' },
  { name: 'Nikephoros Choniates', originTitle: 'Bosporus Customs Logothete', culture: 'Greek', stewardship: 15, specialty: 'silk' },
  { name: 'Rodrigo de Burgos', originTitle: 'Iberian Wool & Steel Broker', culture: 'Castilian', stewardship: 13, specialty: 'iron' },
];
