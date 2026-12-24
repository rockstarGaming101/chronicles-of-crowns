package com.chronicleofcrowns.game.data

import com.chronicleofcrowns.game.model.BookmarkScenario
import com.chronicleofcrowns.game.model.County
import kotlin.math.roundToInt

data class TraitDef(
    val id: String,
    val name: String,
    val category: String,
    val description: String,
    val modifiers: Map<String, Int> = emptyMap(),
    val vassalOpinion: Int = 0,
    val sameTraitOpinion: Int = 0,
    val oppositeId: String? = null,
    val dreadGain: Int = 0,
    val monthlyPrestige: Double = 0.0,
    val monthlyPiety: Double = 0.0,
    val taxMult: Double = 0.0,
    val levyMult: Double = 0.0,
    val accentColor: Long = 0xFF8E2920
)

data class FaithDef(
    val id: String,
    val name: String,
    val family: String,
    val color: Long,
    val headOfFaith: String,
    val pluralism: String,
    val clericalMarriage: String,
    val marriageDoctrine: String,
    val tenets: List<String>,
    val holySites: List<String>,
    val bonusesSummary: String,
    val pietyBonus: Double,
    val learningBonus: Int = 0,
    val martialBonus: Int = 0,
    val stewardshipBonus: Int = 0,
    val description: String
)

data class BuildingDef(
    val type: String,
    val name: String,
    val description: String,
    val baseCost: Int,
    val buildMonths: Int,
    val taxBonusPerLevel: Double,
    val leviesBonusPerLevel: Int,
    val fortBonusPerLevel: Int,
    val devGrowthPerLevel: Double,
    val pietyPerLevel: Double
)

data class MenAtArmsDef(
    val type: String,
    val name: String,
    val description: String,
    val recruitCost: Int,
    val damage: Int,
    val toughness: Int,
    val siegePower: Double,
    val monthlyUpkeep: Double,
    val menPerRank: Int,
    val role: String = "line",
    val counters: List<String> = emptyList(),
    val terrainBonuses: Map<String, Int> = emptyMap(),
    val skirmishPower: Int = 10,
    val meleePower: Int = 25,
    val pursuitPower: Int = 15,
    val screenDefense: Int = 18,
    val marchBonus: Int = 0,
    val supplyDrain: Double = 1.0
)

data class TacticalDoctrineDef(
    val id: String,
    val name: String,
    val subtitle: String,
    val favoredTerrain: String,
    val effectSummary: String
)

data class SiegeTacticDef(
    val id: String,
    val name: String,
    val effectSummary: String
)

data class SkirmishMissionDef(
    val id: String,
    val name: String,
    val durationDays: Int,
    val prestigeCost: Int,
    val description: String
)

data class UnitOrderDef(
    val id: String,
    val name: String,
    val shortTag: String,
    val zone: String,
    val effectSummary: String
)

data class CommanderArchetype(
    val id: String,
    val title: String,
    val martial: Int,
    val prowess: Int,
    val intrigue: Int,
    val traitId: String,
    val specialty: String,
    val hireCost: Int
)

data class NavalMissionDef(
    val id: String,
    val name: String,
    val description: String
)

data class InnovationDef(
    val id: String,
    val name: String,
    val eraLabel: String,
    val minYear: Int,
    val description: String,
    val effectSummary: String
)

data class CourtPositionDef(
    val id: String,
    val title: String,
    val statKey: String,
    val monthlySalary: Double,
    val bonusSummary: String
)

data class MercenaryCompanyDef(
    val id: String,
    val name: String,
    val origin: String,
    val hireCost: Int,
    val levies: Int,
    val maaName: String,
    val maaCount: Int,
    val maaDamage: Int,
    val maaSiege: Double,
    val minYear: Int
)

data class LifestyleInfo(
    val id: String,
    val name: String,
    val title: String,
    val description: String,
    val color: Long
)

data class PerkDef(
    val id: String,
    val branch: String,
    val name: String,
    val costXp: Int,
    val summary: String,
    val statBonus: Map<String, Int> = emptyMap(),
    val vassalOpinion: Int = 0,
    val taxMult: Double = 0.0,
    val levyMult: Double = 0.0,
    val schemePower: Int = 0,
    val siegeBonus: Double = 0.0,
    val monthlyPrestige: Double = 0.0,
    val monthlyPiety: Double = 0.0
)

data class LegacyTierDef(val tier: Int, val name: String, val costRenown: Int, val effect: String)
data class LegacyBranchDef(val branch: String, val name: String, val tiers: List<LegacyTierDef>)

data class TradeCommodityDef(
    val id: String,
    val name: String,
    val baseValue: Double,
    val color: Long,
    val description: String
)

data class TradeCorridorDef(
    val id: String,
    val name: String,
    val mode: String,
    val color: Long,
    val bonusMultiplier: Double,
    val stops: List<String>,
    val description: String
)

data class MerchantTemplate(
    val name: String,
    val originTitle: String,
    val culture: String,
    val stewardship: Int,
    val specialty: String
)

data class RegionPreset(
    val id: String,
    val label: String,
    val centerLon: Double,
    val centerLat: Double,
    val zoom: Float
)

data class DevotionLevel(val tier: Int, val title: String, val opinionBonus: Int)
data class FameLevel(val tier: Int, val title: String, val knightCapBonus: Int, val opinionBonus: Int)

object GameCatalogs {
    val MONTH_NAMES = listOf(
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    )

