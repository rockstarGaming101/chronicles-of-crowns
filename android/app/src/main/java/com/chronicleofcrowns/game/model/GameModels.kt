package com.chronicleofcrowns.game.model

import kotlinx.serialization.Serializable

@Serializable
data class Attributes(
    val diplomacy: Int = 5,
    val martial: Int = 5,
    val stewardship: Int = 5,
    val intrigue: Int = 5,
    val learning: Int = 5,
    val prowess: Int = 5
) {
    fun getByKey(key: String): Int = when (key) {
        "diplomacy" -> diplomacy
        "martial" -> martial
        "stewardship" -> stewardship
        "intrigue" -> intrigue
        "learning" -> learning
        "prowess" -> prowess
        else -> 5
    }
}

@Serializable
data class DynastyLegacyEntry(
    val branch: String,
    val tier: Int
)

@Serializable
data class CoatOfArmsData(
    val pattern: String = "quartered",
    val primaryColor: String = "#8E2920",
    val secondaryColor: String = "#DFBE6F",
    val charge: String = "crown",
    val chargeColor: String = "#FBF4E2"
)

@Serializable
data class Dynasty(
    val id: String,
    val name: String,
    val motto: String = "",
    val splendor: Double = 100.0,
    val renown: Double = 100.0,
    val color: String = "#8E2920",
    val coatOfArms: CoatOfArmsData = CoatOfArmsData(),
    val unlockedLegacies: List<DynastyLegacyEntry> = emptyList()
)

@Serializable
data class PortraitAppearance(
    val skinTone: String = "#E5BC93",
    val hairColor: String = "#3B281B",
    val hairStyle: String = "short",
    val beardStyle: String = "trimmed",
    val outfitColor: String = "#7A3528",
    val accentTrim: String = "#C89B3C"
)

@Serializable
data class Character(
    val id: String,
    val firstName: String,
    val titlePrefix: String,
    val dynastyId: String,
    val gender: String = "male",
    val age: Int = 25,
    val health: Int = 90,
    val isAlive: Boolean = true,
    val deathReason: String? = null,
    val deathYear: Int? = null,
    val rank: String = "Count",
    val primaryTitle: String = "",
    val liegeId: String? = null,
    val capitalCountyId: String? = null,
    val culture: String = "Roman",
    val faith: String = "Nicene Christianity",
    val isHeadOfFaith: Boolean = false,
    val traits: List<String> = emptyList(),
    val baseStats: Attributes = Attributes(),
    val gold: Double = 100.0,
    val prestige: Double = 100.0,
    val piety: Double = 100.0,
    val dread: Int = 0,
    val stress: Int = 0,
    val spouseId: String? = null,
    val fatherId: String? = null,
    val motherId: String? = null,
    val childIds: List<String> = emptyList(),
    val rivalIds: List<String> = emptyList(),
    val friendIds: List<String> = emptyList(),
    val loverIds: List<String> = emptyList(),
    val opinionOverrides: Map<String, Int> = emptyMap(),
    val appearance: PortraitAppearance = PortraitAppearance(),
    val isPregnant: Boolean = false,
    val pregnantFatherId: String? = null,
    val pregnancyMonths: Int = 0,
    val imprisonedById: String? = null,
    val claims: List<String> = emptyList(),
    val lifestyleFocus: String = "martial",
    val lifestyleXp: Map<String, Int> = mapOf(
        "diplomacy" to 0,
        "martial" to 0,
        "stewardship" to 0,
        "intrigue" to 0,
        "learning" to 0
    ),
    val unlockedPerks: List<String> = emptyList(),
    val feastCooldown: Int = 0,
    val huntCooldown: Int = 0,
    val pilgrimageCooldown: Int = 0,
    val royalCourtCooldown: Int = 0,
    val tournamentCooldown: Int = 0,
    val grandTourCooldown: Int = 0,
    val raidCooldown: Int = 0,
    val guardianId: String? = null,
    val educationFocus: String? = null,
    val stressTierTriggered: Int = 0
)

@Serializable
data class Secret(
    val id: String,
    val type: String,
    val ownerId: String,
    val description: String,
    val knownByIds: List<String> = emptyList(),
    val exposed: Boolean = false
)

@Serializable
data class Hook(
    val id: String,
    val ownerId: String,
    val targetId: String,
    val strength: String = "weak",
    val reason: String = ""
)

@Serializable
data class CountyBuilding(
    val type: String,
    val level: Int
)

@Serializable
data class ConstructingProject(
    val type: String,
    val targetLevel: Int,
    val monthsLeft: Int
)

