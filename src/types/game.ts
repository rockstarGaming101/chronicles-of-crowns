export type Gender = 'male' | 'female';
export type Rank = 'Baron' | 'Count' | 'Duke' | 'King' | 'Emperor';

export interface Attributes {
  diplomacy: number;
  martial: number;
  stewardship: number;
  intrigue: number;
  learning: number;
  prowess: number;
}

export type TraitCategory = 'personality' | 'education' | 'congenital' | 'commander' | 'health';

export type TraitId =
  | 'ambitious'
  | 'content'
  | 'brave'
  | 'craven'
  | 'just'
  | 'arbitrary'
  | 'deceitful'
  | 'honest'
  | 'zealous'
  | 'cynical'
  | 'wrathful'
  | 'calm'
  | 'generous'
  | 'greedy'
  | 'diligent'
  | 'paranoid'
  | 'brilliant_strategist'
  | 'grey_eminence'
  | 'midas_touched'
  | 'elusive_shadow'
  | 'mastermind_theologian'
  | 'genius'
  | 'herculean'
  | 'scarred'
  | 'wounded'
  | 'holy_warrior'
  | 'siege_engineer'
  | 'journaler'
  | 'athletic'
  | 'flagellant'
  | 'bastard';

export interface TraitDefinition {
  id: TraitId;
  name: string;
  category: TraitCategory;
  description: string;
  modifiers: Partial<Attributes>;
  vassalOpinion?: number;
  sameTraitOpinion?: number;
  oppositeId?: TraitId;
  dreadGain?: number;
  monthlyPrestige?: number;
  monthlyPiety?: number;
  taxMult?: number;
  levyMult?: number;
  accentColor: string;
}

export type CoAPattern = 'quartered' | 'per-pale' | 'per-fess' | 'chevron' | 'saltire' | 'solid';
export type CoACharge = 'lions' | 'eagle' | 'tower' | 'crown' | 'swords' | 'stag' | 'fleur' | 'crescent' | 'sun';

export interface CoatOfArmsData {
  pattern: CoAPattern;
  primaryColor: string;
  secondaryColor: string;
  charge: CoACharge;
  chargeColor: string;
}

export type DynastyLegacyBranch = 'warfare' | 'law' | 'guile' | 'blood' | 'erudition';

export interface Dynasty {
  id: string;
  name: string;
  motto: string;
  splendor: number;
  renown: number;
  color: string;
  coatOfArms: CoatOfArmsData;
  unlockedLegacies: { branch: DynastyLegacyBranch; tier: number }[];
}

export type LifestyleBranch = 'diplomacy' | 'martial' | 'stewardship' | 'intrigue' | 'learning';

export interface PortraitAppearance {
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'long' | 'braided' | 'tonsure' | 'wavy';
  beardStyle: 'none' | 'trimmed' | 'full' | 'mustache';
  outfitColor: string;
  accentTrim: string;
}

export interface Character {
  id: string;
  firstName: string;
  titlePrefix: string;
  dynastyId: string;
  gender: Gender;
  age: number;
  health: number; // 0-100
  isAlive: boolean;
  deathReason?: string;
  deathYear?: number;
  rank: Rank;
  primaryTitle: string;
  liegeId: string | null;
  capitalCountyId: string | null;
  culture: string;
  faith: string;
  isHeadOfFaith?: boolean;
  traits: TraitId[];
  baseStats: Attributes;
  gold: number;
  prestige: number;
  piety: number;
  dread: number;
  stress: number; // 0-300
  spouseId: string | null;
  fatherId: string | null;
  motherId: string | null;
  childIds: string[];
  rivalIds: string[];
  friendIds: string[];
  loverIds?: string[];
  opinionOverrides: Record<string, number>;
  appearance: PortraitAppearance;
  isPregnant?: boolean;
  pregnantFatherId?: string | null;
  pregnancyMonths?: number;
  imprisonedById: string | null;
  claims: string[]; // countyIds
  lifestyleFocus: LifestyleBranch;
  lifestyleXp: Record<LifestyleBranch, number>;
  unlockedPerks: string[];
  feastCooldown: number;
  huntCooldown: number;
  pilgrimageCooldown: number;
  royalCourtCooldown?: number;
  tournamentCooldown?: number;
  grandTourCooldown?: number;
  raidCooldown?: number;
  guardianId?: string | null;
  educationFocus?: LifestyleBranch;
  stressTierTriggered?: number;
}

export type SecretType = 'murder_plot' | 'illicit_affair' | 'bastard_birth' | 'heresy' | 'embezzlement';

export interface Secret {
  id: string;
  type: SecretType;
  ownerId: string;
  description: string;
  knownByIds: string[];
  exposed: boolean;
}