    val BOOKMARK_SCENARIOS = listOf(
        BookmarkScenario(
            id = "marcian_ere", eraId = "452ad", playerId = "char_marcian_452",
            title = "Emperor Marcian · Eastern Rome", subtitle = "Augustus of Constantinople · 452 AD",
            year = 452, difficulty = "Recommended",
            summary = "Refusing Attila’s gold tribute after Chalcedon, rule Constantinople with Augusta Pulcheria and Aspar while facing Oriental Orthodox dissent in Egypt and Syria.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "valentinian_wre", eraId = "452ad", playerId = "char_valentinian_452",
            title = "Emperor Valentinian III · Western Rome", subtitle = "Ravenna & Flavius Aetius · 452 AD",
            year = 452, difficulty = "Hard",
            summary = "As Attila’s horsemen threaten Italia, command Flavius Aetius while Visigoths in Gaul, Gaiseric’s Vandals in Carthage, and Saxon warbands tear at the West.",
            illustration = "battle"
        ),
        BookmarkScenario(
            id = "attila_huns", eraId = "452ad", playerId = "char_attila_452",
            title = "Khagan Attila · Hunnic Empire", subtitle = "The Scourge of God · 452 AD",
            year = 452, difficulty = "Recommended",
            summary = "Lead unmatched steppe horse-archers, Ostrogoths, and Gepids from Pannonia across the Alps into Italia or bend Constantinople to tribute.",
            illustration = "battle"
        ),
        BookmarkScenario(
            id = "dioscorus_alexandria", eraId = "452ad", playerId = "char_dioscorus_452",
            title = "Patriarch Dioscorus · Alexandria", subtitle = "Oriental Orthodox See of Egypt · 452 AD",
            year = 452, difficulty = "Challenging",
            summary = "One year after Chalcedon, uphold the Oriental Orthodox faith across the wealthy Nile granaries of Alexandria, Cairo, and Upper Egypt.",
            illustration = "feast"
        ),
        BookmarkScenario(
            id = "yazdegerd_sasan", eraId = "452ad", playerId = "char_yazdegerd_452",
            title = "Shahanshah Yazdegerd II · Persia", subtitle = "King of Kings in Ctesiphon · 452 AD",
            year = 452, difficulty = "Recommended",
            summary = "Command the Sasanian Empire from the Tigris to Khorasan, confronting Armenian Apostolic defiance and eastern steppe rivals.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "gaiseric_vandals", eraId = "452ad", playerId = "char_gaiseric_452",
            title = "King Gaiseric · Vandal Carthage", subtitle = "Master of the Western Seas · 452 AD",
            year = 452, difficulty = "Challenging",
            summary = "Having seized Roman Carthage and Sicily, command Vandal fleets across North Africa and raid the crumbling western Mediterranean.",
            illustration = "hunt"
        ),
        BookmarkScenario(
            id = "william_1066", eraId = "1066ad", playerId = "char_william_1066",
            title = "King William I · England", subtitle = "House of Normandie · 25 Dec 1066",
            year = 1066, difficulty = "Recommended",
            summary = "Newly crowned King of England at Westminster Abbey, holding both London and Normandy. Pacify restless northern earls and foreign claimants.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "heinrich_1066", eraId = "1066ad", playerId = "char_heinrich_1066",
            title = "Kaiser Heinrich IV · Holy Roman Empire", subtitle = "Salian Dynasty at Aachen · 1066 AD",
            year = 1066, difficulty = "Recommended",
            summary = "Rule Central Europe from the North Sea to Italy at age 15. Keep ambitious German dukes and Italian communes in check until 1453.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "constantine_1066", eraId = "1066ad", playerId = "char_constantine_1066",
            title = "Basileus Constantine X · Byzantium", subtitle = "Doukas Dynasty · 1066 AD",
            year = 1066, difficulty = "Hard",
            summary = "Defend Anatolia from Badshah Alp Arslan’s Seljuk Turks and southern Italy from the Normans while steadying the imperial throne.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "alp_arslan_1066", eraId = "1066ad", playerId = "char_alp_arslan_1066",
            title = "Badshah Alp Arslan · Seljuk Empire", subtitle = "Heroic Lion of Persia · 1066 AD",
            year = 1066, difficulty = "Recommended",
            summary = "Command Persian horse-archers from Khorasan to Baghdad alongside Vizier Nizam al-Mulk, poised to strike Byzantine Armenia and Syria.",
            illustration = "battle"
        ),
        BookmarkScenario(
            id = "philippe_1066", eraId = "1066ad", playerId = "char_philippe_1066",
            title = "King Philippe I · France", subtitle = "House of Capet · 1066 AD",
            year = 1066, difficulty = "Challenging",
            summary = "Preside over the Capetian royal domain at Paris while powerful dukes in Aquitaine, Burgundy, and Flanders test the French crown.",
            illustration = "throne"
        ),
        BookmarkScenario(
            id = "mustansir_1066", eraId = "1066ad", playerId = "char_mustansir_1066",
            title = "Caliph Al-Mustansir · Fatimid Egypt", subtitle = "Cairo & Jerusalem · 1066 AD",
            year = 1066, difficulty = "Challenging",
            summary = "Preside over the Nile granaries, Alexandria’s Mediterranean trade, Jerusalem, and the Hejaz while Seljuk and Crusader storms gather.",
            illustration = "feast"
        ),
        BookmarkScenario(
            id = "robert_agot", eraId = "agot", playerId = "char_robert_agot",
            title = "King Robert I Baratheon · Iron Throne", subtitle = "Lord of the Seven Kingdoms · 298 AC",
            year = 298, difficulty = "Recommended",
            summary = "Preside over King’s Landing atop the Iron Throne after fifteen years of fragile peace. Debts to Casterly Rock mount, whispers swirl around your heirs, and winter stirs beyond the Wall.",
            illustration = "iron_throne"
        ),
        BookmarkScenario(
            id = "eddard_agot", eraId = "agot", playerId = "char_eddard_agot",
            title = "Lord Eddard Stark · The North", subtitle = "Warden of the North · 298 AC",
            year = 298, difficulty = "Recommended",
            summary = "Command Winterfell, the Neck, and proud northern houses from White Harbor to Bear Island. Guard the realm against schemes in the south and ancient dread beyond the Wall.",
            illustration = "winter_wall"
        ),
        BookmarkScenario(
            id = "tywin_agot", eraId = "agot", playerId = "char_tywin_agot",
            title = "Lord Tywin Lannister · Westerlands", subtitle = "Warden of the West · 298 AC",
            year = 298, difficulty = "Recommended",
            summary = "Wield the bottomless gold of Casterly Rock and Lannisport. Debt binds the Iron Throne to House Lannister—secure your legacy across all Seven Kingdoms by coin or steel.",
            illustration = "war_council"
        ),
        BookmarkScenario(
            id = "stannis_agot", eraId = "agot", playerId = "char_stannis_agot",
            title = "Lord Stannis Baratheon · Dragonstone", subtitle = "Master of Ships · 298 AC",
            year = 298, difficulty = "Hard",
            summary = "Hold the smoking volcanic citadel of Dragonstone and command the narrow sea fleet. Uncover the truth of the royal succession and press an ironclad claim to the Iron Throne.",
            illustration = "dragon_fire"
        ),
        BookmarkScenario(
            id = "balon_agot", eraId = "agot", playerId = "char_balon_agot",
            title = "Lord Balon Greyjoy · Iron Islands", subtitle = "Lord Reaper of Pyke · 298 AC",
            year = 298, difficulty = "Challenging",
            summary = "Launch longships from Pyke, Harlaw, and Great Wyk to reave the Sunset Sea. Reclaim the Old Way by paying the iron price along the coasts of the Westerlands and North.",
            illustration = "storm_fleet"
        ),
        BookmarkScenario(
            id = "doran_agot", eraId = "agot", playerId = "char_doran_agot",
            title = "Prince Doran Martell · Dorne", subtitle = "Unbowed, Unbent, Unbroken · 298 AC",
            year = 298, difficulty = "Challenging",
            summary = "Rule Sunspear and the Red Mountains with cold patience. Outmaneuver rival Lannisters, guard the Boneway, and bide your hour for Dorne’s revenge.",
            illustration = "throne"
        )
    )

    val TRAITS: Map<String, TraitDef> = listOf(
        TraitDef("ambitious", "Ambitious", "personality", "Driven to expand titles and authority.", mapOf("diplomacy" to 1, "martial" to 1, "stewardship" to 1, "intrigue" to 2, "learning" to 1), vassalOpinion = -5, oppositeId = "content", accentColor = 0xFF8E2920),
        TraitDef("content", "Content", "personality", "Finds peace in modest rule.", mapOf("stewardship" to 1, "learning" to 2, "intrigue" to -1), vassalOpinion = 10, oppositeId = "ambitious", accentColor = 0xFF4A6B4E),
        TraitDef("brave", "Brave", "personality", "Leads from the frontlines.", mapOf("martial" to 2, "prowess" to 4), vassalOpinion = 5, oppositeId = "craven", accentColor = 0xFFA84222),
        TraitDef("craven", "Craven", "personality", "Avoids peril and single combat.", mapOf("intrigue" to 2, "martial" to -2, "prowess" to -4), vassalOpinion = -10, oppositeId = "brave", accentColor = 0xFF6D6154),
        TraitDef("just", "Just", "personality", "Upholds feudal law and contracts.", mapOf("stewardship" to 2, "learning" to 1, "intrigue" to -2), vassalOpinion = 10, sameTraitOpinion = 10, oppositeId = "arbitrary", accentColor = 0xFF3B5C7A),
        TraitDef("arbitrary", "Arbitrary", "personality", "Bends law to personal whim.", mapOf("intrigue" to 3, "stewardship" to -2), vassalOpinion = -10, dreadGain = 15, oppositeId = "just", accentColor = 0xFF7A3E53),
        TraitDef("deceitful", "Deceitful", "personality", "Master of half-truths and ciphered letters.", mapOf("intrigue" to 4, "diplomacy" to -2), vassalOpinion = -5, oppositeId = "honest", accentColor = 0xFF5B3D6B),
        TraitDef("honest", "Honest", "personality", "Speaks plainly and honors oaths.", mapOf("diplomacy" to 3, "intrigue" to -3), vassalOpinion = 10, oppositeId = "deceitful", accentColor = 0xFF4E725A),
        TraitDef("zealous", "Zealous", "personality", "Devout defender of the faith.", mapOf("martial" to 2, "learning" to 1), sameTraitOpinion = 15, monthlyPiety = 0.8, oppositeId = "cynical", accentColor = 0xFFB58932),
        TraitDef("cynical", "Cynical", "personality", "Questions dogma and reads motives sharply.", mapOf("intrigue" to 2, "learning" to 2), monthlyPiety = -0.3, oppositeId = "zealous", accentColor = 0xFF696259),
        TraitDef("wrathful", "Wrathful", "personality", "Quick to draw steel and punish slights.", mapOf("martial" to 2, "prowess" to 3, "diplomacy" to -2), dreadGain = 15, oppositeId = "calm", accentColor = 0xFF9E2A1F),
        TraitDef("calm", "Calm", "personality", "Unshaken in crisis.", mapOf("diplomacy" to 1, "intrigue" to 1, "stewardship" to 1), vassalOpinion = 5, oppositeId = "wrathful", accentColor = 0xFF4B6B73),
        TraitDef("generous", "Generous", "personality", "Lavish host of banquets and patronage.", mapOf("diplomacy" to 3, "stewardship" to -1), vassalOpinion = 12, taxMult = -0.05, oppositeId = "greedy", accentColor = 0xFFC28A2B),
        TraitDef("greedy", "Greedy", "personality", "Extracts every silver penny from tolls.", mapOf("stewardship" to 3, "diplomacy" to -2), vassalOpinion = -10, taxMult = 0.15, oppositeId = "generous", accentColor = 0xFF9C7822),
        TraitDef("diligent", "Diligent", "personality", "Works tirelessly over ledgers and charters.", mapOf("stewardship" to 2, "diplomacy" to 1, "learning" to 1), taxMult = 0.08, levyMult = 0.08, accentColor = 0xFF546847),
        TraitDef("paranoid", "Paranoid", "personality", "Suspects betrayal behind every pillar.", mapOf("intrigue" to 3, "diplomacy" to -2), vassalOpinion = -5, accentColor = 0xFF5B4536),
        TraitDef("brilliant_strategist", "Brilliant Strategist", "education", "Trained in siegecraft and pitched battle.", mapOf("martial" to 6, "prowess" to 4), levyMult = 0.15, accentColor = 0xFF8E2920),
        TraitDef("grey_eminence", "Grey Eminence", "education", "Peerless orator across rival courts.", mapOf("diplomacy" to 6), vassalOpinion = 10, monthlyPrestige = 0.6, accentColor = 0xFF3B5C7A),
        TraitDef("midas_touched", "Midas Touched", "education", "Master of mints and royal treasuries.", mapOf("stewardship" to 6), taxMult = 0.18, accentColor = 0xFFB58932),
        TraitDef("elusive_shadow", "Elusive Shadow", "education", "Trained in blackmail and silent daggers.", mapOf("intrigue" to 6, "prowess" to 2), dreadGain = 10, accentColor = 0xFF4F355C),
        TraitDef("mastermind_theologian", "Mastermind Theologian", "education", "Scholar of canon law and scripture.", mapOf("learning" to 6), monthlyPiety = 0.8, accentColor = 0xFF4E725A),
        TraitDef("genius", "Genius", "congenital", "Rare clarity of mind across statecraft.", mapOf("diplomacy" to 4, "martial" to 4, "stewardship" to 4, "intrigue" to 4, "learning" to 4), vassalOpinion = 5, accentColor = 0xFFC89B3C),
        TraitDef("herculean", "Herculean", "congenital", "Towering vigor and strength in arms.", mapOf("prowess" to 8, "martial" to 2), accentColor = 0xFF9E2A1F),
        TraitDef("scarred", "Scarred", "health", "Living proof of martial courage.", mapOf("prowess" to 2), monthlyPrestige = 0.25, accentColor = 0xFF7B4635),
        TraitDef("wounded", "Wounded", "health", "Recovering from grievous steel.", mapOf("prowess" to -4, "martial" to -2), accentColor = 0xFFA12622),
        TraitDef("holy_warrior", "Holy Warrior", "commander", "Inspires crusading fervor in battle.", mapOf("martial" to 3, "prowess" to 3), monthlyPiety = 0.4, accentColor = 0xFFB58932),
        TraitDef("siege_engineer", "Siege Engineer", "commander", "Knows counterweights and sapping trenches.", mapOf("martial" to 2, "stewardship" to 1), accentColor = 0xFF69533D),
        TraitDef("unyielding_defense", "Unyielding Defender", "commander", "Anchors shield walls and braces spears against heavy shock.", mapOf("martial" to 2, "prowess" to 2), accentColor = 0xFF3B5C7A),
        TraitDef("organizer", "Campaign Organizer", "commander", "Drills rapid column marches and outrider screening.", mapOf("martial" to 2, "stewardship" to 2), accentColor = 0xFF4E725A),
        TraitDef("raider", "Corsair & Raider", "commander", "Leads ruthless maritime blockades and coastal privateering.", mapOf("martial" to 2, "intrigue" to 2, "prowess" to 2), dreadGain = 10, accentColor = 0xFF8E2920),
        TraitDef("journaler", "Journaler", "health", "Unburdens the mind in private chronicles.", mapOf("learning" to 2, "intrigue" to 1), monthlyPrestige = 0.15, accentColor = 0xFF4B6B73),
        TraitDef("athletic", "Athletic", "health", "Maintains rigorous riding and combat drills.", mapOf("prowess" to 4, "martial" to 1), accentColor = 0xFF4E725A),
        TraitDef("flagellant", "Flagellant", "health", "Seeks harsh penance in secret vigils.", mapOf("learning" to 1, "prowess" to -1), dreadGain = 8, monthlyPiety = 0.5, accentColor = 0xFF7A3027),
        TraitDef("bastard", "Bastard", "congenital", "Born outside wedlock.", mapOf("intrigue" to 1), vassalOpinion = -5, accentColor = 0xFF6D6154)
    ).associateBy { it.id }