@Serializable
data class County(
    val id: String,
    val name: String,
    val duchyId: String,
    val duchyName: String,
    val deJureKingdomId: String,
    val deJureKingdom: String,
    val deJureEmpireId: String,
    val deJureEmpireName: String,
    val holderId: String,
    val terrain: String = "plains",
    val culture: String = "Roman",
    val faith: String = "Nicene Christianity",
    val development: Int = 10,
    val control: Int = 100,
    val popularOpinion: Int = 0,
    val baseTax: Double = 2.0,
    val baseLevies: Int = 400,
    val fortLevel: Int = 2,
    val buildings: List<CountyBuilding> = emptyList(),
    val constructing: ConstructingProject? = null,
    val lonLatPolygon: List<List<Double>> = emptyList(),
    val capitalLonLat: List<Double> = listOf(0.0, 45.0),
    val neighbors: List<String> = emptyList(),
    val isCoastal: Boolean = false,
    val occupiedByWarId: String? = null,
    val occupiedByRulerId: String? = null,
    val supplyCutDays: Int = 0,
    val scorchedUntilDays: Int = 0,
    val portLevel: Int = 0,
    val navalBlockadedById: String? = null
)

@Serializable
data class CouncilAssignment(
    val seat: String,
    val councilorId: String? = null,
    val taskId: String,
    val targetCountyId: String? = null,
    val targetCharacterId: String? = null,
    val progress: Int = 0
)

@Serializable
data class MenAtArmsRegiment(
    val id: String,
    val type: String,
    val name: String,
    val size: Int,
    val maxSize: Int,
    val damage: Int,
    val toughness: Int,
    val siegePower: Double = 1.0,
    val monthlyUpkeep: Double = 1.8
)

@Serializable
data class BattleLogEntry(
    val year: Int,
    val month: Int,
    val countyName: String,
    val attackerName: String,
    val defenderName: String,
    val attackerLosses: Int,
    val defenderLosses: Int,
    val winner: String,
    val slainKnights: List<String> = emptyList(),
    val capturedCharacters: List<String> = emptyList(),
    val tacticUsed: String = "Balanced Combined Arms",
    val phaseSummary: String = "",
    val counterHighlights: List<String> = emptyList(),
    val moraleBreak: Boolean = false
)

@Serializable
data class Army(
    val id: String,
    val ownerId: String,
    val name: String,
    val countyId: String,
    val targetCountyId: String? = null,
    val marchProgress: Int = 0,
    val levies: Int = 0,
    val maxLevies: Int = 0,
    val menAtArms: List<MenAtArmsRegiment> = emptyList(),
    val commanderId: String? = null,
    val supplies: Int = 100,
    val isRaised: Boolean = false,
    val siegeProgress: Double = 0.0,
    val siegingCountyId: String? = null,
    val isMercenary: Boolean = false,
    val isHolyOrder: Boolean = false,
    val expiresYear: Int? = null,
    val morale: Int = 100,
    val tacticStance: String = "balanced",
    val siegeTactic: String = "bombard",
    val wallBreach: Int = 0,
    val garrisonStrength: Int = 0,
    val supplyStatus: String = "connected",
    val forageMode: Boolean = false,
    val unitOrders: Map<String, String> = emptyMap()
)

@Serializable
data class PendingBattle(
    val id: String,
    val attackerArmyId: String,
    val defenderArmyId: String,
    val countyId: String,
    val terrain: String,
    val warId: String? = null,
    val isReliefBattle: Boolean = false
)

@Serializable
data class NavalFleet(
    val id: String,
    val ownerId: String,
    val name: String,
    val portCountyId: String,
    val galleys: Int = 6,
    val dromons: Int = 1,
    val cogs: Int = 4,
    val admiralId: String? = null,
    val mission: String = "patrol",
    val targetCountyId: String? = null,
    val morale: Int = 100,
    val supplies: Int = 100,
    val spoilsGold: Double = 0.0
)

@Serializable
data class SkirmishMission(
    val id: String,
    val ownerId: String,
    val unitName: String,
    val missionType: String,
    val originCountyId: String,
    val targetCountyId: String,
    val targetArmyId: String? = null,
    val strength: Int = 100,
    val progress: Int = 0,
    val daysActive: Int = 0,
    val resolved: Boolean = false
)

@Serializable
data class War(
    val id: String,
    val name: String,
    val attackerId: String,
    val defenderId: String,
    val casusBelli: String,
    val targetCountyId: String,
    val warscore: Int = 0,
    val startYear: Int,
    val battlesWonAttacker: Int = 0,
    val battlesWonDefender: Int = 0,
    val recentBattles: List<BattleLogEntry> = emptyList()
)

