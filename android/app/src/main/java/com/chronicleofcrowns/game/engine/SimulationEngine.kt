package com.chronicleofcrowns.game.engine

import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.model.*
import kotlin.math.ceil
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.random.Random

object SimulationEngine {

    fun uid(prefix: String): String {
        val chars = "abcdefghijklmnopqrstuvwxyz0123456789"
        val sb = StringBuilder(prefix).append('_')
        repeat(7) { sb.append(chars[Random.nextInt(chars.length)]) }
        return sb.toString()
    }

    fun clamp(v: Int, lo: Int, hi: Int): Int = v.coerceIn(lo, hi)
    fun clamp(v: Double, lo: Double, hi: Double): Double = v.coerceIn(lo, hi)
    fun round1(v: Double): Double = (v * 10.0).roundToInt() / 10.0
    fun round2(v: Double): Double = (v * 100.0).roundToInt() / 100.0

    fun appendArmyAction(prevLog: List<String>, state: GameState, msg: String): List<String> =
        (listOf("[${state.year}.${state.month}] $msg") + prevLog).take(45)

    fun getRankOrder(rank: String): Int = when (rank) {
        "Emperor" -> 4
        "King" -> 3
        "Duke" -> 2
        "Count" -> 1
        else -> 0
    }

    fun isMuslimFaith(faith: String): Boolean =
        faith.contains("Islam", ignoreCase = true) ||
            faith.contains("Sunni", ignoreCase = true) ||
            faith.contains("Shia", ignoreCase = true) ||
            faith.contains("Ibadi", ignoreCase = true) ||
            faith.contains("Muslim", ignoreCase = true)

    fun isZoroastrianFaith(faith: String): Boolean =
        faith.contains("Zoroastrian", ignoreCase = true)

    fun isMuslimCaliph(faith: String, isHeadOfFaith: Boolean = false, primaryTitle: String = ""): Boolean =
        isMuslimFaith(faith) && (isHeadOfFaith || primaryTitle.contains("Caliphate", ignoreCase = true))

    fun getLocalizedRankTitle(
        rank: String,
        faith: String,
        gender: String = "male",
        isHeadOfFaith: Boolean = false
    ): String {
        val female = gender.equals("female", ignoreCase = true)
        return when {
            isMuslimFaith(faith) -> {
                if (isHeadOfFaith) return if (female) "Calipha" else "Caliph"
                when (rank) {
                    "Emperor" -> if (female) "Badshah Begum" else "Badshah"
                    "King" -> if (female) "Sultana" else "Sultan"
                    "Duke" -> if (female) "Emira" else "Emir"
                    "Count" -> if (female) "Sheikha" else "Sheikh"
                    else -> if (female) "Walida" else "Wali"
                }
            }
            isZoroastrianFaith(faith) -> when (rank) {
                "Emperor" -> if (female) "Shahbanu" else "Shahanshah"
                "King" -> if (female) "Banu" else "Shah"
                "Duke" -> if (female) "Satrapi" else "Satrap"
                "Count" -> if (female) "Marzbana" else "Marzban"
                else -> if (female) "Lady" else "Lord"
            }
            else -> when (rank) {
                "Emperor" -> if (female) "Empress" else "Emperor"
                "King" -> if (female) "Queen" else "King"
                "Duke" -> if (female) "Duchess" else "Duke"
                "Count" -> if (female) "Countess" else "Count"
                else -> if (female) "Baroness" else "Baron"
            }
        }
    }

    fun getLocalizedTierName(tierOrRank: String, faith: String, isCaliphate: Boolean = false): String {
        val key = tierOrRank.lowercase()
        return when {
            isMuslimFaith(faith) -> {
                if (isCaliphate) return "Caliphate"
                when (key) {
                    "empire", "emperor" -> "Empire"
                    "kingdom", "king" -> "Sultanate"
                    "duchy", "duke" -> "Emirate"
                    "county", "count" -> "Sheikhdom"
                    else -> "Wilayat"
                }
            }
            isZoroastrianFaith(faith) -> when (key) {
                "empire", "emperor" -> "Empire"
                "kingdom", "king" -> "Shahdom"
                "duchy", "duke" -> "Satrapy"
                else -> "Marzbanate"
            }
            else -> when (key) {
                "empire", "emperor" -> "Empire"
                "kingdom", "king" -> "Kingdom"
                "duchy", "duke" -> "Duchy"
                else -> "County"
            }
        }
    }

    fun localizeTitleName(rawTitle: String, faith: String, isCaliphate: Boolean = false): String {
        if (isMuslimFaith(faith)) {
            val empirePrefix = if (isCaliphate) "Caliphate of" else "Empire of"
            val kingdomPrefix = if (isCaliphate) "Caliphate of" else "Sultanate of"
            return rawTitle
                .replace(Regex("^Empire of\\b", RegexOption.IGNORE_CASE), empirePrefix)
                .replace(Regex("^Kingdom of\\b", RegexOption.IGNORE_CASE), kingdomPrefix)
                .replace(Regex("^Duchy of\\b", RegexOption.IGNORE_CASE), "Emirate of")
                .replace(Regex("^County of\\b", RegexOption.IGNORE_CASE), "Sheikhdom of")
                .replace(Regex("^Taifa of\\b", RegexOption.IGNORE_CASE), "Emirate of")
        }
        if (isZoroastrianFaith(faith)) {
            return rawTitle
                .replace(Regex("^Kingdom of\\b", RegexOption.IGNORE_CASE), "Shahdom of")
                .replace(Regex("^Duchy of\\b", RegexOption.IGNORE_CASE), "Satrapy of")
                .replace(Regex("^County of\\b", RegexOption.IGNORE_CASE), "Marzbanate of")
        }
        return rawTitle
    }

    fun formatRulerWithTier(ch: Character): String {
        val caliph = isMuslimCaliph(ch.faith, ch.isHeadOfFaith, ch.primaryTitle)
        val localized = getLocalizedRankTitle(ch.rank, ch.faith, ch.gender, caliph)
        val tierWord = getLocalizedTierName(ch.rank, ch.faith, caliph)
        return if (ch.rank == "Baron") "$localized ${ch.firstName}"
        else "$localized ${ch.firstName} ($tierWord)"
    }

    fun getTopLiegeId(state: GameState, charId: String): String {
        var curr = state.characters[charId]
        var safety = 0
        while (curr != null && curr.liegeId != null && safety < 8) {
            curr = state.characters[curr.liegeId]
            safety++
        }
        return curr?.id ?: charId
    }

    fun isSubjectOf(state: GameState, charId: String, liegeId: String): Boolean {
        var curr = state.characters[charId]
        var safety = 0
        while (curr != null && safety < 8) {
            if (curr.id == liegeId) return true
            curr = curr.liegeId?.let { state.characters[it] }
            safety++
        }
        return false
    }

    fun getDirectCounties(state: GameState, holderId: String): List<County> =
        state.counties.values.filter { it.holderId == holderId }

    fun getRealmCounties(state: GameState, rulerId: String): List<County> =
        state.counties.values.filter { isSubjectOf(state, it.holderId, rulerId) }

    fun getAllVassals(state: GameState, liegeId: String): List<Character> =
        state.characters.values.filter { it.isAlive && it.liegeId == liegeId && it.rank != "Baron" }

    fun getCourtiers(state: GameState, liegeId: String): List<Character> =
        state.characters.values.filter { it.isAlive && it.liegeId == liegeId }

    fun getFeudalChainForCounty(state: GameState, countyId: String): Triple<Character?, List<Character>, Character?> {
        val county = state.counties[countyId] ?: return Triple(null, emptyList(), null)
        val holder = state.characters[county.holderId]
        val chain = ArrayList<Character>()
        var curr = holder
        var guard = 0
        while (curr != null && guard < 8) {
            chain.add(curr)
            curr = curr.liegeId?.let { state.characters[it] }
            guard++
        }
        return Triple(holder, chain, chain.lastOrNull() ?: holder)
    }

    fun getUnlockedInnovations(state: GameState): List<String> {
        if (state.unlockedInnovations.isNotEmpty()) return state.unlockedInnovations
        return when {
            state.year >= 1250 -> listOf("codex_juris", "heavy_cataphracts", "plenary_assemblies", "manorialism", "muster_rolls", "battlements", "heraldry")
            state.year >= 1050 -> listOf("codex_juris", "heavy_cataphracts", "plenary_assemblies", "manorialism", "muster_rolls", "battlements")
            state.year >= 750 -> listOf("codex_juris", "heavy_cataphracts", "plenary_assemblies")
            else -> listOf("codex_juris")
        }
    }

    fun hasInnovation(state: GameState, innovationId: String): Boolean =
        innovationId in getUnlockedInnovations(state)

    fun getActiveFascinationId(state: GameState): String {
        val unlocked = getUnlockedInnovations(state)
        if (state.activeFascinationId.isNotBlank() && state.activeFascinationId !in unlocked) {
            val def = GameCatalogs.INNOVATIONS_BY_ID[state.activeFascinationId]
            if (def != null && def.minYear <= state.year) return def.id
        }
        return GameCatalogs.INNOVATIONS.find { it.id !in unlocked && it.minYear <= state.year }?.id ?: ""
    }

    fun getCourtGrandeur(state: GameState): Int = state.courtGrandeur.coerceIn(1, 10)

    fun getEffectiveStats(state: GameState, charId: String): Attributes {
        val c = state.characters[charId] ?: return Attributes()
        var dip = c.baseStats.diplomacy
        var mar = c.baseStats.martial
        var stew = c.baseStats.stewardship
        var intr = c.baseStats.intrigue
        var learn = c.baseStats.learning
        var prow = c.baseStats.prowess

        for (tid in c.traits) {
            val t = GameCatalogs.TRAITS[tid] ?: continue
            dip += t.modifiers["diplomacy"] ?: 0
            mar += t.modifiers["martial"] ?: 0
            stew += t.modifiers["stewardship"] ?: 0
            intr += t.modifiers["intrigue"] ?: 0
            learn += t.modifiers["learning"] ?: 0
            prow += t.modifiers["prowess"] ?: 0
        }

        for (pid in c.unlockedPerks) {
            val p = GameCatalogs.PERKS_BY_ID[pid] ?: continue
            dip += p.statBonus["diplomacy"] ?: 0
            mar += p.statBonus["martial"] ?: 0
            stew += p.statBonus["stewardship"] ?: 0
            intr += p.statBonus["intrigue"] ?: 0
            learn += p.statBonus["learning"] ?: 0
            prow += p.statBonus["prowess"] ?: 0
        }

        val dyn = state.dynasties[c.dynastyId]
        if (dyn != null) {
            for (leg in dyn.unlockedLegacies) {
                if (leg.branch == "warfare" && leg.tier >= 1) { mar += 2; prow += 2 }
                if (leg.branch == "warfare" && leg.tier >= 3) prow += 4
                if (leg.branch == "guile" && leg.tier >= 1) intr += 2
                if (leg.branch == "guile" && leg.tier >= 3) intr += 3
                if (leg.branch == "blood" && leg.tier >= 2) { dip += 2; learn += 2 }
            }
        }

        for (art in state.artifacts.values) {
            if (art.ownerId == charId) {
                dip += art.modifiers["diplomacy"] ?: 0
                mar += art.modifiers["martial"] ?: 0
                stew += art.modifiers["stewardship"] ?: 0
                intr += art.modifiers["intrigue"] ?: 0
                learn += art.modifiers["learning"] ?: 0
                prow += art.modifiers["prowess"] ?: 0
            }
        }

        val spouse = c.spouseId?.let { state.characters[it] }
        if (spouse != null && spouse.isAlive) {
            dip += spouse.baseStats.diplomacy / 4
            stew += spouse.baseStats.stewardship / 4
            learn += spouse.baseStats.learning / 4
        }

        val fDef = GameCatalogs.getFaithDef(c.faith)
        learn += fDef.learningBonus
        mar += fDef.martialBonus
        stew += fDef.stewardshipBonus
        if (c.faith == "Nicene Christianity") dip += 1
        if (c.rank != "Baron" && fDef.holySites.isNotEmpty()) {
            val myTop = getTopLiegeId(state, c.id)
            var heldSites = 0
            for (sid in fDef.holySites) {
                val sc = state.counties[sid]
                if (sc != null && getTopLiegeId(state, sc.holderId) == myTop) heldSites++
            }
            if (heldSites >= 1) learn += 1
            if (heldSites >= 2) mar += 1
            if (heldSites >= 3) stew += 1
        }

        return Attributes(
            diplomacy = max(1, dip),
            martial = max(1, mar),
            stewardship = max(1, stew),
            intrigue = max(1, intr),
            learning = max(1, learn),
            prowess = max(1, prow)
        )
    }

    fun getPactsFor(state: GameState, rulerId: String): List<Alliance> =
        state.alliances.values.filter { it.memberAId == rulerId || it.memberBId == rulerId }

    fun getAlliancesFor(state: GameState, rulerId: String): List<Alliance> =
        getPactsFor(state, rulerId).filter { it.pactType == "alliance" }

    fun areAllied(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.alliances.values.any {
            it.pactType == "alliance" && ((it.memberAId == aId && it.memberBId == bId) || (it.memberAId == bId && it.memberBId == aId))
        }
    }

    fun hasNonAggressionPact(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.alliances.values.any {
            it.pactType == "non_aggression" && (it.expiresYear == null || it.expiresYear > state.year) &&
                ((it.memberAId == aId && it.memberBId == bId) || (it.memberAId == bId && it.memberBId == aId))
        }
    }

    fun hasWardExchange(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.alliances.values.any {
            it.pactType == "ward_exchange" && (it.expiresYear == null || it.expiresYear > state.year) &&
                ((it.memberAId == aId && it.memberBId == bId) || (it.memberAId == bId && it.memberBId == aId))
        }
    }

    fun hasTradeCharter(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.alliances.values.any {
            it.pactType == "trade_charter" && (it.expiresYear == null || it.expiresYear > state.year) &&
                ((it.memberAId == aId && it.memberBId == bId) || (it.memberAId == bId && it.memberBId == aId))
        }
    }

    fun hasDefensivePact(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.alliances.values.any {
            it.pactType == "defensive_pact" && (it.expiresYear == null || it.expiresYear > state.year) &&
                ((it.memberAId == aId && it.memberBId == bId) || (it.memberAId == bId && it.memberBId == aId))
        }
    }

    fun hasEmbargoBetween(state: GameState, aId: String, bId: String): Boolean {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return false
        return state.tradeEmbargoes.values.any {
            (it.imposerId == aId && it.targetId == bId) || (it.imposerId == bId && it.targetId == aId)
        }
    }

    fun hasActiveHookOn(state: GameState, ownerId: String, targetId: String): Hook? =
        state.hooks.values.find { it.ownerId == ownerId && it.targetId == targetId }

    fun getActiveTruce(state: GameState, aId: String, bId: String): Truce? {
        if (aId.isBlank() || bId.isBlank() || aId == bId) return null
        return state.truces.values.find {
            it.untilYear > state.year && ((it.partyAId == aId && it.partyBId == bId) || (it.partyAId == bId && it.partyBId == aId))
        }
    }

    fun getOpinion(state: GameState, observerId: String, targetId: String): OpinionResult {
        if (observerId == targetId) return OpinionResult(100, listOf(OpinionReason("Self", 100)))
        val obs = state.characters[observerId] ?: return OpinionResult(0, emptyList())
        val tgt = state.characters[targetId] ?: return OpinionResult(0, emptyList())

        val reasons = ArrayList<OpinionReason>()
        val tgtStats = getEffectiveStats(state, targetId)
        val diploMod = ((tgtStats.diplomacy - 8) * 1.5).toInt()
        if (diploMod != 0) reasons.add(OpinionReason("Personal Diplomacy", diploMod))

        for (tid in tgt.traits) {
            val tDef = GameCatalogs.TRAITS[tid] ?: continue
            if (obs.liegeId == targetId && tDef.vassalOpinion != 0) {
                reasons.add(OpinionReason("${tDef.name} (Liege)", tDef.vassalOpinion))
            }
            if (tid in obs.traits && tDef.sameTraitOpinion != 0) {
                reasons.add(OpinionReason("Shared Trait: ${tDef.name}", tDef.sameTraitOpinion))
            }
            if (tDef.oppositeId != null && tDef.oppositeId in obs.traits) {
                reasons.add(OpinionReason("Opposite Traits (${tDef.name})", -12))
            }
        }

        if (obs.dynastyId == tgt.dynastyId) reasons.add(OpinionReason("Same Dynasty", 10))
        if (obs.spouseId == targetId) reasons.add(OpinionReason("Spouse", 25))
        if (obs.fatherId == targetId || obs.motherId == targetId) reasons.add(OpinionReason("Parent", 25))
        if (targetId in obs.childIds) reasons.add(OpinionReason("Child", 30))
        if (targetId in obs.friendIds) reasons.add(OpinionReason("Close Friend", 45))
        if (targetId in obs.rivalIds) reasons.add(OpinionReason("Sworn Rival", -55))
        if (obs.culture != tgt.culture) reasons.add(OpinionReason("Foreign Culture", -10))

        if (!state.noFaithSystem && obs.faith != tgt.faith) {
            val hostility = GameCatalogs.getFaithHostility(obs.faith, tgt.faith)
            val penalty = when (hostility) {
                "Astray" -> -8
                "Hostile" -> -18
                else -> -30
            }
            reasons.add(OpinionReason("$hostility Faith (${tgt.faith})", penalty))
        }

        val tgtFame = GameCatalogs.getLevelOfFame(tgt.prestige)
        if (tgtFame.opinionBonus > 0 && obs.liegeId == targetId) {
            reasons.add(OpinionReason("Fame: ${tgtFame.title}", tgtFame.opinionBonus))
        }
        if (!state.noFaithSystem) {
            val tgtDev = GameCatalogs.getLevelOfDevotion(tgt.piety)
            if (tgtDev.opinionBonus != 0 && (obs.faith == tgt.faith || "zealous" in obs.traits)) {
                reasons.add(OpinionReason("Devotion: ${tgtDev.title}", tgtDev.opinionBonus))
            }
        }

        if (obs.liegeId == targetId && targetId == state.playerId) {
            if (state.crownAuthority == 3) reasons.add(OpinionReason("High Crown Authority", -10))
            if (state.crownAuthority == 4) reasons.add(OpinionReason("Absolute Crown Authority", -25))
        }

        if (targetId == state.playerId && obs.liegeId == state.playerId) {
            val chan = state.council["chancellor"]
            if (chan?.councilorId != null && chan.taskId == "domestic_affairs") {
                val chanStats = getEffectiveStats(state, chan.councilorId)
                reasons.add(OpinionReason("Chancellor Domestic Affairs", (chanStats.diplomacy * 0.8).toInt()))
            }
        }

        if (obs.liegeId == targetId) {
            for (art in state.artifacts.values) {
                if (art.ownerId == targetId && art.vassalOpinion != 0) {
                    reasons.add(OpinionReason(art.name, art.vassalOpinion))
                }
            }
            val dyn = state.dynasties[tgt.dynastyId]
            if (dyn?.unlockedLegacies?.any { it.branch == "law" && it.tier >= 1 } == true) {
                reasons.add(OpinionReason("Dynasty Legacy: Feudal Precedent", 8))
            }
            for (pid in tgt.unlockedPerks) {
                val p = GameCatalogs.PERKS_BY_ID[pid]
                if (p != null && p.vassalOpinion != 0) {
                    reasons.add(OpinionReason("Perk: ${p.name}", p.vassalOpinion))
                }
            }
            val vc = state.vassalContracts[obs.id]
            if (vc != null) {
                if (vc.taxLevel == "high") reasons.add(OpinionReason("High Feudal Tax Contract", -12))
                else if (vc.taxLevel == "low") reasons.add(OpinionReason("Low Feudal Tax Contract", 8))
                if (vc.levyLevel == "high") reasons.add(OpinionReason("High Levy Contract", -12))
                else if (vc.levyLevel == "low") reasons.add(OpinionReason("Low Levy Contract", 8))
                if (vc.titleProtection) reasons.add(OpinionReason("Title Revocation Protected", 10))
            }
        }

        if (obs.liegeId == targetId && targetId == state.playerId) {
            val grandeur = getCourtGrandeur(state)
            if (grandeur >= 7) reasons.add(OpinionReason("Splendid Royal Court", (grandeur - 5) * 3))
            else if (grandeur <= 2) reasons.add(OpinionReason("Mean Court Grandeur", -6))
            if (hasInnovation(state, "codex_juris")) reasons.add(OpinionReason("Codex of Written Law", 5))
            if (hasInnovation(state, "primogeniture_law")) reasons.add(OpinionReason("Chartered Primogeniture", 6))
        }

        if (targetId in obs.loverIds) reasons.add(OpinionReason("Secret Lover", 40))
        if (areAllied(state, observerId, targetId)) reasons.add(OpinionReason("Sworn Alliance", 25))
        if (hasTradeCharter(state, observerId, targetId)) reasons.add(OpinionReason("Commercial Trade Charter", 16))
        if (hasDefensivePact(state, observerId, targetId)) reasons.add(OpinionReason("Defensive Pact", 14))
        if (state.guarantees.values.any { it.guarantorId == targetId && it.protectedId == observerId }) {
            reasons.add(OpinionReason("Guaranteed Sovereignty", 22))
        }
        if (hasEmbargoBetween(state, observerId, targetId)) reasons.add(OpinionReason("Active Trade Embargo", -35))

        if (targetId == state.playerId && obs.liegeId != targetId) {
            when (state.diplomaticStance) {
                "conciliatory" -> reasons.add(OpinionReason("Conciliatory Envoys", 10))
                "aggressive" -> reasons.add(OpinionReason("Bellicose Rhetoric", -8))
                "mercantile" -> if (hasTradeCharter(state, observerId, targetId)) reasons.add(OpinionReason("Mercantile Brotherhood", 10))
            }
        }

        val ov = obs.opinionOverrides[targetId] ?: 0
        if (ov != 0) reasons.add(OpinionReason("Recent Actions & Diplomacy", ov))

        val total = clamp(reasons.sumOf { it.value }, -100, 100)
        return OpinionResult(total, reasons)
    }

    fun getDomainLimit(state: GameState, charId: String): Int {
        val c = state.characters[charId] ?: return 3
        val stats = getEffectiveStats(state, charId)
        val rankBonus = when (c.rank) {
            "Emperor" -> 3
            "King" -> 2
            "Duke" -> 1
            else -> 0
        }
        var innovBonus = 0
        if (charId == state.playerId) {
            if (hasInnovation(state, "muster_rolls")) innovBonus += 1
            if (hasInnovation(state, "banking_guilds")) innovBonus += 1
        }
        return 2 + stats.stewardship / 5 + rankBonus + innovBonus
    }

    fun getCountyMetrics(state: GameState, county: County): CountyMetrics {
        var tax = county.baseTax + county.development * 0.08
        var levies = (county.baseLevies + county.development * 14).toDouble()
        var fort = county.fortLevel + (if (hasInnovation(state, "battlements")) 1 else 0)
        var devGrowth = 0.04 + (if (hasInnovation(state, "manorialism")) 0.06 else 0.0)
        var piety = 0.0

        for (b in county.buildings) {
            val def = GameCatalogs.BUILDINGS[b.type] ?: continue
            tax += def.taxBonusPerLevel * b.level
            levies += def.leviesBonusPerLevel * b.level
            fort += def.fortBonusPerLevel * b.level
            devGrowth += def.devGrowthPerLevel * b.level
            piety += def.pietyPerLevel * b.level
        }

        tax += county.portLevel * 0.9

        val controlFactor = 0.25 + 0.75 * (county.control / 100.0)
        tax *= controlFactor
        levies *= controlFactor

        if (county.occupiedByWarId != null) {
            tax *= 0.2
            levies *= 0.15
        }
        if (county.navalBlockadedById != null) {
            tax *= 0.55
        }

        val plague = state.plague
        if (plague != null && county.id in plague.countyIds) {
            val pen = when (plague.severity) {
                "catastrophic" -> 0.55
                "major" -> 0.7
                else -> 0.85
            }
            tax *= pen
            levies *= pen
            devGrowth = -0.1
        }

        return CountyMetrics(round1(tax), levies.roundToInt(), fort, round2(devGrowth), round1(piety))
    }