export interface Hook {
  id: string;
  ownerId: string;
  targetId: string;
  strength: 'weak' | 'strong';
  reason: string;
}

export type TerrainType = 'plains' | 'hills' | 'forest' | 'mountains' | 'coast';
export type BuildingType = 'castle_keep' | 'barracks' | 'guildhall' | 'monastery' | 'granary' | 'siege_works';

export interface CountyBuilding {
  type: BuildingType;
  level: number;
}

export interface County {
  id: string;
  name: string;
  duchyId: string;
  duchyName: string;
  deJureKingdomId: string;
  deJureKingdom: string;
  deJureEmpireId: string;
  deJureEmpireName: string;
  holderId: string;
  terrain: TerrainType;
  culture: string;
  faith: string;
  development: number; // 1-50
  control: number; // 0-100
  popularOpinion: number; // -50 to +50
  baseTax: number;
  baseLevies: number;
  fortLevel: number;
  buildings: CountyBuilding[];
  constructing: { type: BuildingType; targetLevel: number; monthsLeft: number } | null;
  lonLatPolygon: [number, number][];
  capitalLonLat: [number, number];
  neighbors: string[];
  isCoastal: boolean;
  occupiedByWarId: string | null;
  occupiedByRulerId: string | null;
}

export type CouncilSeat = 'chancellor' | 'marshal' | 'steward' | 'spymaster' | 'chaplain';

export type CouncilTaskId =
  | 'domestic_affairs'
  | 'foreign_affairs'
  | 'organize_army'
  | 'train_knights'
  | 'increase_control'
  | 'collect_taxes'
  | 'increase_dev'
  | 'promote_culture'
  | 'disrupt_schemes'
  | 'find_secrets'
  | 'support_schemes'
  | 'religious_relations'
  | 'convert_faith'
  | 'fabricate_claim';

export interface CouncilAssignment {
  seat: CouncilSeat;
  councilorId: string | null;
  taskId: CouncilTaskId;
  targetCountyId?: string | null;
  targetCharacterId?: string | null;
  progress: number; // 0-100
}

export type MenAtArmsType = 'armored_footmen' | 'light_horsemen' | 'crossbowmen' | 'mangonels';

export interface MenAtArmsRegiment {
  id: string;
  type: MenAtArmsType;
  name: string;
  size: number;
  maxSize: number;
  damage: number;
  toughness: number;
  siegePower: number;
  monthlyUpkeep: number;
}

export interface BattleLogEntry {
  year: number;
  month: number;
  countyName: string;
  attackerName: string;
  defenderName: string;
  attackerLosses: number;
  defenderLosses: number;
  winner: 'attacker' | 'defender';
  slainKnights: string[];
  capturedCharacters: string[];
}

export interface Army {
  id: string;
  ownerId: string;
  name: string;
  countyId: string;
  targetCountyId: string | null;
  marchProgress: number; // 0-100
  levies: number;
  maxLevies: number;
  menAtArms: MenAtArmsRegiment[];
  commanderId: string | null;
  supplies: number; // 0-100
  isRaised: boolean;
  siegeProgress: number; // 0-100
  siegingCountyId: string | null;
  isMercenary?: boolean;
  isHolyOrder?: boolean;
  expiresYear?: number;
}

export type CasusBelliType = 'claim' | 'duchy_conquest' | 'holy_war' | 'liberty' | 'independence';

export interface War {
  id: string;
  name: string;
  attackerId: string;
  defenderId: string;
  casusBelli: CasusBelliType;
  targetCountyId: string;
  warscore: number; // -100 (defender winning) to +100 (attacker winning)
  startYear: number;
  battlesWonAttacker: number;
  battlesWonDefender: number;
  recentBattles: BattleLogEntry[];
}

export type SchemeType = 'murder' | 'sway' | 'befriend' | 'seduce' | 'fabricate_hook';

export interface Scheme {
  id: string;
  type: SchemeType;
  ownerId: string;
  targetId: string;
  progress: number; // 0-100
  successChance: number; // 5-95
  secrecy: number; // 5-95
  agentIds: string[];
  isHostile: boolean;
  discovered: boolean;
}

export type FactionType = 'liberty' | 'independence' | 'claimant';

export interface Faction {
  id: string;
  name: string;
  type: FactionType;
  leaderId: string;
  memberIds: string[];
  discontent: number; // 0-100
  targetId: string; // liege ruler id
  claimantId?: string;
}

export type CrownAuthority = 1 | 2 | 3 | 4;
export type SuccessionLaw = 'confederate_partition' | 'partition' | 'high_partition' | 'primogeniture';