@Serializable
data class Scheme(
    val id: String,
    val type: String,
    val ownerId: String,
    val targetId: String,
    val progress: Int = 0,
    val successChance: Int = 50,
    val secrecy: Int = 70,
    val agentIds: List<String> = emptyList(),
    val isHostile: Boolean = false,
    val discovered: Boolean = false
)

@Serializable
data class Faction(
    val id: String,
    val name: String,
    val type: String,
    val leaderId: String,
    val memberIds: List<String> = emptyList(),
    val discontent: Int = 0,
    val targetId: String,
    val claimantId: String? = null
)

@Serializable
data class Artifact(
    val id: String,
    val name: String,
    val slot: String,
    val rarity: String = "masterwork",
    val description: String = "",
    val ownerId: String,
    val modifiers: Map<String, Int> = emptyMap(),
    val monthlyPrestige: Double = 0.0,
    val vassalOpinion: Int = 0
)

@Serializable
data class EventOption(
    val id: String,
    val label: String,
    val effectSummary: String,
    val stressDelta: Int = 0,
    val goldDelta: Double = 0.0,
    val prestigeDelta: Double = 0.0,
    val pietyDelta: Double = 0.0,
    val healthDelta: Int = 0,
    val dreadDelta: Int = 0,
    val opinionTargetId: String? = null,
    val opinionDelta: Int = 0,
    val addTrait: String? = null,
    val removeTrait: String? = null,
    val requiredStatKey: String? = null,
    val requiredStatMin: Int = 0,
    val requiredTrait: String? = null,
    val customAction: String? = null,
    val icon: String? = null
)

@Serializable
data class GameEvent(
    val id: String,
    val title: String,
    val category: String,
    val illustration: String = "throne",
    val body: String,
    val involvedCharacterIds: List<String> = emptyList(),
    val options: List<EventOption> = emptyList(),
    val flavorQuote: String? = null,
    val isRare: Boolean = false
)

@Serializable
data class ChronicleEntry(
    val id: String,
    val year: Int,
    val month: Int,
    val text: String,
    val category: String = "realm"
)

@Serializable
data class Alliance(
    val id: String,
    val memberAId: String,
    val memberBId: String,
    val reason: String,
    val formedYear: Int,
    val pactType: String = "alliance",
    val expiresYear: Int? = null
)

@Serializable
data class Truce(
    val id: String,
    val partyAId: String,
    val partyBId: String,
    val untilYear: Int
)

@Serializable
data class TributaryPact(
    val id: String,
    val suzerainId: String,
    val tributaryId: String,
    val monthlyGold: Double
)

@Serializable
data class VassalContract(
    val taxLevel: String = "normal",
    val levyLevel: String = "normal",
    val titleProtection: Boolean = false
)

@Serializable
data class PlagueOutbreak(
    val id: String,
    val name: String,
    val countyIds: List<String> = emptyList(),
    val monthsRemaining: Int = 10,
    val severity: String = "major"
)

@Serializable
data class GreatHolyWar(
    val id: String,
    val name: String,
    val callingFaith: String,
    val defendingFaith: String,
    val targetCountyId: String,
    val preparationMonths: Int = 4,
    val active: Boolean = false,
    val pledgedIds: List<String> = emptyList(),
    val warscore: Int = 0
)

@Serializable
data class TradePost(
    val countyId: String,
    val ownerId: String,
    val level: Int = 1,
    val tollPolicy: String = "standard",
    val builtYear: Int
)

@Serializable
data class MerchantAgent(
    val id: String,
    val name: String,
    val originTitle: String,
    val culture: String,
    val stewardship: Int,
    val specialty: String,
    val assignedRouteId: String? = null,
    val loyalty: Int = 85,
    val xp: Int = 0,
    val rankTitle: String = "Guild Factor",
    val missionsCompleted: Int = 0
)

@Serializable
data class TradeRoute(
    val id: String,
    val ownerId: String,
    val originCountyId: String,
    val destCountyId: String,
    val commodity: String,
    val merchantId: String? = null,
    val corridorId: String? = null,
    val escortLevel: String = "unarmed",
    val monthlyProfit: Double = 3.0,
    val disrupted: Boolean = false,
    val establishedYear: Int,
    val isSmuggling: Boolean = false,
    val arbitrageBonus: Double = 1.0,
    val seaConvoyGalleys: Int = 0,
    val volumeLevel: Int = 1
)