    fun getRealmSummary(state: GameState, rulerId: String): RealmSummary {
        val ruler = state.characters[rulerId] ?: return RealmSummary(
            0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0, 0, emptyList(), 0, 3, emptyList(), 0
        )
        val stats = getEffectiveStats(state, rulerId)
        val directCounties = getDirectCounties(state, rulerId)
        val vassals = getAllVassals(state, rulerId)

        val faithDef = GameCatalogs.getFaithDef(ruler.faith)
        var taxMult = 1.0 + stats.stewardship * 0.02 + (if (ruler.faith == "Oriental Orthodox") 0.1 else 0.0)
        var levyMult = 1.0 + stats.martial * 0.02
        var monthlyPrestige = when (ruler.rank) {
            "Emperor" -> 2.5
            "King" -> 1.8
            "Duke" -> 1.0
            else -> 0.5
        }
        var monthlyPiety = if (state.noFaithSystem) 0.0 else (0.4 + stats.learning * 0.05 + faithDef.pietyBonus)
        if (!state.noFaithSystem) {
            val myTop = getTopLiegeId(state, rulerId)
            for (sid in faithDef.holySites) {
                val sc = state.counties[sid]
                if (sc != null && getTopLiegeId(state, sc.holderId) == myTop) monthlyPiety += 0.25
            }
        }

        for (tid in ruler.traits) {
            val t = GameCatalogs.TRAITS[tid] ?: continue
            taxMult += t.taxMult
            levyMult += t.levyMult
            monthlyPrestige += t.monthlyPrestige
            monthlyPiety += t.monthlyPiety
        }

        for (pid in ruler.unlockedPerks) {
            val p = GameCatalogs.PERKS_BY_ID[pid] ?: continue
            taxMult += p.taxMult
            levyMult += p.levyMult
            monthlyPrestige += p.monthlyPrestige
            monthlyPiety += p.monthlyPiety
        }

        var courtRenownBonus = 0.0
        var courtUpkeep = 0.0
        if (rulerId == state.playerId) {
            state.council["steward"]?.let { stew ->
                if (stew.councilorId != null && stew.taskId == "collect_taxes") {
                    taxMult += getEffectiveStats(state, stew.councilorId).stewardship * 0.015
                }
            }
            state.council["marshal"]?.let { mar ->
                if (mar.councilorId != null && mar.taskId == "organize_army") {
                    levyMult += getEffectiveStats(state, mar.councilorId).martial * 0.018
                }
            }
            state.council["chancellor"]?.let { chan ->
                if (chan.councilorId != null && chan.taskId == "foreign_affairs") {
                    monthlyPrestige += getEffectiveStats(state, chan.councilorId).diplomacy * 0.08
                }
            }
            state.council["chaplain"]?.let { chap ->
                if (chap.councilorId != null && chap.taskId == "religious_relations") {
                    monthlyPiety += getEffectiveStats(state, chap.councilorId).learning * 0.08
                }
            }

            val unlockedSet = getUnlockedInnovations(state).toHashSet()
            if ("codex_juris" in unlockedSet) taxMult += 0.06
            if ("manorialism" in unlockedSet) taxMult += 0.1
            if ("banking_guilds" in unlockedSet) taxMult += 0.14
            if ("heavy_cataphracts" in unlockedSet) levyMult += 0.08
            if ("muster_rolls" in unlockedSet) levyMult += 0.12
            if ("heraldry" in unlockedSet) monthlyPrestige += 0.6

            val grandeur = getCourtGrandeur(state)
            monthlyPrestige += max(-0.3, (grandeur - 3) * 0.25)
            courtUpkeep += (state.courtAmenitiesLevel - 1) * 3.5

            for (def in GameCatalogs.COURT_POSITIONS_CATALOG) {
                val hid = state.courtPositions[def.id]
                val hc = hid?.let { state.characters[it] }
                if (hc != null && hc.isAlive && hc.imprisonedById == null) {
                    courtUpkeep += def.monthlySalary
                    if (def.id == "antiquarian") { monthlyPrestige += 0.4; courtRenownBonus += 0.2 }
                    if (def.id == "chronicler") { monthlyPrestige += 0.5; courtRenownBonus += 0.4 }
                }
            }
        }

        val domainLimit = getDomainLimit(state, rulerId)
        if (directCounties.size > domainLimit) {
            val over = directCounties.size - domainLimit
            taxMult = max(0.25, taxMult - over * 0.2)
            levyMult = max(0.25, levyMult - over * 0.15)
        }

        var directTax = 0.0
        var directLevies = 0.0
        for (c in directCounties) {
            val m = getCountyMetrics(state, c)
            directTax += m.tax
            directLevies += m.levies
            monthlyPiety += m.piety
        }
        directTax *= taxMult
        directLevies *= levyMult

        val baseTaxRate = if (rulerId == state.playerId) 0.12 + state.crownAuthority * 0.03 else 0.18
        val baseLevyRate = if (rulerId == state.playerId) 0.22 + state.crownAuthority * 0.05 else 0.30
        var vassalTax = 0.0
        var vassalLevies = 0.0

        if (vassals.isNotEmpty()) {
            data class VassalCfg(val taxRate: Double, val levyRate: Double, val opMult: Double)
            val buckets = HashMap<String, VassalCfg>(vassals.size)
            for (v in vassals) {
                val vc = state.vassalContracts[v.id]
                val tOff = if (vc?.taxLevel == "high") 0.07 else if (vc?.taxLevel == "low") -0.05 else 0.0
                val lOff = if (vc?.levyLevel == "high") 0.1 else if (vc?.levyLevel == "low") -0.08 else 0.0
                val op = getOpinion(state, v.id, rulerId).total
                val opMult = if (op >= 0) 1.0 else max(0.35, 1.0 + op / 150.0)
                buckets[v.id] = VassalCfg(max(0.04, baseTaxRate + tOff), max(0.08, baseLevyRate + lOff), opMult)
            }
            for (cnt in state.counties.values) {
                if (cnt.holderId == rulerId) continue
                var curr = state.characters[cnt.holderId]
                var guard = 0
                var directVassalId: String? = null
                while (curr != null && guard < 8) {
                    if (curr.liegeId == rulerId) { directVassalId = curr.id; break }
                    curr = curr.liegeId?.let { state.characters[it] }
                    guard++
                }
                val cfg = directVassalId?.let { buckets[it] } ?: continue
                val m = getCountyMetrics(state, cnt)
                vassalTax += m.tax * cfg.taxRate * cfg.opMult
                vassalLevies += m.levies * cfg.levyRate * cfg.opMult
            }
        }

        var tributeNet = 0.0
        for (pact in state.tributaries.values) {
            if (pact.suzerainId == rulerId) tributeNet += pact.monthlyGold
            if (pact.tributaryId == rulerId) tributeNet -= pact.monthlyGold
        }

        val ownedArmies = state.armies.values.filter { it.ownerId == rulerId }
        val mainArmy = ownedArmies.find { !it.isMercenary && !it.isHolyOrder && !it.id.startsWith("army_ally_") } ?: ownedArmies.firstOrNull()
        var monthlyUpkeep = courtUpkeep
        var maaCount = 0
        if (mainArmy != null) {
            for (r in mainArmy.menAtArms) {
                maaCount += r.size
                val mult = if (mainArmy.isRaised) 1.8 else 0.55
                monthlyUpkeep += (r.size / 100.0) * r.monthlyUpkeep * mult
            }
            if (mainArmy.isRaised) monthlyUpkeep += (mainArmy.levies / 500.0) * 1.6
        }
        for (extra in ownedArmies) {
            if (mainArmy != null && extra.id == mainArmy.id) continue
            if (extra.isRaised) maaCount += extra.menAtArms.sumOf { it.size }
        }

        val knightCap = 6 + GameCatalogs.getLevelOfFame(ruler.prestige).knightCapBonus
        val knights = getCourtiers(state, rulerId)
            .filter { it.age >= 16 && it.imprisonedById == null && (it.gender == "male" || "brave" in it.traits) }
            .sortedByDescending { getEffectiveStats(state, it.id).prowess }
            .take(knightCap)

        var monthlyTradeIncome = 0.0
        var routeEscortCost = 0.0
        val venetianInf = state.guildInfluence["guild_venetian"] ?: 0
        val alexInf = state.guildInfluence["guild_alexandrian"] ?: 0
        val hanseInf = state.guildInfluence["guild_hanseatic"] ?: 0
        val armenianInf = state.guildInfluence["guild_armenian"] ?: 0
        val maghrebInf = state.guildInfluence["guild_maghrebi"] ?: 0

        for (r in state.tradeRoutes.values) {
            if (r.ownerId != rulerId) continue
            if (!r.disrupted || r.isSmuggling) {
                val mPrice = state.marketMultipliers[r.commodity] ?: 1.0
                val agent = r.merchantId?.let { state.merchants[it] }
                val agentMult = if (agent != null) {
                    1.0 + agent.stewardship * 0.03 + (if (agent.specialty == r.commodity) 0.22 else 0.0)
                } else 1.0
                val volumeMult = 1.0 + (r.volumeLevel - 1) * 0.28
                val smuggleMult = if (r.isSmuggling) 1.55 else 1.0
                val convoyMult = 1.0 + r.seaConvoyGalleys * 0.08
                var guildMult = 1.0
                val origC = state.counties[r.originCountyId]
                val destC = state.counties[r.destCountyId]
                if (origC?.isCoastal == true && destC?.isCoastal == true && venetianInf >= 20) guildMult += 0.22
                if ((r.commodity == "spices" || r.commodity == "silk") && alexInf >= 20) guildMult += 0.24
                if ((r.commodity == "wool" || r.commodity == "amber" || r.commodity == "salt") && hanseInf >= 20) guildMult += 0.20
                if (r.corridorId == "silk_road" && armenianInf >= 20) guildMult += 0.25
                if (r.commodity == "gold_ivory" && maghrebInf >= 20) guildMult += 0.22
                val monBonus = if (state.tradeMonopolies[r.commodity]?.holderId == rulerId) 1.35 else 1.0

                monthlyTradeIncome += r.monthlyProfit * mPrice * agentMult * r.arbitrageBonus * volumeMult * smuggleMult * convoyMult * guildMult * monBonus
            }
            if (r.escortLevel == "armed_caravan") routeEscortCost += 1.2
            routeEscortCost += r.seaConvoyGalleys * 0.7
        }
        for (p in state.tradePosts.values) {
            if (p.ownerId != rulerId) continue
            val cnt = state.counties[p.countyId] ?: continue
            val tollMult = when (p.tollPolicy) {
                "heavy" -> 1.5
                "free" -> 0.55
                else -> 1.0
            }
            monthlyTradeIncome += (1.2 + p.level * 1.25 + GameCatalogs.getCountyCorridors(cnt.id).size * 1.0) * tollMult
        }
        var netLoanInterest = 0.0
        if (rulerId == state.playerId) {
            if (state.diplomaticStance == "mercantile") monthlyTradeIncome *= 1.18
            val charterBonus = state.alliances.values.count {
                it.pactType == "trade_charter" && (it.memberAId == rulerId || it.memberBId == rulerId)
            }
            monthlyTradeIncome += charterBonus * 1.9
            val leagueCnt = state.leagues.values.count { rulerId in it.memberIds && it.type == "trade_league" }
            if (leagueCnt > 0) monthlyTradeIncome *= (1.0 + leagueCnt * 0.14)
            state.activeTradeFair?.let { fair ->
                if (fair.hostRulerId == rulerId) monthlyTradeIncome += 9.5
            }
            for (mon in state.tradeMonopolies.values) {
                if (mon.holderId == rulerId) {
                    monthlyTradeIncome += 4.5
                    monthlyPrestige += 0.5
                }
            }
            for (loan in state.loans.values) {
                if (loan.isPlayerLender) netLoanInterest += loan.monthlyInterest
                else if (loan.borrowerId == rulerId) netLoanInterest -= loan.monthlyInterest
            }
            val embargoCnt = state.tradeEmbargoes.values.count { it.imposerId == rulerId || it.targetId == rulerId }
            monthlyTradeIncome = max(0.0, monthlyTradeIncome - embargoCnt * 1.1)
            if (state.diplomaticStance == "aggressive") monthlyPrestige += 0.6
            if (state.diplomaticStance == "conciliatory") monthlyPiety += 0.25
        }
        val coastalPortScore = directCounties.sumOf { if (it.isCoastal && it.navalBlockadedById == null) it.portLevel else 0 }
        monthlyTradeIncome += coastalPortScore * 1.4

        for (fl in state.fleets.values) {
            if (fl.ownerId != rulerId) continue
            monthlyUpkeep += fl.galleys * 0.22 + fl.dromons * 0.45 + fl.cogs * 0.14
            if (fl.mission == "escort_trade") monthlyTradeIncome *= 1.18
            else if (fl.mission == "patrol") monthlyTradeIncome *= 1.10
        }

        monthlyUpkeep += routeEscortCost

        val maxLevies = (directLevies + vassalLevies).roundToInt()
        val netMonthlyGold = round1(directTax + vassalTax + monthlyTradeIncome + netLoanInterest + tributeNet - monthlyUpkeep)

        val dynMembersAlive = state.characters.values.count { it.isAlive && it.dynastyId == ruler.dynastyId }
        val monthlyRenown = round1(
            0.4 + dynMembersAlive * 0.25 + (if (ruler.rank == "Emperor") 1.4 else if (ruler.rank == "King") 1.0 else 0.5) + courtRenownBonus
        )

        val facMembers = HashSet<String>()
        for (f in state.factions.values) {
            if (f.targetId == rulerId) facMembers.addAll(f.memberIds)
        }
        var facLevies = 0
        if (facMembers.isNotEmpty()) {
            for (c in state.counties.values) {
                var cur = state.characters[c.holderId]
                var guard = 0
                while (cur != null && guard < 8) {
                    if (cur.id in facMembers) {
                        facLevies += getCountyMetrics(state, c).levies
                        break
                    }
                    cur = cur.liegeId?.let { state.characters[it] }
                    guard++
                }
            }
        }
        val extraMerc = ownedArmies.filter { (it.isMercenary || it.isHolyOrder) && it.isRaised }.sumOf { it.levies }
        val denom = maxLevies + maaCount + extraMerc
        val facRatio = if (denom > 0) ((facLevies.toDouble() / denom) * 100.0).roundToInt() else 0

        return RealmSummary(
            monthlyTax = round1(directTax),
            monthlyVassalTax = round1(vassalTax),
            monthlyTradeIncome = round1(monthlyTradeIncome),
            monthlyUpkeep = round1(monthlyUpkeep),
            netMonthlyGold = netMonthlyGold,
            monthlyPrestige = round1(monthlyPrestige),
            monthlyPiety = round1(monthlyPiety),
            monthlyRenown = monthlyRenown,
            maxLevies = maxLevies,
            maaCount = maaCount,
            knights = knights,
            domainCount = directCounties.size,
            domainLimit = domainLimit,
            vassals = vassals,
            factionPowerRatio = facRatio
        )
    }

    fun getRealmMilitaryPower(state: GameState, rulerId: String): Int {
        var total = 0
        for (c in state.counties.values) {
            if (isSubjectOf(state, c.holderId, rulerId)) {
                val ctrl = 0.25 + 0.75 * (c.control / 100.0)
                val base = (c.baseLevies + c.development * 14) * ctrl
                total += (if (c.occupiedByWarId != null) base * 0.15 else base).roundToInt()
            }
        }
        for (a in state.armies.values) {
            if (a.ownerId == rulerId) {
                total += a.menAtArms.sumOf { it.size }
            }
        }
        return max(400, total)
    }

    fun evaluateDiplomaticAction(
        state: GameState,
        action: String,
        targetId: String,
        useHook: Boolean = false,
        precomputedPlayerPower: Int? = null,
        precomputedTargetPower: Int? = null
    ): DiplomaticEvaluation {
        val player = state.characters[state.playerId]
        val target = state.characters[targetId]
        if (player == null || target == null || player.id == target.id) {
            return DiplomaticEvaluation(action, -100, 0, false, false, emptyList())
        }
        if (state.cheatYesman) {
            return DiplomaticEvaluation(
                action, 100, 0, true, false,
                listOf(OpinionReason("Sovereign Yesman Decree (Cheat)", 100))
            )
        }

        val reasons = ArrayList<OpinionReason>()
        val pStats = getEffectiveStats(state, player.id)
        val op = getOpinion(state, target.id, player.id).total
        val pPow = precomputedPlayerPower ?: getRealmMilitaryPower(state, player.id)
        val tPow = precomputedTargetPower ?: getRealmMilitaryPower(state, target.id)
        val rankDiff = getRankOrder(player.rank) - getRankOrder(target.rank)
        val hook = hasActiveHookOn(state, player.id, target.id)

        val baseReluctance = when (action) {
            "vassalization" -> -45
            "purchase_county" -> -38
            "tribute" -> -35
            "demand_hostage" -> -30
            "alliance" -> -20
            "defensive_pact" -> -14
            "marriage" -> -15
            "ward_exchange" -> -12
            "trade_charter" -> -6
            else -> -8
        }
        reasons.add(OpinionReason("Base Reluctance", baseReluctance))

        if (action == "trade_charter" && (state.diplomaticStance == "mercantile" || "generous" in player.traits)) {
            reasons.add(OpinionReason("Mercantile Envoy Advantage", 12))
        }
        if ((action == "defensive_pact" || action == "alliance") && state.diplomaticStance == "conciliatory") {
            reasons.add(OpinionReason("Conciliatory Diplomacy", 8))
        }
        if (hasEmbargoBetween(state, player.id, target.id)) {
            reasons.add(OpinionReason("Mutual Trade Embargo", -45))
        }

        val repMod = (state.diplomaticReputation - 55) / 3
        if (repMod != 0) reasons.add(OpinionReason("Diplomatic Reputation (${state.diplomaticReputation})", repMod))

        if (state.infamy > 10) {
            val infPen = -(state.infamy * 0.55).roundToInt()
            reasons.add(OpinionReason("Expansionist Threat (${state.infamy})", infPen))
        }

        val embassy = state.embassies.values.find { it.hostRulerId == target.id }
        if (embassy != null) {
            reasons.add(OpinionReason("Permanent Embassy Tier ${embassy.level}", 10 + embassy.level * 5))
        }

        if (target.id in state.antiPlayerCoalitionIds) {
            reasons.add(OpinionReason("Anti-Hegemon Coalition Member", -40))
        }

        val opFactor = (op * 0.75).roundToInt()
        if (opFactor != 0) reasons.add(OpinionReason("Opinion (${if (op >= 0) "+$op" else op})", opFactor))

        val diploBonus = ((pStats.diplomacy - 8) * 1.5).roundToInt()
        if (diploBonus != 0) reasons.add(OpinionReason("Sovereign Diplomacy", diploBonus))

        if (rankDiff != 0) {
            reasons.add(
                OpinionReason(
                    if (rankDiff > 0) "Higher Royal Dignity" else "Lower Title Rank",
                    rankDiff * (if (action == "vassalization") 14 else 6)
                )
            )
        }

        val mult = if (action == "tribute" || action == "vassalization") 30.0 else 18.0
        val powMod = clamp((((pPow.toDouble() / tPow) - 1.0) * mult).roundToInt(), -24, 38)
        if (powMod != 0) reasons.add(OpinionReason("Military Strength Ratio", powMod))

        if (player.faith == target.faith) {
            reasons.add(OpinionReason("Same Faith", 10))
        } else {
            reasons.add(OpinionReason("Different Faith", if (action == "marriage" || action == "vassalization") -28 else -16))
        }
        if (player.culture == target.culture) reasons.add(OpinionReason("Shared Culture", 6))
        if (player.dynastyId == target.dynastyId) reasons.add(OpinionReason("Dynastic Kin", 18))
        if (player.id in target.friendIds) reasons.add(OpinionReason("Sworn Friend", 25))
        if (player.id in target.rivalIds) reasons.add(OpinionReason("Sworn Rival", -55))
        if (hasNonAggressionPact(state, player.id, target.id) && action == "alliance") {
            reasons.add(OpinionReason("Existing Non-Aggression Pact", 15))
        }

        if (action == "vassalization") {
            val tCap = target.capitalCountyId?.let { state.counties[it] }
            val pCap = player.capitalCountyId?.let { state.counties[it] }
            val isDeJure = tCap != null && (
                (player.rank == "Emperor" && (pCap?.deJureEmpireName == tCap.deJureEmpireName || player.primaryTitle == tCap.deJureEmpireName)) ||
                    (player.rank == "King" && (pCap?.deJureKingdom == tCap.deJureKingdom || player.primaryTitle == tCap.deJureKingdom)) ||
                    (player.rank == "Duke" && (pCap?.duchyId == tCap.duchyId || player.primaryTitle == tCap.duchyName))
                )
            reasons.add(OpinionReason(if (isDeJure) "Rightful De Jure Liege" else "Not De Jure Liege", if (isDeJure) 28 else -14))
        }

        val hookBonus = if (hook != null) (if (hook.strength == "strong") 60 else 40) else 0
        if (useHook && hook != null) {
            reasons.add(OpinionReason("Leverage Hook (${hook.strength})", hookBonus))
        }

        val score = reasons.sumOf { it.value }
        val scoreNoHook = if (useHook && hookBonus > 0) score - hookBonus else score
        return DiplomaticEvaluation(
            action = action,
            score = score,
            threshold = 0,
            willAccept = score >= 0,
            canForceWithHook = hook != null && scoreNoHook < 0 && scoreNoHook + hookBonus >= 0,
            reasons = reasons
        )
    }

    fun getSuccessionLine(state: GameState, rulerId: String): List<Character> {
        val ruler = state.characters[rulerId] ?: return emptyList()
        val disinherited = state.disinheritedIds.toSet()

        val livingChildren = ruler.childIds.mapNotNull { state.characters[it] }
            .filter { it.isAlive && it.id !in disinherited && "bastard" !in it.traits }
            .sortedWith(Comparator { a, b ->
                if (rulerId == state.playerId && state.designatedHeirId != null) {
                    if (a.id == state.designatedHeirId) return@Comparator -1
                    if (b.id == state.designatedHeirId) return@Comparator 1
                }
                if (a.gender != b.gender) return@Comparator if (a.gender == "male") -1 else 1
                b.age - a.age
            })
        if (livingChildren.isNotEmpty()) return livingChildren

        return state.characters.values
            .filter { it.isAlive && it.id != rulerId && it.dynastyId == ruler.dynastyId && it.id !in disinherited }
            .sortedWith(Comparator { a, b ->
                if (rulerId == state.playerId && state.designatedHeirId != null) {
                    if (a.id == state.designatedHeirId) return@Comparator -1
                    if (b.id == state.designatedHeirId) return@Comparator 1
                }
                b.prestige.compareTo(a.prestige)
            })
    }

    fun getSuccessionHeir(state: GameState, rulerId: String): Character? =
        getSuccessionLine(state, rulerId).firstOrNull()

    fun getSuccessionBreakdown(state: GameState, rulerId: String): List<SuccessionShare> {
        val ruler = state.characters[rulerId] ?: return emptyList()
        val line = getSuccessionLine(state, rulerId)
        if (line.isEmpty()) return emptyList()

        val ownedCounties = getDirectCounties(state, rulerId).sortedWith(Comparator { a, b ->
            if (a.id == ruler.capitalCountyId) return@Comparator -1
            if (b.id == ruler.capitalCountyId) return@Comparator 1
            b.development - a.development
        })
        if (ownedCounties.isEmpty()) {
            return listOf(SuccessionShare(line[0], ruler.primaryTitle, emptyList()))
        }

        val eligibleHeirs = line.filter { it.gender == line[0].gender }.take(3)
        if (state.successionLaw == "primogeniture" || eligibleHeirs.size <= 1 || ownedCounties.size <= 1) {
            return listOf(SuccessionShare(line[0], ruler.primaryTitle, ownedCounties))
        }

        val buckets = eligibleHeirs.associate { it.id to ArrayList<County>() }
        if (state.successionLaw == "high_partition") {
            val primaryCount = max(1, ceil(ownedCounties.size * 0.6).toInt())
            ownedCounties.forEachIndexed { idx, cnt ->
                if (idx < primaryCount) buckets[eligibleHeirs[0].id]!!.add(cnt)
                else {
                    val subIdx = 1 + ((idx - primaryCount) % (eligibleHeirs.size - 1))
                    buckets[eligibleHeirs[subIdx].id]!!.add(cnt)
                }
            }
        } else {
            ownedCounties.forEachIndexed { idx, cnt ->
                val target = eligibleHeirs[idx % eligibleHeirs.size]
                buckets[target.id]!!.add(cnt)
            }
        }

        return eligibleHeirs.filterIndexed { i, h -> (buckets[h.id]?.isNotEmpty() == true) || i == 0 }
            .mapIndexed { i, h ->
                val list = buckets[h.id] ?: emptyList()
                val title = if (i == 0) ruler.primaryTitle else "Appanage of ${list.firstOrNull()?.name ?: "Domain"}"
                SuccessionShare(h, title, list)
            }
    }

    fun getControlledHolySites(state: GameState, charId: String): List<String> {
        val ruler = state.characters[charId] ?: return emptyList()
        val fDef = GameCatalogs.getFaithDef(ruler.faith)
        val myTop = getTopLiegeId(state, charId)
        return fDef.holySites.filter { sid ->
            val sc = state.counties[sid]
            sc != null && getTopLiegeId(state, sc.holderId) == myTop
        }
    }

    fun getConvertFaithCost(state: GameState, targetFaith: String): Int {
        val player = state.characters[state.playerId] ?: return 0
        if (player.faith == targetFaith) return 0
        val capFaith = player.capitalCountyId?.let { state.counties[it]?.faith } ?: ""
        val spouseFaith = player.spouseId?.let { state.characters[it]?.faith } ?: ""
        if (capFaith == targetFaith || spouseFaith == targetFaith) return 60
        val cur = GameCatalogs.getFaithDef(player.faith)
        val tgt = GameCatalogs.getFaithDef(targetFaith)
        return if (cur.family == tgt.family) 90 else 185
    }

    fun getImprisonChance(state: GameState, targetId: String): Int {
        val player = state.characters[state.playerId] ?: return 0
        val target = state.characters[targetId] ?: return 0
        if (!target.isAlive || target.imprisonedById != null) return 0
        val pStats = getEffectiveStats(state, player.id)
        val tStats = getEffectiveStats(state, target.id)
        val guardBonus = if (state.courtPositions["bodyguard"]?.let { state.characters[it]?.isAlive } == true) 10 else 0
        val hookBonus = if (hasActiveHookOn(state, player.id, target.id) != null) 20 else 0
        val rankPen = getRankOrder(target.rank) * 8
        return clamp(55 + (pStats.intrigue - tStats.intrigue) * 3 + guardBonus + hookBonus - rankPen, 18, 95)
    }

    fun getDeJureTitleSummaries(state: GameState, playerId: String): List<DeJureTitleSummary> {
        val player = state.characters[playerId] ?: return emptyList()
        data class Bucket(
            val name: String,
            val parentName: String = "",
            var total: Int = 0,
            var held: Int = 0,
            val childDuchies: MutableSet<String> = HashSet(),
            val childKingdoms: MutableSet<String> = HashSet()
        )
        val duchyBuckets = HashMap<String, Bucket>()
        val kingBuckets = HashMap<String, Bucket>()
        val empBuckets = HashMap<String, Bucket>()

        for (c in state.counties.values) {
            val inRealm = getTopLiegeId(state, c.holderId) == playerId
            val db = duchyBuckets.getOrPut(c.duchyId) { Bucket(c.duchyName, c.deJureKingdom) }
            db.total++; if (inRealm) db.held++

            val kb = kingBuckets.getOrPut(c.deJureKingdomId) { Bucket(c.deJureKingdom, c.deJureEmpireName) }
            kb.total++; if (inRealm) kb.held++
            kb.childDuchies.add(c.duchyId)

            val eb = empBuckets.getOrPut(c.deJureEmpireId) { Bucket(c.deJureEmpireName, "") }
            eb.total++; if (inRealm) eb.held++
            eb.childKingdoms.add(c.deJureKingdomId)
            eb.childDuchies.add(c.duchyId)
        }

        val countyWord = if (isMuslimFaith(player.faith)) "Sheikhdom" else "County"
        val countiesWord = if (isMuslimFaith(player.faith)) "Sheikhdoms" else "Counties"
        val duchyWord = getLocalizedTierName("duchy", player.faith)
        val duchiesWord = if (duchyWord == "Duchy") "Duchies" else "${duchyWord}s"
        val kingdomWord = getLocalizedTierName("kingdom", player.faith)
        val kingdomsWord = "${kingdomWord}s"

        val results = ArrayList<DeJureTitleSummary>()
        for ((did, d) in duchyBuckets) {
            if (d.held >= 1) {
                val req = max(1, ceil(d.total * 0.5).toInt())
                val locName = localizeTitleName(d.name, player.faith)
                val heldAlready = player.primaryTitle == d.name || player.primaryTitle == locName
                val cSum = "${d.total} ${if (d.total == 1) countyWord else countiesWord}"
                results.add(
                    DeJureTitleSummary(
                        "duchy", did, locName, d.held, d.total, req, 140, 120,
                        d.held >= req && player.gold >= 140 && player.prestige >= 120 && !heldAlready,
                        heldAlready,
                        localizeTitleName(d.parentName, player.faith),
                        cSum
                    )
                )
            }
        }
        for ((kid, k) in kingBuckets) {
            if (k.held >= 2) {
                val req = max(2, ceil(k.total * 0.5).toInt())
                val locName = localizeTitleName(k.name, player.faith)
                val heldAlready = player.primaryTitle == k.name || player.primaryTitle == locName
                val dc = k.childDuchies.size
                val cSum = "$dc ${if (dc == 1) duchyWord else duchiesWord} · ${k.total} ${if (k.total == 1) countyWord else countiesWord}"
                results.add(
                    DeJureTitleSummary(
                        "kingdom", kid, locName, k.held, k.total, req, 280, 240,
                        k.held >= req && player.gold >= 280 && player.prestige >= 240 && !heldAlready,
                        heldAlready,
                        localizeTitleName(k.parentName, player.faith),
                        cSum
                    )
                )
            }
        }
        for ((eid, e) in empBuckets) {
            if (e.held >= 3) {
                val req = max(5, ceil(e.total * 0.5).toInt())
                val locName = localizeTitleName(e.name, player.faith)
                val heldAlready = player.primaryTitle == e.name || player.primaryTitle == locName
                val kc = e.childKingdoms.size
                val dc = e.childDuchies.size
                val cSum = "$kc ${if (kc == 1) kingdomWord else kingdomsWord} · $dc ${if (dc == 1) duchyWord else duchiesWord} · ${e.total} $countiesWord"
                results.add(
                    DeJureTitleSummary(
                        "empire", eid, locName, e.held, e.total, req, 550, 500,
                        e.held >= req && player.gold >= 550 && player.prestige >= 500 && !heldAlready,
                        heldAlready,
                        "",
                        cSum
                    )
                )
            }
        }
        return results.sortedWith(
            compareByDescending<DeJureTitleSummary> { it.canClaim }
                .thenByDescending { when (it.tier) { "empire" -> 3; "kingdom" -> 2; else -> 1 } }
                .thenByDescending { it.heldCount.toDouble() / it.totalCount }
        )
    }

    fun getPlayerTradeNetworkMetrics(state: GameState): TradeNetworkMetrics {
        val stats = getEffectiveStats(state, state.playerId)
        val posts = state.tradePosts.values.filter { it.ownerId == state.playerId }
        val routes = state.tradeRoutes.values.filter { it.ownerId == state.playerId }
        val venetianBonus = (state.guildInfluence["guild_venetian"] ?: 0) / 25
        val leagueRoutes = state.leagues.values.count { state.playerId in it.memberIds && it.type == "trade_league" } * 2
        val maxRoutes = 3 + stats.stewardship / 4 + (if (hasInnovation(state, "banking_guilds")) 2 else 0) + posts.size + venetianBonus + leagueRoutes

        var netInterest = 0.0
        for (l in state.loans.values) {
            if (l.isPlayerLender) netInterest += l.monthlyInterest
            else if (l.borrowerId == state.playerId) netInterest -= l.monthlyInterest
        }
        val monIncome = state.tradeMonopolies.values.count { it.holderId == state.playerId } * 4.5
        val fairInc = if (state.activeTradeFair?.hostRulerId == state.playerId) 9.5 else 0.0
        val lgBonus = state.leagues.values.count { state.playerId in it.memberIds && it.type == "trade_league" } * 3.2

        return TradeNetworkMetrics(
            ownedPosts = posts,
            ownedRoutes = routes,
            maxRoutes = maxRoutes,
            merchants = state.merchants.values.toList(),
            netLoanInterest = round1(netInterest),
            monopolyIncome = round1(monIncome),
            fairIncome = round1(fairInc),
            leagueBonus = round1(lgBonus)
        )
    }

    fun computeRouteMonthlyProfit(
        state: GameState,
        orig: County,
        dest: County,
        escortLevel: String = "unarmed",
        isSmuggling: Boolean = false,
        volumeLevel: Int = 1,
        seaConvoyGalleys: Int = 0
    ): RouteProfitInfo {
        val origCorrs = GameCatalogs.getCountyCorridors(orig.id).map { it.id }.toSet()
        val destCorrs = GameCatalogs.getCountyCorridors(dest.id)
        val shared = destCorrs.find { it.id in origCorrs } ?: destCorrs.firstOrNull()
        val distKm = hypot(
            (orig.capitalLonLat.getOrNull(0) ?: 0.0) - (dest.capitalLonLat.getOrNull(0) ?: 0.0),
            (orig.capitalLonLat.getOrNull(1) ?: 0.0) - (dest.capitalLonLat.getOrNull(1) ?: 0.0)
        )
        val origComm = GameCatalogs.getCountyTradeCommodity(orig)
        val commodity = GameCatalogs.getCountyTradeCommodity(dest)
        val (arbMult, arbReason) = GameCatalogs.evaluateArbitrageChain(origComm, commodity, orig, dest)
        val commVal = GameCatalogs.TRADE_COMMODITIES[commodity]?.baseValue ?: 3.5
        val devBonus = (orig.development + dest.development) * 0.09
        val corridorMult = shared?.bonusMultiplier ?: 1.0
        val isMaritime = orig.isCoastal && dest.isCoastal
        val seaBonus = if (isMaritime) 1.18 else 1.0
        val smuggleMult = if (isSmuggling) 1.55 else 1.0
        val volMult = 1.0 + (volumeLevel - 1) * 0.28
        val galleyMult = 1.0 + seaConvoyGalleys * 0.08
        val escortBonus = if (escortLevel == "armed_caravan") 1.08 else 1.0
        val profit = round1(clamp((commVal * 0.6 + min(5.5, distKm * 0.15) + devBonus * 0.35) * corridorMult * seaBonus * arbMult * smuggleMult * volMult * galleyMult * escortBonus, 2.5, 45.0))
        return RouteProfitInfo(profit, shared?.id, commodity, arbMult, arbReason, isMaritime)
    }

    // =========================================================================
    // DAILY SIMULATION TICK
    // =========================================================================