    val FAITH_CATALOG = listOf(
        FaithDef(
            "Oriental Orthodox", "Oriental Orthodox", "Christian", 0xFFA8327D,
            "Coptic Pope of Alexandria & Armenian Catholicos", "Righteous", "Allowed", "Monogamous",
            listOf("Miaphysite Christology", "Alexandrian Catechetical School", "Monastic Asceticism"),
            listOf("alexandria", "armenia", "antioch", "cairo", "jerusalem"),
            "+1 Learning · +0.6 Monthly Piety · +10% Church Tax", 0.6, learningBonus = 1,
            description = "Rooted in the Apostolic Sees of Alexandria, Antioch, and Armenia following Chalcedon (451 AD), defending the united Miaphysite nature of Christ."
        ),
        FaithDef(
            "Nicene Christianity", "Nicene Christianity", "Christian", 0xFFB8332A,
            "Pentarchy of Rome & Constantinople", "Righteous", "Allowed", "Monogamous",
            listOf("Chalcedonian Creed", "Imperial Synod", "Sacred Monasticism"),
            listOf("roma", "thracia", "antioch", "jerusalem", "alexandria"),
            "+1 Diplomacy · +0.5 Monthly Piety", 0.5,
            description = "The imperial Nicene-Chalcedonian Church of Late Antiquity uniting Rome, Constantinople, and imperial dioceses."
        ),
        FaithDef(
            "Catholic", "Catholic", "Christian", 0xFFC9442E,
            "Papacy of Rome", "Righteous", "Forbidden", "Monogamous",
            listOf("Armed Pilgrimages", "Monasticism", "Communion of Rome"),
            listOf("roma", "jerusalem", "galicia", "cologne", "kent"),
            "+0.6 Monthly Piety · Crusade & Papal Aid Access", 0.6,
            description = "Latin Western Christendom obedient to the Apostolic See of Saint Peter in Rome."
        ),
        FaithDef(
            "Orthodox", "Orthodox", "Christian", 0xFF732982,
            "Ecumenical Patriarchate of Constantinople", "Righteous", "Allowed", "Monogamous",
            listOf("Pentarchy", "Hesychasm & Contemplation", "Caesaropapist Liturgy"),
            listOf("thracia", "antioch", "jerusalem", "athens", "kyiv"),
            "+1 Stewardship · +0.5 Monthly Piety", 0.5, stewardshipBonus = 1,
            description = "Eastern Chalcedonian Orthodoxy radiating from Hagia Sophia across Greece, Anatolia, Georgia, and Rus'."
        ),
        FaithDef(
            "Arian Christianity", "Arian Christianity", "Christian", 0xFF3F72A8,
            "Gothic & Vandal Synods", "Pluralist", "Allowed", "Monogamous",
            listOf("Vernacular Scripture", "Adaptive Law", "Federate Synod"),
            listOf("tunis", "toulouse", "toledo", "romagna", "hungary"),
            "+1 Martial · +8 Germanic Opinion", 0.3, martialBonus = 1,
            description = "The Migration-Era Christian creed embraced by Visigothic, Vandal, Ostrogothic, and Burgundian realms."
        ),
        FaithDef(
            "Sunni Islam", "Sunni Islam", "Islamic", 0xFF1D7856,
            "Abbasid Caliphate of Baghdad", "Righteous", "Allowed", "Polygamous",
            listOf("Jurisprudence (Fiqh)", "Struggle & Submission", "Sacred Hajj Pilgrimage"),
            listOf("hejaz", "medina", "jerusalem", "baghdad", "cordoba"),
            "+1 Stewardship · +0.6 Monthly Piety · Jihad Access", 0.6, stewardshipBonus = 1,
            description = "Orthodox Sunni Islam following the prophetic Sunnah and classical schools of Baghdad and Córdoba."
        ),
        FaithDef(
            "Ismaili Shia", "Ismaili Shia", "Islamic", 0xFF3AA372,
            "Fatimid Imam-Caliphate of Cairo", "Righteous", "Allowed", "Polygamous",
            listOf("Esoteric Wisdom", "Sacred Lineage of Ali", "House of Knowledge"),
            listOf("hejaz", "medina", "cairo", "jerusalem", "damascus"),
            "+1 Learning · +0.5 Monthly Piety", 0.5, learningBonus = 1,
            description = "Shia Ismaili Caliphate centered on Al-Azhar in Cairo."
        ),
        FaithDef(
            "Zoroastrianism", "Zoroastrianism", "Dualist & Mazdan", 0xFFD99824,
            "Moabadan-Moabad of Ctesiphon", "Righteous", "Allowed", "Polygamous",
            listOf("Sacred Fire Temples", "Cosmic Truth (Asha)", "Royal Xwedodah"),
            listOf("persia_fars", "azerbaijan", "baghdad", "rayy", "khorasan"),
            "+1 Stewardship · +0.5 Monthly Piety", 0.5, stewardshipBonus = 1,
            description = "Ancient Mazda-worshiping faith of Eranshahr, tended at eternal fire altars."
        ),
        FaithDef(
            "Germanic Paganism", "Germanic Paganism", "Pagan", 0xFF706038,
            "Unorganized Gothi & Priests", "Pluralist", "Allowed", "Polygamous",
            listOf("Warmonger Raiding", "Blót Sacrifices", "Ancestral Runes"),
            listOf("sweden", "denmark", "norway", "saxony", "holstein"),
            "+2 Martial · Unlocks Border Raiding", 0.3, martialBonus = 2,
            description = "Old Northern and Saxon rites venerating Woden, Thunor, and sacred groves."
        ),
        FaithDef(
            "Celtic Paganism", "Celtic Paganism", "Pagan", 0xFF2F8A4E,
            "Arch-Druids of Tara & Alba", "Pluralist", "Allowed", "Monogamous",
            listOf("Druidic Lore", "Sacred Springs", "Brehon Oaths"),
            listOf("hibernia", "munster", "caledonia", "wales", "lothian"),
            "+1 Learning · +1 Martial · Unlocks Raiding", 0.35, learningBonus = 1, martialBonus = 1,
            description = "Ancient insular traditions guarded by brehons, bards, and druids."
        ),
        FaithDef(
            "Tengriism", "Tengriism", "Pagan", 0xFF7D4F30,
            "Sky-Shamans of the Steppe", "Pluralist", "Allowed", "Polygamous",
            listOf("Eternal Blue Sky", "Steppe Horse Lords", "Warmonger Conquest"),
            listOf("pontic_steppe", "wallachia", "hungary", "crimea", "merv"),
            "+2 Martial · Unlocks Steppe Raiding", 0.3, martialBonus = 2,
            description = "Nomadic worship of Eternal Sky Tengri across the Danubian plains and Pontic steppe."
        ),
        FaithDef(
            "Arabian Monotheism", "Arabian Monotheism", "Dualist & Mazdan", 0xFF238C74,
            "Sanctuary Wardens of Himyar & Hejaz", "Pluralist", "Allowed", "Polygamous",
            listOf("Caravan Hospitality", "Hanif Monotheism", "Sacred Sanctuary"),
            listOf("hejaz", "medina", "petra_arabia", "al_hirah", "jerusalem"),
            "+1 Stewardship · +0.4 Monthly Piety", 0.4, stewardshipBonus = 1,
            description = "Pre-Islamic monotheistic and Himyarite-Arabian traditions of Mecca and Petra."
        ),
        FaithDef(
            "Judaism", "Judaism", "Jewish", 0xFF356BA6,
            "Exilarchate & Rabbinic Academies", "Righteous", "Allowed", "Monogamous",
            listOf("Torah Scholarship", "Communal Identity", "Chosen Covenant"),
            listOf("jerusalem", "baghdad", "alexandria", "damascus", "cairo"),
            "+2 Learning · +0.5 Monthly Piety", 0.5, learningBonus = 2,
            description = "Rabbinic Judaism flourishing across Babylonian academies and Mediterranean ports."
        )
    )