@Serializable
data class DiplomaticMission(
    val id: String,
    val envoyName: String,
    val envoyTitle: String,
    val type: String,
    val targetRulerId: String,
    val targetCountyId: String? = null,
    val progress: Int = 0,
    val monthsTotal: Int = 4,
    val secrecy: Int = 75,
    val discovered: Boolean = false
)

@Serializable
data class Embassy(
    val id: String,
    val hostRulerId: String,
    val establishedYear: Int,
    val level: Int = 1,
    val favorGeneratedTotal: Int = 0
)

@Serializable
data class TradeLeague(
    val id: String,
    val name: String,
    val founderId: String,
    val memberIds: List<String> = emptyList(),
    val type: String = "trade_league",
    val focusCommodity: String? = null,
    val formedYear: Int
)

@Serializable
data class MerchantLoan(
    val id: String,
    val lenderId: String,
    val borrowerId: String,
    val lenderName: String,
    val principal: Double,
    val monthlyInterest: Double,
    val monthsRemaining: Int,
    val isPlayerLender: Boolean = false
)

@Serializable
data class TradeMonopoly(
    val commodityId: String,
    val holderId: String,
    val startedYear: Int,
    val marketMode: String = "normal"
)

@Serializable
data class TradeFair(
    val countyId: String,
    val hostRulerId: String,
    val name: String,
    val monthsRemaining: Int,
    val revenueCollected: Double = 0.0
)

@Serializable
data class DefensiveGuarantee(
    val id: String,
    val guarantorId: String,
    val protectedId: String,
    val formedYear: Int
)

@Serializable
data class TradeEmbargo(
    val id: String,
    val imposerId: String,
    val targetId: String,
    val formedYear: Int
)

@Serializable
data class GameOverInfo(
    val reason: String,
    val legacyScore: Int,
    val isVictory: Boolean = false
)

@Serializable
data class LandedTitle(
    val id: String,
    val tier: String,
    val name: String,
    val deJureLiegeId: String? = null,
    val holderId: String? = null
)

@Serializable
data class GameState(
    val eraId: String = "452ad",
    val startYear: Int = 452,
    val playerId: String,
    val year: Int = 452,
    val month: Int = 1,
    val day: Int = 1,
    val isPaused: Boolean = true,
    val noFaithSystem: Boolean = false,
    val speed: Int = 1,
    val crownAuthority: Int = 2,
    val successionLaw: String = "confederate_partition",
    val characters: Map<String, Character> = emptyMap(),
    val dynasties: Map<String, Dynasty> = emptyMap(),
    val counties: Map<String, County> = emptyMap(),
    val titles: Map<String, LandedTitle> = emptyMap(),
    val council: Map<String, CouncilAssignment> = emptyMap(),
    val armies: Map<String, Army> = emptyMap(),
    val wars: Map<String, War> = emptyMap(),
    val schemes: Map<String, Scheme> = emptyMap(),
    val secrets: Map<String, Secret> = emptyMap(),
    val hooks: Map<String, Hook> = emptyMap(),
    val factions: Map<String, Faction> = emptyMap(),
    val artifacts: Map<String, Artifact> = emptyMap(),
    val alliances: Map<String, Alliance> = emptyMap(),
    val truces: Map<String, Truce> = emptyMap(),
    val tributaries: Map<String, TributaryPact> = emptyMap(),
    val vassalContracts: Map<String, VassalContract> = emptyMap(),
    val unlockedInnovations: List<String> = emptyList(),
    val activeFascinationId: String = "",
    val innovationProgress: Int = 0,
    val courtGrandeur: Int = 4,
    val courtAmenitiesLevel: Int = 1,
    val courtPositions: Map<String, String> = emptyMap(),
    val disinheritedIds: List<String> = emptyList(),
    val designatedHeirId: String? = null,
    val secludedUntilYear: Int = 0,
    val plague: PlagueOutbreak? = null,
    val greatHolyWar: GreatHolyWar? = null,
    val tradePosts: Map<String, TradePost> = emptyMap(),
    val tradeRoutes: Map<String, TradeRoute> = emptyMap(),
    val merchants: Map<String, MerchantAgent> = emptyMap(),
    val marketMultipliers: Map<String, Double> = emptyMap(),
    val tradeEmbargoes: Map<String, TradeEmbargo> = emptyMap(),
    val diplomaticStance: String = "conciliatory",
    val guarantees: Map<String, DefensiveGuarantee> = emptyMap(),
    val congressCooldown: Int = 0,
    val cheatYesman: Boolean = false,
    val diplomaticReputation: Int = 65,
    val infamy: Int = 0,
    val diplomaticFavors: Map<String, Int> = emptyMap(),
    val diplomaticMissions: Map<String, DiplomaticMission> = emptyMap(),
    val embassies: Map<String, Embassy> = emptyMap(),
    val leagues: Map<String, TradeLeague> = emptyMap(),
    val guildInfluence: Map<String, Int> = emptyMap(),
    val tradeMonopolies: Map<String, TradeMonopoly> = emptyMap(),
    val loans: Map<String, MerchantLoan> = emptyMap(),
    val activeTradeFair: TradeFair? = null,
    val antiPlayerCoalitionIds: List<String> = emptyList(),
    val smugglingHeat: Int = 0,
    val skirmishMissions: Map<String, SkirmishMission> = emptyMap(),
    val fleets: Map<String, NavalFleet> = emptyMap(),
    val pendingBattle: PendingBattle? = null,
    val armyActionsLog: List<String> = emptyList(),
    val pendingEvents: List<GameEvent> = emptyList(),
    val chronicle: List<ChronicleEntry> = emptyList(),
    val gameOver: GameOverInfo? = null
)