    fun advanceSimulationDay(prev: GameState): GameState {
        if (prev.isPaused || prev.gameOver != null || prev.pendingEvents.isNotEmpty()) return prev

        var nextDay = prev.day + 1
        var state = processDailyWarfare(prev.copy(day = nextDay))

        if (state.day > 30) {
            var nextMonth = state.month + 1
            var nextYear = state.year
            state = state.copy(day = 1)
            if (nextMonth > 12) {
                nextMonth = 1
                nextYear += 1
                if (nextYear >= 1453) {
                    val player = state.characters[state.playerId]
                    val dyn = player?.let { state.dynasties[it.dynastyId] }
                    val realmSize = getRealmCounties(state, state.playerId).size
                    val chr = listOf(
                        ChronicleEntry(
                            uid("chr"), 1453, 1,
                            "On 1 January 1453, the grand medieval chronicle concluded with ${player?.titlePrefix} ${player?.firstName} ruling $realmSize provinces.",
                            "dynasty"
                        )
                    ) + state.chronicle
                    return state.copy(
                        year = 1453,
                        month = 1,
                        day = 1,
                        isPaused = true,
                        chronicle = chr.take(140),
                        gameOver = GameOverInfo(
                            reason = "On 1 January 1453 AD, your dynasty’s chronicle reaches its historic close at the dawn of the Renaissance. ${dyn?.name ?: "Your House"} leaves an indelible mark across $realmSize provinces.",
                            legacyScore = ((dyn?.splendor ?: 300.0) + (player?.prestige ?: 0.0) + realmSize * 85 + (1453 - state.startYear) * 18).roundToInt(),
                            isVictory = true
                        )
                    )
                }
                state = state.copy(month = nextMonth, year = nextYear)
                state = processYearlyAging(state)
            } else {
                state = state.copy(month = nextMonth)
            }
            state = processMonthlyEconomyAndCouncil(state)
        }
        return state
    }

    fun areAtWar(state: GameState, rulerA: String, rulerB: String): Boolean {
        val topA = getTopLiegeId(state, rulerA)
        val topB = getTopLiegeId(state, rulerB)
        return state.wars.values.any { (it.attackerId == topA && it.defenderId == topB) || (it.attackerId == topB && it.defenderId == topA) }
    }

    fun findWarBetweenRulerAndCounty(state: GameState, armyOwnerId: String, county: County?): War? {
        if (county == null) return null
        val countyTop = getTopLiegeId(state, county.holderId)
        val armyTop = getTopLiegeId(state, armyOwnerId)
        if (countyTop == armyTop) return null
        return state.wars.values.find {
            (it.attackerId == armyTop && it.defenderId == countyTop) || (it.defenderId == armyTop && it.attackerId == countyTop)
        }
    }

    fun computeArmySupplyLine(
        state: GameState,
        army: Army,
        countiesOverride: Map<String, County>? = null
    ): SupplyLineInfo {
        val cMap = countiesOverride ?: state.counties
        val origin = cMap[army.countyId]
            ?: return SupplyLineInfo("cut_off", 99, emptyList(), -6, true, "Unknown position")
        val armyTop = getTopLiegeId(state, army.ownerId)

        fun isFriendlyCore(c: County): Boolean {
            if (c.occupiedByWarId != null || c.supplyCutDays > 0 || c.scorchedUntilDays > 0) return false
            val cTop = getTopLiegeId(state, c.holderId)
            return cTop == armyTop || areAllied(state, armyTop, cTop)
        }

        fun isPassableForSupply(c: County): Boolean {
            if (c.supplyCutDays > 0) return false
            val cTop = getTopLiegeId(state, c.holderId)
            if (cTop == armyTop || areAllied(state, armyTop, cTop)) return c.occupiedByWarId == null || c.occupiedByRulerId == armyTop
            if (c.occupiedByRulerId == armyTop) return true
            return c.occupiedByWarId == null && !areAtWar(state, armyTop, cTop)
        }

        if (isFriendlyCore(origin)) {
            val granaryBonus = origin.buildings.find { it.type == "granary" }?.level ?: 0
            return SupplyLineInfo(
                status = "connected",
                hopsToDepot = 0,
                pathCountyIds = listOf(origin.id),
                dailyDelta = 7 + granaryBonus,
                isCutByHostile = false,
                reason = "Supplied directly by friendly ${origin.name}"
            )
        }

        val queue = ArrayDeque<String>()
        val parentMap = HashMap<String, String?>(32)
        val depthMap = HashMap<String, Int>(32)
        queue.add(origin.id)
        parentMap[origin.id] = null
        depthMap[origin.id] = 0

        var goalId: String? = null
        while (queue.isNotEmpty()) {
            val curId = queue.removeFirst()
            val depth = depthMap[curId] ?: 0
            if (depth >= 5) continue
            val cur = cMap[curId] ?: continue
            for (nid in cur.neighbors) {
                if (parentMap.containsKey(nid)) continue
                val n = cMap[nid] ?: continue
                if (isFriendlyCore(n)) {
                    parentMap[nid] = curId
                    goalId = nid
                    break
                }
                if (isPassableForSupply(n)) {
                    parentMap[nid] = curId
                    depthMap[nid] = depth + 1
                    queue.add(nid)
                }
            }
            if (goalId != null) break
        }

        val foundPath: List<String>? = if (goalId != null) {
            val p = ArrayList<String>()
            var cur: String? = goalId
            while (cur != null) {
                p.add(cur)
                cur = parentMap[cur]
            }
            p.reverse()
            p
        } else null

        val reconBonus = if (army.menAtArms.any { it.type == "scout_outriders" && it.size > 0 }) 2 else 0
        val forageDelta = if (army.forageMode && origin.scorchedUntilDays <= 0) 2 else 0
        val scorchPen = if (origin.scorchedUntilDays > 0) -3 else 0
        val cutHerePen = if (origin.supplyCutDays > 0) -3 else 0

        val hasNavalResupply = origin.isCoastal && origin.navalBlockadedById == null && origin.supplyCutDays <= 0 &&
            state.fleets.values.any { fl ->
                getTopLiegeId(state, fl.ownerId) == armyTop &&
                    fl.cogs > 0 &&
                    fl.mission in listOf("patrol", "escort_trade", "war_raid")
            }

        if (foundPath != null && origin.supplyCutDays <= 0) {
            val hops = foundPath.size - 1
            val isStrained = hops >= 4 || origin.scorchedUntilDays > 0
            val baseDelta = if (hops <= 2) 2 else -1
            return SupplyLineInfo(
                status = if (isStrained) "overextended" else "connected",
                hopsToDepot = hops,
                pathCountyIds = foundPath,
                dailyDelta = baseDelta + reconBonus + forageDelta + scorchPen,
                isCutByHostile = false,
                reason = if (isStrained) "Long supply line ($hops provinces)" else "Wagon convoys open ($hops hops)"
            )
        }

        if (hasNavalResupply) {
            return SupplyLineInfo(
                status = "connected",
                hopsToDepot = 1,
                pathCountyIds = listOf(origin.id),
                dailyDelta = 3 + reconBonus + forageDelta + scorchPen,
                isCutByHostile = false,
                reason = "Naval Sea Resupply Convoys anchored off ${origin.name}"
            )
        }

        val delta = -6 + reconBonus + (if (forageDelta > 0) 1 else 0) + scorchPen + cutHerePen
        return SupplyLineInfo(
            status = "cut_off",
            hopsToDepot = 99,
            pathCountyIds = emptyList(),
            dailyDelta = min(-2, delta),
            isCutByHostile = true,
            reason = if (origin.navalBlockadedById != null) "Enemy fleet blockading ${origin.name} coast!"
            else if (origin.supplyCutDays > 0) "Supply roads severed by enemy skirmishers!"
            else "No unbroken supply corridor to homeland"
        )
    }