    private val FAITHS_MAP = FAITH_CATALOG.associateBy { it.id }

    fun getFaithDef(faithName: String): FaithDef = FAITHS_MAP[faithName] ?: FaithDef(
        faithName, faithName, "Christian", 0xFF8E2920, "Local Priesthood", "Righteous",
        "Allowed", "Monogamous", listOf("Ancestral Rite", "Sacred Scripture", "Moral Law"),
        emptyList(), "+0.3 Monthly Piety", 0.3, description = "Established medieval religious tradition."
    )

    fun getFaithHostility(faithA: String, faithB: String): String {
        if (faithA == faithB) return "Righteous"
        val defA = getFaithDef(faithA)
        val defB = getFaithDef(faithB)
        if (defA.family == defB.family) {
            val astrayPairs = setOf(
                "Catholic" to "Orthodox", "Orthodox" to "Catholic",
                "Nicene Christianity" to "Oriental Orthodox", "Oriental Orthodox" to "Nicene Christianity",
                "Orthodox" to "Oriental Orthodox", "Oriental Orthodox" to "Orthodox",
                "Catholic" to "Oriental Orthodox", "Oriental Orthodox" to "Catholic"
            )
            if ((faithA to faithB) in astrayPairs) return "Astray"
            if (defA.family == "Islamic" || defA.family == "Christian") return "Hostile"
            return "Astray"
        }
        return if (defA.pluralism == "Pluralist" || defB.pluralism == "Pluralist") "Hostile" else "Evil"
    }

    fun canFaithRaid(faithName: String): Boolean =
        faithName == "Germanic Paganism" || faithName == "Celtic Paganism" || faithName == "Tengriism"

    fun getLevelOfDevotion(piety: Double): DevotionLevel = when {
        piety >= 1200 -> DevotionLevel(5, "Religious Icon", 20)
        piety >= 750 -> DevotionLevel(4, "Paragon of Virtue", 14)
        piety >= 420 -> DevotionLevel(3, "Devoted Servant", 9)
        piety >= 180 -> DevotionLevel(2, "Faithful", 5)
        piety >= 50 -> DevotionLevel(1, "Dutiful", 2)
        else -> DevotionLevel(0, "Wayward", -4)
    }

    fun getLevelOfFame(prestige: Double): FameLevel = when {
        prestige >= 1500 -> FameLevel(5, "The Living Legend", 4, 20)
        prestige >= 950 -> FameLevel(4, "Exalted Among Men", 3, 14)
        prestige >= 550 -> FameLevel(3, "Illustrious", 2, 9)
        prestige >= 260 -> FameLevel(2, "Distinguished", 1, 5)
        prestige >= 90 -> FameLevel(1, "Established", 0, 2)
        else -> FameLevel(0, "Unknown", 0, 0)
    }

    val BUILDINGS: Map<String, BuildingDef> = listOf(
        BuildingDef("castle_keep", "Castra & Curtain Wall", "Fortified ramparts strengthening garrison defense.", 110, 6, 0.2, 150, 2, 0.0, 0.0),
        BuildingDef("barracks", "Limitanei Muster Camp", "Trains frontier soldiers and retinue guards.", 90, 5, 0.0, 260, 0, 0.0, 0.0),
        BuildingDef("guildhall", "Forum & Caravan Emporium", "Boosts Mediterranean & Silk Road tolls.", 100, 5, 1.5, 0, 0, 0.08, 0.0),
        BuildingDef("monastery", "Basilica & Fire Temple", "Produces codices, sacred piety, and civic harmony.", 95, 5, 0.4, 40, 0, 0.05, 0.55),
        BuildingDef("granary", "Annona Imperial Granaries", "Sustains dense populations and development.", 85, 4, 0.85, 95, 0, 0.1, 0.0),
        BuildingDef("siege_works", "Armamentaria & Siege Yard", "Forges armor, bows, and torsion ballistae.", 120, 6, 0.5, 115, 1, 0.04, 0.0)
    ).associateBy { it.type }

    val MEN_AT_ARMS_CATALOG: Map<String, MenAtArmsDef> = listOf(
        MenAtArmsDef(
            type = "horse_archers",
            name = "Steppe Horse-Archer Skirmishers",
            description = "Fast mounted bowmen built for Feigned Retreat, harassing enemy columns & cutting supply lines.",
            recruitCost = 92, damage = 38, toughness = 18, siegePower = 0.5, monthlyUpkeep = 2.2, menPerRank = 100,
            role = "skirmish",
            counters = listOf("armored_footmen", "pikemen", "crossbowmen"),
            terrainBonuses = mapOf("plains" to 35, "hills" to 15, "forest" to -15, "mountains" to -20),
            skirmishPower = 48, meleePower = 20, pursuitPower = 46, screenDefense = 24, marchBonus = 2, supplyDrain = 1.15
        ),
        MenAtArmsDef(
            type = "peltast_skirmishers",
            name = "Mountain Javelin & Sling Peltasts",
            description = "Agile rough-ground skirmishers that ambush knights & disrupt formations in woods and hills.",
            recruitCost = 68, damage = 28, toughness = 16, siegePower = 0.5, monthlyUpkeep = 1.4, menPerRank = 100,
            role = "skirmish",
            counters = listOf("light_horsemen", "scout_outriders"),
            terrainBonuses = mapOf("hills" to 30, "forest" to 30, "mountains" to 25, "plains" to -10),
            skirmishPower = 38, meleePower = 18, pursuitPower = 24, screenDefense = 28, marchBonus = 1, supplyDrain = 0.75
        ),
        MenAtArmsDef(
            type = "armored_footmen",
            name = "Comitatenses Shield-Wall Infantry",
            description = "Disciplined iron-clad footmen that anchor the battle center & storm fortress breaches.",
            recruitCost = 82, damage = 34, toughness = 36, siegePower = 1.5, monthlyUpkeep = 1.8, menPerRank = 100,
            role = "line",
            counters = listOf("light_horsemen", "peltast_skirmishers"),
            terrainBonuses = mapOf("forest" to 15, "hills" to 10, "coast" to 10),
            skirmishPower = 12, meleePower = 38, pursuitPower = 12, screenDefense = 34, marchBonus = 0, supplyDrain = 0.95
        ),
        MenAtArmsDef(
            type = "pikemen",
            name = "Phalanx & Pike Square",
            description = "Dense wall of ash pikes engineered to impale Cataphract charges & hold mountain passes.",
            recruitCost = 78, damage = 26, toughness = 40, siegePower = 0.5, monthlyUpkeep = 1.7, menPerRank = 100,
            role = "line",
            counters = listOf("light_horsemen", "scout_outriders"),
            terrainBonuses = mapOf("mountains" to 32, "hills" to 22, "plains" to -5),
            skirmishPower = 8, meleePower = 32, pursuitPower = 8, screenDefense = 38, marchBonus = -1, supplyDrain = 0.9
        ),
        MenAtArmsDef(
            type = "light_horsemen",
            name = "Clibanarii & Savaran Cataphracts",
            description = "Armored shock lancers delivering decisive wedge charges on open plains & lethal pursuit.",
            recruitCost = 110, damage = 44, toughness = 28, siegePower = 0.0, monthlyUpkeep = 2.6, menPerRank = 100,
            role = "shock",
            counters = listOf("crossbowmen", "horse_archers", "peltast_skirmishers"),
            terrainBonuses = mapOf("plains" to 32, "hills" to -10, "mountains" to -35, "forest" to -20),
            skirmishPower = 22, meleePower = 48, pursuitPower = 46, screenDefense = 22, marchBonus = 1, supplyDrain = 1.35
        ),
        MenAtArmsDef(
            type = "crossbowmen",
            name = "Composite & Pavise Archers",
            description = "Armor-piercing volley specialists that shred shield walls behind wooden pavises.",
            recruitCost = 88, damage = 42, toughness = 18, siegePower = 1.0, monthlyUpkeep = 2.0, menPerRank = 100,
            role = "line",
            counters = listOf("armored_footmen", "pikemen"),
            terrainBonuses = mapOf("hills" to 22, "mountains" to 18, "forest" to 8),
            skirmishPower = 42, meleePower = 18, pursuitPower = 18, screenDefense = 26, marchBonus = 0, supplyDrain = 0.95
        ),
        MenAtArmsDef(
            type = "scout_outriders",
            name = "Light Outrider & Forager Cavalry",
            description = "Screened scouts protecting supply wagons, guarding against ambushes & speeding marches.",
            recruitCost = 72, damage = 24, toughness = 20, siegePower = 0.0, monthlyUpkeep = 1.5, menPerRank = 100,
            role = "recon",
            counters = listOf("horse_archers", "peltast_skirmishers"),
            terrainBonuses = mapOf("plains" to 20, "hills" to 15, "forest" to 10),
            skirmishPower = 30, meleePower = 20, pursuitPower = 40, screenDefense = 42, marchBonus = 3, supplyDrain = 0.65
        ),
        MenAtArmsDef(
            type = "sapper_engineers",
            name = "Royal Sappers & Miner Corps",
            description = "Tunnelers and earthwork builders who undermine stone walls and cut siege casualties.",
            recruitCost = 96, damage = 14, toughness = 22, siegePower = 12.0, monthlyUpkeep = 2.1, menPerRank = 50,
            role = "artillery",
            counters = emptyList(),
            terrainBonuses = mapOf("mountains" to 20, "hills" to 20),
            skirmishPower = 6, meleePower = 14, pursuitPower = 4, screenDefense = 20, marchBonus = -1, supplyDrain = 1.0
        ),
        MenAtArmsDef(
            type = "mangonels",
            name = "Torsion Onagers & Trebuchets",
            description = "Heavy siege artillery built to crack castle walls and create assault breaches.",
            recruitCost = 120, damage = 10, toughness = 12, siegePower = 20.0, monthlyUpkeep = 2.6, menPerRank = 25,
            role = "artillery",
            counters = emptyList(),
            terrainBonuses = emptyMap(),
            skirmishPower = 4, meleePower = 6, pursuitPower = 2, screenDefense = 10, marchBonus = -2, supplyDrain = 1.4
        )
    ).associateBy { it.type }