data class BookmarkScenario(
    val id: String,
    val eraId: String,
    val playerId: String,
    val title: String,
    val subtitle: String,
    val year: Int,
    val difficulty: String,
    val summary: String,
    val illustration: String
)

enum class MapMode(val id: String, val label: String) {
    REALM("realm", "Realms"),
    EMPIRE("empire", "Empires"),
    KINGDOM("kingdom", "Kingdoms"),
    DUCHY("duchy", "Duchies"),
    COUNTY("county", "Counties"),
    TRADE("trade", "Trade"),
    RELIGION("religion", "Faith"),
    CULTURE("culture", "Culture"),
    DEVELOPMENT("development", "Dev"),
    CONTROL("control", "Control")
}

enum class MainTab(val label: String) {
    MAP("Map"),
    DYNASTY("Dynasty"),
    DIPLOMACY("Diplomacy"),
    TRADE("Trade"),
    COUNCIL("Council"),
    MILITARY("Military"),
    REALM("Realm")
}

data class OpinionReason(val label: String, val value: Int)
data class OpinionResult(val total: Int, val reasons: List<OpinionReason>)
data class DiplomaticEvaluation(
    val action: String,
    val score: Int,
    val threshold: Int,
    val willAccept: Boolean,
    val canForceWithHook: Boolean,
    val reasons: List<OpinionReason>
)
data class CountyMetrics(
    val tax: Double,
    val levies: Int,
    val fort: Int,
    val devGrowth: Double,
    val piety: Double
)
data class RealmSummary(
    val monthlyTax: Double,
    val monthlyVassalTax: Double,
    val monthlyTradeIncome: Double,
    val monthlyUpkeep: Double,
    val netMonthlyGold: Double,
    val monthlyPrestige: Double,
    val monthlyPiety: Double,
    val monthlyRenown: Double,
    val maxLevies: Int,
    val maaCount: Int,
    val knights: List<Character>,
    val domainCount: Int,
    val domainLimit: Int,
    val vassals: List<Character>,
    val factionPowerRatio: Int
)
data class SuccessionShare(
    val heir: Character,
    val primaryTitleShare: String,
    val counties: List<County>
)
data class DeJureTitleSummary(
    val tier: String,
    val titleId: String,
    val titleName: String,
    val heldCount: Int,
    val totalCount: Int,
    val requiredCount: Int,
    val goldCost: Int,
    val prestigeCost: Int,
    val canClaim: Boolean,
    val alreadyHeldByPlayer: Boolean,
    val parentTitleName: String = "",
    val childSummary: String = ""
)
data class TradeNetworkMetrics(
    val ownedPosts: List<TradePost>,
    val ownedRoutes: List<TradeRoute>,
    val maxRoutes: Int,
    val merchants: List<MerchantAgent>,
    val netLoanInterest: Double = 0.0,
    val monopolyIncome: Double = 0.0,
    val fairIncome: Double = 0.0,
    val leagueBonus: Double = 0.0
)
data class RouteProfitInfo(
    val profit: Double,
    val corridorId: String?,
    val commodity: String,
    val arbitrageMultiplier: Double = 1.0,
    val demandReason: String = "Standard Market",
    val isMaritime: Boolean = false
)
data class SupplyLineInfo(
    val status: String,
    val hopsToDepot: Int,
    val pathCountyIds: List<String>,
    val dailyDelta: Int,
    val isCutByHostile: Boolean,
    val reason: String
)