export interface Artifact {
  id: string;
  name: string;
  slot: 'regalia' | 'weapon' | 'book' | 'banner';
  rarity: 'common' | 'masterwork' | 'illustrious';
  description: string;
  ownerId: string;
  modifiers: Partial<Attributes>;
  monthlyPrestige?: number;
  vassalOpinion?: number;
}

export type IllustrationKey =
  | 'birth'
  | 'throne'
  | 'battle'
  | 'intrigue'
  | 'feast'
  | 'hunt'
  | 'plague'
  | 'crusade'
  | 'trade'
  | 'tourney'
  | 'omen'
  | 'coronation'
  | 'iron_throne'
  | 'dragon_fire'
  | 'winter_wall'
  | 'dungeon_trial'
  | 'storm_fleet'
  | 'war_council';

export type EventOptionIcon =
  | 'swords'
  | 'shield'
  | 'coins'
  | 'crown'
  | 'cross'
  | 'heart'
  | 'skull'
  | 'handshake'
  | 'scroll'
  | 'sparkles'
  | 'flame'
  | 'eye'
  | 'compass'
  | 'gem'
  | 'feather'
  | 'ban'
  | 'scale';

export interface EventOption {
  id: string;
  label: string;
  effectSummary: string;
  icon?: EventOptionIcon;
  stressDelta?: number;
  goldDelta?: number;
  prestigeDelta?: number;
  pietyDelta?: number;
  healthDelta?: number;
  dreadDelta?: number;
  opinionTargetId?: string;
  opinionDelta?: number;
  addTrait?: TraitId;
  removeTrait?: TraitId;
  requiredStat?: { stat: keyof Attributes; min: number };
  requiredTrait?: TraitId;
  customAction?:
    | 'abdicate_to_heir'
    | 'grant_claim'
    | 'start_feast_bonus'
    | 'hunt_trophy'
    | 'pilgrimage_blessing'
    | 'expose_secret'
    | 'recruit_knight'
    | 'faction_concede'
    | 'faction_defy'
    | 'make_friend'
    | 'make_rival'
    | 'gain_hook'
    | 'grant_artifact'
    | 'develop_capital'
    | 'close_only';
}

export interface GameEvent {
  id: string;
  title: string;
  category: string;
  illustration: IllustrationKey;
  body: string;
  flavorQuote?: string;
  isRare?: boolean;
  involvedCharacterIds: string[];
  options: EventOption[];
}

export interface ChronicleEntry {
  id: string;
  year: number;
  month: number;
  text: string;
  category: 'war' | 'dynasty' | 'diplomacy' | 'intrigue' | 'realm' | 'faith';
}

export interface Alliance {
  id: string;
  memberAId: string;
  memberBId: string;
  reason: string;
  formedYear: number;
  pactType?: 'alliance' | 'non_aggression' | 'ward_exchange' | 'defensive_pact' | 'trade_charter' | 'hostage';
  expiresYear?: number;
}

export type DiplomaticActionId =
  | 'alliance'
  | 'non_aggression'
  | 'marriage'
  | 'ward_exchange'
  | 'vassalization'
  | 'tribute'
  | 'defensive_pact'
  | 'trade_charter'
  | 'demand_hostage'
  | 'purchase_county';

export interface DiplomaticEvaluation {
  action: DiplomaticActionId;
  score: number;
  threshold: number;
  willAccept: boolean;
  canForceWithHook: boolean;
  reasons: { label: string; value: number }[];
}

export interface Truce {
  id: string;
  partyAId: string;
  partyBId: string;
  untilYear: number;
}

export interface TributaryPact {
  id: string;
  suzerainId: string;
  tributaryId: string;
  monthlyGold: number;
}

export interface VassalContract {
  taxLevel: 'low' | 'normal' | 'high';
  levyLevel: 'low' | 'normal' | 'high';
  titleProtection: boolean;
}

export type TitleTier = 'county' | 'duchy' | 'kingdom' | 'empire';

export interface LandedTitle {
  id: string;
  tier: TitleTier;
  name: string;
  deJureLiegeId: string | null;
  holderId: string | null;
}

export type MapMode = 'realm' | 'empire' | 'kingdom' | 'duchy' | 'county' | 'trade' | 'religion' | 'culture' | 'development' | 'control';

export type HistoricalEraId = '452ad' | '1066ad' | 'agot';

export type CourtPositionId =
  | 'physician'
  | 'antiquarian'
  | 'bodyguard'
  | 'master_of_horse'
  | 'chronicler';

export interface PlagueOutbreak {
  id: string;
  name: string;
  countyIds: string[];
  monthsRemaining: number;
  severity: 'minor' | 'major' | 'catastrophic';
}