    val TACTICAL_DOCTRINES = listOf(
        TacticalDoctrineDef(
            "balanced", "Combined Arms Doctrine", "Skirmish Screen + Line + Cavalry Support", "All Terrains",
            "+12% Power if fielding 3+ unit roles · Zero terrain weakness"
        ),
        TacticalDoctrineDef(
            "feigned_retreat", "Parthian Feigned Retreat", "Horse Archers & Mobile Cavalry Trap", "Plains / Steppe",
            "+32% Skirmish & +24% Pursuit · Drains heavy enemy Morale before melee"
        ),
        TacticalDoctrineDef(
            "shield_wall", "Testudo & Pike Bastion", "Armored Footmen & Pike Wall", "Mountains / Hills",
            "+30% Frontline Toughness · -35% Enemy Arrow/Cavalry Shock"
        ),
        TacticalDoctrineDef(
            "heavy_wedge", "Cataphract Shock Wedge", "Armored Lancers & Knights Breakthrough", "Plains",
            "+34% Melee Shock · High Morale damage (vulnerable vs Pike Walls)"
        ),
        TacticalDoctrineDef(
            "skirmish_ambush", "Broken-Ground Ambush", "Peltasts, Archers & Scouts Encirclement", "Forest / Hills / Mountains",
            "+35% Rough Terrain Skirmish · Shatters enemy Cavalry & Siege trains"
        )
    )

    val SIEGE_TACTICS = listOf(
        SiegeTacticDef("bombard", "Bombard Curtain Walls", "Balanced wall breaching & steady progress; maximizes Mangonels."),
        SiegeTacticDef("sap", "Undermining & Trench Sapping", "Bypasses thick stone walls & accelerates Breach creation; favors Sappers."),
        SiegeTacticDef("starve", "Circumvallation & Blockade", "Slows direct progress, starves enemy garrison morale fast for bloodless surrender.")
    )

    val SKIRMISH_MISSION_DEFS = listOf(
        SkirmishMissionDef("harass_army", "Horse-Archer Harassment", 3, 12, "Strike enemy field army at range: inflict attrition, -18 Morale, -15 Supplies."),
        SkirmishMissionDef("cut_supply", "Cut Enemy Supply Lines", 3, 15, "Sever logistics behind enemy lines for 45 days & starve enemy armies nearby."),
        SkirmishMissionDef("ambush_scouts", "Establish Screen & Ambush", 2, 10, "Prepare broken-ground ambush hitting incoming enemies for -20% strength."),
        SkirmishMissionDef("forage_convoy", "Armed Forage Raid", 2, 8, "Plunder rival baggage granaries to restore +26 Supplies to your host.")
    )

    val BATTLE_UNIT_ORDERS = listOf(
        UnitOrderDef("hold_line", "Hold Line & Anchor", "HOLD", "center", "+35% Screen Defense · +25% Morale Hold · Braces against Shock Charges"),
        UnitOrderDef("skirmish_screen", "Skirmish Volley", "SKIR", "vanguard", "+42% Phase 1 Skirmish & Morale Drain · Pulls back from heavy clash"),
        UnitOrderDef("flank_left", "Left Flank Envelop", "FL-L", "left", "+32% Flanking Disruption & Pursuit · Strikes exposed Center & Artillery"),
        UnitOrderDef("flank_right", "Right Flank Sweep", "FL-R", "right", "+32% Flanking Shock & Rout Harvest · Sweeps vulnerable wings"),
        UnitOrderDef("shock_charge", "Heavy Shock Charge", "CHRG", "center", "+45% Phase 2 Melee Shock · Shatters lines (weak vs braced Pikes!)"),
        UnitOrderDef("reserve_counter", "Tactical Reserve", "RESV", "reserve", "-30% Early Losses · Guards Flanks & delivers Phase 3 Counter-Charge")
    )

    fun defaultOrderForUnit(unitType: String): String = when (unitType) {
        "horse_archers", "peltast_skirmishers", "crossbowmen" -> "skirmish_screen"
        "light_horsemen", "scout_outriders" -> "flank_right"
        "sapper_engineers", "mangonels" -> "reserve_counter"
        else -> "hold_line"
    }

    fun getUnitOrderDef(orderId: String): UnitOrderDef =
        BATTLE_UNIT_ORDERS.find { it.id == orderId } ?: BATTLE_UNIT_ORDERS.first()

    val COMMANDER_ARCHETYPES = listOf(
        CommanderArchetype("marshal_shield", "Shield-Wall Tactician", 14, 14, 7, "unyielding_defense", "Phalanx & Hold Line Specialist (+18% Screen/Defense)", 55),
        CommanderArchetype("hetman_steppe", "Steppe Cavalry Hetman", 15, 13, 8, "organizer", "Flank & Horse-Archer Specialist (+25% Skirmish/March)", 60),
        CommanderArchetype("sapper_captain", "Master Siege Engineer", 13, 10, 9, "siege_engineer", "Bombard & Sapping Specialist (+45% Siege Speed)", 55),
        CommanderArchetype("corsair_admiral", "Corsair Fleet Admiral", 13, 14, 13, "raider", "Blockade, Naval Combat & Officer Piracy Expert", 55)
    )

    val NAVAL_MISSIONS = listOf(
        NavalMissionDef("patrol", "Home Waters Patrol", "Guards your ports against piracy & adds +10% Coastal Trade Gold."),
        NavalMissionDef("escort_trade", "Escort Merchant Convoys", "Shields Sea Trade Routes from brigands & lifts Maritime Profit +18%."),
        NavalMissionDef("war_raid", "Amphibious Shore Support", "Connects Coastal Army Sea Supply Lines (+3/d) & grants +12% Shore Battle Bonus."),
        NavalMissionDef("blockade", "Naval Port Blockade", "Target any foreign coast to sever Sea Trade, starve Siege Garrisons & cut enemy supply!"),
        NavalMissionDef("piracy", "Officer Privateering & Piracy", "Deploy your Admiral to raid foreign shipping for Gold Spoils & Dread (+Infamy risk).")
    )