    private fun processDailyWarfare(prev: GameState): GameState {
        val hasWork = prev.wars.isNotEmpty() ||
            prev.skirmishMissions.isNotEmpty() ||
            prev.fleets.values.any { it.mission == "blockade" } ||
            prev.armies.values.any { it.isRaised || (it.expiresYear != null && prev.year >= it.expiresYear) }
        if (!hasWork) return prev

        var state = prev
        val armiesMap = state.armies.toMutableMap()
        val countiesMap = state.counties.toMutableMap()
        val warsMap = state.wars.toMutableMap()
        val charsMap = state.characters.toMutableMap()
        val skirmishesMap = state.skirmishMissions.toMutableMap()
        val newChronicle = state.chronicle.toMutableList()
        val newEvents = state.pendingEvents.toMutableList()
        var actionsLog = state.armyActionsLog

        // 1. Tick county supplyCutDays / scorchedUntilDays only if any county actually has active timers
        if (prev.counties.values.any { it.supplyCutDays > 0 || it.scorchedUntilDays > 0 }) {
            for ((cid, cnt) in prev.counties) {
                if (cnt.supplyCutDays > 0 || cnt.scorchedUntilDays > 0) {
                    countiesMap[cid] = cnt.copy(
                        supplyCutDays = max(0, cnt.supplyCutDays - 1),
                        scorchedUntilDays = max(0, cnt.scorchedUntilDays - 1)
                    )
                }
            }
        }

        // 2. Process active Skirmish Detachments (Horse Archers, Peltasts, Outriders)
        for ((sid, _) in skirmishesMap.entries.toList()) {
            val m = skirmishesMap[sid] ?: continue
            val mOwnerTop = getTopLiegeId(state, m.ownerId)
            val ownerAtWar = warsMap.values.any { it.attackerId == mOwnerTop || it.defenderId == mOwnerTop }
            if (!ownerAtWar && m.missionType != "forage_convoy") {
                skirmishesMap.remove(sid)
                continue
            }
            val targetCounty = countiesMap[m.targetCountyId]
            if (!m.resolved) {
                val nextProg = m.progress + 36
                if (nextProg >= 100) {
                    when (m.missionType) {
                        "harass_army" -> {
                            val foe = (m.targetArmyId?.let { armiesMap[it] } ?: armiesMap.values.find {
                                it.isRaised && it.countyId == m.targetCountyId && areAtWar(state, m.ownerId, it.ownerId)
                            })
                            if (foe != null && foe.isRaised) {
                                val screen = foe.menAtArms.sumOf {
                                    val def = GameCatalogs.MEN_AT_ARMS_CATALOG[it.type]
                                    (it.size / 100.0) * (def?.screenDefense ?: 18)
                                }
                                val ratio = clamp(m.strength / max(40.0, screen * 2.2), 0.45, 1.8)
                                val dmgLevies = max(35, (foe.levies * 0.065 * ratio).roundToInt())
                                val moraleDrop = (14 * ratio).roundToInt().coerceIn(8, 26)
                                val supDrop = (14 * ratio).roundToInt().coerceIn(8, 22)
                                armiesMap[foe.id] = foe.copy(
                                    levies = max(60, foe.levies - dmgLevies),
                                    morale = max(15, foe.morale - moraleDrop),
                                    supplies = max(0, foe.supplies - supDrop),
                                    marchProgress = max(0, foe.marchProgress - 35)
                                )
                                newChronicle.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.unitName} harassed ${foe.name} in ${targetCounty?.name ?: m.targetCountyId} (-$dmgLevies men, -$moraleDrop Morale, -$supDrop Supplies)!", "war"))
                                if (m.ownerId == state.playerId) actionsLog = appendArmyAction(actionsLog, state, "${m.unitName} harassed ${foe.name} in ${targetCounty?.name ?: m.targetCountyId} (-$dmgLevies).")
                            }
                            skirmishesMap.remove(sid)
                        }
                        "cut_supply" -> {
                            if (targetCounty != null) {
                                countiesMap[targetCounty.id] = targetCounty.copy(
                                    supplyCutDays = 45,
                                    control = max(15, targetCounty.control - 10)
                                )
                                for ((eid, ea) in armiesMap.entries.toList()) {
                                    if (ea.isRaised && areAtWar(state, m.ownerId, ea.ownerId) &&
                                        (ea.countyId == targetCounty.id || targetCounty.id in (countiesMap[ea.countyId]?.neighbors ?: emptyList()))
                                    ) {
                                        armiesMap[eid] = ea.copy(
                                            supplies = max(0, ea.supplies - 22),
                                            morale = max(20, ea.morale - 10),
                                            supplyStatus = "cut_off"
                                        )
                                    }
                                }
                                newChronicle.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.unitName} severed enemy supply lines across ${targetCounty.name} for 45 days!", "war"))
                                if (m.ownerId == state.playerId) actionsLog = appendArmyAction(actionsLog, state, "${m.unitName} cut supply roads in ${targetCounty.name}.")
                            }
                            skirmishesMap.remove(sid)
                        }
                        "forage_convoy" -> {
                            if (targetCounty != null) {
                                countiesMap[targetCounty.id] = targetCounty.copy(control = max(10, targetCounty.control - 8))
                            }
                            val pMain = armiesMap.values.find { it.ownerId == m.ownerId && it.isRaised }
                            if (pMain != null) {
                                armiesMap[pMain.id] = pMain.copy(supplies = min(100, pMain.supplies + 26), morale = min(100, pMain.morale + 6))
                            }
                            newChronicle.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.unitName} raided enemy granaries in ${targetCounty?.name ?: m.targetCountyId} (+26 Army Supplies).", "war"))
                            if (m.ownerId == state.playerId) actionsLog = appendArmyAction(actionsLog, state, "${m.unitName} foraged +26 Supplies from ${targetCounty?.name ?: m.targetCountyId}.")
                            skirmishesMap.remove(sid)
                        }
                        "ambush_scouts" -> {
                            skirmishesMap[sid] = m.copy(resolved = true, progress = 100, daysActive = 0)
                            if (m.ownerId == state.playerId) {
                                newChronicle.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.unitName} set an ambush screen in ${targetCounty?.name ?: m.targetCountyId}.", "war"))
                                actionsLog = appendArmyAction(actionsLog, state, "${m.unitName} deployed ambush screen in ${targetCounty?.name ?: m.targetCountyId}.")
                            }
                        }
                        else -> skirmishesMap.remove(sid)
                    }
                } else {
                    skirmishesMap[sid] = m.copy(progress = nextProg)
                }
            } else {
                // Active ambush patrol expires after 25 days
                if (m.daysActive >= 25) {
                    skirmishesMap.remove(sid)
                } else {
                    skirmishesMap[sid] = m.copy(daysActive = m.daysActive + 1)
                }
            }
        }

        // 3. Process Raised Armies: Supply Lines, Marches, Ambushes, Collisions & Sieges
        for ((armyId, rawArmy) in prev.armies) {
            if (rawArmy.expiresYear != null && state.year >= rawArmy.expiresYear) {
                armiesMap.remove(armyId)
                continue
            }
            if (!rawArmy.isRaised) continue
            var army = armiesMap[armyId] ?: continue
            val armyTop = getTopLiegeId(state, army.ownerId)

            // Update Daily Supply & Starvation (zero state.copy allocation)
            val supInfo = computeArmySupplyLine(state, army, countiesMap)
            val nextSupplies = clamp(army.supplies + supInfo.dailyDelta, 0, 100)
            var nextMorale = army.morale
            var nextLevies = army.levies
            if (nextSupplies == 0) {
                nextLevies = max(60, (nextLevies * 0.96).roundToInt())
                nextMorale = max(15, nextMorale - 4)
            } else if (nextSupplies <= 20) {
                nextMorale = max(25, nextMorale - 2)
            } else if (supInfo.status == "connected" && supInfo.dailyDelta > 0) {
                nextMorale = min(100, nextMorale + 4)
            }
            army = army.copy(
                supplies = nextSupplies,
                supplyStatus = supInfo.status,
                morale = nextMorale,
                levies = nextLevies
            )
            armiesMap[armyId] = army

            // March Speed (boosted by Outriders, Horse Archers, Master of Horse; penalized by Artillery & Low Supply)
            val hasHorseMaster = army.ownerId == state.playerId &&
                (state.courtPositions["master_of_horse"]?.let { charsMap[it]?.isAlive } == true)
            val maaSpeed = army.menAtArms.sumOf {
                val def = GameCatalogs.MEN_AT_ARMS_CATALOG[it.type]
                if (it.size > 0) (def?.marchBonus ?: 0) else 0
            }.coerceIn(-3, 5)
            val marchStep = clamp(
                12 + maaSpeed + (if (hasHorseMaster) 4 else 0) + (if (nextSupplies < 25) -4 else 0) + (if (army.tacticStance == "feigned_retreat") 2 else 0),
                6, 22
            )

            val tgtId = army.targetCountyId
            if (tgtId != null && tgtId != army.countyId) {
                val nextProg = army.marchProgress + marchStep
                if (nextProg >= 100) {
                    army = army.copy(countyId = tgtId, targetCountyId = null, marchProgress = 0, garrisonStrength = 0)

                    // Check for enemy Ambush screen waiting in tgtId!
                    val ambush = skirmishesMap.values.find {
                        it.resolved && it.missionType == "ambush_scouts" && it.targetCountyId == tgtId && areAtWar(state, army.ownerId, it.ownerId)
                    }
                    if (ambush != null) {
                        val ambLoss = max(40, (army.levies * 0.14).roundToInt())
                        army = army.copy(
                            levies = max(60, army.levies - ambLoss),
                            morale = max(15, army.morale - 22),
                            supplies = max(0, army.supplies - 12)
                        )
                        skirmishesMap.remove(ambush.id)
                        newChronicle.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${ambush.unitName} ambushed ${army.name} entering ${countiesMap[tgtId]?.name ?: tgtId} (-$ambLoss men, -22 Morale)!", "war"))
                    }
                    armiesMap[armyId] = army

                    val enemy = armiesMap.values.find {
                        it.isRaised && it.id != army.id && it.countyId == army.countyId && areAtWar(state, army.ownerId, it.ownerId)
                    }
                    if (enemy != null) {
                        val cObj = countiesMap[army.countyId]
                        val warRef = findWarBetweenRulerAndCounty(state, army.ownerId, cObj) ?: warsMap.values.find {
                            (it.attackerId == armyTop && it.defenderId == getTopLiegeId(state, enemy.ownerId)) ||
                                (it.defenderId == armyTop && it.attackerId == getTopLiegeId(state, enemy.ownerId))
                        }
                        val relief = cObj != null && getTopLiegeId(state, cObj.holderId) == armyTop && enemy.siegingCountyId == cObj.id
                        if ((army.ownerId == state.playerId || enemy.ownerId == state.playerId) && state.pendingBattle == null) {
                            actionsLog = appendArmyAction(
                                actionsLog, state,
                                "${army.name} engaged ${enemy.name} at ${cObj?.name ?: army.countyId}! Awaiting command."
                            )
                            return state.copy(
                                isPaused = true,
                                armies = armiesMap,
                                counties = countiesMap,
                                wars = warsMap,
                                characters = charsMap,
                                skirmishMissions = skirmishesMap,
                                pendingBattle = PendingBattle(
                                    id = uid("bat"),
                                    attackerArmyId = army.id,
                                    defenderArmyId = enemy.id,
                                    countyId = army.countyId,
                                    terrain = cObj?.terrain ?: "plains",
                                    warId = warRef?.id,
                                    isReliefBattle = relief
                                ),
                                armyActionsLog = actionsLog,
                                chronicle = newChronicle.take(140),
                                pendingEvents = newEvents
                            )
                        } else if (army.ownerId != state.playerId && enemy.ownerId != state.playerId) {
                            state = resolveFieldBattle(
                                state.copy(armies = armiesMap, counties = countiesMap, wars = warsMap, characters = charsMap, skirmishMissions = skirmishesMap, armyActionsLog = actionsLog, chronicle = newChronicle, pendingEvents = newEvents),
                                army, enemy
                            )
                            armiesMap.clear(); armiesMap.putAll(state.armies)
                            countiesMap.clear(); countiesMap.putAll(state.counties)
                            warsMap.clear(); warsMap.putAll(state.wars)
                            charsMap.clear(); charsMap.putAll(state.characters)
                            skirmishesMap.clear(); skirmishesMap.putAll(state.skirmishMissions)
                            actionsLog = state.armyActionsLog
                            newChronicle.clear(); newChronicle.addAll(state.chronicle)
                            newEvents.clear(); newEvents.addAll(state.pendingEvents)
                        }
                    } else if (army.ownerId == state.playerId) {
                        actionsLog = appendArmyAction(actionsLog, state, "${army.name} arrived in ${countiesMap[army.countyId]?.name ?: army.countyId}.")
                    }
                } else {
                    armiesMap[armyId] = army.copy(marchProgress = nextProg)
                }
            } else {
                // Deep Tactical Siege Mechanics
                val county = countiesMap[army.countyId]
                val activeWar = findWarBetweenRulerAndCounty(state, army.ownerId, county)
                if (activeWar != null && county != null && county.occupiedByRulerId != armyTop) {
                    val metrics = getCountyMetrics(state, county)
                    val curGarrison = if (army.siegingCountyId == county.id && army.garrisonStrength > 0) {
                        army.garrisonStrength
                    } else {
                        val cutMult = if (county.supplyCutDays > 0) 0.72 else 1.0
                        max(150, (metrics.fort * 145 * cutMult).roundToInt())
                    }

                    val maaSiege = army.menAtArms.sumOf { (it.size / 25.0) * it.siegePower }
                    val hasSappers = army.menAtArms.any { it.type == "sapper_engineers" && it.size > 0 }
                    val hasMangonels = army.menAtArms.any { it.type == "mangonels" && it.size > 0 }
                    val cmdr = army.commanderId?.let { charsMap[it] }
                    val cmdrMartial = cmdr?.let { getEffectiveStats(state, it.id).martial } ?: 8

                    var siegeMult = if (cmdr != null && "siege_engineer" in cmdr.traits) 1.45 else 1.0
                    if (army.ownerId == state.playerId) {
                        if (hasInnovation(state, "trebuchets")) siegeMult += 0.35
                        if (hasInnovation(state, "bombards")) siegeMult += 0.6
                    }
                    if (nextSupplies < 20) siegeMult *= 0.25
                    else if (nextSupplies < 40) siegeMult *= 0.65

                    var breachTier = army.wallBreach
                    var garLoss = 12 + (cmdrMartial / 3)
                    var tacticSpeedMult = 1.0
                    var effectiveFort = metrics.fort.toDouble()

                    when (army.siegeTactic) {
                        "sap" -> {
                            effectiveFort = max(1.0, effectiveFort - (if (hasSappers) 2.5 else 1.0))
                            tacticSpeedMult = if (hasSappers) 1.35 else 1.05
                            if (breachTier < 3 && Random.nextDouble() < (if (hasSappers) 0.28 else 0.14)) breachTier++
                        }
                        "starve" -> {
                            tacticSpeedMult = 0.7
                            val coastalBlockade = if (county.isCoastal && county.navalBlockadedById != null) 34 else if (county.isCoastal) 14 else 0
                            val supplyCutBonus = if (county.supplyCutDays > 0) 28 else 0
                            garLoss += 26 + coastalBlockade + supplyCutBonus
                            if (breachTier < 2 && Random.nextDouble() < 0.06) breachTier++
                        }
                        else -> { // "bombard"
                            tacticSpeedMult = if (hasMangonels) 1.3 else 0.95
                            if (breachTier < 3 && Random.nextDouble() < (if (hasMangonels) 0.32 else 0.10)) breachTier++
                            garLoss += breachTier * 6 + (if (county.navalBlockadedById != null) 16 else 0)
                        }
                    }

                    siegeMult *= (1.0 + breachTier * 0.22) * tacticSpeedMult
                    val siegeSpeed = ((3.8 + maaSiege * 0.42 + cmdrMartial * 0.24) * siegeMult) / max(1.0, effectiveFort * 0.65)
                    val nextSiege = clamp(army.siegeProgress + siegeSpeed, 0.0, 100.0)
                    val nextGarrison = max(0, curGarrison - garLoss)

                    if (nextSiege >= 100.0 || nextGarrison <= 25) {
                        state = completeCountySiegeCapture(
                            state.copy(armies = armiesMap, counties = countiesMap, wars = warsMap, characters = charsMap, armyActionsLog = actionsLog, chronicle = newChronicle, pendingEvents = newEvents),
                            army, county, activeWar, starvedOut = (nextGarrison <= 25 && nextSiege < 100.0)
                        )
                        armiesMap.clear(); armiesMap.putAll(state.armies)
                        countiesMap.clear(); countiesMap.putAll(state.counties)
                        warsMap.clear(); warsMap.putAll(state.wars)
                        charsMap.clear(); charsMap.putAll(state.characters)
                        actionsLog = state.armyActionsLog
                        newChronicle.clear(); newChronicle.addAll(state.chronicle)
                        newEvents.clear(); newEvents.addAll(state.pendingEvents)
                    } else {
                        armiesMap[armyId] = army.copy(
                            siegingCountyId = county.id,
                            siegeProgress = nextSiege,
                            wallBreach = breachTier,
                            garrisonStrength = nextGarrison
                        )
                    }
                } else {
                    armiesMap[armyId] = army.copy(siegingCountyId = null, siegeProgress = 0.0, wallBreach = 0, garrisonStrength = 0)
                }
            }
        }

        return state.copy(
            armies = armiesMap,
            counties = countiesMap,
            wars = warsMap,
            characters = charsMap,
            skirmishMissions = skirmishesMap,
            armyActionsLog = actionsLog,
            chronicle = newChronicle.take(140),
            pendingEvents = newEvents
        )
    }

    fun completeCountySiegeCapture(
        prev: GameState,
        army: Army,
        county: County,
        activeWar: War,
        starvedOut: Boolean = false
    ): GameState {
        val armyTop = getTopLiegeId(prev, army.ownerId)
        val armiesMap = prev.armies.toMutableMap()
        val countiesMap = prev.counties.toMutableMap()
        val warsMap = prev.wars.toMutableMap()
        val charsMap = prev.characters.toMutableMap()
        val newChronicle = prev.chronicle.toMutableList()
        val newEvents = prev.pendingEvents.toMutableList()
        var actionsLog = prev.armyActionsLog

        armiesMap[army.id] = army.copy(siegeProgress = 0.0, siegingCountyId = null, wallBreach = 0, garrisonStrength = 0, supplies = min(100, army.supplies + 15))
        countiesMap[county.id] = county.copy(
            occupiedByWarId = activeWar.id,
            occupiedByRulerId = armyTop,
            control = max(25, county.control - 25)
        )
        val isAttacker = activeWar.attackerId == armyTop
        val gain = if (county.id == activeWar.targetCountyId) 45 else 28
        var newScore = clamp(activeWar.warscore + (if (isAttacker) gain else -gain), -100, 100)

        val holder = charsMap[county.holderId]
        if (holder != null && holder.isAlive && holder.imprisonedById == null && Random.nextDouble() < 0.35) {
            charsMap[holder.id] = holder.copy(imprisonedById = armyTop)
            newChronicle.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${holder.titlePrefix} ${holder.firstName} was captured upon the fall of ${county.name}!", "war"))
            if (holder.id == activeWar.defenderId && isAttacker) newScore = 100
            else if (holder.id == activeWar.attackerId && !isAttacker) newScore = -100
        }
        warsMap[activeWar.id] = activeWar.copy(warscore = newScore)
        val fallMethod = if (starvedOut) "starved into surrender" else "stormed the breached walls of"
        newChronicle.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${army.name} $fallMethod ${county.name}.", "war"))
        if (army.ownerId == prev.playerId) {
            actionsLog = appendArmyAction(actionsLog, prev, "${army.name} captured ${county.name} (+15 Supplies, +$gain% Warscore).")
        }

        if (army.ownerId == prev.playerId) {
            newEvents.add(
                GameEvent(
                    uid("evt"), "The Fall of ${county.name}", "Siege Victory", "battle",
                    if (starvedOut) "Cut off from relief and exhausted of food, the garrison of ${county.name} opened the gates to ${army.name} (+15 Army Supplies captured)."
                    else "After relentless sapping and bombardment, the citadel of ${county.name} fell to ${army.name} (+15 Army Supplies captured).",
                    listOf(army.ownerId, county.holderId),
                    listOf(
                        EventOption("opt_secure", "Post Garrison & Open Supply Depot", "+25 Prestige · Preserves Development", prestigeDelta = 25.0),
                        EventOption("opt_plunder", "Levy War Spoils from Coffers", "+85 Gold · +8 Dread", goldDelta = 85.0, dreadDelta = 8)
                    )
                )
            )
        }
        return prev.copy(
            armies = armiesMap,
            counties = countiesMap,
            wars = warsMap,
            characters = charsMap,
            armyActionsLog = actionsLog,
            chronicle = newChronicle.take(140),
            pendingEvents = newEvents
        )
    }

    fun computeSideTacticalProfile(
        state: GameState,
        army: Army,
        foe: Army,
        terrain: String,
        isDefending: Boolean,
        isReliefBattle: Boolean
    ): Pair<DoubleArray, List<String>> {
        // Returns DoubleArray(skirmish, melee, pursuit, screen, moraleResist) and counter highlight notes
        val levyOrder = army.unitOrders["levies"] ?: "hold_line"
        var skirmish = (army.levies * 2.2) * (if (levyOrder == "skirmish_screen") 1.35 else 1.0)
        var melee = (army.levies * 8.5) * (if (levyOrder == "shock_charge") 1.28 else if (levyOrder == "hold_line") 0.96 else 1.0)
        var pursuit = (army.levies * 1.5) * (if (levyOrder in listOf("flank_left", "flank_right")) 1.3 else 1.0)
        var screen = (army.levies * 3.0) * (if (levyOrder == "hold_line" || levyOrder == "reserve_counter") 1.28 else 1.0)
        val notes = ArrayList<String>()

        val foeTypes = foe.menAtArms.filter { it.size > 0 }.map { it.type }.toSet()
        val foeHasBracedPikes = foe.menAtArms.any {
            it.type == "pikemen" && it.size > 0 && (foe.unitOrders["pikemen"] ?: GameCatalogs.defaultOrderForUnit("pikemen")) == "hold_line"
        }
        val foeFlanksExposed = foe.menAtArms.none {
            it.size > 0 && (foe.unitOrders[it.type] ?: GameCatalogs.defaultOrderForUnit(it.type)) in listOf("flank_left", "flank_right", "reserve_counter")
        }
        val rolesPresent = HashSet<String>()
        var moraleResist = if (levyOrder == "hold_line") 1.12 else 1.0
        var flankOrderCount = 0

        for (reg in army.menAtArms) {
            if (reg.size <= 0) continue
            val def = GameCatalogs.MEN_AT_ARMS_CATALOG[reg.type]
            val role = def?.role ?: "line"
            rolesPresent.add(role)

            val terrainPct = def?.terrainBonuses?.get(terrain) ?: 0
            var mult = 1.0 + terrainPct / 100.0
            if (terrainPct >= 20) notes.add("${reg.name} dominated ${terrain.replaceFirstChar { it.uppercase() }} (+${terrainPct}%)")
            else if (terrainPct <= -20) notes.add("${reg.name} bogged down in ${terrain.replaceFirstChar { it.uppercase() }} (${terrainPct}%)")

            val countersHit = def?.counters?.count { it in foeTypes } ?: 0
            if (countersHit > 0) {
                mult += countersHit * 0.28
                notes.add("${reg.name} hard-countered enemy formation (+${countersHit * 28}%)")
            }

            val order = army.unitOrders[reg.type] ?: GameCatalogs.defaultOrderForUnit(reg.type)
            var skMult = 1.0; var meMult = 1.0; var puMult = 1.0; var scMult = 1.0
            when (order) {
                "hold_line" -> { scMult = 1.35; moraleResist += 0.08 }
                "skirmish_screen" -> { skMult = 1.42; meMult = 0.85 }
                "flank_left", "flank_right" -> {
                    flankOrderCount++
                    puMult = 1.35
                    meMult = if (foeFlanksExposed) 1.32 else 1.15
                    skMult = 1.12
                }
                "shock_charge" -> {
                    meMult = if (foeHasBracedPikes && reg.type == "light_horsemen") 0.75 else 1.42
                    puMult = 1.18
                    if (foeHasBracedPikes && reg.type == "light_horsemen") notes.add("${reg.name} shock charge blunted by braced Pikes!")
                }
                "reserve_counter" -> { scMult = 1.25; meMult = 1.15 }
            }

            val effUnits = reg.size.toDouble()
            skirmish += effUnits * (def?.skirmishPower ?: 14) * mult * skMult
            melee += effUnits * (def?.meleePower ?: reg.damage) * mult * meMult
            pursuit += effUnits * (def?.pursuitPower ?: 15) * mult * puMult
            screen += effUnits * (def?.screenDefense ?: reg.toughness) * mult * scMult
        }

        if (flankOrderCount > 0 && foeFlanksExposed) {
            notes.add("Exposed enemy wings enveloped by flanking regiments (+32% Melee)!")
        }

        // Commander trait bonuses
        val cmdr = army.commanderId?.let { state.characters[it] }
        if (cmdr != null) {
            if ("unyielding_defense" in cmdr.traits) {
                screen *= 1.18
                moraleResist += 0.14
            }
            if ("organizer" in cmdr.traits) {
                skirmish *= 1.14
                pursuit *= 1.12
            }
        }

        // Naval Shore Support on coastal battlefields
        val battleCounty = state.counties[army.countyId]
        val myTop = getTopLiegeId(state, army.ownerId)
        val hasNavalSupport = battleCounty?.isCoastal == true && battleCounty.navalBlockadedById == null &&
            state.fleets.values.any { getTopLiegeId(state, it.ownerId) == myTop && it.mission == "war_raid" }
        if (hasNavalSupport) {
            skirmish *= 1.12
            melee *= 1.12
            notes.add("Fleet Shore Support bombarded coastal approaches (+12%)")
        }

        // Tactical Doctrine modifiers
        when (army.tacticStance) {
            "feigned_retreat" -> {
                val pBonus = if (terrain == "plains") 1.35 else if (terrain == "hills") 1.1 else 0.78
                skirmish *= 1.32 * pBonus
                pursuit *= 1.24
                if (terrain == "plains") notes.add("Parthian Feigned Retreat drew enemy out on open plains")
            }
            "shield_wall" -> {
                screen *= 1.35
                melee *= 1.12
                pursuit *= 0.72
                moraleResist += 0.25
                notes.add("Shield & Pike Wall absorbed shock volleys")
            }
            "heavy_wedge" -> {
                melee *= if ("pikemen" in foeTypes || terrain == "mountains") 0.92 else 1.34
                pursuit *= 1.18
                if ("pikemen" in foeTypes) notes.add("Enemy Pike Wall blunted Shock Wedge charge!")
                else if (terrain == "plains") notes.add("Heavy Shock Wedge shattered enemy center")
            }
            "skirmish_ambush" -> {
                val rMult = if (terrain in listOf("forest", "hills", "mountains")) 1.35 else 0.92
                skirmish *= rMult
                melee *= if (terrain in listOf("forest", "hills", "mountains")) 1.18 else 0.92
                if (rMult > 1.0) notes.add("Broken-Ground Ambush disrupted enemy ranks")
            }
            else -> { // "balanced"
                if (rolesPresent.size >= 3) {
                    skirmish *= 1.12; melee *= 1.12; screen *= 1.12
                    notes.add("Combined Arms synergy (+12% across phases)")
                }
            }
        }

        if (isDefending) {
            val defTerr = when (terrain) {
                "mountains" -> 1.35
                "hills" -> 1.20
                "forest" -> 1.12
                else -> 1.0
            }
            skirmish *= defTerr
            melee *= defTerr
            if (isReliefBattle) {
                melee *= 1.18
                notes.add("Garrison Sally supported relief battle (+18%)")
            }
        }

        // Supply & Morale multipliers
        val supMult = when {
            army.supplies <= 15 -> 0.65
            army.supplies <= 35 -> 0.84
            else -> 1.0
        }
        val moraleMult = 0.65 + 0.35 * (army.morale / 100.0)
        if (army.supplies <= 20) notes.add("Starving army suffered -35% combat effectiveness!")

        val totalFactor = supMult * moraleMult
        return doubleArrayOf(skirmish * totalFactor, melee * totalFactor, pursuit * totalFactor, screen, moraleResist) to notes.take(5)
    }

    fun resolveBattleAuto(prev: GameState, pb: PendingBattle): GameState {
        val atk = prev.armies[pb.attackerArmyId]
        val def = prev.armies[pb.defenderArmyId]
        val clean = prev.copy(pendingBattle = null)
        if (atk == null || def == null) return clean
        return resolveFieldBattle(clean, atk, def)
    }

    fun applyManualTacticalBattle(
        prev: GameState,
        pb: PendingBattle,
        updatedPlayerOrders: Map<String, String>,
        atkLosses: Int,
        defLosses: Int,
        atkFinalMorale: Int,
        defFinalMorale: Int,
        atkWon: Boolean,
        phaseSummary: String,
        counterNotes: List<String>,
        moraleBreak: Boolean
    ): GameState {
        val rawAtk = prev.armies[pb.attackerArmyId] ?: return prev.copy(pendingBattle = null)
        val rawDef = prev.armies[pb.defenderArmyId] ?: return prev.copy(pendingBattle = null)
        val am = prev.armies.toMutableMap()
        if (rawAtk.ownerId == prev.playerId) am[rawAtk.id] = rawAtk.copy(unitOrders = updatedPlayerOrders)
        if (rawDef.ownerId == prev.playerId) am[rawDef.id] = rawDef.copy(unitOrders = updatedPlayerOrders)
        val atkArmy = am[rawAtk.id]!!
        val defArmy = am[rawDef.id]!!
        return finalizeBattleOutcome(
            prev.copy(armies = am, pendingBattle = null),
            atkArmy, defArmy, pb.terrain,
            atkLosses, defLosses, atkFinalMorale, defFinalMorale, atkWon, phaseSummary, counterNotes, moraleBreak
        )
    }

    private fun resolveFieldBattle(prev: GameState, atkArmy: Army, defArmy: Army): GameState {
        val county = prev.counties[atkArmy.countyId]
        val terrain = county?.terrain ?: "plains"
        val atkOwner = prev.characters[atkArmy.ownerId]
        val defOwner = prev.characters[defArmy.ownerId]
        val atkCmdChar = atkArmy.commanderId?.let { prev.characters[it] } ?: atkOwner
        val defCmdChar = defArmy.commanderId?.let { prev.characters[it] } ?: defOwner
        val atkCmd = atkCmdChar?.let { getEffectiveStats(prev, it.id) } ?: Attributes(8, 8, 8, 8, 8, 8)
        val defCmd = defCmdChar?.let { getEffectiveStats(prev, it.id) } ?: Attributes(8, 8, 8, 8, 8, 8)

        val diffFaith = atkOwner != null && defOwner != null && atkOwner.faith != defOwner.faith
        var atkCmdMult = 1.0 + atkCmd.martial * 0.032
        var defCmdMult = 1.0 + defCmd.martial * 0.032
        if (diffFaith && atkCmdChar != null && "holy_warrior" in atkCmdChar.traits) atkCmdMult += 0.22
        if (diffFaith && defCmdChar != null && "holy_warrior" in defCmdChar.traits) defCmdMult += 0.22
        if (atkArmy.ownerId == prev.playerId && hasInnovation(prev, "bombards")) atkCmdMult += 0.12
        if (defArmy.ownerId == prev.playerId && hasInnovation(prev, "bombards")) defCmdMult += 0.12

        val atkTop = getTopLiegeId(prev, atkArmy.ownerId)
        val isReliefBattle = county != null && getTopLiegeId(prev, county.holderId) == atkTop && defArmy.siegingCountyId == county.id

        val (atkProf, atkNotes) = computeSideTacticalProfile(prev, atkArmy, defArmy, terrain, isDefending = false, isReliefBattle = isReliefBattle)
        val (defProf, defNotes) = computeSideTacticalProfile(prev, defArmy, atkArmy, terrain, isDefending = true, isReliefBattle = false)

        // Phase 1: Reconnaissance & Skirmish Volleys
        val atkSkirmish = atkProf[0] * atkCmdMult * (0.92 + Random.nextDouble() * 0.16)
        val defSkirmish = defProf[0] * defCmdMult * (0.92 + Random.nextDouble() * 0.16)
        val atkSkirMitigation = if (atkArmy.tacticStance == "shield_wall") 0.65 else 1.0
        val defSkirMitigation = if (defArmy.tacticStance == "shield_wall") 0.65 else 1.0

        val skirmishEdge = (atkSkirmish - defSkirmish) / max(1000.0, atkSkirmish + defSkirmish)
        val atkMoralePostSkir = clamp(atkArmy.morale - ((defSkirmish / max(1.0, atkProf[3])) * 26.0 * atkSkirMitigation / atkProf[4]).roundToInt(), 10, 100)
        val defMoralePostSkir = clamp(defArmy.morale - ((atkSkirmish / max(1.0, defProf[3])) * 26.0 * defSkirMitigation / defProf[4]).roundToInt(), 10, 100)

        // Phase 2: Main Battle Line & Shock Melee (carrying over skirmish morale advantage)
        val atkMelee = atkProf[1] * atkCmdMult * (0.85 + 0.15 * (atkMoralePostSkir / 100.0)) * (1.0 + skirmishEdge * 0.25) * (0.92 + Random.nextDouble() * 0.16)
        val defMelee = defProf[1] * defCmdMult * (0.85 + 0.15 * (defMoralePostSkir / 100.0)) * (1.0 - skirmishEdge * 0.25) * (0.92 + Random.nextDouble() * 0.16)

        val meleeRatio = atkMelee / max(1.0, defMelee)
        val atkFinalMorale = clamp(atkMoralePostSkir - (if (meleeRatio < 1.0) ((1.0 / meleeRatio - 1.0) * 42.0 / atkProf[4]).roundToInt() + 14 else 12), 0, 100)
        val defFinalMorale = clamp(defMoralePostSkir - (if (meleeRatio >= 1.0) ((meleeRatio - 1.0) * 42.0 / defProf[4]).roundToInt() + 14 else 12), 0, 100)

        // Phase 3: Morale Break & Victory Determination
        val moraleBreak = (atkFinalMorale <= 22 && defFinalMorale > 22) || (defFinalMorale <= 22 && atkFinalMorale > 22)
        val atkWon = when {
            defFinalMorale <= 22 && atkFinalMorale > 22 -> true
            atkFinalMorale <= 22 && defFinalMorale > 22 -> false
            else -> atkMelee >= defMelee
        }

        // Phase 4: Pursuit & Screen Casualties
        val winPursuit = if (atkWon) atkProf[2] else defProf[2]
        val loseScreen = if (atkWon) defProf[3] else atkProf[3]
        val pursuitMult = clamp(winPursuit / max(600.0, loseScreen), 0.7, 1.85)

        val atkLossPct = if (atkWon) 0.09 + max(0.0, (1.0 - skirmishEdge) * 0.04) else clamp(0.24 * pursuitMult, 0.20, 0.52)
        val defLossPct = if (!atkWon) 0.09 + max(0.0, (1.0 + skirmishEdge) * 0.04) else clamp(0.24 * pursuitMult, 0.20, 0.52)
        val atkLosses = max(30, (atkArmy.levies * atkLossPct).roundToInt())
        val defLosses = max(30, (defArmy.levies * defLossPct).roundToInt())

        val skirSummary = when {
            skirmishEdge > 0.14 -> "Skirmish won decisively by ${atkArmy.name}"
            skirmishEdge < -0.14 -> "Skirmish won decisively by ${defArmy.name}"
            else -> "Even opening skirmish"
        }
        val routText = if (moraleBreak) "Morale Rout triggered in Phase 3!" else "Decided in Heavy Melee."
        val phaseSummary = "Terrain: ${terrain.replaceFirstChar { it.uppercase() }} · $skirSummary · $routText · Pursuit ${(pursuitMult * 100).roundToInt()}%."
        val combinedNotes = (atkNotes + defNotes).distinct().take(4)

        return finalizeBattleOutcome(
            prev, atkArmy, defArmy, terrain,
            atkLosses, defLosses, atkFinalMorale, defFinalMorale, atkWon, phaseSummary, combinedNotes, moraleBreak
        )
    }

    private fun finalizeBattleOutcome(
        prev: GameState,
        atkArmy: Army,
        defArmy: Army,
        terrain: String,
        atkLosses: Int,
        defLosses: Int,
        atkFinalMorale: Int,
        defFinalMorale: Int,
        atkWon: Boolean,
        phaseSummary: String,
        combinedNotes: List<String>,
        moraleBreak: Boolean
    ): GameState {
        var state = prev
        val county = state.counties[atkArmy.countyId]
        val atkTop = getTopLiegeId(state, atkArmy.ownerId)
        val defTop = getTopLiegeId(state, defArmy.ownerId)

        val armiesMap = state.armies.toMutableMap()
        val atkCap = state.characters[atkArmy.ownerId]?.capitalCountyId
        val defCap = state.characters[defArmy.ownerId]?.capitalCountyId

        // Winner captures +18 supplies from loser's baggage train
        armiesMap[atkArmy.id] = atkArmy.copy(
            levies = max(80, atkArmy.levies - atkLosses),
            morale = max(20, atkFinalMorale),
            supplies = clamp(atkArmy.supplies + (if (atkWon) 18 else -18), 0, 100),
            countyId = if (!atkWon && atkCap != null) atkCap else atkArmy.countyId,
            siegingCountyId = if (atkWon) atkArmy.siegingCountyId else null,
            siegeProgress = if (atkWon) atkArmy.siegeProgress else 0.0
        )
        armiesMap[defArmy.id] = defArmy.copy(
            levies = max(80, defArmy.levies - defLosses),
            morale = max(20, defFinalMorale),
            supplies = clamp(defArmy.supplies + (if (!atkWon) 18 else -18), 0, 100),
            countyId = if (atkWon && defCap != null) defCap else defArmy.countyId,
            siegingCountyId = if (!atkWon) defArmy.siegingCountyId else null,
            siegeProgress = if (!atkWon) defArmy.siegeProgress else 0.0
        )
        state = state.copy(armies = armiesMap)

        val slainKnights = ArrayList<String>()
        val capturedChars = ArrayList<String>()
        val winOwnerId = if (atkWon) atkArmy.ownerId else defArmy.ownerId
        val loseOwnerId = if (atkWon) defArmy.ownerId else atkArmy.ownerId
        val winKnights = getCourtiers(state, winOwnerId).filter { it.age >= 16 && it.imprisonedById == null }
            .sortedByDescending { getEffectiveStats(state, it.id).prowess }
        val loseKnights = getCourtiers(state, loseOwnerId).filter { it.age >= 16 && it.imprisonedById == null && it.id != loseOwnerId }
            .sortedByDescending { getEffectiveStats(state, it.id).prowess }

        if (loseKnights.isNotEmpty() && Random.nextDouble() < 0.48) {
            val champion = winKnights.firstOrNull()
            val victim = loseKnights[Random.nextInt(min(3, loseKnights.size))]
            val champProw = champion?.let { getEffectiveStats(state, it.id).prowess } ?: 12
            val vicProw = getEffectiveStats(state, victim.id).prowess
            if (champProw >= vicProw - 3 && Random.nextDouble() < 0.45) {
                slainKnights.add("${victim.titlePrefix} ${victim.firstName}")
                state = killCharacter(state, victim.id, "Slain in Single Combat at ${county?.name ?: "the field"}")
            } else {
                val cm = state.characters.toMutableMap()
                val newTraits = if ("wounded" in victim.traits) victim.traits else victim.traits + "wounded"
                cm[victim.id] = victim.copy(imprisonedById = winOwnerId, traits = newTraits)
                state = state.copy(characters = cm)
                capturedChars.add("${victim.titlePrefix} ${victim.firstName}")
            }
            if (champion != null && "scarred" !in champion.traits && Random.nextDouble() < 0.35) {
                val cm = state.characters.toMutableMap()
                cm[champion.id] = (cm[champion.id] ?: champion).copy(traits = champion.traits + "scarred")
                state = state.copy(characters = cm)
            }
        }

        val war = state.wars.values.find {
            (it.attackerId == atkTop && it.defenderId == defTop) ||
                (it.defenderId == atkTop && it.attackerId == defTop)
        }
        val tacticUsed = GameCatalogs.getDoctrineName(if (atkArmy.ownerId == state.playerId) atkArmy.tacticStance else defArmy.tacticStance)
        val pId = state.playerId
        var actionsLog = state.armyActionsLog
        if (atkArmy.ownerId == pId || defArmy.ownerId == pId) {
            val pWon = winOwnerId == pId
            actionsLog = appendArmyAction(
                actionsLog, state,
                "${if (pWon) "Victory" else "Retreat"} at ${county?.name ?: terrain}: lost ${if (atkArmy.ownerId == pId) atkLosses else defLosses}, foe lost ${if (atkArmy.ownerId == pId) defLosses else atkLosses}."
            )
        }

        if (war != null) {
            val isWarAtkWin = war.attackerId == getTopLiegeId(state, winOwnerId)
            val logEntry = BattleLogEntry(
                year = state.year,
                month = state.month,
                countyName = county?.name ?: "Borderlands",
                attackerName = atkArmy.name,
                defenderName = defArmy.name,
                attackerLosses = atkLosses,
                defenderLosses = defLosses,
                winner = if (atkWon) "attacker" else "defender",
                slainKnights = slainKnights,
                capturedCharacters = capturedChars,
                tacticUsed = tacticUsed,
                phaseSummary = phaseSummary,
                counterHighlights = combinedNotes,
                moraleBreak = moraleBreak
            )
            val wm = state.wars.toMutableMap()
            wm[war.id] = war.copy(
                warscore = clamp(war.warscore + (if (isWarAtkWin) 24 else -24), -100, 100),
                battlesWonAttacker = war.battlesWonAttacker + (if (isWarAtkWin) 1 else 0),
                battlesWonDefender = war.battlesWonDefender + (if (!isWarAtkWin) 1 else 0),
                recentBattles = (listOf(logEntry) + war.recentBattles).take(20)
            )
            state = state.copy(wars = wm, armyActionsLog = actionsLog)

            if (atkArmy.ownerId == pId || defArmy.ownerId == pId) {
                val playerWon = winOwnerId == pId
                val duelNote = when {
                    slainKnights.isNotEmpty() -> " In single combat, ${slainKnights.joinToString(", ")} fell."
                    capturedChars.isNotEmpty() -> " Outriders captured ${capturedChars.joinToString(", ")}!"
                    else -> ""
                }
                val tacticLine = if (combinedNotes.isNotEmpty()) "\n\nTactical Factors: ${combinedNotes.joinToString(" · ")}" else ""
                val body = "$phaseSummary\n\n" + (if (playerWon) {
                    "Your battle tactics ($tacticUsed) carried ${county?.name ?: "the field"}! Enemy lost $defLosses levies & 18 Supplies seized."
                } else {
                    "Enemy maneuvers at ${county?.name ?: "the field"} forced a retreat (-$atkLosses levies)."
                }) + duelNote + tacticLine

                state = state.copy(
                    pendingEvents = state.pendingEvents + GameEvent(
                        uid("evt"),
                        if (playerWon) "Victory at ${county?.name ?: "Battlefield"}" else "Setback at ${county?.name ?: "Battlefield"}",
                        "4-Phase Pitched Battle",
                        "battle",
                        body,
                        listOf(atkArmy.ownerId, defArmy.ownerId),
                        listOf(
                            EventOption(
                                "opt_battle_ack",
                                if (playerWon) "Sound the Horns of Victory" else "Regroup & Reform Lines",
                                if (playerWon) "+45 Prestige · +24 Warscore · +18 Supplies" else "-10 Prestige · +5 Stress",
                                prestigeDelta = if (playerWon) 45.0 else -10.0,
                                stressDelta = if (playerWon) -5 else 5
                            )
                        )
                    )
                )
            }
        } else {
            state = state.copy(armyActionsLog = actionsLog)
        }
        return state
    }

    // =========================================================================
    // MONTHLY SIMULATION
    // =========================================================================

    private fun processMonthlyEconomyAndCouncil(prev: GameState): GameState {
        var state = prev
        val player = state.characters[state.playerId] ?: return state
        val summary = getRealmSummary(state, state.playerId)

        val charsMap = state.characters.toMutableMap()
        val focus = player.lifestyleFocus
        val pStats = getEffectiveStats(state, player.id)
        val xpGain = 18 + (pStats.learning * 0.7).toInt() + (pStats.getByKey(focus) * 0.6).toInt()
        val nextXp = player.lifestyleXp.toMutableMap()
        nextXp[focus] = (nextXp[focus] ?: 0) + xpGain

        var nextStressTier = player.stressTierTriggered
        if (player.stress < 90 && nextStressTier > 0) nextStressTier = 0
        else if (player.stress < 190 && nextStressTier > 1) nextStressTier = 1
        else if (player.stress < 270 && nextStressTier > 2) nextStressTier = 2

        var pTraits = player.traits
        var pHealth = player.health
        val newChr = state.chronicle.toMutableList()

        val phyId = state.courtPositions["physician"]
        if (phyId != null && charsMap[phyId]?.isAlive == true && "wounded" in pTraits && Random.nextDouble() < 0.28) {
            pTraits = pTraits.filter { it != "wounded" } + (if ("scarred" !in pTraits) listOf("scarred") else emptyList())
            pHealth = clamp(pHealth + 10, 1, 100)
            newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Court Physician ${charsMap[phyId]?.firstName} healed ${player.firstName}’s wounds.", "dynasty"))
        }

        charsMap[player.id] = player.copy(
            gold = max(-250.0, round1(player.gold + summary.netMonthlyGold)),
            prestige = round1(player.prestige + summary.monthlyPrestige),
            piety = round1(player.piety + summary.monthlyPiety),
            feastCooldown = max(0, player.feastCooldown - 1),
            huntCooldown = max(0, player.huntCooldown - 1),
            pilgrimageCooldown = max(0, player.pilgrimageCooldown - 1),
            royalCourtCooldown = max(0, player.royalCourtCooldown - 1),
            tournamentCooldown = max(0, player.tournamentCooldown - 1),
            grandTourCooldown = max(0, player.grandTourCooldown - 1),
            raidCooldown = max(0, player.raidCooldown - 1),
            lifestyleXp = nextXp,
            stressTierTriggered = nextStressTier,
            traits = pTraits,
            health = pHealth
        )

        val dynMap = state.dynasties.toMutableMap()
        dynMap[player.dynastyId]?.let { dyn ->
            dynMap[player.dynastyId] = dyn.copy(
                renown = round1(dyn.renown + summary.monthlyRenown),
                splendor = round1(dyn.splendor + summary.monthlyRenown)
            )
        }

        val trucesMap = state.truces.filterValues { it.untilYear > state.year }
        val alliancesMap = state.alliances.filterValues { it.expiresYear == null || it.expiresYear > state.year }

        val activeWarsCnt = state.wars.size
        val nextMarkets = state.marketMultipliers.toMutableMap()
        for (commKey in GameCatalogs.TRADE_COMMODITIES.keys) {
            val prevM = nextMarkets[commKey] ?: 1.0
            val warBias = if (commKey == "iron" || commKey == "grain") activeWarsCnt * 0.04 else -activeWarsCnt * 0.015
            val monMode = state.tradeMonopolies[commKey]?.marketMode
            val monDrift = when (monMode) {
                "hoard" -> 0.06
                "flood" -> -0.06
                else -> 0.0
            }
            val fairBias = if (state.activeTradeFair != null && (commKey == "silk" || commKey == "spices" || commKey == "wine")) 0.04 else 0.0
            val drift = (Random.nextDouble() - 0.48) * 0.08 + warBias * 0.25 + monDrift + fairBias
            nextMarkets[commKey] = round2(clamp(prevM + drift, 0.70, 1.75))
        }

        val countiesMap = state.counties.toMutableMap()
        val nextRoutes = state.tradeRoutes.toMutableMap()
        val nextMerchants = state.merchants.toMutableMap()
        val nextFleets = state.fleets.toMutableMap()
        var actionsLog = state.armyActionsLog
        val hasAlexImmune = (state.guildInfluence["guild_alexandrian"] ?: 0) >= 25
        var nextSmuggleHeat = max(0, state.smugglingHeat - 2)
        val newEvents = state.pendingEvents.toMutableList()

        // Naval Blockade & Officer Piracy monthly cycle
        for ((cid, cnt) in countiesMap.entries.toList()) {
            if (cnt.navalBlockadedById != null) {
                countiesMap[cid] = cnt.copy(navalBlockadedById = null)
            }
        }
        for ((fid, fl) in nextFleets.entries.toList()) {
            val tgt = fl.targetCountyId?.let { countiesMap[it] }
            if (fl.mission == "blockade" && tgt != null && tgt.isCoastal && getTopLiegeId(state, tgt.holderId) != fl.ownerId) {
                countiesMap[tgt.id] = tgt.copy(navalBlockadedById = fl.ownerId, control = max(15, tgt.control - 2))
            } else if (fl.mission == "piracy" && tgt != null && tgt.isCoastal && getTopLiegeId(state, tgt.holderId) != fl.ownerId) {
                val admChar = fl.admiralId?.let { charsMap[it] }?.takeIf { it.isAlive }
                if (admChar != null) {
                    val admStats = getEffectiveStats(state, admChar.id)
                    val raiderBonus = if ("raider" in admChar.traits) 12 else 0
                    val spoils = clamp((12 + tgt.development * 1.1 + admStats.martial * 0.8 + admStats.intrigue * 0.7 + fl.galleys * 0.5 + fl.dromons * 1.2 + raiderBonus).roundToInt(), 12, 68)
                    charsMap[fl.ownerId]?.let { own ->
                        charsMap[own.id] = own.copy(
                            gold = round1(own.gold + spoils),
                            dread = clamp(own.dread + 4, 0, 100)
                        )
                    }
                    val tgtTop = getTopLiegeId(state, tgt.holderId)
                    charsMap[tgtTop]?.let { foe ->
                        val ov = foe.opinionOverrides.toMutableMap()
                        ov[fl.ownerId] = clamp((ov[fl.ownerId] ?: 0) - 10, -100, 100)
                        charsMap[foe.id] = foe.copy(opinionOverrides = ov)
                    }
                    val galLoss = if (tgt.portLevel >= 2 && Random.nextDouble() < 0.14 && fl.galleys > 2) 1 else 0
                    nextFleets[fid] = fl.copy(
                        galleys = fl.galleys - galLoss,
                        spoilsGold = round1(fl.spoilsGold + spoils)
                    )
                    if (fl.ownerId == state.playerId) {
                        actionsLog = appendArmyAction(actionsLog, state, "${admChar.firstName}'s corsairs plundered ${tgt.name} waters (+${spoils}g${if (galLoss > 0) ", -1 Galley" else ""}).")
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${admChar.firstName}'s privateers raided merchant shipping off ${tgt.name} (+${spoils}g spoils).", "trade"))
                    }
                }
            }
        }

        for ((rid, route) in state.tradeRoutes) {
            val orig = countiesMap[route.originCountyId]
            val dest = countiesMap[route.destCountyId]
            val destTop = dest?.let { getTopLiegeId(state, it.holderId) } ?: ""
            val embargoed = destTop.isNotEmpty() && hasEmbargoBetween(state, route.ownerId, destTop)
            val warZone = (orig?.occupiedByWarId != null) || (dest?.occupiedByWarId != null)
            val portBlockaded = (orig?.navalBlockadedById != null) || (dest?.navalBlockadedById != null)
            val plagued = state.plague?.countyIds?.contains(route.destCountyId) == true

            // Bandit / pirate raids on unescorted non-convoy non-Alexandrian routes
            val banditHit = !hasAlexImmune && route.escortLevel != "armed_caravan" && route.seaConvoyGalleys == 0 && Random.nextDouble() < 0.025
            if (banditHit && route.ownerId == state.playerId) {
                newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Brigands raided an unescorted caravan bound for ${dest?.name ?: route.destCountyId} (-1 month profit).", "trade"))
            }

            if (route.isSmuggling) {
                nextSmuggleHeat = min(100, nextSmuggleHeat + 3)
                if (nextSmuggleHeat >= 75 && Random.nextDouble() < 0.25 && destTop.isNotBlank()) {
                    charsMap[destTop]?.let { foe ->
                        val ov = foe.opinionOverrides.toMutableMap()
                        ov[player.id] = clamp((ov[player.id] ?: 0) - 18, -100, 100)
                        charsMap[foe.id] = foe.copy(opinionOverrides = ov)
                    }
                    nextSmuggleHeat = 30
                    newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Customs Wardens in ${dest?.name} seized a contraband shipment!", "trade"))
                }
            }

            val disrupted = banditHit || (!route.isSmuggling && (embargoed || portBlockaded)) || ((warZone || plagued) && route.escortLevel != "armed_caravan")
            nextRoutes[rid] = route.copy(disrupted = disrupted)
            if (!disrupted) {
                if (dest != null && Random.nextDouble() < 0.09) {
                    countiesMap[dest.id] = dest.copy(development = min(50, dest.development + 1))
                }
                route.merchantId?.let { mid ->
                    nextMerchants[mid]?.let { m ->
                        val nXp = m.xp + 12
                        val rankUp = nXp >= 100 && m.stewardship < 22
                        nextMerchants[mid] = m.copy(
                            xp = if (rankUp) 0 else nXp,
                            stewardship = if (rankUp) m.stewardship + 1 else m.stewardship,
                            rankTitle = when {
                                m.stewardship >= 18 -> "Grand Merchant Prince"
                                m.stewardship >= 16 -> "Senior Syndicate Syndic"
                                else -> m.rankTitle
                            }
                        )
                    }
                }
            }
        }

        val armiesMap = state.armies.toMutableMap()
        val pArmy = armiesMap.values.find { it.ownerId == state.playerId && !it.isMercenary && !it.isHolyOrder }
        if (pArmy != null) {
            armiesMap[pArmy.id] = pArmy.copy(
                maxLevies = summary.maxLevies,
                levies = if (!pArmy.isRaised) min(summary.maxLevies, pArmy.levies + max(40, (summary.maxLevies * 0.08).roundToInt())) else pArmy.levies,
                menAtArms = if (!pArmy.isRaised) pArmy.menAtArms.map { it.copy(size = min(it.maxSize, it.size + 10)) } else pArmy.menAtArms
            )
        }

        for ((cid, cnt) in countiesMap.entries.toList()) {
            var cur = cnt
            val proj = cur.constructing
            if (proj != null) {
                val left = proj.monthsLeft - 1
                if (left <= 0) {
                    val bList = cur.buildings.toMutableList()
                    val idx = bList.indexOfFirst { it.type == proj.type }
                    if (idx >= 0) bList[idx] = bList[idx].copy(level = proj.targetLevel)
                    else bList.add(CountyBuilding(proj.type, proj.targetLevel))
                    if (cur.holderId == state.playerId) {
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Completed ${GameCatalogs.BUILDINGS[proj.type]?.name} (Tier ${proj.targetLevel}) in ${cur.name}.", "realm"))
                    }
                    cur = cur.copy(buildings = bList, constructing = null)
                } else {
                    cur = cur.copy(constructing = proj.copy(monthsLeft = left))
                }
            }
            val m = getCountyMetrics(state, cur)
            if (Random.nextDouble() < m.devGrowth) cur = cur.copy(development = min(50, cur.development + 1))
            if (cur.occupiedByWarId == null && cur.control < 100 && Random.nextDouble() < 0.35) {
                cur = cur.copy(control = min(100, cur.control + 2))
            }
            countiesMap[cid] = cur
        }

        val amenities = state.courtAmenitiesLevel
        val relicCount = state.artifacts.values.count { it.ownerId == player.id }
        val hasChron = state.courtPositions["chronicler"]?.let { charsMap[it]?.isAlive } == true
        val targetGrandeur = clamp(2 + amenities * 2 + min(2, relicCount) + (if (hasChron) 1 else 0), 1, 10)
        val curG = getCourtGrandeur(state)
        val nextG = if (curG < targetGrandeur) curG + 1 else if (curG > targetGrandeur) curG - 1 else curG

        var nextUnlocked = getUnlockedInnovations(state)
        var nextFasc = getActiveFascinationId(state)
        var nextInnovProg = state.innovationProgress
        if (nextFasc.isNotBlank()) {
            val capDev = player.capitalCountyId?.let { countiesMap[it]?.development } ?: 10
            val gain = 6 + (pStats.learning * 0.6).toInt() + (capDev * 0.25).toInt()
            val prog = nextInnovProg + gain
            if (prog >= 100) {
                nextUnlocked = if (nextFasc in nextUnlocked) nextUnlocked else nextUnlocked + nextFasc
                nextInnovProg = 0
                val def = GameCatalogs.INNOVATIONS.find { it.id == nextFasc }
                if (def != null) {
                    newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Cultural Innovation Unlocked: ${def.name} (${def.effectSummary})!", "realm"))
                }
                nextFasc = GameCatalogs.INNOVATIONS.find { it.id !in nextUnlocked && it.minYear <= state.year }?.id ?: ""
            } else {
                nextInnovProg = prog
            }
        }

        // Process Diplomatic Missions, Embassies, Favors, Coalitions, Loans & Trade Fairs
        val nextMissions = state.diplomaticMissions.toMutableMap()
        val nextEmbassies = state.embassies.toMutableMap()
        val nextFavors = state.diplomaticFavors.toMutableMap()
        val nextHooks = state.hooks.toMutableMap()
        val nextSecrets = state.secrets.toMutableMap()
        var nextRep = state.diplomaticReputation
        var nextInfamy = max(0, state.infamy - (if (state.diplomaticStance == "conciliatory") 2 else 1))

        for ((mid, m) in state.diplomaticMissions) {
            val tgt = charsMap[m.targetRulerId]
            if (tgt == null || !tgt.isAlive) {
                nextMissions.remove(mid)
                continue
            }
            val nextProg = m.progress + 1
            if (nextProg < m.monthsTotal) {
                nextMissions[mid] = m.copy(progress = nextProg)
            } else {
                nextMissions.remove(mid)
                val successRoll = Random.nextInt(100) < m.secrecy
                when (m.type) {
                    "establish_embassy" -> {
                        val eid = "emb_${tgt.id}"
                        val prevLvl = nextEmbassies[eid]?.level ?: 0
                        nextEmbassies[eid] = Embassy(eid, tgt.id, state.year, min(3, prevLvl + 1))
                        val ov = tgt.opinionOverrides.toMutableMap(); ov[player.id] = clamp((ov[player.id] ?: 0) + 18, -100, 100)
                        charsMap[tgt.id] = tgt.copy(opinionOverrides = ov)
                        nextInfamy = max(0, nextInfamy - 6)
                        nextRep = clamp(nextRep + 4, 0, 100)
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} established Royal Embassy (Tier ${min(3, prevLvl + 1)}) at ${tgt.firstName}'s court!", "diplomacy"))
                    }
                    "win_favor" -> {
                        nextFavors[tgt.id] = (nextFavors[tgt.id] ?: 0) + 2
                        val ov = tgt.opinionOverrides.toMutableMap(); ov[player.id] = clamp((ov[player.id] ?: 0) + 15, -100, 100)
                        charsMap[tgt.id] = tgt.copy(opinionOverrides = ov)
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} secured +2 Diplomatic Favors at ${tgt.firstName}'s chancery.", "diplomacy"))
                    }
                    "sow_dissent" -> if (successRoll) {
                        for (v in getAllVassals(state, tgt.id)) {
                            val vov = (charsMap[v.id] ?: v).opinionOverrides.toMutableMap()
                            vov[tgt.id] = clamp((vov[tgt.id] ?: 0) - 25, -100, 100)
                            charsMap[v.id] = (charsMap[v.id] ?: v).copy(opinionOverrides = vov)
                        }
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} sowed noble sedition among ${tgt.firstName}'s vassals!", "intrigue"))
                    } else {
                        val ov = tgt.opinionOverrides.toMutableMap(); ov[player.id] = clamp((ov[player.id] ?: 0) - 25, -100, 100)
                        charsMap[tgt.id] = tgt.copy(opinionOverrides = ov)
                        nextRep = clamp(nextRep - 6, 0, 100)
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} was expelled from ${tgt.firstName}'s court for meddling!", "diplomacy"))
                    }
                    "steal_ciphers" -> if (successRoll) {
                        val hkId = uid("hook")
                        nextHooks[hkId] = Hook(hkId, player.id, tgt.id, "strong", "Intercepted Chancery Cipher Dispatch")
                        val secId = uid("sec")
                        nextSecrets[secId] = Secret(secId, "embezzlement", tgt.id, "Royal cipher proves ${tgt.firstName} diverted church tithes.", listOf(player.id))
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} captured ${tgt.firstName}'s Chancery Ciphers (+Strong Hook)!", "intrigue"))
                    } else {
                        nextRep = clamp(nextRep - 8, 0, 100)
                    }
                    "sabotage_alliances" -> if (successRoll) {
                        charsMap[tgt.id] = tgt.copy(prestige = max(0.0, tgt.prestige - 90.0))
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Forged letters leaked by ${m.envoyName} embarrassed ${tgt.firstName} across Europe (-90 Prestige).", "diplomacy"))
                    } else {
                        nextRep = clamp(nextRep - 7, 0, 100)
                    }
                    "cultural_symposium" -> {
                        val ov = tgt.opinionOverrides.toMutableMap(); ov[player.id] = clamp((ov[player.id] ?: 0) + 22, -100, 100)
                        charsMap[tgt.id] = tgt.copy(opinionOverrides = ov)
                        nextFavors[tgt.id] = (nextFavors[tgt.id] ?: 0) + 1
                        nextRep = clamp(nextRep + 5, 0, 100)
                        nextInfamy = max(0, nextInfamy - 4)
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName}'s Cultural Symposium charmed ${tgt.firstName}'s scholars (+22 Opinion, +1 Favor, -4 Threat).", "diplomacy"))
                    }
                    "suborn_vassal" -> if (successRoll) {
                        val targetCnt = countiesMap.values.firstOrNull {
                            getTopLiegeId(state, it.holderId) == tgt.id && it.id != tgt.capitalCountyId && it.id !in (charsMap[player.id]?.claims ?: emptyList())
                        } ?: countiesMap.values.firstOrNull { getTopLiegeId(state, it.holderId) == tgt.id }
                        if (targetCnt != null) {
                            val pNow = charsMap[player.id] ?: player
                            charsMap[player.id] = pNow.copy(claims = (pNow.claims + targetCnt.id).distinct())
                            countiesMap[targetCnt.id] = targetCnt.copy(control = max(20, targetCnt.control - 18))
                        }
                        val hkId = uid("hook")
                        nextHooks[hkId] = Hook(hkId, player.id, tgt.id, "weak", "Bribed frontier lord inside ${tgt.primaryTitle}")
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${m.envoyName} suborned a magnate in ${tgt.primaryTitle} (+Claim${if (targetCnt != null) " on ${targetCnt.name}" else ""} & Weak Hook)!", "intrigue"))
                    } else {
                        val ov = tgt.opinionOverrides.toMutableMap(); ov[player.id] = clamp((ov[player.id] ?: 0) - 22, -100, 100)
                        charsMap[tgt.id] = tgt.copy(opinionOverrides = ov)
                        nextRep = clamp(nextRep - 6, 0, 100)
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${tgt.firstName} caught ${m.envoyName} attempting to bribe border nobles (-22 Opinion)!", "diplomacy"))
                    }
                }
            }
        }

        // Embassy passive favor & infamy cooling
        for ((eid, emb) in nextEmbassies.entries.toList()) {
            if (state.month % 6 == 0 && emb.level >= 2 || (state.month == 1 && Random.nextDouble() < 0.75)) {
                nextFavors[emb.hostRulerId] = (nextFavors[emb.hostRulerId] ?: 0) + 1
                nextEmbassies[eid] = emb.copy(favorGeneratedTotal = emb.favorGeneratedTotal + 1)
            }
        }

        // Anti-Hegemon Coalition updates
        var nextCoalition = state.antiPlayerCoalitionIds.filter { charsMap[it]?.isAlive == true }
        if (nextInfamy >= 42) {
            for (r in charsMap.values) {
                if (r.isAlive && r.id != player.id && r.liegeId == null && r.rank != "Baron" && r.id !in nextCoalition && getOpinion(state, r.id, player.id).total < 15) {
                    if (nextCoalition.size < 6 && Random.nextDouble() < 0.35) {
                        nextCoalition = nextCoalition + r.id
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${r.titlePrefix} ${r.firstName} joined the Anti-Hegemon Coalition fearing ${player.firstName}!", "diplomacy"))
                    }
                }
            }
        } else if (nextInfamy <= 15 && nextCoalition.isNotEmpty()) {
            nextCoalition = emptyList()
            newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "With border tensions eased, the Anti-Hegemon Coalition dissolved.", "diplomacy"))
        }

        // Loans progression
        val nextLoans = state.loans.toMutableMap()
        val pCurr = charsMap[player.id]!!
        var pGoldLoanAdj = 0.0
        for ((lid, loan) in state.loans) {
            val left = loan.monthsRemaining - 1
            if (left <= 0) {
                nextLoans.remove(lid)
                if (loan.isPlayerLender) {
                    val borrower = charsMap[loan.borrowerId]
                    if (borrower != null && borrower.isAlive && borrower.gold >= loan.principal * 0.6) {
                        pGoldLoanAdj += loan.principal
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${borrower.firstName} repaid ${loan.principal.toInt()}g royal loan principal in full.", "trade"))
                    } else if (borrower != null) {
                        val hkId = uid("hook")
                        nextHooks[hkId] = Hook(hkId, player.id, borrower.id, "strong", "Defaulted Sovereign Debt (${loan.principal.toInt()}g)")
                        nextFavors[borrower.id] = (nextFavors[borrower.id] ?: 0) + 3
                        newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${borrower.firstName} DEFAULTED on royal loan! Gained Strong Hook & +3 Diplomatic Favors.", "trade"))
                    }
                } else {
                    pGoldLoanAdj -= loan.principal
                    newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Repaid ${loan.principal.toInt()}g War Loan principal to ${loan.lenderName}.", "trade"))
                }
            } else {
                nextLoans[lid] = loan.copy(monthsRemaining = left)
            }
        }
        if (pGoldLoanAdj != 0.0) {
            charsMap[player.id]?.let { latestP ->
                charsMap[player.id] = latestP.copy(gold = max(-300.0, round1(latestP.gold + pGoldLoanAdj)))
            }
        }

        // Active Trade Fair countdown
        var nextFair = state.activeTradeFair
        if (nextFair != null) {
            val left = nextFair.monthsRemaining - 1
            nextFair = if (left <= 0) {
                newChr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${nextFair.name} concluded after drawing caravans across Christendom and Persia!", "trade"))
                null
            } else {
                nextFair.copy(monthsRemaining = left, revenueCollected = round1(nextFair.revenueCollected + 9.5))
            }
        }

        state = state.copy(
            characters = charsMap,
            dynasties = dynMap,
            truces = trucesMap,
            alliances = alliancesMap,
            marketMultipliers = nextMarkets,
            tradeRoutes = nextRoutes,
            merchants = nextMerchants,
            smugglingHeat = nextSmuggleHeat,
            diplomaticMissions = nextMissions,
            embassies = nextEmbassies,
            diplomaticFavors = nextFavors,
            hooks = nextHooks,
            secrets = nextSecrets,
            diplomaticReputation = nextRep,
            infamy = nextInfamy,
            antiPlayerCoalitionIds = nextCoalition,
            loans = nextLoans,
            activeTradeFair = nextFair,
            armies = armiesMap,
            counties = countiesMap,
            fleets = nextFleets,
            armyActionsLog = actionsLog,
            courtGrandeur = nextG,
            unlockedInnovations = nextUnlocked,
            activeFascinationId = nextFasc,
            innovationProgress = nextInnovProg,
            congressCooldown = max(0, state.congressCooldown - 1),
            chronicle = newChr.take(140),
            pendingEvents = newEvents
        )

        state = processCouncilTasks(state)
        state = processSchemes(state)
        state = processPregnancies(state)
        state = processPlagueAndCrusades(state)
        state = processFactionsAndAI(state)

        if (state.pendingEvents.isEmpty() && Random.nextDouble() < 0.28) {
            state = state.copy(pendingEvents = state.pendingEvents + generateDynamicCourtEvent(state))
        }
        return state.copy(chronicle = state.chronicle.take(140))
    }

    private fun processCouncilTasks(prev: GameState): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val councilMap = prev.council.toMutableMap()
        val countiesMap = prev.counties.toMutableMap()
        val secretsMap = prev.secrets.toMutableMap()
        val charsMap = prev.characters.toMutableMap()
        val newChr = prev.chronicle.toMutableList()
        val newEvts = prev.pendingEvents.toMutableList()

        councilMap["marshal"]?.let { mar ->
            if (mar.councilorId != null && mar.taskId == "increase_control" && mar.targetCountyId != null) {
                countiesMap[mar.targetCountyId]?.let { c ->
                    if (c.control < 100) {
                        val mStats = getEffectiveStats(prev, mar.councilorId)
                        countiesMap[c.id] = c.copy(control = min(100, c.control + 3 + mStats.martial / 4))
                    }
                }
            }
        }

        councilMap["steward"]?.let { stew ->
            if (stew.councilorId != null && stew.taskId == "increase_dev") {
                val targetId = stew.targetCountyId ?: player.capitalCountyId ?: countiesMap.keys.firstOrNull()
                val target = targetId?.let { countiesMap[it] }
                if (target != null) {
                    val sStats = getEffectiveStats(prev, stew.councilorId)
                    val prog = stew.progress + 8 + sStats.stewardship / 2
                    if (prog >= 100) {
                        councilMap["steward"] = stew.copy(progress = 0)
                        countiesMap[target.id] = target.copy(development = min(50, target.development + 1))
                    } else {
                        councilMap["steward"] = stew.copy(progress = prog)
                    }
                }
            }
        }

        councilMap["spymaster"]?.let { spy ->
            if (spy.councilorId != null && spy.taskId == "find_secrets") {
                val spStats = getEffectiveStats(prev, spy.councilorId)
                val prog = spy.progress + 10 + (spStats.intrigue * 0.9).toInt()
                if (prog >= 100) {
                    councilMap["spymaster"] = spy.copy(progress = 0)
                    val focusId = spy.targetCharacterId
                    var hidden = secretsMap.values.find {
                        !it.exposed && prev.playerId !in it.knownByIds && it.ownerId != prev.playerId && (focusId == null || it.ownerId == focusId)
                    }
                    if (hidden == null) {
                        val cand = focusId?.let { charsMap[it] }?.takeIf { it.isAlive }
                            ?: charsMap.values.find { it.isAlive && it.id != prev.playerId && it.rank != "Baron" }
                        if (cand != null) {
                            val secId = uid("sec")
                            val picks = listOf(
                                "embezzlement" to "${cand.titlePrefix} ${cand.firstName} quietly skimmed royal tax silver into private chests.",
                                "illicit_affair" to "${cand.titlePrefix} ${cand.firstName} keeps secret late-night trysts inside the abbey cloister.",
                                "murder_plot" to "${cand.titlePrefix} ${cand.firstName} once paid an apothecary to silence a rival claimant."
                            )
                            val (t, desc) = picks[Random.nextInt(picks.size)]
                            hidden = Secret(secId, t, cand.id, desc)
                        }
                    }
                    if (hidden != null) {
                        secretsMap[hidden.id] = hidden.copy(knownByIds = hidden.knownByIds + prev.playerId)
                        val tgt = charsMap[hidden.ownerId]
                        newEvts.add(
                            GameEvent(
                                uid("evt"), "Whispered Secret: ${tgt?.firstName ?: "Court"}", "Spymaster Report", "intrigue",
                                "Your Spymaster slipped a ciphered letter beneath your door: \"${hidden.description}\"",
                                listOf(spy.councilorId, hidden.ownerId),
                                listOf(EventOption("opt_keep_quiet", "File It Silently for Blackmail", "+20 Intrigue XP · Secret Available in Council"))
                            )
                        )
                    }
                } else {
                    councilMap["spymaster"] = spy.copy(progress = prog)
                }
            }
        }

        councilMap["chaplain"]?.let { chap ->
            if (chap.councilorId != null && chap.taskId == "fabricate_claim" && chap.targetCountyId != null) {
                val tc = countiesMap[chap.targetCountyId]
                if (tc != null && tc.id !in player.claims) {
                    val chStats = getEffectiveStats(prev, chap.councilorId)
                    val prog = chap.progress + 9 + (chStats.learning * 0.85).toInt()
                    if (prog >= 100) {
                        councilMap["chaplain"] = chap.copy(progress = 0)
                        charsMap[player.id] = (charsMap[player.id] ?: player).copy(claims = player.claims + tc.id)
                        newChr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Charters forged by ${charsMap[chap.councilorId]?.firstName} granted a claim on ${tc.name}.", "intrigue"))
                        newEvts.add(
                            GameEvent(
                                uid("evt"), "Charter of Claim: ${tc.name}", "Chancery & Faith", "throne",
                                "${charsMap[chap.councilorId]?.firstName} unrolls an antique parchment asserting your ancestral title over ${tc.name}.",
                                listOf(chap.councilorId, tc.holderId),
                                listOf(EventOption("opt_claim_press", "Press Parchment Claim (-55 Gold)", "Claim Granted on ${tc.name}", goldDelta = -55.0, prestigeDelta = 25.0))
                            )
                        )
                    } else {
                        councilMap["chaplain"] = chap.copy(progress = prog)
                    }
                }
            } else if (!prev.noFaithSystem && chap.councilorId != null && chap.taskId == "convert_faith" && chap.targetCountyId != null) {
                val tc = countiesMap[chap.targetCountyId]
                if (tc != null && tc.faith != player.faith) {
                    val chStats = getEffectiveStats(prev, chap.councilorId)
                    val prog = chap.progress + 10 + (chStats.learning * 0.8).toInt()
                    if (prog >= 100) {
                        councilMap["chaplain"] = chap.copy(progress = 0)
                        countiesMap[tc.id] = tc.copy(faith = player.faith)
                        newChr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "The parishes of ${tc.name} embraced ${player.faith}.", "faith"))
                    } else {
                        councilMap["chaplain"] = chap.copy(progress = prog)
                    }
                }
            }
        }

        return prev.copy(
            council = councilMap,
            counties = countiesMap,
            secrets = secretsMap,
            characters = charsMap,
            chronicle = newChr.take(140),
            pendingEvents = newEvts
        )
    }

    private fun processSchemes(prev: GameState): GameState {
        var state = prev
        val schemesMap = state.schemes.toMutableMap()

        for ((sid, sch) in prev.schemes) {
            val owner = state.characters[sch.ownerId]
            val target = state.characters[sch.targetId]
            if (owner == null || target == null || !target.isAlive) {
                schemesMap.remove(sid)
                continue
            }
            val oStats = getEffectiveStats(state, owner.id)
            val speed = if (sch.isHostile) 11 + (oStats.intrigue * 0.9).toInt() else 16 + (oStats.diplomacy * 0.85).toInt()
            val prog = sch.progress + speed
            if (prog < 100) {
                schemesMap[sid] = sch.copy(progress = prog)
            } else {
                schemesMap.remove(sid)
                val succeeded = Random.nextDouble() * 100.0 < sch.successChance
                val cm = state.characters.toMutableMap()
                val chr = state.chronicle.toMutableList()
                val evts = state.pendingEvents.toMutableList()
                val hooksMap = state.hooks.toMutableMap()
                val secretsMap = state.secrets.toMutableMap()

                when (sch.type) {
                    "sway" -> {
                        val ov = target.opinionOverrides.toMutableMap()
                        ov[owner.id] = clamp((ov[owner.id] ?: 0) + (if (succeeded) 20 else -5), -100, 100)
                        cm[target.id] = target.copy(opinionOverrides = ov)
                        if (owner.id == state.playerId) {
                            chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, if (succeeded) "Warm letters won favor with ${target.firstName}." else "Your overtures to ${target.firstName} fell flat.", "diplomacy"))
                        }
                    }
                    "befriend" -> if (succeeded) {
                        cm[owner.id] = owner.copy(friendIds = (owner.friendIds + target.id).distinct(), stress = max(0, owner.stress - 20))
                        cm[target.id] = target.copy(friendIds = (target.friendIds + owner.id).distinct())
                        if (owner.id == state.playerId) chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${owner.firstName} and ${target.firstName} swore a bond of friendship.", "diplomacy"))
                    }
                    "seduce" -> if (succeeded) {
                        val ov = target.opinionOverrides.toMutableMap()
                        ov[owner.id] = clamp((ov[owner.id] ?: 0) + 40, -100, 100)
                        cm[owner.id] = owner.copy(loverIds = (owner.loverIds + target.id).distinct(), stress = max(0, owner.stress - 25))
                        cm[target.id] = target.copy(loverIds = (target.loverIds + owner.id).distinct(), opinionOverrides = ov)
                        if (Random.nextDouble() < 0.35) {
                            val secId = uid("sec")
                            secretsMap[secId] = Secret(secId, "illicit_affair", owner.id, "Whispers of a secret romance between ${owner.firstName} and ${target.firstName}.", listOf(target.id))
                        }
                    }
                    "fabricate_hook" -> if (succeeded) {
                        val hkId = uid("hook")
                        hooksMap[hkId] = Hook(hkId, owner.id, target.id, "weak", "Fabricated debt ledger against ${target.firstName}")
                    }
                    "murder" -> {
                        if (succeeded) {
                            state = state.copy(schemes = schemesMap, characters = cm, chronicle = chr, pendingEvents = evts, hooks = hooksMap, secrets = secretsMap)
                            state = killCharacter(state, target.id, "Suspicious Circumstance")
                            if (owner.id == state.playerId) {
                                state = state.copy(
                                    pendingEvents = state.pendingEvents + GameEvent(
                                        uid("evt"), "A Quiet Funeral for ${target.firstName}", "Hostile Scheme", "intrigue",
                                        "A poisoned chalice achieved what armies could not. ${target.titlePrefix} ${target.firstName} breathed their last before dawn.",
                                        listOf(owner.id, target.id),
                                        listOf(EventOption("opt_murder_done", "Send Official Condolences", "+15 Dread", dreadDelta = 15, stressDelta = if ("just" in owner.traits) 25 else -10))
                                    )
                                )
                            }
                            continue
                        } else if (owner.id == state.playerId) {
                            val ov = target.opinionOverrides.toMutableMap()
                            ov[owner.id] = clamp((ov[owner.id] ?: 0) - 45, -100, 100)
                            cm[target.id] = target.copy(opinionOverrides = ov)
                            evts.add(
                                GameEvent(
                                    uid("evt"), "Assassination Foiled!", "Scheme Compromised", "intrigue",
                                    "Your hired agent slipped outside ${target.firstName}’s solar and confessed!",
                                    listOf(target.id),
                                    listOf(EventOption("opt_deny_all", "Denounce the Rogue", "-35 Prestige · -45 Opinion", prestigeDelta = -35.0, stressDelta = 15))
                                )
                            )
                        }
                    }
                }
                state = state.copy(characters = cm, chronicle = chr, pendingEvents = evts, hooks = hooksMap, secrets = secretsMap)
            }
        }
        return state.copy(schemes = schemesMap)
    }

    private fun processPregnancies(prev: GameState): GameState {
        val charsMap = prev.characters.toMutableMap()
        val chr = prev.chronicle.toMutableList()
        val evts = prev.pendingEvents.toMutableList()

        val player = charsMap[prev.playerId]
        val spouse = player?.spouseId?.let { charsMap[it] }
        if (player != null && spouse != null && spouse.isAlive) {
            val wife = if (player.gender == "female") player else spouse
            val husband = if (player.gender == "male") player else spouse
            if (!wife.isPregnant && wife.age < 42 && player.childIds.size < 5 && Random.nextDouble() < 0.05) {
                charsMap[wife.id] = wife.copy(isPregnant = true, pregnantFatherId = husband.id, pregnancyMonths = 0)
            }
        }

        for (c in charsMap.values.toList()) {
            if (!c.isAlive || !c.isPregnant) continue
            val m = c.pregnancyMonths + 1
            if (m < 9) {
                charsMap[c.id] = c.copy(pregnancyMonths = m)
            } else {
                val fatherId = c.pregnantFatherId
                val father = fatherId?.let { charsMap[it] }
                val isBoy = Random.nextDouble() < 0.52
                val boyNames = listOf("Theodosius", "Valentinian", "Constantius", "Theodoric", "Ardashir", "Kavadh", "Cormac")
                val girlNames = listOf("Honoria", "Justina", "Eudocia", "Amalasuntha", "Purandokht", "Brigid", "Serena")
                val name = if (isBoy) boyNames.random() else girlNames.random()
                val childId = uid("char")
                val dynId = father?.dynastyId ?: c.dynastyId
                val childTraits = ArrayList<String>()
                if (("genius" in c.traits || (father != null && "genius" in father.traits)) && Random.nextDouble() < 0.35) childTraits.add("genius")
                if (("herculean" in c.traits || (father != null && "herculean" in father.traits)) && Random.nextDouble() < 0.30) childTraits.add("herculean")

                val child = Character(
                    id = childId,
                    firstName = name,
                    titlePrefix = if (isBoy) "Prince" else "Lady",
                    dynastyId = dynId,
                    gender = if (isBoy) "male" else "female",
                    age = 0,
                    health = 95,
                    isAlive = true,
                    rank = "Baron",
                    primaryTitle = "Scion of ${prev.dynasties[dynId]?.name ?: "the Realm"}",
                    liegeId = father?.id ?: c.liegeId,
                    capitalCountyId = father?.capitalCountyId ?: c.capitalCountyId,
                    culture = c.culture,
                    faith = c.faith,
                    traits = childTraits,
                    baseStats = Attributes(3, 3, 3, 3, 3, 2),
                    gold = 0.0, prestige = 20.0, piety = 10.0,
                    fatherId = father?.id, motherId = c.id,
                    appearance = c.appearance.copy(
                        hairColor = if (Random.nextBoolean()) c.appearance.hairColor else (father?.appearance?.hairColor ?: c.appearance.hairColor),
                        hairStyle = if (isBoy) "short" else "wavy",
                        beardStyle = "none"
                    ),
                    lifestyleFocus = if (isBoy) "martial" else "diplomacy"
                )
                charsMap[childId] = child
                charsMap[c.id] = c.copy(isPregnant = false, pregnantFatherId = null, pregnancyMonths = 0, childIds = c.childIds + childId)
                if (father != null && father.id != c.id) {
                    charsMap[father.id] = (charsMap[father.id] ?: father).copy(childIds = father.childIds + childId)
                }

                if (c.id == prev.playerId || father?.id == prev.playerId) {
                    chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "A ${if (isBoy) "son" else "daughter"}, $name, was born to ${prev.dynasties[dynId]?.name}!", "dynasty"))
                    evts.add(
                        GameEvent(
                            uid("evt"), "A Royal Heir is Born: $name", "Dynasty Cradle", "birth",
                            "Minstrels sound the brass horns! A healthy ${if (isBoy) "son" else "daughter"} named $name has entered the world, carrying the blood of ${prev.dynasties[dynId]?.name}.",
                            listOf(prev.playerId, childId),
                            listOf(
                                EventOption("opt_celebrate_heir", "Proclaim a Joyous Feast", "+60 Prestige · -20 Stress", prestigeDelta = 60.0, stressDelta = -20),
                                EventOption("opt_bless_heir", "Dedicate at High Altar", "+50 Piety · +20 Prestige", pietyDelta = 50.0, prestigeDelta = 20.0)
                            )
                        )
                    )
                }
            }
        }
        return prev.copy(characters = charsMap, chronicle = chr.take(140), pendingEvents = evts)
    }

    private fun processYearlyAging(prev: GameState): GameState {
        var state = prev
        val cm = state.characters.toMutableMap()
        val toKill = ArrayList<String>()

        for ((cid, ch) in prev.characters) {
            if (!ch.isAlive) continue
            val newAge = ch.age + 1
            var stats = ch.baseStats
            var traits = ch.traits
            var health = ch.health

            if (newAge == 16) {
                val focus = ch.educationFocus ?: "martial"
                val guardian = ch.guardianId?.let { prev.characters[it] }?.takeIf { it.isAlive }
                val gStat = guardian?.baseStats?.getByKey(focus) ?: 10
                val bonus = if (gStat >= 15) 3 else if (gStat >= 11) 2 else 1
                stats = Attributes(
                    diplomacy = stats.diplomacy + if (focus == "diplomacy") 5 + bonus else 3,
                    martial = stats.martial + if (focus == "martial") 5 + bonus else 3,
                    stewardship = stats.stewardship + if (focus == "stewardship") 5 + bonus else 3,
                    intrigue = stats.intrigue + if (focus == "intrigue") 5 + bonus else 3,
                    learning = stats.learning + if (focus == "learning") 5 + bonus else 3,
                    prowess = stats.prowess + if (focus == "martial") 6 + bonus else 4
                )
                val eduMap = mapOf(
                    "diplomacy" to "grey_eminence", "martial" to "brilliant_strategist",
                    "stewardship" to "midas_touched", "intrigue" to "elusive_shadow", "learning" to "mastermind_theologian"
                )
                if (traits.none { it in eduMap.values }) {
                    traits = traits + (eduMap[focus] ?: "brilliant_strategist")
                }
                if (guardian != null) {
                    val virtue = guardian.traits.find { it in listOf("brave", "just", "diligent", "zealous", "calm") }
                    if (virtue != null && virtue !in traits && Random.nextDouble() < 0.65) traits = traits + virtue
                }
            }

            if (newAge >= 50) {
                val decline = if ("iron_constitution" in ch.unlockedPerks) 2 else 4
                health = max(0, health - decline - (if (newAge > 65) 3 else 0))
                if (health <= 0 || (newAge > 68 && Random.nextDouble() < 0.25)) {
                    toKill.add(cid)
                }
            }
            cm[cid] = ch.copy(age = newAge, baseStats = stats, traits = traits, health = health)
        }

        state = state.copy(characters = cm)
        for (kid in toKill) state = killCharacter(state, kid, "Old Age & Natural Infirmity")
        return state
    }

    fun killCharacter(prev: GameState, charId: String, reason: String): GameState {
        val c = prev.characters[charId] ?: return prev
        if (!c.isAlive) return prev

        val breakdown = getSuccessionBreakdown(prev, charId)
        val heir = breakdown.firstOrNull()?.heir ?: getSuccessionHeir(prev, charId)

        val cm = prev.characters.toMutableMap()
        cm[charId] = c.copy(isAlive = false, deathReason = reason, deathYear = prev.year)

        val positions = prev.courtPositions.filterValues { it != charId }
        val countiesMap = prev.counties.toMutableMap()
        val artifactsMap = prev.artifacts.toMutableMap()

        val ownedCounties = getDirectCounties(prev, charId)
        if (heir != null && ownedCounties.isNotEmpty()) {
            if (breakdown.size > 1) {
                for (share in breakdown) {
                    for (cnt in share.counties) countiesMap[cnt.id] = cnt.copy(holderId = share.heir.id)
                    if (share.heir.id != heir.id && share.counties.isNotEmpty()) {
                        var hObj = cm[share.heir.id] ?: share.heir
                        val newClaims = if (c.capitalCountyId != null && c.capitalCountyId !in hObj.claims) hObj.claims + c.capitalCountyId else hObj.claims
                        hObj = if (hObj.rank == "Baron") {
                            val sharePrefix = getLocalizedRankTitle("Count", hObj.faith, hObj.gender)
                            val shareTitle = localizeTitleName("County of ${share.counties[0].name}", hObj.faith)
                            hObj.copy(liegeId = heir.id, rank = "Count", titlePrefix = sharePrefix, primaryTitle = shareTitle, capitalCountyId = share.counties[0].id, claims = newClaims)
                        } else {
                            hObj.copy(liegeId = heir.id, claims = newClaims)
                        }
                        cm[share.heir.id] = hObj
                    }
                }
            } else {
                for (cnt in ownedCounties) countiesMap[cnt.id] = cnt.copy(holderId = heir.id)
            }

            for ((vid, v) in cm.entries.toList()) {
                if (v.isAlive && v.liegeId == charId && vid != heir.id) {
                    cm[vid] = v.copy(liegeId = heir.id)
                }
            }
            for ((aid, art) in artifactsMap.entries.toList()) {
                if (art.ownerId == charId) artifactsMap[aid] = art.copy(ownerId = heir.id)
            }
            val latestHeir = cm[heir.id] ?: heir
            val heirIsHeadOfFaith = c.isHeadOfFaith || latestHeir.isHeadOfFaith
            val heirCaliph = isMuslimCaliph(latestHeir.faith, heirIsHeadOfFaith, c.primaryTitle)
            val heirPrefix = getLocalizedRankTitle(c.rank, latestHeir.faith, latestHeir.gender, heirCaliph)
            val heirTitle = localizeTitleName(c.primaryTitle, latestHeir.faith, heirCaliph)
            cm[heir.id] = latestHeir.copy(
                gold = round1(latestHeir.gold + c.gold * 0.9),
                rank = c.rank,
                primaryTitle = heirTitle,
                liegeId = c.liegeId,
                titlePrefix = heirPrefix,
                isHeadOfFaith = heirIsHeadOfFaith
            )
        }

        val chr = (listOf(
            ChronicleEntry(
                uid("chr"), prev.year, prev.month,
                "${c.titlePrefix} ${c.firstName} died of $reason at age ${c.age}.${if (heir != null) " ${heir.firstName} inherited ${c.primaryTitle}." else ""}",
                "dynasty"
            )
        ) + prev.chronicle).take(140)

        var nextPlayerId = prev.playerId
        var nextDesigHeir = prev.designatedHeirId
        val armiesMap = prev.armies.toMutableMap()
        val fleetsMap = prev.fleets.toMutableMap()
        for ((fid, fl) in fleetsMap.entries.toList()) {
            if (fl.admiralId == charId) fleetsMap[fid] = fl.copy(admiralId = null)
        }
        val evts = prev.pendingEvents.toMutableList()
        var nextGameOver = prev.gameOver

        if (charId == prev.playerId) {
            if (heir != null && heir.dynastyId == c.dynastyId) {
                nextPlayerId = heir.id
                nextDesigHeir = null
                for ((aid, a) in armiesMap.entries.toList()) {
                    if (a.ownerId == charId) {
                        armiesMap[aid] = a.copy(
                            ownerId = heir.id,
                            name = if (!a.isMercenary && !a.isHolyOrder) "${heir.firstName}'s Royal Host" else a.name,
                            commanderId = heir.id
                        )
                    }
                }
                for ((fid, fl) in fleetsMap.entries.toList()) {
                    if (fl.ownerId == charId) {
                        fleetsMap[fid] = fl.copy(
                            ownerId = heir.id,
                            name = "${heir.firstName}'s Royal Armada",
                            admiralId = if (fl.admiralId == charId) null else fl.admiralId
                        )
                    }
                }
                evts.add(
                    GameEvent(
                        uid("evt"), "The King is Dead — Long Live ${heir.firstName}!", "Royal Succession", "throne",
                        "${c.titlePrefix} ${c.firstName} passed into history ($reason) at age ${c.age}. The crown now rests upon ${heir.firstName}.",
                        listOf(heir.id),
                        listOf(EventOption("opt_coronation", "Take the Coronation Oath", "+50 Prestige · +40 Piety", prestigeDelta = 50.0, pietyDelta = 40.0))
                    )
                )
            } else {
                val dyn = prev.dynasties[c.dynastyId]
                nextGameOver = GameOverInfo(
                    "${c.titlePrefix} ${c.firstName} perished without a dynastic heir to inherit ${c.primaryTitle}.",
                    ((dyn?.splendor ?: 200.0) + c.prestige + max(0, prev.year - prev.startYear) * 25).roundToInt(),
                    false
                )
            }
        }

        return prev.copy(
            playerId = nextPlayerId,
            designatedHeirId = nextDesigHeir,
            characters = cm,
            courtPositions = positions,
            counties = countiesMap,
            artifacts = artifactsMap,
            armies = armiesMap,
            fleets = fleetsMap,
            chronicle = chr,
            pendingEvents = evts,
            gameOver = nextGameOver
        )
    }

    private fun processPlagueAndCrusades(prev: GameState): GameState {
        var state = prev
        val player = state.characters[state.playerId] ?: return state
        val chr = state.chronicle.toMutableList()
        val evts = state.pendingEvents.toMutableList()

        val curPlague = state.plague
        if (curPlague != null) {
            var nextIds = curPlague.countyIds
            if (nextIds.size < 18 && Random.nextDouble() < 0.65) {
                val src = state.counties[nextIds.random()]
                val nextCand = src?.neighbors?.find { it !in nextIds }
                if (nextCand != null) nextIds = nextIds + nextCand
            }
            val cap = player.capitalCountyId
            val isSecluded = state.secludedUntilYear >= state.year
            val hasPhys = state.courtPositions["physician"]?.let { state.characters[it]?.isAlive } == true
            if (cap != null && cap in nextIds && !isSecluded && Random.nextDouble() < (if (hasPhys) 0.12 else 0.28)) {
                val hit = if (hasPhys) 3 else 8
                val cm = state.characters.toMutableMap()
                cm[player.id] = player.copy(health = max(5, player.health - hit))
                state = state.copy(characters = cm)
            }
            val left = curPlague.monthsRemaining - 1
            if (left <= 0) {
                chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "${curPlague.name} has finally abated.", "realm"))
                state = state.copy(plague = null)
            } else {
                state = state.copy(plague = curPlague.copy(countyIds = nextIds, monthsRemaining = left))
            }
        } else if ((state.year == 541 && state.month == 6) || (state.year == 1347 && state.month == 10) || Random.nextDouble() < 0.012) {
            val hub = listOf("thracia", "alexandria", "venice", "palermo", "baghdad", "roma").firstOrNull { state.counties.containsKey(it) }
                ?: state.counties.keys.firstOrNull()
            if (hub != null) {
                val pName = when {
                    state.year in 540..545 -> "Plague of Justinian"
                    state.year in 1346..1352 -> "The Black Death"
                    else -> listOf("Red Marsh Fever", "Great Levant Pestilence", "Sweating Sickness", "Pale Death").random()
                }
                state = state.copy(plague = PlagueOutbreak(uid("plg"), pName, listOf(hub), 10, if (state.year in 1346..1352) "catastrophic" else "major"))
                chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "Outbreak! $pName struck ${state.counties[hub]?.name}.", "realm"))
            }
        }

        val ghw = state.greatHolyWar
        if (ghw != null) {
            if (!ghw.active) {
                val left = ghw.preparationMonths - 1
                state = state.copy(greatHolyWar = ghw.copy(preparationMonths = left, active = left <= 0))
            } else {
                val pledged = player.id in ghw.pledgedIds
                val swing = (if (pledged) 14 else 6) + Random.nextInt(14) - 6
                val ws = clamp(ghw.warscore + swing, -100, 100)
                if (ws >= 100 || ws <= -100) {
                    val won = ws >= 100
                    val tgtCounty = state.counties[ghw.targetCountyId]
                    if (won && pledged) {
                        val cm = state.characters.toMutableMap()
                        val latestP = cm[player.id] ?: player
                        cm[player.id] = latestP.copy(gold = latestP.gold + 220, prestige = latestP.prestige + 150)
                        val dm = state.dynasties.toMutableMap()
                        dm[player.dynastyId]?.let { dm[player.dynastyId] = it.copy(renown = it.renown + 100) }
                        val artId = uid("art")
                        val am = state.artifacts.toMutableMap()
                        am[artId] = Artifact(artId, "Banner of the ${ghw.name}", "banner", "illustrious", "Sacred banner of ${ghw.name}.", player.id, mapOf("martial" to 3, "prowess" to 3), 0.7, 8)
                        state = state.copy(characters = cm, dynasties = dm, artifacts = am)
                        if (evts.isEmpty()) {
                            evts.add(GameEvent(uid("evt"), "Triumph in ${ghw.name}!", "Great Holy War", "battle", "Your pledged banners triumphed for ${tgtCounty?.name}! An Illustrious Banner has been awarded.", listOf(player.id), listOf(EventOption("opt_ghw", "Receive Crusade Spoils", "+220 Gold · +150 Prestige · Illustrious Banner"))))
                        }
                    }
                    chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, if (won) "${ghw.name} ended in triumph for ${tgtCounty?.name}!" else "${ghw.name} was repulsed.", "war"))
                    state = state.copy(greatHolyWar = null)
                } else {
                    state = state.copy(greatHolyWar = ghw.copy(warscore = ws))
                }
            }
        } else if (!state.noFaithSystem && state.year >= 1095 && Random.nextDouble() < 0.015) {
            val jer = state.counties["jerusalem"] ?: state.counties["toledo"] ?: state.counties.values.firstOrNull()
            if (jer != null) {
                val defTop = state.characters[getTopLiegeId(state, jer.holderId)]
                val isIsl = defTop?.faith?.contains("Islam") == true
                val name = if (isIsl) "First Sacred Crusade" else "Grand Holy Jihad"
                val calling = if (isIsl) "Catholic" else "Sunni Islam"
                state = state.copy(greatHolyWar = GreatHolyWar(uid("ghw"), name, calling, defTop?.faith ?: "Local Faith", jer.id, 4, false, emptyList(), 0))
                chr.add(0, ChronicleEntry(uid("chr"), state.year, state.month, "A $name was proclaimed for ${jer.name}!", "war"))
            }
        }

        return state.copy(chronicle = chr.take(140), pendingEvents = evts)
    }

    private fun processFactionsAndAI(prev: GameState): GameState {
        var state = prev
        val player = state.characters[state.playerId] ?: return state
        val vassals = getAllVassals(state, state.playerId)
        val summary = getRealmSummary(state, state.playerId)

        val facMap = state.factions.toMutableMap()
        val dynClaimant = state.characters.values.find { it.isAlive && it.id != player.id && it.dynastyId == player.dynastyId && it.age >= 16 }
        val vassalOps = vassals.associate { it.id to getOpinion(state, it.id, state.playerId).total }

        val libOld = facMap["fac_liberty"] ?: Faction("fac_liberty", "Liberty Faction", "liberty", "", emptyList(), 0, state.playerId)
        val libMembers = vassals.filter { (vassalOps[it.id] ?: 0) < -5 }.map { it.id }
        facMap["fac_liberty"] = libOld.copy(memberIds = libMembers, leaderId = libMembers.firstOrNull() ?: libOld.leaderId, targetId = state.playerId)

        val indOld = facMap["fac_independence"] ?: Faction("fac_independence", "Independence League", "independence", "", emptyList(), 0, state.playerId)
        val indMembers = vassals.filter { (vassalOps[it.id] ?: 0) < 5 && (it.culture != player.culture || it.faith != player.faith) }.map { it.id }
        facMap["fac_independence"] = indOld.copy(memberIds = indMembers, leaderId = indMembers.firstOrNull() ?: indOld.leaderId, targetId = state.playerId)

        val clmOld = facMap["fac_claimant"] ?: Faction("fac_claimant", "Claimant Faction", "claimant", "", emptyList(), 0, state.playerId)
        val clmMembers = if (dynClaimant != null) vassals.filter { (vassalOps[it.id] ?: 0) < -12 }.map { it.id } else emptyList()
        facMap["fac_claimant"] = clmOld.copy(
            name = dynClaimant?.let { "Claimant Faction for ${it.firstName}" } ?: "Claimant Faction",
            claimantId = dynClaimant?.id,
            memberIds = clmMembers,
            leaderId = clmMembers.firstOrNull() ?: clmOld.leaderId,
            targetId = state.playerId
        )

        val evts = state.pendingEvents.toMutableList()
        for ((fid, fac) in facMap.entries.toList()) {
            val nextDis = if (fac.memberIds.isNotEmpty() && summary.factionPowerRatio >= 65) clamp(fac.discontent + 9, 0, 100) else clamp(fac.discontent - 6, 0, 100)
            if (nextDis >= 100 && fac.memberIds.isNotEmpty() && evts.isEmpty()) {
                facMap[fid] = fac.copy(discontent = 40)
                val leader = state.characters[fac.memberIds[0]]
                val isIndep = fac.type == "independence"
                evts.add(
                    GameEvent(
                        uid("evt"), "Faction Ultimatum: ${fac.name}", "Vassal Crisis", "throne",
                        "${leader?.titlePrefix ?: "Lord"} ${leader?.firstName ?: "Nobles"} and the ${fac.name} demand immediate concessions or civil war!",
                        listOfNotNull(state.playerId, leader?.id),
                        listOf(
                            EventOption(
                                "opt_concede",
                                "Yield to Demands",
                                when (fac.type) {
                                    "independence" -> "Grants Independence · -80 Prestige"
                                    "claimant" -> "-2 Authority · -120 Prestige"
                                    else -> "-1 Authority · -60 Prestige"
                                },
                                prestigeDelta = if (fac.type == "independence") -80.0 else -60.0,
                                customAction = "faction_concede_${fac.type}"
                            ),
                            EventOption("opt_defy", "Defy Traitors — To Arms!", "Starts Civil War · +35 Prestige", prestigeDelta = 35.0, customAction = "faction_defy_${fac.type}")
                        )
                    )
                )
            } else {
                facMap[fid] = fac.copy(discontent = nextDis)
            }
        }

        val cm = state.characters.toMutableMap()
        val pLatest = cm[state.playerId] ?: player
        val tTier = pLatest.stressTierTriggered
        if (pLatest.stress >= 285 && tTier < 3 && evts.isEmpty()) {
            cm[pLatest.id] = pLatest.copy(stressTierTriggered = 3)
            evts.add(GameEvent(uid("evt"), "Tier 3 Stress Collapse", "Stress Crisis", "intrigue", "Years of crisis threaten your life upon the throne.", listOf(pLatest.id), listOf(
                EventOption("opt_t3_endure", "Cling to the Scepter", "-75 Stress · -22 Health · +20 Dread", stressDelta = -75, healthDelta = -22, dreadDelta = 20),
                EventOption("opt_t3_abdicate", "Abdicate to Heir", "Passes Crown Peacefully", customAction = "abdicate_to_heir")
            )))
        } else if (pLatest.stress >= 200 && tTier < 2 && evts.isEmpty()) {
            cm[pLatest.id] = pLatest.copy(stressTierTriggered = 2)
            evts.add(GameEvent(uid("evt"), "Tier 2 Mental Break", "Stress Crisis", "intrigue", "Outbursts in the council hall alienate courtiers.", listOf(pLatest.id), listOf(
                EventOption("opt_t2_vigil", "Retreat into Solitary Vigil", "-50 Stress · -10 Health", stressDelta = -50, healthDelta = -10, prestigeDelta = -30.0),
                EventOption("opt_t2_banquet", "Lavish Banquets", "-60 Stress · -85 Gold", stressDelta = -60, goldDelta = -85.0)
            )))
        } else if (pLatest.stress >= 100 && tTier < 1 && evts.isEmpty()) {
            cm[pLatest.id] = pLatest.copy(stressTierTriggered = 1)
            evts.add(GameEvent(uid("evt"), "Exhaustion & Rising Tension", "Tension Crisis", "intrigue", "Sleepless nights push your spirit to the brink. Choose a way to recover.", listOf(pLatest.id), listOf(
                EventOption("opt_cope_journaler", "Keep Private Journal", "Gain Journaler · -35 Tension", stressDelta = -35, addTrait = "journaler"),
                EventOption("opt_cope_athletic", "Tilt-Yard Drills", "Gain Athletic · -35 Tension", stressDelta = -35, addTrait = "athletic"),
                EventOption("opt_cope_flagellant", "Harsh Vigil Penance", "Gain Flagellant · -45 Tension · -6 Health", stressDelta = -45, healthDelta = -6, addTrait = "flagellant")
            )))
        }

        val armiesMap = state.armies.toMutableMap()
        val skirmishesMap = state.skirmishMissions.toMutableMap()
        for (war in state.wars.values) {
            val aiSides = listOfNotNull(
                war.attackerId.takeIf { it != state.playerId },
                war.defenderId.takeIf { it != state.playerId }
            )
            for (aiId in aiSides) {
                var eArmy = armiesMap.values.find { it.ownerId == aiId }
                val aiChar = cm[aiId]
                val culture = aiChar?.culture ?: ""
                val faith = aiChar?.faith ?: ""
                val isSteppeOrEast = culture in listOf("Hunnic", "Turkish", "Oghuz", "Alan", "Cuman", "Pecheneg", "Khazar", "Persian", "Iranian", "Bedouin", "Arab") || "Tengri" in faith
                if (eArmy == null) {
                    val eSum = getRealmSummary(state, aiId)
                    val cap = aiChar?.capitalCountyId ?: state.counties.keys.first()
                    val maaList = if (isSteppeOrEast) {
                        val ha = GameCatalogs.MEN_AT_ARMS_CATALOG["horse_archers"]!!
                        val lh = GameCatalogs.MEN_AT_ARMS_CATALOG["light_horsemen"]!!
                        val sap = GameCatalogs.MEN_AT_ARMS_CATALOG["sapper_engineers"]!!
                        listOf(
                            MenAtArmsRegiment(uid("maa"), ha.type, ha.name, 150, 150, ha.damage, ha.toughness, ha.siegePower, ha.monthlyUpkeep),
                            MenAtArmsRegiment(uid("maa"), lh.type, lh.name, 100, 100, lh.damage, lh.toughness, lh.siegePower, lh.monthlyUpkeep),
                            MenAtArmsRegiment(uid("maa"), sap.type, sap.name, 50, 50, sap.damage, sap.toughness, sap.siegePower, sap.monthlyUpkeep)
                        )
                    } else {
                        val af = GameCatalogs.MEN_AT_ARMS_CATALOG["armored_footmen"]!!
                        val cb = GameCatalogs.MEN_AT_ARMS_CATALOG["crossbowmen"]!!
                        val pk = GameCatalogs.MEN_AT_ARMS_CATALOG["pikemen"]!!
                        listOf(
                            MenAtArmsRegiment(uid("maa"), af.type, af.name, 150, 150, af.damage, af.toughness, af.siegePower, af.monthlyUpkeep),
                            MenAtArmsRegiment(uid("maa"), cb.type, cb.name, 100, 100, cb.damage, cb.toughness, cb.siegePower, cb.monthlyUpkeep),
                            MenAtArmsRegiment(uid("maa"), pk.type, pk.name, 100, 100, pk.damage, pk.toughness, pk.siegePower, pk.monthlyUpkeep)
                        )
                    }
                    val aiTerrain = state.counties[cap]?.terrain ?: "plains"
                    val aiStance = when {
                        isSteppeOrEast && aiTerrain == "plains" -> "feigned_retreat"
                        aiTerrain in listOf("mountains", "hills") -> "shield_wall"
                        isSteppeOrEast -> "skirmish_ambush"
                        else -> "balanced"
                    }
                    eArmy = Army(
                        id = uid("army"), ownerId = aiId, name = "${aiChar?.firstName ?: "Rival"}'s Host",
                        countyId = cap, targetCountyId = null, marchProgress = 0,
                        levies = max(450, eSum.maxLevies), maxLevies = max(450, eSum.maxLevies),
                        menAtArms = maaList, commanderId = aiId, supplies = 100, isRaised = true,
                        siegeProgress = 0.0, siegingCountyId = null,
                        tacticStance = aiStance,
                        siegeTactic = if (isSteppeOrEast) "sap" else "bombard"
                    )
                    armiesMap[eArmy.id] = eArmy
                } else {
                    val curTerr = state.counties[eArmy.countyId]?.terrain ?: "plains"
                    val smartStance = when {
                        eArmy.menAtArms.any { it.type == "horse_archers" && it.size > 0 } && curTerr == "plains" -> "feigned_retreat"
                        curTerr in listOf("mountains", "hills") && eArmy.menAtArms.any { it.type == "pikemen" || it.type == "armored_footmen" } -> "shield_wall"
                        curTerr in listOf("forest", "hills") && eArmy.menAtArms.any { it.type == "peltast_skirmishers" || it.type == "horse_archers" } -> "skirmish_ambush"
                        eArmy.menAtArms.any { it.type == "light_horsemen" && it.size >= 100 } && curTerr == "plains" -> "heavy_wedge"
                        else -> "balanced"
                    }
                    val smartSiege = when {
                        eArmy.menAtArms.any { it.type == "sapper_engineers" && it.size > 0 } -> "sap"
                        eArmy.menAtArms.any { it.type == "mangonels" && it.size > 0 } -> "bombard"
                        else -> eArmy.siegeTactic
                    }
                    eArmy = eArmy.copy(isRaised = true, tacticStance = smartStance, siegeTactic = smartSiege)
                    armiesMap[eArmy.id] = eArmy
                }
                if (eArmy.targetCountyId == null && eArmy.siegingCountyId == null) {
                    val targetCounty = if (aiId == war.attackerId) {
                        state.counties[war.targetCountyId]
                    } else {
                        state.counties.values.find { it.occupiedByWarId == war.id }
                            ?: state.characters[war.attackerId]?.capitalCountyId?.let { state.counties[it] }
                    }
                    if (targetCounty != null && targetCounty.occupiedByRulerId != aiId && targetCounty.id != eArmy.countyId) {
                        val curr = state.counties[eArmy.countyId]
                        val nextHop = if (curr != null && targetCounty.id in curr.neighbors) targetCounty.id else curr?.neighbors?.firstOrNull()
                        if (nextHop != null) armiesMap[eArmy.id] = eArmy.copy(targetCountyId = nextHop)
                    }
                }
                // AI Horse-Archer / Outrider Tactical Skirmish Operations against warring enemy armies
                val enemyHost = armiesMap.values.find { it.isRaised && (it.ownerId == war.attackerId || it.ownerId == war.defenderId) && it.ownerId != aiId }
                val hasSkirmisher = eArmy.menAtArms.any { it.type in listOf("horse_archers", "peltast_skirmishers", "scout_outriders") && it.size > 0 }
                if (enemyHost != null && hasSkirmisher && skirmishesMap.values.none { it.ownerId == aiId } && Random.nextDouble() < 0.30) {
                    val mType = if (Random.nextBoolean()) "harass_army" else "cut_supply"
                    val sid = uid("skm")
                    val unitLbl = if (isSteppeOrEast) "${aiChar?.firstName ?: "Rival"}'s Horse-Archers" else "${aiChar?.firstName ?: "Rival"}'s Outriders"
                    skirmishesMap[sid] = SkirmishMission(
                        id = sid, ownerId = aiId, unitName = unitLbl, missionType = mType,
                        originCountyId = eArmy.countyId, targetCountyId = enemyHost.countyId,
                        targetArmyId = enemyHost.id, strength = 110
                    )
                }
            }
        }

        return state.copy(factions = facMap, characters = cm, pendingEvents = evts, armies = armiesMap, skirmishMissions = skirmishesMap)
    }

    private fun generateDynamicCourtEvent(state: GameState): GameEvent {
        val player = state.characters[state.playerId]!!
        val vassals = getAllVassals(state, state.playerId)
        val rv = vassals.randomOrNull() ?: state.characters.values.find { it.id != player.id && it.isAlive } ?: player
        val spouse = player.spouseId?.let { state.characters[it] }?.takeIf { it.isAlive }
        val heir = getSuccessionHeir(state, player.id)?.takeIf { it.id != player.id && it.isAlive }
        val rc = getRealmCounties(state, player.id).randomOrNull() ?: player.capitalCountyId?.let { state.counties[it] } ?: state.counties.values.first()
        val coastalCounty = getRealmCounties(state, player.id).firstOrNull { it.isCoastal }
        val foreignSovereign = state.characters.values.filter {
            it.isAlive && it.id != player.id && it.liegeId == null && it.rank != "Baron" && !areAtWar(state, player.id, it.id)
        }.randomOrNull()
        val rivalChar = player.rivalIds.mapNotNull { state.characters[it] }.firstOrNull { it.isAlive }
        if (state.eraId == "agot") {
            val ws2 = vassals.firstOrNull { it.id != rv.id } ?: rv
            val wsPool = listOf(
                GameEvent(
                    uid("evt"), "Debt to Casterly Rock & the Iron Bank", "Small Council", "iron_throne",
                    "In the torchlit hall beneath the blades of the Iron Throne, your Master of Coin drops a thick ledger onto the painted table. Envoys from Braavos demand interest on royal loans while ${rv.titlePrefix} ${rv.firstName} urges raising levies instead.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_debt_tax", "Levy Emergency Harbor Tariffs on Free Cities Cogs", "+140 Gold · -14 Opinion", goldDelta = 140.0, opinionTargetId = rv.id, opinionDelta = -14, icon = "coins"),
                        EventOption("opt_ws_debt_terms", "Negotiate Extended Terms with Braavosi Envoys", "Stewardship 11+ · +180 Gold · +45 Prestige", goldDelta = 180.0, prestigeDelta = 45.0, requiredStatKey = "stewardship", requiredStatMin = 11, icon = "feather"),
                        EventOption("opt_ws_debt_defy", "Tear Up the Seal & Threaten Privateers", "+20 Dread · +60 Prestige · +10 Tension", prestigeDelta = 60.0, dreadDelta = 20, stressDelta = 10, icon = "skull")
                    ),
                    flavorQuote = "The Iron Bank will have its due, and a Lannister always pays his debts.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Whispers of Dragonfire from the East", "Rumors Across the Narrow Sea", "dragon_fire",
                    "A salt-caked merchant captain arrives at ${rc.name} swearing he saw three winged shadows wheel above burning towers in Qarth. Lords whisper whether the Targaryen bloodline is truly extinct.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_drag_spies", "Fund Little Birds in Pentos & Qarth (-75 Gold)", "-75 Gold · Gain Strong Hook · +50 Prestige", goldDelta = -75.0, prestigeDelta = 50.0, customAction = "gain_hook", icon = "eye"),
                        EventOption("opt_ws_drag_scorp", "Commission Heavy Iron Scorpions on the Battlements", "+85 Prestige · +12 Dread · -8 Tension", prestigeDelta = 85.0, dreadDelta = 12, stressDelta = -8, icon = "shield"),
                        EventOption("opt_ws_drag_mock", "Laugh Off Tavern Tales Over Arbor Gold", "-18 Tension · +16 Opinion with Bannermen", stressDelta = -18, opinionTargetId = rv.id, opinionDelta = 16, icon = "sparkles")
                    ),
                    flavorQuote = "When the red star bleeds in the sky, shadows wake in Asshai and across Essos.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Horn Blasts Beyond the Haunted Forest", "The Watch on the Wall", "winter_wall",
                    "A frostbitten crow from Castle Black brings a black-sealed plea to ${rc.name}: whole Free Folk villages lie abandoned north of the Wall, and rangers report blue-eyed shapes moving through the blizzard.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_wall_steel", "Send Timber, Dragonglass & Fifty Men (-65 Gold)", "-65 Gold · +120 Prestige · New Champion", goldDelta = -65.0, prestigeDelta = 120.0, customAction = "recruit_knight", icon = "swords"),
                        EventOption("opt_ws_wall_honor", "Pledge Your House Word to Defend the North", "+90 Prestige · Brave Trait · -10 Tension", prestigeDelta = 90.0, addTrait = "brave", stressDelta = -10, icon = "crown"),
                        EventOption("opt_ws_wall_ignore", "Let the Night’s Watch Guard Their Own Ice", "+60 Gold Saved · +8 Dread · +8 Tension", goldDelta = 60.0, dreadDelta = 8, stressDelta = 8, icon = "ban")
                    ),
                    flavorQuote = "One blast for rangers returning. Two for wildlings. Three for something older than winter.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Trial by Combat in the Black Cells", "High Justice", "dungeon_trial",
                    "Accused of treasonous letters bearing wax from ${ws2.firstName}, ${rv.titlePrefix} ${rv.firstName} rattles chains inside the damp dungeon beneath ${rc.name} and cries out for trial by combat.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_trial_champ", "Name a Fearsome Kingsguard Champion", "Martial 11+ · +100 Prestige · +18 Dread", prestigeDelta = 100.0, dreadDelta = 18, requiredStatKey = "martial", requiredStatMin = 11, icon = "swords"),
                        EventOption("opt_ws_trial_ransom", "Accept Heavy Gold Ransom & Silence the Scandal", "+135 Gold · +15 Opinion · -6 Tension", goldDelta = 135.0, opinionTargetId = rv.id, opinionDelta = 15, stressDelta = -6, icon = "coins"),
                        EventOption("opt_ws_trial_wall", "Sentence Him to Take the Black in Exile", "+75 Prestige · +14 Dread · Gain Hook", prestigeDelta = 75.0, dreadDelta = 14, customAction = "gain_hook", icon = "scale")
                    ),
                    flavorQuote = "When ink and witnesses fail, let steel decide which lord spoke truth.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Ironborn Longships Off the Sunset Coast", "Storm & Sail", "storm_fleet",
                    "Black sails loom through driving sleet off ${rc.name}! Twenty dragon-prowed longships strike coastal fishing villages before dawn, shouting for the iron price.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_fleet_fire", "Launch Fire-Ships Through the Squall (-60 Gold)", "-60 Gold · +115 Prestige · +16 Dread", goldDelta = -60.0, prestigeDelta = 115.0, dreadDelta = 16, icon = "flame"),
                        EventOption("opt_ws_fleet_fort", "Reinforce Sea Towers & Chain the Harbor", "+1 Capital Dev · +55 Prestige", prestigeDelta = 55.0, customAction = "develop_capital", icon = "shield"),
                        EventOption("opt_ws_fleet_parley", "Offer Silver Salvage for Safe Passage", "-45 Gold · +40 Prestige · -14 Tension", goldDelta = -45.0, prestigeDelta = 40.0, stressDelta = -14, icon = "coins")
                    ),
                    flavorQuote = "What is dead may never die—but rises harder and stronger upon the tide.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Lanterns Over the Painted War Table", "Campaign Strategy", "war_council",
                    "Your generals crowd around the carved map of Westeros inside the war tent outside ${rc.name}. ${rv.firstName} favors a bold forced march across the river ford, while older knights counsel starving the enemy castle.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_war_march", "Order a Night Forced March", "Martial 10+ · +110 Prestige · +14 Dread", prestigeDelta = 110.0, dreadDelta = 14, requiredStatKey = "martial", requiredStatMin = 10, icon = "swords"),
                        EventOption("opt_ws_war_flank", "Adopt ${rv.firstName}’s Flanking Plan", "+28 Opinion · New Friend · +55 Prestige", prestigeDelta = 55.0, opinionTargetId = rv.id, opinionDelta = 28, customAction = "make_friend", icon = "handshake"),
                        EventOption("opt_ws_war_scout", "Bribe Rival Baggage Masters for Orders", "-40 Gold · +75 Prestige · Gain Strong Hook", goldDelta = -40.0, prestigeDelta = 75.0, customAction = "gain_hook", icon = "eye")
                    ),
                    flavorQuote = "Wars are won at midnight over wooden counters long before spears cross a ford.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "The Name-Day Tourney of the Seven Kingdoms", "Royal Tourney", "tourney",
                    "Trumpets blare across the meadows of ${rc.name}! Hundreds of bannermen, hedge knights, and singers gather for jousting, archery, and melee prizes.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_trn_purse", "Put Up a Golden Dragon Purse (-70 Gold)", "-70 Gold · +130 Prestige · +20 Opinion", goldDelta = -70.0, prestigeDelta = 130.0, opinionTargetId = rv.id, opinionDelta = 20, stressDelta = -20, icon = "crown"),
                        EventOption("opt_ws_trn_ride", "Enter the Lists in Blackened Plate", "Prowess 12+ · +150 Prestige · Brave Trait", prestigeDelta = 150.0, addTrait = "brave", stressDelta = -16, requiredStatKey = "prowess", requiredStatMin = 12, icon = "swords"),
                        EventOption("opt_ws_trn_wager", "Back the Mystery Knight with Quiet Coin", "+110 Gold · +35 Prestige", goldDelta = 110.0, prestigeDelta = 35.0, icon = "coins")
                    ),
                    flavorQuote = "Lords empty their vaults for velvet pavilions while hedge knights dream of glory."
                ),
                GameEvent(
                    uid("evt"), "A Red Feast Under Guest Right", "Feast & Politics", "feast",
                    "Harps fill the timber hall of ${rc.name} as ${rv.titlePrefix} ${rv.firstName} offers warm bread, salt, and dark Dornish wine. Yet your spymaster notes armed retainers near the upper balcony.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_fst_toast", "Raise a Generous Toast & Honor Guest Right", "+30 Opinion · +60 Prestige · -22 Tension", opinionTargetId = rv.id, opinionDelta = 30, prestigeDelta = 60.0, stressDelta = -22, icon = "handshake"),
                        EventOption("opt_ws_fst_watch", "Double Your Guards & Gather Leverage", "Intrigue 10+ · Gain Strong Hook · +40 Prestige", prestigeDelta = 40.0, requiredStatKey = "intrigue", requiredStatMin = 10, customAction = "gain_hook", icon = "eye"),
                        EventOption("opt_ws_fst_rival", "Confront the Host Before Every Bannerman", "+16 Dread · +45 Prestige · Become Rivals", dreadDelta = 16, prestigeDelta = 45.0, opinionTargetId = rv.id, opinionDelta = -25, customAction = "make_rival", icon = "skull")
                    ),
                    flavorQuote = "Bread and salt bind hall and hearth—yet singers recall halls that ran crimson."
                ),
                GameEvent(
                    uid("evt"), "The White Boar of the Kingswood", "Royal Hunt", "hunt",
                    "Beneath towering red oaks, hounds corner a colossal tusked boar snarling through brambles. Your hunting companions raise gilded horns, waiting to see who steps forward.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_boar_spear", "Stand Firm & Drive the Spear Home", "+125 Prestige · +10 Dread · -5 Health", prestigeDelta = 125.0, dreadDelta = 10, healthDelta = -5, stressDelta = -18, icon = "swords"),
                        EventOption("opt_ws_boar_gift", "Grant the Kill & Horns to ${rv.firstName}", "+28 Opinion · New Friend · -12 Tension", opinionTargetId = rv.id, opinionDelta = 28, stressDelta = -12, customAction = "make_friend", icon = "handshake"),
                        EventOption("opt_ws_boar_rest", "Leave the Beast & Feast in the Pavilion", "+6 Health · -24 Tension · -15 Prestige", healthDelta = 6, stressDelta = -24, prestigeDelta = -15.0, icon = "heart")
                    ),
                    flavorQuote = "Wine and boar spears have felled more kings than battlefields."
                ),
                GameEvent(
                    uid("evt"), "The Red Comet Over the Red Keep", "Celestial Omen", "omen",
                    "A bleeding red comet scars the twilight sky above ${rc.name}. Smallfolk whisper of dragons, kings falling, and the long winter waiting past the Neck.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_cmt_citadel", "Dispatch Ravens to the Citadel Maesters", "Learning 10+ · +1 Capital Dev · +80 Prestige", prestigeDelta = 80.0, requiredStatKey = "learning", requiredStatMin = 10, customAction = "develop_capital", icon = "feather"),
                        EventOption("opt_ws_cmt_claim", "Proclaim It the Star of Your House’s Ascent", "+95 Prestige · +14 Dread · -10 Tension", prestigeDelta = 95.0, dreadDelta = 14, stressDelta = -10, icon = "crown"),
                        EventOption("opt_ws_cmt_grain", "Stockpile Grain Cellars Before Winter", "+75 Gold Efficiency · -14 Tension", goldDelta = 75.0, stressDelta = -14, icon = "compass")
                    ),
                    flavorQuote = "Maesters call it a messenger of summer’s end; princes call it their own crown.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Valyrian Steel on the Auction Block", "Rare Heirloom", "trade",
                    "A Volantene merchant slips through the postern gate of ${rc.name} unrolling oilcloth over a smoky, ripple-forged dagger and jeweled maps of Old Valyria.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_val_buy", "Purchase the Heirloom Blade (-110 Gold)", "-110 Gold · Masterwork Relic · +95 Prestige", goldDelta = -110.0, prestigeDelta = 95.0, customAction = "grant_artifact", icon = "gem"),
                        EventOption("opt_ws_val_seize", "Confiscate It as Smuggled Crown Property", "+18 Dread · Masterwork Relic · -15 Opinion", dreadDelta = 18, opinionTargetId = rv.id, opinionDelta = -15, customAction = "grant_artifact", icon = "skull"),
                        EventOption("opt_ws_val_tax", "Allow the Sale for a Fat Harbor Duty", "+125 Gold · +25 Prestige", goldDelta = 125.0, prestigeDelta = 25.0, icon = "coins")
                    ),
                    flavorQuote = "Spells folded into rippling dark steel cannot be hammered again.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Tears of Lys in the Council Goblet", "Deadly Plot", "intrigue",
                    "Your taster grows pale and drops your silver cup after supper with ${rv.firstName}. Beneath the flagstones, your guards uncover a vial bearing a Braavosi glassmaker’s mark.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_lys_hook", "Conceal the Evidence for Leverage", "Gain Strong Hook · +55 Prestige · +12 Dread", prestigeDelta = 55.0, dreadDelta = 12, customAction = "gain_hook", icon = "eye"),
                        EventOption("opt_ws_lys_denounce", "Denounce the Plot Before the Court", "+85 Prestige · +20 Dread · Become Rivals", prestigeDelta = 85.0, dreadDelta = 20, opinionTargetId = rv.id, opinionDelta = -25, customAction = "make_rival", icon = "skull"),
                        EventOption("opt_ws_lys_heal", "Summon the Grand Maester (-50 Gold)", "-50 Gold · +10 Health · -16 Tension", goldDelta = -50.0, healthDelta = 10, stressDelta = -16, icon = "heart")
                    ),
                    flavorQuote = "Clear, odorless, and sweet as summer—a whisper in the dark that stops a heart.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "The Great Spring Fever Strikes the Docks", "Pestilence", "plague",
                    "Fevered dockhands collapse along the quays of ${rc.name}. Maesters boil vinegar and urge sealing the castle drawbridge before the sickness reaches your household.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_fev_heal", "Pay Citadel Maesters for Quarantine (-70 Gold)", "-70 Gold · +10 Health · +40 Prestige", goldDelta = -70.0, healthDelta = 10, prestigeDelta = 40.0, icon = "heart"),
                        EventOption("opt_ws_fev_shut", "Raise the Drawbridge & Burn Infected Piers", "+5 Health · +16 Dread · -14 Opinion", healthDelta = 5, dreadDelta = 16, opinionTargetId = rv.id, opinionDelta = -14, icon = "shield")
                    ),
                    flavorQuote = "No castle moat keeps out the coughing sailor who slips beneath the water gate."
                ),
                GameEvent(
                    uid("evt"), "A Bastard Knight of Promise", "Household Guard", "battle",
                    "Outside the smithy of ${rc.name}, a young hedge knight bearing a plain white shield defeats three castle men-at-arms with blunted swords and asks only for bread and armor.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_knt_hire", "Knight Him Into Your Household (-45 Gold)", "-45 Gold · New Champion · +40 Prestige", goldDelta = -45.0, prestigeDelta = 40.0, customAction = "recruit_knight", icon = "swords"),
                        EventOption("opt_ws_knt_coin", "Hand Him Silver & Wish Him Well", "-15 Gold · +25 Prestige · -10 Tension", goldDelta = -15.0, prestigeDelta = 25.0, stressDelta = -10, icon = "coins")
                    ),
                    flavorQuote = "A sword remembers the arm that swings it, never the ink of its father’s line."
                ),
                GameEvent(
                    uid("evt"), "Bending the Knee Beneath Banners", "Feudal Homage", "coronation",
                    "Proud lords from neighboring holds gather inside ${rc.name} to renew their oaths beneath crossed swords and silk house banners.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_knee_gold", "Collect Traditional Homage Silver", "+95 Gold · +65 Prestige · -8 Opinion", goldDelta = 95.0, prestigeDelta = 65.0, opinionTargetId = rv.id, opinionDelta = -8, icon = "coins"),
                        EventOption("opt_ws_knee_mercy", "Grant Tax Remission & Embrace Bannermen", "+28 Opinion · +45 Prestige · -16 Tension", opinionTargetId = rv.id, opinionDelta = 28, prestigeDelta = 45.0, stressDelta = -16, icon = "handshake")
                    ),
                    flavorQuote = "Keep your bannermen proud, rich enough to feast you, and poor enough to need you."
                ),
                GameEvent(
                    uid("evt"), "The March of Sellswords on the Kingsroad", "Free Companies", "crusade",
                    "A gilded banner flutters along the dusty kingsroad near ${rc.name}. Veteran captains offer their spears and armored cavalry before rival lords hire them first.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_merc_hire", "Retain Their Captain (-60 Gold)", "-60 Gold · New Champion · +65 Prestige", goldDelta = -60.0, prestigeDelta = 65.0, customAction = "recruit_knight", icon = "swords"),
                        EventOption("opt_ws_merc_toll", "Tax Their Baggage Train & Send Them South", "+85 Gold · +12 Dread", goldDelta = 85.0, dreadDelta = 12, icon = "coins")
                    ),
                    flavorQuote = "Golden Company steel marches true—so long as the gold chests rattle loud."
                ),
                GameEvent(
                    uid("evt"), "A New Heir Beneath the Weirwood Moon", "Dynasty & Legacy", "birth",
                    "A solemn midwife presents a healthy noble infant to the house stewards while ravens carry tidings across the Seven Kingdoms.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_ws_heir_feast", "Throw Open the Castle Gates (-45 Gold)", "-45 Gold · +110 Prestige · -25 Tension", goldDelta = -45.0, prestigeDelta = 110.0, stressDelta = -25, icon = "crown"),
                        EventOption("opt_ws_heir_maest", "Record Omens & Begin Early Tutelage", "+55 Prestige · +1 Capital Dev", prestigeDelta = 55.0, customAction = "develop_capital", icon = "feather")
                    ),
                    flavorQuote = "Every name inscribed in the lineage book buys another winter of endurance."
                ),
                GameEvent(
                    uid("evt"), "Royal Progress Along the Kingsroad", "Crown Authority", "throne",
                    "Your progress halts outside ${rc.name}, where townsfolk petition for fair weights and repaired bridges while ${rv.firstName} watches closely.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_ws_prog_roads", "Fund Stone Paving & Watchtowers (-55 Gold)", "-55 Gold · +1 Capital Dev · +70 Prestige", goldDelta = -55.0, prestigeDelta = 70.0, customAction = "develop_capital", icon = "compass"),
                        EventOption("opt_ws_prog_dues", "Collect Hospitality Dues from Merchants", "+90 Gold · -10 Opinion", goldDelta = 90.0, opinionTargetId = rv.id, opinionDelta = -10, icon = "coins")
                    ),
                    flavorQuote = "Let the realm see your banners in silk and steel, lest they forget who rules."
                )
            )
            return wsPool.random()
        }

        val eraLabel = when {
            state.year < 600 -> "Late Antiquity"
            state.year < 1000 -> "Early Middle Ages"
            state.year < 1300 -> "High Middle Ages"
            else -> "Late Middle Ages"
        }

        val events = mutableListOf(
            // 1. Classic Toll Petition
            GameEvent(
                uid("evt"), "Provincial Tolls in ${rc.name}", "Realm Administration", "throne",
                "Delegates kneel before your dais. ${rv.titlePrefix} ${rv.firstName} insists harbor tariffs in ${rc.name} belong locally, while treasury scribes demand crown tribute.",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_rule_crown", "Enforce the Crown Fiscus", "+80 Gold · -12 Opinion", goldDelta = 80.0, opinionTargetId = rv.id, opinionDelta = -12),
                    EventOption("opt_rule_stew", "Draft a Split-Charter Ledger", "+55 Gold · +15 Opinion · +20 Prestige", goldDelta = 55.0, prestigeDelta = 20.0, opinionTargetId = rv.id, opinionDelta = 15, requiredStatKey = "stewardship", requiredStatMin = 12),
                    EventOption("opt_rule_vassal", "Grant Local Remission", "+20 Opinion · +35 Prestige · -6 Tension", prestigeDelta = 35.0, opinionTargetId = rv.id, opinionDelta = 20, stressDelta = -6)
                )
            ),
            // 2. Frontier Watch
            GameEvent(
                uid("evt"), "Frontier Watch on ${rc.name}", "$eraLabel Frontier", "battle",
                "Scouts report armed bands gathering outside ${rc.name}. Will you buy peace, intimidate them, or ambush their camp at dawn?",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_pay", "Enlist Foederati (-65 Gold)", "-65 Gold · +75 Prestige · -10 Tension", goldDelta = -65.0, prestigeDelta = 75.0, stressDelta = -10),
                    EventOption("opt_mar_ambush", "Lead a Dawn Encirclement", "+95 Prestige · +60 Gold Spoils", goldDelta = 60.0, prestigeDelta = 95.0, requiredStatKey = "martial", requiredStatMin = 13),
                    EventOption("opt_steel", "Hold With Steel & Siegecraft", "+40 Prestige · +12 Dread · +6 Tension", prestigeDelta = 40.0, dreadDelta = 12, stressDelta = 6)
                )
            ),
            // 3. Veteran Champion
            GameEvent(
                uid("evt"), "Veteran Champion Seeks Service", "Military Retinue", "hunt",
                "Outside ${rc.name}, a battle-scarred commander offers his blade to your household guard, claiming he slew three chieftains in the border marches.",
                listOf(player.id),
                listOf(
                    EventOption("opt_hire", "Enlist Him (-40 Gold)", "Adds Champion Knight · +25 Prestige", goldDelta = -40.0, prestigeDelta = 25.0, customAction = "recruit_knight"),
                    EventOption("opt_duel_brave", "Test His Mettle Personally!", "Adds Knight FREE · +55 Prestige · Gain Brave", prestigeDelta = 55.0, stressDelta = -10, requiredTrait = "brave", customAction = "recruit_knight"),
                    EventOption("opt_bless", "Bless His Journey", "+25 Piety", pietyDelta = 25.0)
                )
            ),
            // 4. The Poisoned Chalice at Supper (classic medieval intrigue)
            GameEvent(
                uid("evt"), "A Bitter Drop in the Goblet", "Courtly Intrigue", "intrigue",
                "At the height of supper, a hound licks spilled hippocras from ${rv.titlePrefix} ${rv.firstName}'s table and collapses in agony! The hall freezes in stunned silence.",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_intr_trace", "Trace the Apothecary Quietly", "Owed Favor on ${rv.firstName} · +40 Prestige", prestigeDelta = 40.0, opinionTargetId = rv.id, opinionDelta = -8, requiredStatKey = "intrigue", requiredStatMin = 12, customAction = "grant_hook_on_target"),
                    EventOption("opt_just_trial", "Convene Open Trial of Peers", "+35 Prestige · +20 Opinion · -10 Tension", prestigeDelta = 35.0, opinionTargetId = rv.id, opinionDelta = 20, stressDelta = -10, addTrait = "just"),
                    EventOption("opt_banish_taster", "Replace Every Taster & Trust Nobody", "+12 Dread · Gain Paranoid · +15 Tension", dreadDelta = 12, stressDelta = 15, addTrait = "paranoid")
                )
            ),
            // 5. The Drunken Stag Hunt / Poacher
            GameEvent(
                uid("evt"), "The Poacher in the Royal Chase", "Royal Hunt", "hunt",
                "In the birch woods of ${rc.name}, hounds corner a trembling peasant carrying a fat buck—and a silver brooch belonging to ${rv.firstName}!",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_recruit_poacher", "Hire Him as Your Master Huntsman", "+25 Prestige · -15 Tension · +10 Gold", goldDelta = 10.0, prestigeDelta = 25.0, stressDelta = -15),
                    EventOption("opt_return_brooch", "Return the Brooch with a Smirk", "Minor Favor on ${rv.firstName} · +12 Opinion", opinionTargetId = rv.id, opinionDelta = 12, customAction = "grant_hook_on_target"),
                    EventOption("opt_hang_poacher", "Make an Example Before the Bailiffs", "+16 Dread · +15 Prestige", prestigeDelta = 15.0, dreadDelta = 16, stressDelta = 5)
                )
            ),
            // 6. Rival's Banquet Humiliation (classic medieval court comedy)
            GameEvent(
                uid("evt"), "Fiasco at the Velvet Dais", "Courtly Comedy", "feast",
                "While ${rv.titlePrefix} ${rv.firstName} delivers a pompous toast on ancient bloodlines, a royal mastiff steals the entire roast capon—and drags ${rv.firstName} face-first into the gravy bowl!",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_laugh_loud", "Lead the Whole Hall in Roaring Laughter", "-25 Tension · +35 Prestige · -20 Opinion", prestigeDelta = 35.0, stressDelta = -25, opinionTargetId = rv.id, opinionDelta = -20, customAction = "embarrass_rival"),
                    EventOption("opt_save_dignity", "Offer Your Own Cloak Gracefully", "+28 Opinion · Make Sworn Friend · +30 Prestige", prestigeDelta = 30.0, opinionTargetId = rv.id, opinionDelta = 28, customAction = "make_friend"),
                    EventOption("opt_bards_song", "Commission a Ballad About the Capon", "+50 Prestige · -20 Tension · +10 Dread", prestigeDelta = 50.0, stressDelta = -20, dreadDelta = 10, opinionTargetId = rv.id, opinionDelta = -25)
                )
            ),
            // 7. Forbidden Scroll in the Crypt
            GameEvent(
                uid("evt"), "The Locked Reliquary of ${rc.name}", "$eraLabel Faith", "feast",
                "Masons repairing a collapsed wall beneath the chapel discover a sealed cedar chest stuffed with pre-imperial star charts and controversial apocrypha.",
                listOf(player.id),
                listOf(
                    EventOption("opt_study_scrolls", "Translate & Study in Secret", "+40 Technology Progress · +25 Prestige", prestigeDelta = 25.0, requiredStatKey = "learning", requiredStatMin = 12, customAction = "gain_innovation_boost"),
                    EventOption("opt_deliver_church", "Hand It to the High Clergy", "+85 Piety · +25 Prestige", pietyDelta = 85.0, prestigeDelta = 25.0, stressDelta = -8),
                    EventOption("opt_sell_collector", "Sell Quietly to Foreign Envoys", "+95 Gold · -15 Piety", goldDelta = 95.0, pietyDelta = -15.0)
                )
            ),
            // 8. Mysterious Alchemist
            GameEvent(
                uid("evt"), "The Alchemist Who Promises Gold", "Wonders & Folly", "throne",
                "A velvet-robed scholar smelling faintly of sulfur arrives in ${rc.name}, swearing a crucible of quicksilver and honey will multiply your treasury threefold.",
                listOf(player.id),
                listOf(
                    EventOption("opt_fund_lab", "Fund His Workshop (-50 Gold)", "+35 Technology Progress · +30 Prestige", goldDelta = -50.0, prestigeDelta = 30.0, customAction = "gain_innovation_boost"),
                    EventOption("opt_expose_fraud", "Spot His Sleight-of-Hand Trick!", "+70 Gold (Seized Coin) · +35 Prestige", goldDelta = 70.0, prestigeDelta = 35.0, requiredStatKey = "stewardship", requiredStatMin = 13),
                    EventOption("opt_arrest_alchemist", "Confiscate His Odd Satchel", "+30 Gold · +8 Dread", goldDelta = 30.0, dreadDelta = 8)
                )
            ),
            // 9. Spice Caravel & Guild Windfall
            GameEvent(
                uid("evt"), "Spice Caravel & Guild Windfall", "Mercantile Syndicate", "feast",
                "Merchant captains arrive in ${rc.name} bearing saffron, velvet, and bills of exchange, offering guild patronage if you charter their warehouses.",
                listOf(player.id),
                listOf(
                    EventOption("opt_guild_charter", "Charter Merchant Syndicate", "+75 Gold · +20 Guild Influence · +25 Prestige", goldDelta = 75.0, prestigeDelta = 25.0, customAction = "trade_fair_windfall"),
                    EventOption("opt_tariff_seize", "Collect Immediate Crown Duty", "+65 Gold · +4 Diplomatic Rep · -4 Threat", goldDelta = 65.0, customAction = "boost_rep"),
                    EventOption("opt_arbitrage_tip", "Demand First-Right Bills of Exchange", "+110 Gold · +35 Prestige", goldDelta = 110.0, prestigeDelta = 35.0, requiredStatKey = "stewardship", requiredStatMin = 14)
                )
            ),
            // 10. Wandering Troubadour's Scandal
            GameEvent(
                uid("evt"), "The Troubadour's Scurrilous Verse", "Courtly Drama", "feast",
                "A nimble minstrel performs a roaring ballad at twilight mocking ${rv.titlePrefix} ${rv.firstName}'s supposed secret love affair inside the castle dovecote!",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_encourage_encore", "Toss Him Silver & Ask for Verse Four", "-20 Tension · +40 Prestige · -18 Opinion", prestigeDelta = 40.0, stressDelta = -20, opinionTargetId = rv.id, opinionDelta = -18),
                    EventOption("opt_calm_storm", "Pay Him to Sing About Ancient Heroes Instead", "-25 Gold · +24 Opinion · +35 Prestige", goldDelta = -25.0, prestigeDelta = 35.0, opinionTargetId = rv.id, opinionDelta = 24),
                    EventOption("opt_buy_truth", "Ask the Minstrel Who Paid Him (-20 Gold)", "Favor on ${rv.firstName} · +10 Intrigue Vibe", goldDelta = -20.0, opinionTargetId = rv.id, opinionDelta = -5, customAction = "grant_hook_on_target")
                )
            ),
            // 11. Synods & Scriptorium
            GameEvent(
                uid("evt"), "Synods & Illuminated Scribes", "$eraLabel Faith", "feast",
                "Scholars and clerics petition your court to sponsor parchment codices and cathedral libraries in ${rc.name}.",
                listOf(player.id),
                listOf(
                    EventOption("opt_codex", "Patronize Scriptorium (-55 Gold)", "-55 Gold · +80 Piety · +45 Prestige · -12 Tension", goldDelta = -55.0, pietyDelta = 80.0, prestigeDelta = 45.0, stressDelta = -12),
                    EventOption("opt_zeal_sermon", "Lead the Opening Sermon", "+100 Piety · +30 Prestige", pietyDelta = 100.0, prestigeDelta = 30.0, requiredTrait = "zealous"),
                    EventOption("opt_save", "Reserve Coin for Garrisons", "+30 Gold · +5 Tension", goldDelta = 30.0, stressDelta = 5)
                )
            ),
            // 12. Noble Tournament Dare
            GameEvent(
                uid("evt"), "The Boast in the Tilt-Yard", "Chivalry & Ego", "battle",
                "After three cups of spiced wine, ${rv.titlePrefix} ${rv.firstName} loudly vows to unhorse any man in your realm—glancing straight at your royal saddle!",
                listOf(player.id, rv.id),
                listOf(
                    EventOption("opt_accept_joust", "Accept & Break a Lance!", "+75 Prestige · -18 Tension · +18 Opinion", prestigeDelta = 75.0, stressDelta = -18, opinionTargetId = rv.id, opinionDelta = 18, requiredStatKey = "prowess", requiredStatMin = 12),
                    EventOption("opt_wager_gold", "Wager 40 Gold on Your Champion", "+85 Gold · +25 Prestige", goldDelta = 85.0, prestigeDelta = 25.0, opinionTargetId = rv.id, opinionDelta = -10),
                    EventOption("opt_toast_humble", "Laugh & Toast His Boldness", "+22 Opinion · -12 Tension", stressDelta = -12, opinionTargetId = rv.id, opinionDelta = 22)
                )
            )
        )

        // 13. Coastal Armada Event
        if (coastalCounty != null) {
            events.add(
                GameEvent(
                    uid("evt"), "Greek-Fire Prototype at ${coastalCounty.name}", "Naval Arsenal", "battle",
                    "A refugee shipwright whispers into your ear on the docks of ${coastalCounty.name}: for a purse of silver, he will fit bronze siphons onto a new war-dromon!",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_build_dromon", "Commission the Siphon Dromon (-65 Gold)", "+1 Greek-Fire Dromon · +45 Prestige", goldDelta = -65.0, prestigeDelta = 45.0, customAction = "add_navy_dromon"),
                        EventOption("opt_dromon_learn", "Inspect the Blueprints Yourself", "+35 Technology Progress · +1 Dromon", prestigeDelta = 40.0, requiredStatKey = "learning", requiredStatMin = 13, customAction = "add_navy_dromon"),
                        EventOption("opt_decline_ship", "Stick to Proven Galleys", "+25 Gold", goldDelta = 25.0)
                    )
                )
            )
        }

        // 14. Spouse Intimate / Scheme Event
        if (spouse != null) {
            events.add(
                GameEvent(
                    uid("evt"), "Midnight Whispers With ${spouse.firstName}", "Royal Hearth", "feast",
                    "${spouse.titlePrefix} ${spouse.firstName} intercepts you in the candlelit colonnade carrying a warm goblet and two wildly different ideas for the evening.",
                    listOf(player.id, spouse.id),
                    listOf(
                        EventOption("opt_spouse_love", "Share a Quiet Night Together", "-35 Tension · +28 Opinion · +8 Health", stressDelta = -35, healthDelta = 8, opinionTargetId = spouse.id, opinionDelta = 28),
                        EventOption("opt_spouse_council", "Review Realm Tax Ledgers Together", "+65 Gold · +25 Prestige · +12 Opinion", goldDelta = 65.0, prestigeDelta = 25.0, opinionTargetId = spouse.id, opinionDelta = 12),
                        EventOption("opt_spouse_charm", "Trade Courtly Gossip & Letters", "+40 Prestige · +4 Diplomatic Rep", prestigeDelta = 40.0, opinionTargetId = spouse.id, opinionDelta = 16, customAction = "boost_rep")
                    )
                )
            )
        }

        // 15. Heir Prank / Coming-of-Age Spark
        if (heir != null) {
            events.add(
                GameEvent(
                    uid("evt"), "${heir.firstName} and the Bishop's Mule", "Dynasty Chronicles", "throne",
                    "Scouts burst in laughing: young ${heir.firstName} painted royal stripes onto the visiting bishop's prized mule and rode it straight through the market square of ${rc.name}!",
                    listOf(player.id, heir.id),
                    listOf(
                        EventOption("opt_heir_praise", "Admire the Boldness!", "+40 Prestige · -20 Tension · +20 Opinion", prestigeDelta = 40.0, stressDelta = -20, opinionTargetId = heir.id, opinionDelta = 20),
                        EventOption("opt_heir_study", "Assign Extra History & Law Scrolls", "+35 Technology Progress · +10 Tension", stressDelta = 10, opinionTargetId = heir.id, opinionDelta = -8, customAction = "gain_innovation_boost"),
                        EventOption("opt_heir_apology", "Send Silver to the Bishop (-25 Gold)", "-25 Gold · +65 Piety · +15 Opinion", goldDelta = -25.0, pietyDelta = 65.0, opinionTargetId = heir.id, opinionDelta = 15)
                    )
                )
            )
        }

        // 16. Sworn Rival Duel / Reconciliation
        if (rivalChar != null) {
            events.add(
                GameEvent(
                    uid("evt"), "Crossed Paths With ${rivalChar.firstName}", "Personal Rivalry", "intrigue",
                    "By cruel twist of fate, you and your sworn rival ${rivalChar.titlePrefix} ${rivalChar.firstName} take shelter from a thunderstorm inside the very same roadside inn.",
                    listOf(player.id, rivalChar.id),
                    listOf(
                        EventOption("opt_rival_peace", "Buy a Bottle & Bury the Hatchet", "Ends Rivalry · -30 Tension · +40 Prestige", prestigeDelta = 40.0, stressDelta = -30, opinionTargetId = rivalChar.id, opinionDelta = 45, customAction = "heal_rivalry"),
                        EventOption("opt_rival_mock", "Mock Them Before the Innkeepers", "+45 Prestige · -22 Tension · +12 Dread", prestigeDelta = 45.0, stressDelta = -22, dreadDelta = 12, opinionTargetId = rivalChar.id, opinionDelta = -20, customAction = "embarrass_rival"),
                        EventOption("opt_rival_spy", "Bribe Their Groom for Secret Letters (-30g)", "Owed Favor on ${rivalChar.firstName}", goldDelta = -30.0, opinionTargetId = rivalChar.id, opinionDelta = -10, customAction = "grant_hook_on_target")
                    )
                )
            )
        }

        // 17 & 18. Foreign Sovereign Diplomatic Overtures
        if (foreignSovereign != null) {
            events.add(
                GameEvent(
                    uid("evt"), "Envoy of ${foreignSovereign.titlePrefix} ${foreignSovereign.firstName}", "Foreign Chancery", "throne",
                    "An imperial embassy from ${foreignSovereign.primaryTitle} arrives bearing gilded credentials. They seek royal credit and a pledge of friendship.",
                    listOf(player.id, foreignSovereign.id),
                    listOf(
                        EventOption("opt_lend_king", "Extend 90g Sovereign War Loan", "-90 Gold · Sovereign Loan @12% · +2 Favors", goldDelta = -90.0, prestigeDelta = 30.0, opinionTargetId = foreignSovereign.id, opinionDelta = 22, customAction = "spawn_guild_loan"),
                        EventOption("opt_envoy_favor", "Gift Silver & Seal Friendship (-45 Gold)", "-45 Gold · +2 Favors · +20 Opinion · +5 Rep", goldDelta = -45.0, prestigeDelta = 20.0, opinionTargetId = foreignSovereign.id, opinionDelta = 20, customAction = "grant_favor"),
                        EventOption("opt_envoy_dip", "Dazzle Their Herald (Diplomacy 13+)", "+2 Favors FREE · +50 Prestige · +4 Rep", prestigeDelta = 50.0, opinionTargetId = foreignSovereign.id, opinionDelta = 25, requiredStatKey = "diplomacy", requiredStatMin = 13, customAction = "grant_favor"),
                        EventOption("opt_envoy_dismiss", "Dismiss with Cool Courtesy", "+15 Prestige", prestigeDelta = 15.0, opinionTargetId = foreignSovereign.id, opinionDelta = -10)
                    )
                )
            )
            if (!areAllied(state, player.id, foreignSovereign.id)) {
                events.add(
                    GameEvent(
                        uid("evt"), "Grand Proposal from ${foreignSovereign.primaryTitle}", "Diplomatic Accord", "throne",
                        "Chancellors of ${foreignSovereign.firstName} propose an immediate Treaty of Amity and mutual defense against ambitious rivals.",
                        listOf(player.id, foreignSovereign.id),
                        listOf(
                            EventOption("opt_accept_ally", "Ratify Royal Alliance", "Seals Alliance · +45 Prestige · +4 Rep", prestigeDelta = 45.0, opinionTargetId = foreignSovereign.id, opinionDelta = 18, customAction = "form_envoy_alliance"),
                            EventOption("opt_demand_favor", "Request Pledge of Service Instead", "+2 Diplomatic Favors · +20 Prestige", prestigeDelta = 20.0, opinionTargetId = foreignSovereign.id, opinionDelta = 6, customAction = "grant_favor"),
                            EventOption("opt_gift_relic_ref", "Trade Rare Gifts & Scholars", "+1 Relic · +15 Opinion · -35 Gold", goldDelta = -35.0, opinionTargetId = foreignSovereign.id, opinionDelta = 15, customAction = "grant_artifact")
                        )
                    )
                )
            }
        }
        events.addAll(
            listOf(
                GameEvent(
                    uid("evt"), "The Sword-Forged Throne of Petitions", "Imperial Audience", "iron_throne",
                    "Torchlight dances over gilded banners in the audience hall of ${rc.name}. Rival barons clash over ancestral grazing rights while ${rv.firstName} waits to see whether your word bends to gold or iron.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_h_iron_law", "Rule Strictly by Ancient Charter & Seal", "+85 Prestige · +10 Dread · -10 Tension", prestigeDelta = 85.0, dreadDelta = 10, stressDelta = -10, icon = "scale"),
                        EventOption("opt_h_iron_gold", "Sell Royal Arbitration Charters", "+125 Gold · -10 Opinion", goldDelta = 125.0, opinionTargetId = rv.id, opinionDelta = -10, icon = "coins")
                    ),
                    flavorQuote = "A sovereign sits softly only when rivals forget the weight of iron beneath the velvet.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Siege-Fire Over the Harbor Citadel", "Siege Warfare", "dragon_fire",
                    "An ambitious engineer unveils sealed bronze siphons before your marshals at ${rc.name}, boasting they can hurl unquenchable liquid flame across harbor booms and siege walls.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_fire_fund", "Finance the Arsenal (-75 Gold)", "-75 Gold · +115 Prestige · +16 Dread", goldDelta = -75.0, prestigeDelta = 115.0, dreadDelta = 16, icon = "flame"),
                        EventOption("opt_h_fire_ban", "Forbid Such Infernal Weapons Before the Clergy", "+90 Piety · +30 Prestige · -12 Tension", pietyDelta = 90.0, prestigeDelta = 30.0, stressDelta = -12, icon = "cross")
                    ),
                    flavorQuote = "Naphtha and pitch turn proud stone towers into roaring beacons visible three leagues out.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Blizzard at the Frozen March Fortress", "Winter Frontier", "winter_wall",
                    "Heavy gales bury the mountain pass guarding ${rc.name}. Frostbitten sentries plead for firewood, wolf pelts, and relief spears before raiders strike through the drift.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_win_sup", "Dispatch Supply Wagons & Rangers (-55 Gold)", "-55 Gold · +85 Prestige · New Champion", goldDelta = -55.0, prestigeDelta = 85.0, customAction = "recruit_knight", icon = "shield"),
                        EventOption("opt_h_win_hold", "Command the Garrison to Endure Until Thaw", "+45 Prestige · +12 Dread · +6 Tension", prestigeDelta = 45.0, dreadDelta = 12, stressDelta = 6, icon = "swords")
                    ),
                    flavorQuote = "Snow silences hooves—until the sentry torch blinks out upon the parapet."
                ),
                GameEvent(
                    uid("evt"), "Chains & Confessions in the Oubliette", "High Justice", "dungeon_trial",
                    "A captured conspirator linked to ${rv.firstName} sits shackled beneath ${rc.name}. Your torturer sharpens iron tongs while the bishop counsels mercy.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_h_dng_hook", "Extract Signed Letters Implicating Allies", "Gain Strong Hook · +16 Dread", dreadDelta = 16, customAction = "gain_hook", icon = "eye"),
                        EventOption("opt_h_dng_mercy", "Grant Clemency Upon a Solemn Oath", "+75 Piety · +22 Opinion · -14 Tension", pietyDelta = 75.0, opinionTargetId = rv.id, opinionDelta = 22, stressDelta = -14, icon = "heart")
                    ),
                    flavorQuote = "Down where daylight never reaches, proud dukes remember the softness of parchment."
                ),
                GameEvent(
                    uid("evt"), "Tempest & War-Galleys Off the Cliffs", "Naval Campaign", "storm_fleet",
                    "A howling squall scatters merchant cogs and escort galleys beneath the sea cliffs of ${rc.name}. Lighthouse braziers burn low as salvagers rush toward the foaming rocks.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_flt_save", "Launch Harbor Longboats to Save the Fleet (-45 Gold)", "-45 Gold · +95 Prestige · +1 Capital Dev", goldDelta = -45.0, prestigeDelta = 95.0, customAction = "develop_capital", icon = "compass"),
                        EventOption("opt_h_flt_loot", "Claim Royal Salvage Rights", "+130 Gold · +8 Dread · -20 Piety", goldDelta = 130.0, dreadDelta = 8, pietyDelta = -20.0, icon = "coins")
                    ),
                    flavorQuote = "No captain commands the wind—only the courage of the oarsmen at his benches.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Midnight Council Over the Map Table", "War Strategy", "war_council",
                    "By sputtering tallow light, your marshal and ${rv.firstName} debate whether to fortify hill castles around ${rc.name} or push scouts boldly across the border.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_h_war_bold", "Approve the Bold Cavalry Sweep", "Martial 10+ · +105 Prestige · +10 Dread", prestigeDelta = 105.0, dreadDelta = 10, requiredStatKey = "martial", requiredStatMin = 10, icon = "swords"),
                        EventOption("opt_h_war_frd", "Praise ${rv.firstName}’s Counsel", "+25 Opinion · New Friend · +45 Prestige", opinionTargetId = rv.id, opinionDelta = 25, prestigeDelta = 45.0, customAction = "make_friend", icon = "handshake")
                    ),
                    flavorQuote = "Fortune favors the marshal who counts forage wagons before sharpening lances."
                ),
                GameEvent(
                    uid("evt"), "The Plague Physician’s Beak Mask", "Pestilence", "plague",
                    "A traveling leech in waxed leather urges quarantine herbs and boiling vinegar across the fever-struck alleys of ${rc.name}.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_plg_pay", "Fund Herbalists & Quarantines (-55 Gold)", "-55 Gold · +10 Health · +40 Piety", goldDelta = -55.0, healthDelta = 10, pietyDelta = 40.0, icon = "heart"),
                        EventOption("opt_h_plg_pray", "Order Penitential Processions", "+75 Piety · -12 Tension", pietyDelta = 75.0, stressDelta = -12, icon = "cross")
                    ),
                    flavorQuote = "When bells toll past dusk, silver buys only vinegar and distance."
                ),
                GameEvent(
                    uid("evt"), "Pilgrims & Armed Banners at the Gate", "Sacred March", "crusade",
                    "Zealous pilgrims gather outside ${rc.name} behind fluttering crosses and banners, pleading for guides and silver alms.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_cru_bless", "Sponsor Their Escort (-50 Gold)", "-50 Gold · +95 Piety · +60 Prestige", goldDelta = -50.0, pietyDelta = 95.0, prestigeDelta = 60.0, icon = "cross"),
                        EventOption("opt_h_cru_hire", "Enlist Their Veteran Captain", "+55 Prestige · New Champion", prestigeDelta = 55.0, customAction = "recruit_knight", icon = "swords")
                    ),
                    flavorQuote = "Every sacred vow begins with dust on a sandal and iron at a hip."
                ),
                GameEvent(
                    uid("evt"), "The Silk Caravan Bazaar", "Commerce", "trade",
                    "Camels laden with indigo, amber, and damask silk camp outside ${rc.name}, drawing buyers from three neighboring duchies.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_trd_tax", "Levy Fair Market Tolls", "+120 Gold · +25 Prestige", goldDelta = 120.0, prestigeDelta = 25.0, icon = "coins"),
                        EventOption("opt_h_trd_dev", "Expand Stone Arcade Stalls (-45 Gold)", "-45 Gold · +1 Capital Dev · +50 Prestige", goldDelta = -45.0, prestigeDelta = 50.0, customAction = "develop_capital", icon = "compass")
                    ),
                    flavorQuote = "A wise prince profits twice: once from the road, and twice from the scales."
                ),
                GameEvent(
                    uid("evt"), "The Grand Joust & Broken Lances", "Royal Tourney", "tourney",
                    "Heralds proclaim a week of feasting and melee combat outside ${rc.name}, drawing the finest knights in the realm.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_h_trn_host", "Award Golden Spurs to the Champion (-50 Gold)", "-50 Gold · +120 Prestige · +20 Opinion", goldDelta = -50.0, prestigeDelta = 120.0, opinionTargetId = rv.id, opinionDelta = 20, stressDelta = -18, icon = "crown"),
                        EventOption("opt_h_trn_duel", "Ride the Lists Yourself", "Prowess 11+ · +135 Prestige · Brave Trait", prestigeDelta = 135.0, addTrait = "brave", requiredStatKey = "prowess", requiredStatMin = 11, icon = "swords")
                    ),
                    flavorQuote = "Splintered ash buys more songs than a hundred dry charters."
                ),
                GameEvent(
                    uid("evt"), "Blazing Comet Above the Belfry", "Celestial Omen", "omen",
                    "Astronomers climb the watchtower of ${rc.name} as a fiery tail splits the midnight heavens.",
                    listOf(player.id),
                    listOf(
                        EventOption("opt_h_omn_sch", "Fund Star Charts & Observatories", "Learning 10+ · +1 Capital Dev · +70 Prestige", prestigeDelta = 70.0, requiredStatKey = "learning", requiredStatMin = 10, customAction = "develop_capital", icon = "feather"),
                        EventOption("opt_h_omn_rite", "Lead Fast & Solemn Prayer", "+95 Piety · -14 Tension", pietyDelta = 95.0, stressDelta = -14, icon = "sparkles")
                    ),
                    flavorQuote = "The sky writes no king’s name—yet every court insists it reads its own.", isRare = true
                ),
                GameEvent(
                    uid("evt"), "Anointing of the Sacred Regalia", "Coronation", "coronation",
                    "Goldsmiths present a freshly jeweled diadem and ceremonial scepter before your court at ${rc.name}.",
                    listOf(player.id, rv.id),
                    listOf(
                        EventOption("opt_h_cor_wear", "Wear It in Grand Procession", "+110 Prestige · +65 Piety · +12 Opinion", prestigeDelta = 110.0, pietyDelta = 65.0, opinionTargetId = rv.id, opinionDelta = 12, icon = "crown"),
                        EventOption("opt_h_cor_mint", "Melt Excess Gold for Royal Coinage", "+115 Gold · +35 Prestige", goldDelta = 115.0, prestigeDelta = 35.0, icon = "coins")
                    ),
                    flavorQuote = "Splendor steadies fearful vassals when steel alone grows weary."
                )
            )
        )
        return events.random()
    }

    fun resolveEventOption(prev: GameState, eventId: String, option: EventOption): GameState {
        var state = prev.copy(pendingEvents = prev.pendingEvents.filter { it.id != eventId })
        val player = state.characters[state.playerId] ?: return state

        var nextTraits = player.traits
        if (option.addTrait != null && option.addTrait !in nextTraits) nextTraits = nextTraits + option.addTrait
        if (option.removeTrait != null) nextTraits = nextTraits.filter { it != option.removeTrait }

        val cm = state.characters.toMutableMap()
        cm[player.id] = player.copy(
            gold = round1(player.gold + option.goldDelta),
            prestige = max(0.0, round1(player.prestige + option.prestigeDelta)),
            piety = if (prev.noFaithSystem) 0.0 else max(0.0, round1(player.piety + option.pietyDelta)),
            dread = clamp(player.dread + option.dreadDelta, 0, 100),
            stress = clamp(player.stress + option.stressDelta, 0, 300),
            health = clamp(player.health + option.healthDelta, 1, 100),
            traits = nextTraits
        )
        if (option.opinionTargetId != null && option.opinionDelta != 0) {
            cm[option.opinionTargetId]?.let { tgt ->
                val ov = tgt.opinionOverrides.toMutableMap()
                ov[player.id] = clamp((ov[player.id] ?: 0) + option.opinionDelta, -100, 100)
                cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            }
        }
        state = state.copy(characters = cm)

        when (option.customAction) {
            "recruit_knight" -> {
                val kId = uid("char")
                val name = listOf("Flavius Aetius", "Gaius Marcellinus", "Valerius Maximus", "Ardashir", "Godfrey de Bouillon", "Roger de Montgomery").random()
                val kMap = state.characters.toMutableMap()
                kMap[kId] = Character(
                    kId, name, "Sir", player.dynastyId, "male", 24 + Random.nextInt(10), 90, true, rank = "Baron",
                    primaryTitle = "Sworn Household Commander", liegeId = player.id, capitalCountyId = player.capitalCountyId,
                    culture = player.culture, faith = player.faith, traits = listOf("brave", "scarred"),
                    baseStats = Attributes(6, 12, 5, 5, 5, 16), gold = 15.0, prestige = 60.0, piety = 30.0, dread = 8,
                    opinionOverrides = mapOf(player.id to 35)
                )
                state = state.copy(characters = kMap)
            }
            "faction_concede", "faction_concede_liberty", "faction_concede_claimant" -> {
                val drop = if (option.customAction == "faction_concede_claimant") 2 else 1
                val nextAuth = max(1, state.crownAuthority - drop)
                val fm = state.factions.toMutableMap()
                val key = if (option.customAction == "faction_concede_claimant") "fac_claimant" else "fac_liberty"
                fm[key]?.let { fm[key] = it.copy(discontent = 10) }
                state = state.copy(crownAuthority = nextAuth, factions = fm)
            }
            "faction_concede_independence" -> {
                val fm = state.factions.toMutableMap()
                val fac = fm["fac_independence"]
                val cm2 = state.characters.toMutableMap()
                val freedNames = ArrayList<String>()
                if (fac != null) {
                    for (mid in fac.memberIds) {
                        cm2[mid]?.let { m ->
                            cm2[mid] = m.copy(liegeId = null)
                            freedNames.add(m.firstName)
                        }
                    }
                    fm["fac_independence"] = fac.copy(memberIds = emptyList(), discontent = 0)
                }
                val chr = listOf(ChronicleEntry(uid("chr"), state.year, state.month, "Conceded independence to ${freedNames.joinToString(", ").ifBlank { "rebellious vassals" }}.", "realm")) + state.chronicle
                state = state.copy(characters = cm2, factions = fm, chronicle = chr.take(140))
            }
            "faction_defy", "faction_defy_liberty", "faction_defy_independence", "faction_defy_claimant" -> {
                val fKey = when (option.customAction) {
                    "faction_defy_independence" -> "fac_independence"
                    "faction_defy_claimant" -> "fac_claimant"
                    else -> "fac_liberty"
                }
                val fac = state.factions[fKey]
                val leaderId = fac?.memberIds?.firstOrNull()
                if (leaderId != null) {
                    val cap = state.characters[leaderId]?.capitalCountyId ?: state.counties.keys.first()
                    val wId = uid("war")
                    val wm = state.wars.toMutableMap()
                    wm[wId] = War(wId, "${fac.name} Rebellion War", leaderId, player.id, fac.type, cap, 0, state.year)
                    state = state.copy(wars = wm)
                }
            }
            "make_friend" -> option.opinionTargetId?.let { tid ->
                val cm2 = state.characters.toMutableMap()
                val p2 = cm2[player.id]!!
                val t2 = cm2[tid]
                if (t2 != null) {
                    cm2[p2.id] = p2.copy(friendIds = (p2.friendIds + tid).distinct())
                    cm2[tid] = t2.copy(friendIds = (t2.friendIds + p2.id).distinct())
                    state = state.copy(characters = cm2)
                }
            }
            "grant_artifact" -> {
                val artId = uid("art")
                val am = state.artifacts.toMutableMap()
                am[artId] = Artifact(artId, "Illuminated Sovereign Regalia", "regalia", "masterwork", "Gilded royal emblem crafted at court.", player.id, mapOf("diplomacy" to 2, "stewardship" to 2), 0.4, 5)
                val dm = state.dynasties.toMutableMap()
                dm[player.dynastyId]?.let { dm[player.dynastyId] = it.copy(renown = it.renown + 25) }
                state = state.copy(artifacts = am, dynasties = dm)
            }
            "develop_capital" -> player.capitalCountyId?.let { capId ->
                val cntMap = state.counties.toMutableMap()
                cntMap[capId]?.let { cntMap[capId] = it.copy(development = min(50, it.development + 1), control = min(100, it.control + 5)) }
                state = state.copy(counties = cntMap)
            }
            "gain_hook" -> {
                val targetId = option.opinionTargetId
                    ?: state.characters.values.firstOrNull { it.isAlive && it.id != player.id && it.liegeId == player.id }?.id
                    ?: state.characters.values.firstOrNull { it.isAlive && it.id != player.id }?.id
                if (targetId != null) {
                    val hkId = uid("hk")
                    val hm = state.hooks.toMutableMap()
                    hm[hkId] = Hook(hkId, player.id, targetId, "strong", "Uncovered secret leverage at court")
                    state = state.copy(hooks = hm)
                }
            }
            "make_rival" -> option.opinionTargetId?.let { tid ->
                val cm2 = state.characters.toMutableMap()
                val p2 = cm2[player.id]!!
                val t2 = cm2[tid]
                if (t2 != null) {
                    cm2[p2.id] = p2.copy(rivalIds = (p2.rivalIds + tid).distinct())
                    cm2[tid] = t2.copy(rivalIds = (t2.rivalIds + p2.id).distinct())
                    state = state.copy(characters = cm2)
                }
            }
            "abdicate_to_heir" -> {
                if (getSuccessionHeir(state, player.id) != null) {
                    state = killCharacter(state, player.id, "Abdication Under Burden of Crown")
                }
            }
            "grant_favor" -> option.opinionTargetId?.let { tid ->
                val favs = state.diplomaticFavors.toMutableMap()
                favs[tid] = (favs[tid] ?: 0) + 2
                state = state.copy(
                    diplomaticFavors = favs,
                    diplomaticReputation = clamp(state.diplomaticReputation + 5, 0, 100)
                )
            }
            "spawn_guild_loan" -> option.opinionTargetId?.let { tid ->
                val lid = uid("loan")
                val lm = state.loans.toMutableMap()
                lm[lid] = MerchantLoan(
                    id = lid,
                    lenderId = player.id,
                    borrowerId = tid,
                    lenderName = "${player.titlePrefix} ${player.firstName}",
                    principal = 90.0,
                    monthlyInterest = 2.4,
                    monthsRemaining = 36,
                    isPlayerLender = true
                )
                val favs = state.diplomaticFavors.toMutableMap()
                favs[tid] = (favs[tid] ?: 0) + 1
                val cm2 = state.characters.toMutableMap()
                cm2[tid]?.let { t -> cm2[tid] = t.copy(gold = round1(t.gold + 90.0)) }
                state = state.copy(loans = lm, diplomaticFavors = favs, characters = cm2)
            }
            "boost_rep" -> {
                state = state.copy(
                    diplomaticReputation = clamp(state.diplomaticReputation + 4, 0, 100),
                    infamy = clamp(state.infamy - 4, 0, 100)
                )
            }
            "trade_fair_windfall" -> {
                val gm = state.guildInfluence.toMutableMap()
                val topGuild = GameCatalogs.TRADE_GUILDS.random().id
                gm[topGuild] = min(100, (gm[topGuild] ?: 0) + 20)
                state = state.copy(guildInfluence = gm)
            }
            "form_envoy_alliance" -> option.opinionTargetId?.let { tid ->
                if (!areAllied(state, player.id, tid)) {
                    val am = state.alliances.toMutableMap()
                    val aid = uid("ally")
                    val tgt = state.characters[tid]
                    am[aid] = Alliance(aid, player.id, tid, "Envoy-Ratified Royal Alliance with ${tgt?.firstName ?: "Crown"}", state.year, "alliance")
                    state = state.copy(alliances = am, diplomaticReputation = clamp(state.diplomaticReputation + 4, 0, 100))
                }
            }
            "grant_hook_on_target" -> option.opinionTargetId?.let { tid ->
                val hkId = uid("hook")
                val hm = state.hooks.toMutableMap()
                val tgt = state.characters[tid]
                hm[hkId] = Hook(hkId, player.id, tid, "strong", "Compromising courtly leverage over ${tgt?.firstName ?: "noble"}")
                state = state.copy(hooks = hm)
            }
            "gain_innovation_boost" -> {
                val fasc = getActiveFascinationId(state)
                if (fasc.isNotBlank()) {
                    var unlocked = getUnlockedInnovations(state)
                    var nextProg = state.innovationProgress + 35
                    var nextFasc = fasc
                    if (nextProg >= 100) {
                        unlocked = if (fasc in unlocked) unlocked else unlocked + fasc
                        nextProg = 0
                        nextFasc = GameCatalogs.INNOVATIONS.find { it.id !in unlocked && it.minYear <= state.year }?.id ?: ""
                    }
                    state = state.copy(unlockedInnovations = unlocked, activeFascinationId = nextFasc, innovationProgress = nextProg)
                }
            }
            "add_navy_dromon" -> {
                val (sFleet, fl) = RealmMilitaryActions.ensurePlayerFleet(state)
                if (fl != null) {
                    val fm = sFleet.fleets.toMutableMap()
                    fm[fl.id] = fl.copy(dromons = fl.dromons + 1)
                    state = sFleet.copy(fleets = fm)
                } else {
                    state = sFleet
                }
            }
            "heal_rivalry" -> option.opinionTargetId?.let { tid ->
                val cm2 = state.characters.toMutableMap()
                val p2 = cm2[player.id]
                val t2 = cm2[tid]
                if (p2 != null && t2 != null) {
                    cm2[p2.id] = p2.copy(rivalIds = p2.rivalIds.filter { it != tid })
                    cm2[tid] = t2.copy(rivalIds = t2.rivalIds.filter { it != p2.id })
                    state = state.copy(characters = cm2, diplomaticReputation = clamp(state.diplomaticReputation + 4, 0, 100))
                }
            }
            "embarrass_rival" -> option.opinionTargetId?.let { tid ->
                val cm2 = state.characters.toMutableMap()
                cm2[tid]?.let { t2 ->
                    cm2[tid] = t2.copy(prestige = max(0.0, t2.prestige - 65.0))
                }
                state = state.copy(characters = cm2)
            }
        }
        return state
    }
}