export interface GreatHolyWar {
  id: string;
  name: string;
  callingFaith: string;
  defendingFaith: string;
  targetCountyId: string;
  preparationMonths: number;
  active: boolean;
  pledgedIds: string[];
  warscore: number;
}

export type TradeCommodityId =
  | 'grain'
  | 'wine'
  | 'wool'
  | 'timber'
  | 'iron'
  | 'salt'
  | 'spices'
  | 'silk'
  | 'amber'
  | 'gold_ivory'
  | 'parchment_glass'
  | 'olive_oil';

export type TradeCorridorId =
  | 'silk_road'
  | 'incense_spice'
  | 'mare_nostrum'
  | 'hanseatic_atlantic'
  | 'trans_saharan'
  | 'danube_rus';

export interface TradePost {
  countyId: string;
  ownerId: string;
  level: 1 | 2 | 3;
  tollPolicy: 'free' | 'standard' | 'heavy';
  builtYear: number;
}

export interface MerchantAgent {
  id: string;
  name: string;
  originTitle: string;
  culture: string;
  stewardship: number;
  specialty: TradeCommodityId;
  assignedRouteId: string | null;
  loyalty: number;
}

export interface TradeRoute {
  id: string;
  ownerId: string;
  originCountyId: string;
  destCountyId: string;
  commodity: TradeCommodityId;
  merchantId: string | null;
  corridorId: TradeCorridorId | null;
  escortLevel: 'unarmed' | 'armed_caravan';
  monthlyProfit: number;
  disrupted: boolean;
  establishedYear: number;
}

export type DiplomaticStance = 'conciliatory' | 'opportunistic' | 'aggressive' | 'mercantile';

export interface DefensiveGuarantee {
  id: string;
  guarantorId: string;
  protectedId: string;
  formedYear: number;
}

export interface TradeEmbargo {
  id: string;
  imposerId: string;
  targetId: string;
  formedYear: number;
}

export interface GameState {
  eraId: HistoricalEraId;
  startYear: number;
  noFaithSystem?: boolean;
  playerId: string;
  year: number;
  month: number;
  day: number;
  isPaused: boolean;
  speed: 1 | 2 | 3;
  crownAuthority: CrownAuthority;
  successionLaw: SuccessionLaw;
  characters: Record<string, Character>;
  dynasties: Record<string, Dynasty>;
  counties: Record<string, County>;
  titles?: Record<string, LandedTitle>;
  council: Record<CouncilSeat, CouncilAssignment>;
  armies: Record<string, Army>;
  wars: Record<string, War>;
  schemes: Record<string, Scheme>;
  secrets: Record<string, Secret>;
  hooks: Record<string, Hook>;
  factions: Record<string, Faction>;
  artifacts: Record<string, Artifact>;
  alliances?: Record<string, Alliance>;
  truces?: Record<string, Truce>;
  tributaries?: Record<string, TributaryPact>;
  vassalContracts?: Record<string, VassalContract>;
  // Deep CK3 Systems
  unlockedInnovations?: string[];
  activeFascinationId?: string;
  innovationProgress?: number;
  courtGrandeur?: number; // 1-10
  courtAmenitiesLevel?: 1 | 2 | 3;
  courtPositions?: Partial<Record<CourtPositionId, string>>;
  disinheritedIds?: string[];
  designatedHeirId?: string | null;
  secludedUntilYear?: number;
  plague?: PlagueOutbreak | null;
  greatHolyWar?: GreatHolyWar | null;
  // Trade Network & Merchant System
  tradePosts?: Record<string, TradePost>;
  tradeRoutes?: Record<string, TradeRoute>;
  merchants?: Record<string, MerchantAgent>;
  marketMultipliers?: Partial<Record<TradeCommodityId, number>>;
  tradeEmbargoes?: Record<string, TradeEmbargo>;
  // Diplomacy Overhaul
  diplomaticStance?: DiplomaticStance;
  guarantees?: Record<string, DefensiveGuarantee>;
  congressCooldown?: number;
  // Sovereign Cheats
  cheatYesman?: boolean;
  // CK2-style Event Pacing & Anti-Repeat History
  monthsSinceEvent?: number;
  recentEventTitles?: string[];
  pendingEvents: GameEvent[];
  chronicle: ChronicleEntry[];
  gameOver: { reason: string; legacyScore: number; isVictory?: boolean } | null;
}

export interface BookmarkScenario {
  id: string;
  eraId: HistoricalEraId;
  playerId: string;
  title: string;
  subtitle: string;
  year: number;
  difficulty: 'Recommended' | 'Challenging' | 'Hard';
  summary: string;
  illustration: IllustrationKey;
}