    val INNOVATIONS = listOf(
        InnovationDef("codex_juris", "Codex of Written Law", "Late Antiquity", 400, "Imperial legal compendiums standardizing courts and wills.", "+6% Demesne Tax · +5 Vassal Opinion"),
        InnovationDef("heavy_cataphracts", "Heavy Cataphract Saddles", "Late Antiquity", 400, "Reinforced saddles and mail barding for cavalry.", "+8% Realm Levies · Stronger Cavalry"),
        InnovationDef("plenary_assemblies", "Plenary Royal Assemblies", "Late Antiquity", 400, "Councils of magnates ratifying crown decrees.", "Unlocks Crown Authority Level 3"),
        InnovationDef("manorialism", "Feudal Manorialism", "Early Medieval", 750, "Three-field crop rotation multiplying estate yields.", "+10% Demesne Tax · Faster Growth"),
        InnovationDef("muster_rolls", "Banner Muster Rolls", "Early Medieval", 750, "Parchment levy registries binding every knightly fee.", "+12% Levies · +1 Demesne Limit"),
        InnovationDef("battlements", "Stone Keeps & Battlements", "Early Medieval", 750, "Quarried stone donjons and machicolations.", "+1 Garrison Fort Level"),
        InnovationDef("heraldry", "Heraldic Chivalry", "High Medieval", 1050, "Codified coats of arms and tournament courts.", "+0.6 Prestige/mo · +4 Prowess"),
        InnovationDef("royal_prerogative", "Royal Prerogative", "High Medieval", 1050, "Indivisible sovereignty for the reigning crown.", "Unlocks Authority 4 & Designate Heir"),
        InnovationDef("trebuchets", "Counterweight Trebuchets", "High Medieval", 1050, "Timber engines hurling stone against curtain walls.", "+35% Siege Speed"),
        InnovationDef("banking_guilds", "Banking Houses & Letters", "Late Medieval", 1250, "Bills of exchange and royal mint standardization.", "+14% Tax · +1 Demesne · +2 Trade Routes"),
        InnovationDef("primogeniture_law", "Indivisible Primogeniture", "Late Medieval", 1250, "Inheritance charters preventing demesne fragmentation.", "Unlocks Primogeniture · +6 Opinion"),
        InnovationDef("bombards", "Cast Bronze Bombards", "Late Medieval", 1320, "Black-powder artillery shattering stone citadels.", "+60% Siege Speed · +15% Strength")
    )

    val INNOVATIONS_BY_ID: Map<String, InnovationDef> = INNOVATIONS.associateBy { it.id }

    val COURT_POSITIONS_CATALOG = listOf(
        CourtPositionDef("physician", "Court Physician", "learning", 1.5, "Heals wounds faster & shields court from Plague."),
        CourtPositionDef("antiquarian", "Royal Antiquarian", "learning", 1.2, "+0.4 Prestige/mo, +0.2 Dyn. Prestige/mo & relic commissions."),
        CourtPositionDef("bodyguard", "Sworn Bodyguard", "prowess", 1.3, "+25% defense against Murder & Imprisonment."),
        CourtPositionDef("master_of_horse", "Master of the Horse", "martial", 1.4, "+35% Army March Speed across provinces."),
        CourtPositionDef("chronicler", "Court Chronicler", "diplomacy", 1.1, "+0.5 Prestige/mo, +0.4 Dyn. Prestige/mo & +1 Splendor.")
    )

    val MERCENARY_COMPANIES = listOf(
        MercenaryCompanyDef("merc_varangian", "Varangian Axe-Band", "Northern Guard", 140, 650, "Heavy Dane-Axe Huscarls", 220, 42, 1.2, 400),
        MercenaryCompanyDef("merc_catalan", "Great Catalan Company", "Western Mediterranean", 190, 950, "Almogavar Crossbowmen", 280, 38, 1.5, 900),
        MercenaryCompanyDef("merc_lombard", "Lombard Siege Guild", "Northern Italy", 175, 600, "Master Sappers & Mangonels", 180, 26, 4.5, 400),
        MercenaryCompanyDef("merc_ghulam", "Steppe Horse-Archers", "Pontic Marches", 155, 800, "Armored Horse-Archers", 250, 36, 1.0, 400)
    )

    val LIFESTYLE_INFO = mapOf(
        "diplomacy" to LifestyleInfo("diplomacy", "Diplomacy", "August & Family", "Win vassal hearts, forge alliances, and swell prestige.", 0xFF3B5C7A),
        "martial" to LifestyleInfo("martial", "Martial", "Strategist & Gallant", "Command levies, crush fortresses, and duel rivals.", 0xFF8E2920),
        "stewardship" to LifestyleInfo("stewardship", "Stewardship", "Architect & Avaricious", "Fill royal coffers and accelerate development.", 0xFFB58932),
        "intrigue" to LifestyleInfo("intrigue", "Intrigue", "Schemer & Torturer", "Weave lethal plots and rule through dread.", 0xFF5B3D6B),
        "learning" to LifestyleInfo("learning", "Learning", "Scholar & Theologian", "Preserve health, earn piety, and speed technology.", 0xFF4E725A)
    )

    val LIFESTYLE_PERKS = listOf(
        PerkDef("befriend_envoy", "diplomacy", "Benevolent Envoy", 100, "+10 Vassal Opinion · +2 Diplomacy", mapOf("diplomacy" to 2), vassalOpinion = 10),
        PerkDef("dynastic_glory", "diplomacy", "Sovereign Majesty", 140, "+1.2 Monthly Prestige · +2 Diplomacy", mapOf("diplomacy" to 2), monthlyPrestige = 1.2),
        PerkDef("court_peacemaker", "diplomacy", "Peacemaker of the Realm", 180, "+15 Vassal Opinion", vassalOpinion = 15),
        PerkDef("bellicose_levies", "martial", "Bellicose Levy Muster", 100, "+20% Realm Levies · +2 Martial", mapOf("martial" to 2), levyMult = 0.2),
        PerkDef("sapper_corps", "martial", "Sapper & Battering Corps", 140, "+35% Siege Speed · +3 Prowess", mapOf("prowess" to 3), siegeBonus = 0.35),
        PerkDef("chivalric_vanguard", "martial", "Chivalric Vanguard", 180, "+3 Martial · +4 Prowess · +0.8 Prestige/mo", mapOf("martial" to 3, "prowess" to 4), monthlyPrestige = 0.8),
        PerkDef("golden_obligations", "stewardship", "Golden Obligations", 100, "+15% Demesne Tax · +2 Stewardship", mapOf("stewardship" to 2), taxMult = 0.15),
        PerkDef("master_architect", "stewardship", "Royal Architect", 140, "+20% Demesne Tax", mapOf("stewardship" to 2), taxMult = 0.2),
        PerkDef("fearless_taxation", "stewardship", "Exchequer Supreme", 180, "+3 Stewardship · +15% Levies & +15% Tax", mapOf("stewardship" to 3), taxMult = 0.15, levyMult = 0.15),
        PerkDef("truth_is_relative", "intrigue", "Whispering Galleries", 100, "+20% Plot Power · +2 Intrigue", mapOf("intrigue" to 2), schemePower = 20),
        PerkDef("fear_tax", "intrigue", "Dreaded Regency", 140, "+15% Plot Power · +3 Intrigue · +10% Tax", mapOf("intrigue" to 3), taxMult = 0.1, schemePower = 15),
        PerkDef("twice_schemed", "intrigue", "Twice Plotted", 180, "+30% Plot Success · +4 Intrigue", mapOf("intrigue" to 4), schemePower = 30),
        PerkDef("iron_constitution", "learning", "Whole of Body", 100, "+2 Learning · Stronger Health", mapOf("learning" to 2)),
        PerkDef("clerical_patron", "learning", "Monastic Patronage", 140, "+1.2 Monthly Piety · +2 Learning", mapOf("learning" to 2), monthlyPiety = 1.2),
        PerkDef("renaissance_mind", "learning", "Illuminated Scholar", 180, "+3 Learning · +1 Diplomacy · +1 Stewardship", mapOf("learning" to 3, "diplomacy" to 1, "stewardship" to 1))
    )

    val PERKS_BY_ID: Map<String, PerkDef> = LIFESTYLE_PERKS.associateBy { it.id }

    val DYNASTY_LEGACIES = listOf(
        LegacyBranchDef("warfare", "House of Swords", listOf(
            LegacyTierDef(1, "Squire Tradition", 120, "+2 Martial & +2 Prowess for Dynasty"),
            LegacyTierDef(2, "Banneret Discipline", 220, "+15% Realm Levies & +15% Siege Speed"),
            LegacyTierDef(3, "Kings of Steel", 360, "+4 Prowess & +1.0 Monthly Prestige")
        )),
        LegacyBranchDef("law", "Charter of Crowns", listOf(
            LegacyTierDef(1, "Feudal Precedent", 120, "+8 Vassal Opinion for Dynasty rulers"),
            LegacyTierDef(2, "Treasury Guilds", 220, "+12% Demesne Taxes across holdings"),
            LegacyTierDef(3, "Sovereign Compact", 360, "+15 Vassal Opinion & reduced Factions")
        )),
        LegacyBranchDef("guile", "Velvet Dagger", listOf(
            LegacyTierDef(1, "Silent Letters", 120, "+2 Intrigue & +10% Plot Power"),
            LegacyTierDef(2, "Courtly Coercion", 220, "+15% Plot Secrecy & +10 Dread"),
            LegacyTierDef(3, "Shadow Sovereign", 360, "+3 Intrigue & +20% Plot Power")
        )),
        LegacyBranchDef("blood", "Noble Bloodline", listOf(
            LegacyTierDef(1, "Robust Lineage", 120, "+10% Birth & Health resilience"),
            LegacyTierDef(2, "Venerable Elders", 220, "+2 Diplomacy & +2 Learning"),
            LegacyTierDef(3, "Aurelian Grace", 360, "Higher chance for Genius & Herculean heirs")
        ))
    )

    val TRADE_COMMODITIES = mapOf(
        "silk" to TradeCommodityDef("silk", "Samite & Raw Silk", 6.4, 0xFFA8327D, "Persian and Sogdian silk bolts."),
        "spices" to TradeCommodityDef("spices", "Pepper & Frankincense", 5.8, 0xFFD4832A, "Eastern pepper, cloves, myrrh, and frankincense."),
        "gold_ivory" to TradeCommodityDef("gold_ivory", "Gold Dust & Ivory", 6.0, 0xFFD6A82E, "Trans-Saharan gold ingots and carved ivory."),
        "amber" to TradeCommodityDef("amber", "Baltic Amber & Furs", 4.9, 0xFFC96828, "Resin gems and sable pelts."),
        "parchment_glass" to TradeCommodityDef("parchment_glass", "Glassware & Codices", 4.6, 0xFF3B7EA8, "Syrian glass, papyrus/vellum, and reliquaries."),
        "wine" to TradeCommodityDef("wine", "Vintage Wine", 3.9, 0xFF8E2920, "Gascon, Burgundian, and Aegean amphorae."),
        "olive_oil" to TradeCommodityDef("olive_oil", "Olive Oil & Saffron", 3.8, 0xFF6E8538, "Mediterranean lamp oil and Iberian saffron."),
        "wool" to TradeCommodityDef("wool", "Broadcloth & Wool", 4.1, 0xFF3668A3, "Fine English fleeces woven on Flemish looms."),
        "iron" to TradeCommodityDef("iron", "Noric Steel & Arms", 4.2, 0xFF5C646D, "High-carbon steel, Toledo blades, and mail."),
        "salt" to TradeCommodityDef("salt", "Rock & Sea Salt", 3.5, 0xFF9BA3A8, "Preservation salt from Venice and Lüneburg."),
        "timber" to TradeCommodityDef("timber", "Shipbuilding Timber", 3.3, 0xFF2D6B48, "Oaks, pine tar, and Levantine cedar."),
        "grain" to TradeCommodityDef("grain", "Imperial Annona Grain", 3.1, 0xFFB89B34, "Nile Delta, Sicilian, and Danubian wheat.")
    )

    val TRADE_CORRIDORS = listOf(
        TradeCorridorDef("silk_road", "Great Silk & Egnatian Road", "land", 0xFFE5B84B, 1.45,
            listOf("merv", "khorasan", "rayy", "azerbaijan", "armenia", "trebizond", "thracia", "thessalonica", "apulia", "roma"),
            "Overland caravans carrying Samite silk from Khorasan to Constantinople and Rome."),
        TradeCorridorDef("incense_spice", "Red Sea Spice & Incense Way", "land", 0xFFDF8A32, 1.4,
            listOf("hejaz", "medina", "petra_arabia", "damascus", "aleppo", "antioch", "acre", "alexandria", "cairo"),
            "Frankincense, spices, and Damascene steel feeding Levantine ports and the Nile Delta."),
        TradeCorridorDef("mare_nostrum", "Mare Nostrum Maritime League", "sea", 0xFF63D2FF, 1.35,
            listOf("venice", "romagna", "sicilia", "tunis", "alexandria", "rhodes", "thracia", "genoa", "provence", "aragon_barcelona"),
            "Merchant galleys linking Venice, Genoa, Tunis, Constantinople, and Alexandria."),
        TradeCorridorDef("hanseatic_atlantic", "North Sea Wool & Amber Lane", "sea", 0xFF7EC489, 1.3,
            listOf("lusitania", "aquitania", "wessex_london", "flanders", "holland", "holstein", "denmark", "gotland", "pomerelia", "novgorod"),
            "Atlantic cogs trading wine, wool, broadcloth, amber, and Novgorod furs."),
        TradeCorridorDef("trans_saharan", "Maghrebi Gold & Salt Track", "land", 0xFFD6A82E, 1.32,
            listOf("marrakech", "mauretania", "cordoba", "sevilla", "algiers", "kairouan", "tripolitania"),
            "Desert camel trains bringing gold dust and salt cakes to Mediterranean ports."),
        TradeCorridorDef("danube_rus", "Danube & Varangian Fur Road", "land", 0xFFC78BFF, 1.28,
            listOf("novgorod", "smolensk", "kyiv", "crimea", "thracia", "bulgaria", "hungary", "austria", "bavaria", "cologne"),
            "River barges carrying silver, sable pelts, amber, and Danubian timber.")
    )

    private val COUNTY_COMMODITY_OVERRIDES = mapOf(
        "merv" to "silk", "khorasan" to "silk", "rayy" to "silk", "persia_fars" to "silk",
        "shiraz" to "wine", "azerbaijan" to "silk", "baghdad" to "parchment_glass",
        "al_hirah" to "spices", "hejaz" to "spices", "medina" to "spices", "petra_arabia" to "spices",
        "damascus" to "iron", "antioch" to "spices", "aleppo" to "silk", "acre" to "spices",
        "jerusalem" to "olive_oil", "alexandria" to "parchment_glass", "cairo" to "grain",
        "damietta" to "grain", "thebes_aswan" to "gold_ivory", "thracia" to "silk",
        "trebizond" to "silk", "armenia" to "iron", "venice" to "parchment_glass",
        "genoa" to "parchment_glass", "flanders" to "wool", "brabant" to "wool",
        "wessex_london" to "wool", "winchester" to "wool", "east_anglia" to "wool",
        "aquitania" to "wine", "burgundy" to "wine", "champagne" to "wine", "cologne" to "wine",
        "gotland" to "amber", "novgorod" to "amber", "pomerelia" to "amber", "denmark" to "amber",
        "marrakech" to "gold_ivory", "mauretania" to "gold_ivory", "tunis" to "olive_oil",
        "cordoba" to "olive_oil", "sevilla" to "gold_ivory", "toledo" to "iron",
        "bohemia" to "iron", "austria" to "iron", "bavaria" to "salt", "sicilia" to "grain", "apulia" to "olive_oil"
    )

    fun getCountyTradeCommodity(county: County): String {
        val ov = COUNTY_COMMODITY_OVERRIDES[county.id]
        if (ov != null && TRADE_COMMODITIES.containsKey(ov)) return ov
        if (county.id == "armenia" || county.id == "georgia") return "iron"
        if (county.terrain == "coast") return "salt"
        if (county.terrain == "mountains") return "iron"
        if (county.terrain == "forest") return "timber"
        val lat = county.capitalLonLat.getOrNull(1) ?: 45.0
        if (county.terrain == "hills") return if (lat < 44.0) "olive_oil" else "wool"
        return if (lat < 38.0) "spices" else "grain"
    }

    fun getCountyCorridors(countyId: String): List<TradeCorridorDef> =
        TRADE_CORRIDORS.filter { countyId in it.stops }

    fun getCountyTradeHubScore(county: County): Double {
        val corridors = getCountyCorridors(county.id).size
        val guildLvl = county.buildings.find { it.type == "guildhall" }?.level ?: 0
        val granaryLvl = county.buildings.find { it.type == "granary" }?.level ?: 0
        val comm = TRADE_COMMODITIES[getCountyTradeCommodity(county)]!!
        val raw = comm.baseValue * (1.0 + corridors * 0.45) +
            county.development * 0.25 +
            (if (county.isCoastal) 1.8 else 0.0) +
            guildLvl * 2.4 +
            granaryLvl * 0.9
        return (raw * 10.0).roundToInt() / 10.0
    }

    val MERCHANT_TEMPLATES = listOf(
        MerchantTemplate("Marco Dandolo", "Venetian Bailo & Shipmaster", "Italian", 15, "parchment_glass"),
        MerchantTemplate("Vahram of Ani", "Armenian Caravan Master", "Armenian", 14, "silk"),
        MerchantTemplate("Hildebrand of Lübeck", "Hanseatic Alderman", "German", 14, "amber"),
        MerchantTemplate("Mina al-Iskandari", "Alexandrian Spice Factor", "Egyptian-Greek", 16, "spices"),
        MerchantTemplate("Tariq al-Fasi", "Trans-Saharan Caravan Broker", "Berber", 13, "gold_ivory"),
        MerchantTemplate("Baudouin of Bruges", "Flemish Cloth Guildmaster", "Dutch", 14, "wool"),
        MerchantTemplate("Nikephoros Choniates", "Bosporus Customs Logothete", "Greek", 15, "silk"),
        MerchantTemplate("Rodrigo de Burgos", "Iberian Wool & Steel Broker", "Castilian", 13, "iron")
    )

    val MAP_REGION_PRESETS = listOf(
        RegionPreset("world", "All Map", 21.5, 44.5, 1.04f),
        RegionPreset("britannia", "Britannia", -2.8, 53.6, 3.3f),
        RegionPreset("france", "France", 2.0, 47.4, 3.2f),
        RegionPreset("iberia", "Iberia", -4.2, 40.2, 3.2f),
        RegionPreset("hre", "Germany", 11.2, 50.5, 3.1f),
        RegionPreset("italia", "Italia", 12.5, 42.2, 3.2f),
        RegionPreset("scandinavia", "Scandia", 12.5, 58.2, 2.75f),
        RegionPreset("byzantium", "Byzantium", 27.0, 40.4, 2.8f),
        RegionPreset("levant", "Egypt & Levant", 33.5, 31.0, 2.85f),
        RegionPreset("persia", "Persia", 49.5, 34.0, 2.6f)
    )

    val HISTORICAL_RIVERS: List<List<Pair<Double, Double>>> = listOf(
        listOf(-1.8 to 51.7, -0.9 to 51.5, 0.1 to 51.5, 0.8 to 51.5),
        listOf(-3.5 to 52.5, -2.5 to 52.2, -2.3 to 51.8, -2.8 to 51.5),
        listOf(4.5 to 47.6, 3.2 to 48.4, 2.35 to 48.86, 1.1 to 49.44, 0.1 to 49.49),
        listOf(4.2 to 44.8, 3.3 to 46.8, 1.9 to 47.9, 0.68 to 47.39, -1.55 to 47.22, -2.2 to 47.28),
        listOf(8.4 to 46.5, 6.1 to 46.2, 4.83 to 45.76, 4.81 to 43.95, 4.62 to 43.4),
        listOf(9.5 to 46.8, 7.6 to 47.55, 7.75 to 48.58, 8.27 to 50.0, 6.96 to 50.94, 4.47 to 51.92),
        listOf(15.5 to 50.7, 14.4 to 50.1, 13.74 to 51.05, 11.63 to 52.13, 10.0 to 53.55, 8.8 to 53.85),
        listOf(8.5 to 48.0, 11.5 to 48.8, 14.28 to 48.3, 16.37 to 48.2, 19.04 to 47.5, 20.46 to 44.8, 24.0 to 43.7, 28.6 to 45.15),
        listOf(19.0 to 49.7, 19.94 to 50.06, 21.01 to 52.23, 18.65 to 54.35),
        listOf(33.5 to 55.8, 30.52 to 50.45, 32.06 to 49.44, 35.1 to 47.84, 32.6 to 46.63),
        listOf(38.2 to 54.0, 39.2 to 51.67, 43.5 to 48.7, 39.7 to 47.23),
        listOf(7.1 to 44.7, 7.69 to 45.07, 9.7 to 45.05, 11.62 to 44.84, 12.5 to 44.95),
        listOf(-1.8 to 40.3, -4.02 to 39.86, -6.5 to 39.65, -9.14 to 38.72),
        listOf(-4.1 to 43.0, -1.6 to 42.1, -0.89 to 41.65, 0.85 to 40.72),
        listOf(32.8 to 24.1, 31.2 to 27.2, 31.23 to 30.04, 29.9 to 31.2),
        listOf(31.23 to 30.04, 31.81 to 31.41),
        listOf(40.2 to 38.2, 43.14 to 36.34, 44.36 to 33.32, 47.4 to 31.0, 48.5 to 29.9),
        listOf(38.0 to 37.5, 40.1 to 35.3, 43.8 to 33.4, 45.8 to 31.1, 47.4 to 31.0)
    )

    val MOUNTAIN_PEAKS: List<Pair<Double, Double>> = listOf(
        -1.6 to 43.0, -0.3 to 42.8, 0.9 to 42.6, 2.2 to 42.4,
        6.6 to 45.2, 7.6 to 45.9, 9.2 to 46.4, 10.8 to 46.8, 12.5 to 47.1, 14.2 to 47.2,
        9.8 to 44.3, 11.2 to 43.8, 13.2 to 42.4, 14.5 to 41.3, 15.9 to 39.8,
        19.5 to 49.3, 21.5 to 49.2, 23.8 to 48.2, 25.6 to 46.8, 25.2 to 45.5,
        18.5 to 43.8, 19.8 to 42.8, 21.4 to 41.2, 23.5 to 42.7, 25.0 to 42.7,
        40.5 to 43.4, 42.5 to 43.0, 44.5 to 42.6, 46.8 to 41.9,
        29.8 to 37.1, 32.4 to 37.1, 34.8 to 37.6, 37.2 to 38.1,
        45.5 to 36.2, 47.2 to 34.4, 49.2 to 32.8, 51.2 to 31.2, 53.0 to 29.8,
        -7.4 to 31.2, -5.5 to 32.6, -3.0 to 34.0, 0.5 to 35.1, 4.0 to 35.6,
        -5.0 to 56.9, -3.9 to 57.1, -3.1 to 56.9
    )

    data class TradeGuildDef(
        val id: String,
        val name: String,
        val headquartersCountyId: String,
        val specialtyCommodity: String,
        val perkSummary: String,
        val sponsorCost: Int
    )

    val TRADE_GUILDS = listOf(
        TradeGuildDef("guild_venetian", "Serene Venetian Arsenal & Galley Syndicate", "venice", "parchment_glass", "+22% Maritime Route Profit · +1 Max Route per 25 Influence", 75),
        TradeGuildDef("guild_alexandrian", "Alexandrian Pepper & Red Sea Consortium", "alexandria", "spices", "+24% Spice & Silk Profit · Immunity to Red Sea Banditry", 80),
        TradeGuildDef("guild_hanseatic", "Hanseatic Kontor & Amber Brotherhood", "flanders", "wool", "+20% Wool, Amber & Salt Profit · Cheaper Trade Posts", 70),
        TradeGuildDef("guild_armenian", "New Julfa & Anatolian Silk Road Brotherhood", "armenia", "silk", "+25% Overland Silk Road Profit · +1 Merchant Stewardship", 75),
        TradeGuildDef("guild_maghrebi", "Sijilmasa & Al-Andalus Bullion Houses", "cordoba", "gold_ivory", "+22% Bullion Profit · Lower Interest on Guild War Loans", 75)
    )

    data class DiplomaticMissionDef(
        val id: String,
        val name: String,
        val description: String,
        val monthsTotal: Int,
        val goldCost: Int,
        val baseSecrecy: Int,
        val isHostile: Boolean
    )

    val DIPLOMATIC_MISSIONS_CATALOG = listOf(
        DiplomaticMissionDef("establish_embassy", "Establish Permanent Embassy", "Build a permanent Legation at the foreign court (+18 Opinion, +1 Favor every 18 months, lowers Infamy).", 3, 60, 100, false),
        DiplomaticMissionDef("win_favor", "Secret Envoy Courtship", "Bribe chancellors and flatter courtiers to earn +2 Diplomatic Favors & +15 Opinion.", 3, 45, 92, false),
        DiplomaticMissionDef("cultural_symposium", "Cultural & Scholarly Exchange", "Send poets, jurists, and relics (+22 Opinion, +5 Diplomatic Rep, +1 Favor, cools Threat).", 3, 50, 96, false),
        DiplomaticMissionDef("sow_dissent", "Inciting Noble Factionalism", "Stoke disloyalty among the rival sovereign's vassals (-25 Vassal Opinion, spawns Faction unrest).", 4, 70, 68, true),
        DiplomaticMissionDef("suborn_vassal", "Suborn Rival Border Magnate", "Secretly bribe a rival border lord to yield an ancestral Claim & Owed Favor.", 4, 85, 66, true),
        DiplomaticMissionDef("steal_ciphers", "Bribe Chancery Cryptographers", "Intercept diplomatic pouches to steal an Owed Favor on the foreign court.", 4, 65, 65, true),
        DiplomaticMissionDef("sabotage_alliances", "Drive Diplomatic Wedge", "Leak forged dispatches causing the target to lose prestige and fracture foreign pacts.", 4, 80, 62, true)
    )

    val ENVOY_NAMES = listOf(
        "Legate Priscus of Panion", "Count Bohemond deHauteville", "Logothete John Kinnamos",
        "Nuncio Godfrey of Ostia", "Dragoman Yusuf ibn Fadlan", "Lawsayer Halldor the Wise",
        "Envoy Vahan Mamikonian", "Chancellor Rainald of Dassel"
    )

    fun evaluateArbitrageChain(origCommodity: String, destCommodity: String, orig: County, dest: County): Pair<Double, String> {
        val pairs = mapOf(
            ("wool" to "silk") to (1.42 to "Clothier Finishing Guilds (+42%)"),
            ("wool" to "parchment_glass") to (1.35 to "Luxury Workshop Looms (+35%)"),
            ("silk" to "gold_ivory") to (1.50 to "Imperial Court Regalia Demand (+50%)"),
            ("spices" to "wine") to (1.38 to "Banquet & Apothecary Boom (+38%)"),
            ("spices" to "parchment_glass") to (1.44 to "Venetian Emporium Demand (+44%)"),
            ("iron" to "grain") to (1.32 to "Plowshare & Garrison Iron (+32%)"),
            ("iron" to "silk") to (1.40 to "Cataphract Armor Forges (+40%)"),
            ("amber" to "silk") to (1.45 to "Constantinople Imperial Demand (+45%)"),
            ("gold_ivory" to "spices") to (1.48 to "Bullion Mint & Levant Exchange (+48%)"),
            ("grain" to "olive_oil") to (1.28 to "Mediterranean Victual Supply (+28%)"),
            ("timber" to "parchment_glass") to (1.36 to "Arsenal Shipwright Yards (+36%)"),
            ("salt" to "grain") to (1.30 to "Winter Provision Preservation (+30%)")
        )
        pairs[origCommodity to destCommodity]?.let { return it }
        pairs[destCommodity to origCommodity]?.let { return it }
        if (origCommodity != destCommodity && dest.development >= 18) {
            return 1.24 to "Dense Urban Consumer Hub (+24%)"
        }
        if (origCommodity != destCommodity) {
            return 1.12 to "Cross-Regional Exchange (+12%)"
        }
        return 0.85 to "Competing Surplus (-15%)"
    }

    fun getDoctrineName(id: String): String = TACTICAL_DOCTRINES.find { it.id == id }?.name ?: "Combined Arms Doctrine"
}

