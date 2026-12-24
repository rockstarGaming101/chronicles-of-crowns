package com.chronicleofcrowns.game.engine

import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.SimulationEngine.areAllied
import com.chronicleofcrowns.game.engine.SimulationEngine.clamp
import com.chronicleofcrowns.game.engine.SimulationEngine.computeRouteMonthlyProfit
import com.chronicleofcrowns.game.engine.SimulationEngine.evaluateDiplomaticAction
import com.chronicleofcrowns.game.engine.SimulationEngine.getActiveTruce
import com.chronicleofcrowns.game.engine.SimulationEngine.getAllVassals
import com.chronicleofcrowns.game.engine.SimulationEngine.getDirectCounties
import com.chronicleofcrowns.game.engine.SimulationEngine.getEffectiveStats
import com.chronicleofcrowns.game.engine.SimulationEngine.getOpinion
import com.chronicleofcrowns.game.engine.SimulationEngine.getPlayerTradeNetworkMetrics
import com.chronicleofcrowns.game.engine.SimulationEngine.getRankOrder
import com.chronicleofcrowns.game.engine.SimulationEngine.getRealmCounties
import com.chronicleofcrowns.game.engine.SimulationEngine.getRealmSummary
import com.chronicleofcrowns.game.engine.SimulationEngine.getTopLiegeId
import com.chronicleofcrowns.game.engine.SimulationEngine.hasActiveHookOn
import com.chronicleofcrowns.game.engine.SimulationEngine.hasDefensivePact
import com.chronicleofcrowns.game.engine.SimulationEngine.hasEmbargoBetween
import com.chronicleofcrowns.game.engine.SimulationEngine.hasNonAggressionPact
import com.chronicleofcrowns.game.engine.SimulationEngine.hasTradeCharter
import com.chronicleofcrowns.game.engine.SimulationEngine.hasWardExchange
import com.chronicleofcrowns.game.engine.SimulationEngine.isSubjectOf
import com.chronicleofcrowns.game.engine.SimulationEngine.round1
import com.chronicleofcrowns.game.engine.SimulationEngine.uid
import com.chronicleofcrowns.game.model.*
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.random.Random

object DiplomacyTradeCheats {

    // =========================================================================
    // DIPLOMACY OVERHAUL
    // =========================================================================

    fun setDiplomaticStance(prev: GameState, stance: String): GameState {
        if (prev.diplomaticStance == stance) return prev
        val label = when (stance) {
            "conciliatory" -> "Conciliatory Envoys (+10 Foreign Opinion, +0.25 Piety/mo)"
            "mercantile" -> "Mercantile Charters (+18% Trade Income, +12 Charter Acceptance)"
            else -> "Bellicose Sovereignty (+0.6 Prestige/mo, -8 Foreign Opinion)"
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Chancery adopted Diplomatic Stance: $label.", "diplomacy")) + prev.chronicle
        return prev.copy(diplomaticStance = stance, chronicle = chr.take(140))
    }

    fun hostDiplomaticCongress(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (prev.congressCooldown > 0 || p.gold < 75) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(
            gold = round1(p.gold - 75.0),
            prestige = p.prestige + 95.0,
            stress = max(0, p.stress - 15)
        )
        var improved = 0
        for ((cid, c) in prev.characters) {
            if (!c.isAlive || cid == p.id || c.liegeId != null || c.rank == "Baron") continue
            val ov = c.opinionOverrides.toMutableMap()
            ov[p.id] = clamp((ov[p.id] ?: 0) + 12, -100, 100)
            cm[cid] = c.copy(opinionOverrides = ov)
            improved++
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} hosted an International Diplomatic Congress at ${prev.counties[p.capitalCountyId]?.name ?: "Court"}, raising esteem with $improved sovereigns.", "diplomacy")) + prev.chronicle
        return prev.copy(
            characters = cm,
            congressCooldown = 24,
            diplomaticReputation = clamp(prev.diplomaticReputation + 8, 0, 100),
            infamy = max(0, prev.infamy - 10),
            chronicle = chr.take(140)
        )
    }

    fun formAlliance(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.id == p.id || areAllied(prev, p.id, tgt.id)) return prev
        val ev = evaluateDiplomaticAction(prev, "alliance", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val am = prev.alliances.toMutableMap()
        val aId = uid("ally")
        am[aId] = Alliance(aId, p.id, tgt.id, "Sworn dynastic alliance", prev.year, "alliance")

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige + 40.0)
        val ov = tgt.opinionOverrides.toMutableMap()
        ov[p.id] = clamp((ov[p.id] ?: 0) + 15, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)

        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} and ${tgt.firstName} sealed a Sworn Military Alliance.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, alliances = am, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun breakAlliance(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        val toRemove = prev.alliances.values.filter {
            (it.memberAId == p.id && it.memberBId == targetId) || (it.memberAId == targetId && it.memberBId == p.id)
        }.map { it.id }.toSet()
        if (toRemove.isEmpty()) return prev

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = max(0.0, p.prestige - 65.0))
        val ov = tgt.opinionOverrides.toMutableMap()
        ov[p.id] = clamp((ov[p.id] ?: 0) - 35, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} dissolved diplomatic treaties with ${tgt.firstName} (-12 Rep, +8 Threat).", "diplomacy")) + prev.chronicle
        return prev.copy(
            characters = cm,
            alliances = prev.alliances.filterKeys { it !in toRemove },
            diplomaticReputation = clamp(prev.diplomaticReputation - 12, 0, 100),
            infamy = clamp(prev.infamy + 8, 0, 100),
            chronicle = chr.take(140)
        )
    }

    fun signNonAggressionPact(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 25 || hasNonAggressionPact(prev, p.id, tgt.id)) return prev
        val am = prev.alliances.toMutableMap()
        val id = uid("nap")
        am[id] = Alliance(id, p.id, tgt.id, "Ten-Year Non-Aggression Pact", prev.year, "non_aggression", prev.year + 10)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 25.0), prestige = p.prestige + 25.0)
        val ov = tgt.opinionOverrides.toMutableMap()
        ov[p.id] = clamp((ov[p.id] ?: 0) + 12, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Signed a 10-year Non-Aggression Pact with ${tgt.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, alliances = am, chronicle = chr.take(140))
    }

    fun formDefensivePact(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || hasDefensivePact(prev, p.id, tgt.id)) return prev
        val ev = evaluateDiplomaticAction(prev, "defensive_pact", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val am = prev.alliances.toMutableMap()
        val id = uid("def")
        am[id] = Alliance(id, p.id, tgt.id, "Mutual Defensive Pact", prev.year, "defensive_pact", prev.year + 12)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige + 30.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 14, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Formed a 12-year Defensive Pact with ${tgt.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, alliances = am, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun guaranteeIndependence(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.liegeId != null || p.prestige < 30) return prev
        val existing = prev.guarantees.values.find { it.guarantorId == p.id && it.protectedId == tgt.id }
        val gm = prev.guarantees.toMutableMap()
        val cm = prev.characters.toMutableMap()
        val chr = prev.chronicle.toMutableList()

        if (existing != null) {
            gm.remove(existing.id)
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 18, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Withdrew protection guarantee over ${tgt.firstName}.", "diplomacy"))
        } else {
            val gid = uid("guar")
            gm[gid] = DefensiveGuarantee(gid, p.id, tgt.id, prev.year)
            cm[p.id] = p.copy(prestige = p.prestige - 30.0)
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 22, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} proclaimed a Sovereign Guarantee of ${tgt.firstName}.", "diplomacy"))
        }
        return prev.copy(characters = cm, guarantees = gm, chronicle = chr.take(140))
    }

    fun signTradeCharter(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 35 || hasTradeCharter(prev, p.id, tgt.id)) return prev
        val ev = evaluateDiplomaticAction(prev, "trade_charter", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val am = prev.alliances.toMutableMap()
        val id = uid("tc")
        am[id] = Alliance(id, p.id, tgt.id, "Commercial Trade Charter (+1.8g/mo)", prev.year, "trade_charter", prev.year + 15)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 35.0), prestige = p.prestige + 25.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 16, -100, 100)
        cm[tgt.id] = tgt.copy(gold = round1(tgt.gold + 20.0), opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Signed a 15-year Trade Charter with ${tgt.firstName}.", "trade")) + prev.chronicle
        return prev.copy(characters = cm, alliances = am, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun toggleTradeEmbargo(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.id == p.id) return prev

        val existing = prev.tradeEmbargoes.values.find { it.imposerId == p.id && it.targetId == tgt.id }
        val em = prev.tradeEmbargoes.toMutableMap()
        val cm = prev.characters.toMutableMap()
        val chr = prev.chronicle.toMutableList()
        val rm = prev.tradeRoutes.toMutableMap()

        if (existing != null) {
            em.remove(existing.id)
            for ((rid, r) in rm) {
                val dest = prev.counties[r.destCountyId]
                if (dest != null && getTopLiegeId(prev, dest.holderId) == tgt.id) {
                    rm[rid] = r.copy(disrupted = false)
                }
            }
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Lifted royal trade embargo against ${tgt.firstName}.", "trade"))
        } else {
            val eid = uid("emb")
            em[eid] = TradeEmbargo(eid, p.id, tgt.id, prev.year)
            cm[p.id] = p.copy(prestige = p.prestige + 15.0)
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 35, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            for ((rid, r) in rm) {
                val dest = prev.counties[r.destCountyId]
                if (dest != null && getTopLiegeId(prev, dest.holderId) == tgt.id) {
                    rm[rid] = r.copy(disrupted = true)
                }
            }
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Proclaimed a Trade Embargo shutting realm ports to ${tgt.firstName}'s merchants!", "trade"))
        }
        return prev.copy(characters = cm, tradeEmbargoes = em, tradeRoutes = rm, chronicle = chr.take(140))
    }

    fun demandHostage(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.prestige < 40) return prev
        val ev = evaluateDiplomaticAction(prev, "demand_hostage", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = (if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks).toMutableMap()
        val hkId = uid("hook")
        hooksMap[hkId] = Hook(hkId, p.id, tgt.id, "strong", "High-born court hostage guarding peace")

        val am = prev.alliances.toMutableMap()
        val napId = uid("nap")
        am[napId] = Alliance(napId, p.id, tgt.id, "Hostage Peace Surety", prev.year, "non_aggression", prev.year + 10)

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 40.0, dread = clamp(p.dread + 8, 0, 100))
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 18, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)

        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.firstName} surrendered a noble hostage to ${p.firstName}'s court (+Owed Favor & 10-Yr Peace).", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, hooks = hooksMap, alliances = am, chronicle = chr.take(140))
    }

    fun negotiateBorderCountyPurchase(prev: GameState, targetId: String, countyId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (getTopLiegeId(prev, county.holderId) != tgt.id || p.gold < 260) return prev
        val ev = evaluateDiplomaticAction(prev, "purchase_county", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 260.0), prestige = p.prestige + 45.0)
        cm[tgt.id] = tgt.copy(gold = round1(tgt.gold + 260.0))
        val cntMap = prev.counties.toMutableMap()
        cntMap[countyId] = county.copy(holderId = p.id, control = 85)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Border Charter! ${p.firstName} purchased ${county.name} from ${tgt.firstName} for 260 gold.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun brokerForeignPeace(prev: GameState, warId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val war = prev.wars[warId] ?: return prev
        if (war.attackerId == p.id || war.defenderId == p.id || p.gold < 65 || p.prestige < 50) return prev
        val stats = getEffectiveStats(prev, p.id)
        if (stats.diplomacy < 9 && !prev.cheatYesman) return prev

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 65.0), prestige = p.prestige + 90.0, piety = p.piety + 40.0)
        cm[war.attackerId]?.let { a ->
            val ov = a.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 18, -100, 100)
            cm[a.id] = a.copy(opinionOverrides = ov)
        }
        cm[war.defenderId]?.let { d ->
            val ov = d.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 18, -100, 100)
            cm[d.id] = d.copy(opinionOverrides = ov)
        }
        val tm = prev.truces.toMutableMap()
        val tid = uid("truce")
        tm[tid] = Truce(tid, war.attackerId, war.defenderId, prev.year + 6)
        val cntMap = prev.counties.toMutableMap()
        for ((cid, c) in prev.counties) {
            if (c.occupiedByWarId == warId) cntMap[cid] = c.copy(occupiedByWarId = null, occupiedByRulerId = null)
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} brokered Peace of mediation ending ${war.name}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, truces = tm, counties = cntMap, wars = prev.wars.filterKeys { it != warId }, chronicle = chr.take(140))
    }

    fun sponsorRivalRebels(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 95) return prev
        val tgtVassal = getAllVassals(prev, tgt.id).firstOrNull()
        val targetCap = tgtVassal?.capitalCountyId ?: getRealmCounties(prev, tgt.id).lastOrNull()?.id ?: return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 95.0), dread = clamp(p.dread + 6, 0, 100))
        val wm = prev.wars.toMutableMap()
        val wid = uid("war")
        val rebelLeader = tgtVassal?.id ?: p.id
        wm[wid] = War(wid, "Sponsored Uprising in ${tgt.primaryTitle}", rebelLeader, tgt.id, "liberty", targetCap, 18, prev.year)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Clandestine silver sparked armed revolt across ${tgt.firstName}'s borders.", "intrigue")) + prev.chronicle
        return prev.copy(characters = cm, wars = wm, chronicle = chr.take(140))
    }

    fun exchangeWards(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.prestige < 20 || hasWardExchange(prev, p.id, tgt.id)) return prev
        val am = prev.alliances.toMutableMap()
        val id = uid("ward")
        am[id] = Alliance(id, p.id, tgt.id, "Royal Ward Fostering", prev.year, "ward_exchange", prev.year + 10)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 20.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 18, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Royal wards were exchanged between ${p.firstName} and ${tgt.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, alliances = am, chronicle = chr.take(140))
    }

    fun offerVassalization(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.liegeId != null || getRankOrder(tgt.rank) >= getRankOrder(p.rank)) return prev
        val ev = evaluateDiplomaticAction(prev, "vassalization", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige + 75.0)
        cm[tgt.id] = tgt.copy(liegeId = p.id)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.titlePrefix} ${tgt.firstName} swore fealty as a vassal of ${p.firstName}!", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun demandTribute(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.liegeId != null) return prev
        if (prev.tributaries.values.any { it.suzerainId == p.id && it.tributaryId == tgt.id }) return prev
        val ev = evaluateDiplomaticAction(prev, "tribute", targetId, useHook)
        if (!ev.willAccept) return prev

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val tribGold = when (tgt.rank) { "Emperor" -> 14.0; "King" -> 10.0; "Duke" -> 7.0; else -> 4.5 }
        val tm = prev.tributaries.toMutableMap()
        val pid = uid("trib")
        tm[pid] = TributaryPact(pid, p.id, tgt.id, tribGold)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige + 40.0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.firstName} agreed to render ${tribGold.toInt()} gold/month tribute to ${p.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, tributaries = tm, hooks = hooksMap, chronicle = chr.take(140))
    }

    fun sendGift(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 40) return prev
        val dip = getEffectiveStats(prev, p.id).diplomacy
        val gain = 18 + dip / 2
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 40.0))
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + gain, -100, 100)
        cm[tgt.id] = tgt.copy(gold = round1(tgt.gold + 40.0), opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sent a 40g chest of silver & gifts to ${tgt.titlePrefix} ${tgt.firstName} (+$gain Opinion).", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun sendWarSubsidies(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 90) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 90.0), prestige = p.prestige + 30.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 28, -100, 100)
        cm[tgt.id] = tgt.copy(gold = round1(tgt.gold + 90.0), opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Dispatched 90 gold in war chest subsidies to ${tgt.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun sendDiplomaticInsult(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.prestige < 15) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige + 25.0, dread = clamp(p.dread + 5, 0, 100), rivalIds = (p.rivalIds + tgt.id).distinct())
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 45, -100, 100)
        cm[tgt.id] = tgt.copy(rivalIds = (tgt.rivalIds + p.id).distinct(), opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Royal heralds delivered a scathing diplomatic insult to ${tgt.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun proposeDiplomaticMarriage(prev: GameState, targetId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive) return prev
        val ev = evaluateDiplomaticAction(prev, "marriage", targetId, useHook)
        if (!ev.willAccept) return prev

        val pUnmarried = listOfNotNull(
            p.takeIf { it.spouseId == null && it.age >= 16 },
            *p.childIds.mapNotNull { prev.characters[it] }.filter { it.isAlive && it.spouseId == null && it.age >= 16 }.toTypedArray(),
            *prev.characters.values.filter { it.isAlive && it.id != p.id && it.dynastyId == p.dynastyId && it.spouseId == null && it.age >= 16 }.toTypedArray()
        )
        val pCand = pUnmarried.firstOrNull() ?: return prev

        val desiredGender = if (pCand.gender == "male") "female" else "male"
        val tPool = listOfNotNull(
            tgt.takeIf { it.spouseId == null && it.age >= 16 },
            *tgt.childIds.mapNotNull { prev.characters[it] }.filter { it.isAlive && it.spouseId == null && it.age >= 16 }.toTypedArray(),
            *prev.characters.values.filter { it.isAlive && it.id != tgt.id && it.dynastyId == tgt.dynastyId && it.spouseId == null && it.age >= 16 }.toTypedArray()
        )
        var tCand = tPool.firstOrNull { it.gender == desiredGender } ?: tPool.firstOrNull()

        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val cm = prev.characters.toMutableMap()

        if (tCand == null) {
            val kId = uid("char")
            val kName = if (desiredGender == "female") {
                listOf("Eudokia", "Beatrix", "Adelaide", "Theodora", "Matilda", "Zoe", "Shirin").random()
            } else {
                listOf("Raymond", "Konrad", "Andronikos", "Geoffrey", "Khusrau", "Baldwin").random()
            }
            val kinsman = Character(
                id = kId,
                firstName = kName,
                titlePrefix = if (desiredGender == "female") "Princess" else "Prince",
                dynastyId = tgt.dynastyId,
                gender = desiredGender,
                age = 18 + Random.nextInt(7),
                health = 92,
                isAlive = true,
                rank = "Baron",
                primaryTitle = "House of ${prev.dynasties[tgt.dynastyId]?.name ?: tgt.primaryTitle}",
                liegeId = tgt.id,
                capitalCountyId = tgt.capitalCountyId,
                culture = tgt.culture,
                faith = tgt.faith,
                traits = listOf("honest", "calm"),
                baseStats = Attributes(9, 7, 9, 8, 9, 6),
                appearance = tgt.appearance.copy(
                    hairStyle = if (desiredGender == "female") "wavy" else "short",
                    beardStyle = "none"
                )
            )
            cm[kId] = kinsman
            tCand = kinsman
        }

        if (pCand.id == tCand.id) return prev
        val ovP = pCand.opinionOverrides.toMutableMap(); ovP[tCand.id] = clamp((ovP[tCand.id] ?: 0) + 22, -100, 100)
        val ovT = tCand.opinionOverrides.toMutableMap(); ovT[pCand.id] = clamp((ovT[pCand.id] ?: 0) + 22, -100, 100)
        cm[pCand.id] = (cm[pCand.id] ?: pCand).copy(spouseId = tCand.id, opinionOverrides = ovP)
        cm[tCand.id] = (cm[tCand.id] ?: tCand).copy(spouseId = pCand.id, opinionOverrides = ovT)

        val ovRuler = tgt.opinionOverrides.toMutableMap(); ovRuler[p.id] = clamp((ovRuler[p.id] ?: 0) + 20, -100, 100)
        cm[tgt.id] = (cm[tgt.id] ?: tgt).copy(opinionOverrides = ovRuler)

        val am = prev.alliances.toMutableMap()
        if (!areAllied(prev, p.id, tgt.id)) {
            val aid = uid("ally")
            am[aid] = Alliance(aid, p.id, tgt.id, "Royal Marriage (${pCand.firstName} & ${tCand.firstName})", prev.year, "alliance")
        }
        val latestPlayer = cm[p.id] ?: p
        cm[p.id] = latestPlayer.copy(prestige = latestPlayer.prestige + 60.0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sealed a Dynastic Marriage between ${pCand.firstName} & ${tCand.firstName} (Alliance with ${tgt.firstName})!", "dynasty")) + prev.chronicle
        return prev.copy(
            characters = cm,
            alliances = am,
            hooks = hooksMap,
            diplomaticReputation = clamp(prev.diplomaticReputation + 3, 0, 100),
            chronicle = chr.take(140)
        )
    }

    fun signSacredConcordat(prev: GameState, targetId: String): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.faith != tgt.faith || p.piety < 95 || hasNonAggressionPact(prev, p.id, tgt.id)) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(piety = round1(p.piety - 95.0), prestige = p.prestige + 45.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 24, -100, 100)
        cm[tgt.id] = tgt.copy(piety = tgt.piety + 45.0, opinionOverrides = ov)
        val am = prev.alliances.toMutableMap()
        val nid = uid("conc")
        am[nid] = Alliance(nid, p.id, tgt.id, "Sacred Concordat of ${p.faith}", prev.year, "non_aggression", prev.year + 15)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} and ${tgt.firstName} swore a 15-Year Sacred Concordat of ${p.faith} (+6 Rep, +24 Opinion).", "faith")) + prev.chronicle
        return prev.copy(
            characters = cm,
            alliances = am,
            diplomaticReputation = clamp(prev.diplomaticReputation + 6, 0, 100),
            infamy = max(0, prev.infamy - 5),
            chronicle = chr.take(140)
        )
    }

    fun extendPeaceTruce(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < 40 || p.prestige < 25) return prev
        val existing = getActiveTruce(prev, p.id, tgt.id)
        val tm = prev.truces.toMutableMap()
        val newUntil = max(prev.year + 8, (existing?.untilYear ?: prev.year) + 6)
        if (existing != null) {
            tm[existing.id] = existing.copy(untilYear = newUntil)
        } else {
            val tid = uid("truce")
            tm[tid] = Truce(tid, p.id, tgt.id, newUntil)
        }
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 40.0), prestige = round1(p.prestige - 25.0))
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 15, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Ratified an Extended Peace Accord with ${tgt.firstName} until $newUntil AD (-5 Threat).", "diplomacy")) + prev.chronicle
        return prev.copy(
            characters = cm,
            truces = tm,
            infamy = max(0, prev.infamy - 5),
            diplomaticReputation = clamp(prev.diplomaticReputation + 3, 0, 100),
            chronicle = chr.take(140)
        )
    }

    fun subornRivalBorderClaim(prev: GameState, targetId: String, countyId: String, useHook: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        val cnt = prev.counties[countyId] ?: return prev
        if (!tgt.isAlive || p.gold < 80 || countyId in p.claims || getTopLiegeId(prev, cnt.holderId) != tgt.id) return prev
        val hook = if (useHook) hasActiveHookOn(prev, p.id, tgt.id) else null
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val chance = if (hook != null || prev.cheatYesman) 100 else clamp(45 + getEffectiveStats(prev, p.id).diplomacy * 2 + getEffectiveStats(prev, p.id).intrigue, 35, 92)
        val cm = prev.characters.toMutableMap()
        val cntMap = prev.counties.toMutableMap()
        if (Random.nextInt(100) < chance) {
            cm[p.id] = p.copy(gold = round1(p.gold - 80.0), claims = p.claims + countyId)
            cntMap[countyId] = cnt.copy(control = max(20, cnt.control - 12))
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Envoys suborned magistrates in ${cnt.name}, securing a legal Crown Claim!", "diplomacy")) + prev.chronicle
            return prev.copy(characters = cm, counties = cntMap, hooks = hooksMap, infamy = clamp(prev.infamy + 4, 0, 100), chronicle = chr.take(140))
        } else {
            cm[p.id] = p.copy(gold = round1(p.gold - 80.0))
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 20, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Covert title negotiations in ${cnt.name} were exposed by ${tgt.firstName}'s wardens!", "intrigue")) + prev.chronicle
            return prev.copy(characters = cm, hooks = hooksMap, diplomaticReputation = clamp(prev.diplomaticReputation - 4, 0, 100), chronicle = chr.take(140))
        }
    }

    fun revokePactById(prev: GameState, allianceId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val pact = prev.alliances[allianceId] ?: return prev
        val otherId = if (pact.memberAId == p.id) pact.memberBId else pact.memberAId
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = max(0.0, round1(p.prestige - 25.0)))
        cm[otherId]?.let { other ->
            val ov = other.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 18, -100, 100)
            cm[otherId] = other.copy(opinionOverrides = ov)
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Terminated ${pact.reason} with ${cm[otherId]?.firstName ?: "foreign court"}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, alliances = prev.alliances.filterKeys { it != allianceId }, chronicle = chr.take(140))
    }

    fun sanctionFaithClaim(prev: GameState, countyId: String): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        if (c.id in p.claims || p.piety < 110) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(piety = round1(p.piety - 110.0), claims = p.claims + countyId)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${GameCatalogs.getFaithDef(p.faith).headOfFaith} sanctioned a claim on ${c.name}.", "faith")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun excommunicateRival(prev: GameState, targetId: String): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.faith != p.faith || p.piety < 140) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(piety = round1(p.piety - 140.0), dread = clamp(p.dread + 10, 0, 100))
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 55, -100, 100)
        cm[tgt.id] = tgt.copy(piety = max(0.0, tgt.piety - 140.0), opinionOverrides = ov)
        for (v in getAllVassals(prev, tgt.id)) {
            val vov = v.opinionOverrides.toMutableMap(); vov[tgt.id] = clamp((vov[tgt.id] ?: 0) - 25, -100, 100)
            cm[v.id] = v.copy(opinionOverrides = vov)
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${GameCatalogs.getFaithDef(p.faith).headOfFaith} pronounced Anathema against ${tgt.firstName}!", "faith")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun launchDiplomaticMission(prev: GameState, targetRulerId: String, missionType: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetRulerId] ?: return prev
        val def = GameCatalogs.DIPLOMATIC_MISSIONS_CATALOG.find { it.id == missionType } ?: return prev
        if (!tgt.isAlive || p.gold < def.goldCost || prev.diplomaticMissions.size >= 4) return prev
        if (prev.diplomaticMissions.values.any { it.targetRulerId == targetRulerId && it.type == missionType }) return prev

        val pStats = getEffectiveStats(prev, p.id)
        val tStats = getEffectiveStats(prev, tgt.id)
        val secrecy = clamp(def.baseSecrecy + (pStats.diplomacy + pStats.intrigue / 2) - tStats.intrigue, 35, 100)
        val envoyName = GameCatalogs.ENVOY_NAMES.random()
        val mid = uid("dmiss")
        val mm = prev.diplomaticMissions.toMutableMap()
        mm[mid] = DiplomaticMission(
            id = mid,
            envoyName = envoyName,
            envoyTitle = if (def.isHostile) "Secret Legate" else "Royal Ambassador",
            type = missionType,
            targetRulerId = targetRulerId,
            targetCountyId = tgt.capitalCountyId,
            progress = 0,
            monthsTotal = def.monthsTotal,
            secrecy = secrecy
        )
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - def.goldCost))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Dispatched $envoyName to ${tgt.firstName}'s court: ${def.name} (${def.monthsTotal} mos).", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, diplomaticMissions = mm, chronicle = chr.take(140))
    }

    fun spendFavorAction(prev: GameState, targetRulerId: String, favorAction: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetRulerId] ?: return prev
        val held = prev.diplomaticFavors[targetRulerId] ?: 0
        val cost = when (favorAction) {
            "compel_alliance" -> 3
            else -> 2
        }
        if (!tgt.isAlive || held < cost) return prev

        val favs = prev.diplomaticFavors.toMutableMap()
        favs[targetRulerId] = held - cost
        val cm = prev.characters.toMutableMap()
        val am = prev.alliances.toMutableMap()
        var tm = prev.truces
        var coalition = prev.antiPlayerCoalitionIds
        var msg = ""

        when (favorAction) {
            "compel_alliance" -> {
                if (!areAllied(prev, p.id, tgt.id)) {
                    val aid = uid("ally")
                    am[aid] = Alliance(aid, p.id, tgt.id, "Compelled by Diplomatic Favor", prev.year, "alliance")
                }
                msg = "${tgt.firstName} honored banked Diplomatic Favors and entered a Military Alliance!"
            }
            "leave_coalition" -> {
                coalition = coalition.filter { it != tgt.id }
                val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 12, -100, 100)
                cm[tgt.id] = tgt.copy(opinionOverrides = ov)
                msg = "Called in Diplomatic Favors to compel ${tgt.firstName} to quit the Anti-Hegemon Coalition!"
            }
            "extract_subsidy" -> {
                cm[p.id] = p.copy(gold = round1(p.gold + 60.0), prestige = p.prestige + 30.0)
                cm[tgt.id] = tgt.copy(gold = max(0.0, round1(tgt.gold - 40.0)))
                msg = "Called in Diplomatic Favors with ${tgt.firstName} for +60 Gold War Subsidies."
            }
            "compel_charter" -> {
                if (!hasTradeCharter(prev, p.id, tgt.id)) {
                    val tid = uid("tc")
                    am[tid] = Alliance(tid, p.id, tgt.id, "Favor-Mandated Trade Charter (+1.8g/mo)", prev.year, "trade_charter", prev.year + 15)
                }
                msg = "${tgt.firstName} bowed to banked Favors and granted a 15-Year Trade Charter."
            }
            "clear_truce" -> {
                val active = getActiveTruce(prev, p.id, tgt.id)
                if (active != null) tm = prev.truces.filterKeys { it != active.id }
                msg = "Diplomatic Favors annulled existing truce constraints with ${tgt.firstName}."
            }
            else -> return prev
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, msg, "diplomacy")) + prev.chronicle
        return prev.copy(
            characters = cm,
            alliances = am,
            truces = tm,
            antiPlayerCoalitionIds = coalition,
            diplomaticFavors = favs,
            chronicle = chr.take(140)
        )
    }

    fun issueSovereignUltimatum(prev: GameState, targetRulerId: String, demandType: String, countyId: String? = null): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetRulerId] ?: return prev
        if (!tgt.isAlive || tgt.id == p.id || p.prestige < 45) return prev

        val pArmyPower = max(500, getRealmSummary(prev, p.id).maxLevies)
        val tArmyPower = max(400, getRealmSummary(prev, tgt.id).maxLevies)
        val leverage = (pArmyPower.toDouble() / tArmyPower.toDouble()) + p.dread * 0.012 + (prev.diplomaticReputation - 50) * 0.004
        val accepts = prev.cheatYesman || leverage >= 1.45

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 45.0, dread = clamp(p.dread + 10, 0, 100))

        if (accepts) {
            val cntMap = prev.counties.toMutableMap()
            val tributes = prev.tributaries.toMutableMap()
            var embargoes = prev.tradeEmbargoes
            var msg = ""
            when (demandType) {
                "cede_county" -> {
                    val cId = countyId ?: getRealmCounties(prev, tgt.id).lastOrNull()?.id
                    val c = cId?.let { cntMap[it] }
                    if (c != null) {
                        cntMap[c.id] = c.copy(holderId = p.id, control = 75)
                        msg = "ULTIMATUM ACCEPTED! Fearing ${p.firstName}'s host, ${tgt.firstName} ceded ${c.name} without bloodshed!"
                    }
                }
                "force_tribute" -> {
                    if (tributes.values.none { it.suzerainId == p.id && it.tributaryId == tgt.id }) {
                        val pid = uid("trib")
                        tributes[pid] = TributaryPact(pid, p.id, tgt.id, 9.5)
                    }
                    msg = "ULTIMATUM ACCEPTED! ${tgt.firstName} bowed before crown envoys and pledged 9.5g/mo tribute!"
                }
                else -> {
                    embargoes = embargoes.filterValues { !(it.imposerId == tgt.id && it.targetId == p.id) }
                    val rm = prev.tradeRoutes.mapValues { (_, r) -> r.copy(disrupted = false) }
                    val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "ULTIMATUM ACCEPTED! ${tgt.firstName} lifted all trade embargoes!", "diplomacy")) + prev.chronicle
                    return prev.copy(characters = cm, tradeEmbargoes = embargoes, tradeRoutes = rm, infamy = clamp(prev.infamy + 8, 0, 100), chronicle = chr.take(140))
                }
            }
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 28, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, msg.ifEmpty { "${tgt.firstName} bowed to royal ultimatum." }, "diplomacy")) + prev.chronicle
            return prev.copy(
                characters = cm,
                counties = cntMap,
                tributaries = tributes,
                infamy = clamp(prev.infamy + 14, 0, 100),
                chronicle = chr.take(140)
            )
        } else {
            val targetCounty = countyId ?: getRealmCounties(prev, tgt.id).firstOrNull()?.id ?: tgt.capitalCountyId ?: prev.counties.keys.first()
            val wId = uid("war")
            val wm = prev.wars.toMutableMap()
            wm[wId] = War(wId, "${p.firstName}'s Ultimatum War vs ${tgt.firstName}", p.id, tgt.id, "claim", targetCounty, 0, prev.year)
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 42, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            val armiesMap = prev.armies.toMutableMap()
            armiesMap.values.find { it.ownerId == p.id }?.let { pa -> armiesMap[pa.id] = pa.copy(isRaised = true) }
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "ULTIMATUM DEFIED! ${tgt.firstName} rejected crown demands — WAR ERUPTS!", "war")) + prev.chronicle
            return prev.copy(
                characters = cm,
                wars = wm,
                armies = armiesMap,
                infamy = clamp(prev.infamy + 10, 0, 100),
                chronicle = chr.take(140)
            )
        }
    }

    fun createTradeLeague(prev: GameState, name: String, type: String = "trade_league", focusCommodity: String? = "silk"): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.gold < 85 || p.prestige < 40) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 85.0), prestige = p.prestige + 45.0)
        val lid = uid("lg")
        val lm = prev.leagues.toMutableMap()
        lm[lid] = TradeLeague(lid, name.ifBlank { "${p.firstName}'s Crown League" }, p.id, listOf(p.id), type, focusCommodity, prev.year)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Founded the $name (${if (type == "trade_league") "Commercial Pact" else "Defense League"})!", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, leagues = lm, diplomaticReputation = clamp(prev.diplomaticReputation + 5, 0, 100), chronicle = chr.take(140))
    }

    fun inviteToLeague(prev: GameState, leagueId: String, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        val lg = prev.leagues[leagueId] ?: return prev
        if (!tgt.isAlive || targetId in lg.memberIds || p.prestige < 25) return prev
        val op = getOpinion(prev, tgt.id, p.id).total
        val willing = prev.cheatYesman || op >= 12 || areAllied(prev, p.id, tgt.id) || hasTradeCharter(prev, p.id, tgt.id)
        if (!willing) return prev

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 25.0)
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 12, -100, 100)
        cm[tgt.id] = tgt.copy(opinionOverrides = ov)
        val lm = prev.leagues.toMutableMap()
        lm[leagueId] = lg.copy(memberIds = lg.memberIds + targetId)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.titlePrefix} ${tgt.firstName} acceded to ${lg.name}!", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, leagues = lm, chronicle = chr.take(140))
    }

    fun reconcileRivalry(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (targetId !in p.rivalIds && p.id !in tgt.rivalIds) return prev
        if (p.gold < 65 || p.prestige < 30) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 65.0), prestige = p.prestige - 30.0, rivalIds = p.rivalIds.filter { it != targetId })
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 32, -100, 100)
        cm[tgt.id] = tgt.copy(rivalIds = tgt.rivalIds.filter { it != p.id }, opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Solemn Peace Banquet healed dynastic rivalry between ${p.firstName} and ${tgt.firstName} (+6 Rep).", "diplomacy")) + prev.chronicle
        return prev.copy(
            characters = cm,
            diplomaticReputation = clamp(prev.diplomaticReputation + 6, 0, 100),
            chronicle = chr.take(140)
        )
    }

    // =========================================================================
    // TRADE NETWORK & MERCHANT GUILD SYSTEM
    // =========================================================================

    fun buildOrUpgradeTradePost(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        val existing = prev.tradePosts[countyId]
        val nextLevel = (existing?.level ?: 0) + 1
        if (nextLevel > 3) return prev
        val cost = if (existing == null) 55 else 45 * nextLevel
        if (p.gold < cost) return prev

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - cost), prestige = p.prestige + 15.0)
        val posts = prev.tradePosts.toMutableMap()
        posts[countyId] = TradePost(
            countyId = countyId,
            ownerId = p.id,
            level = nextLevel,
            tollPolicy = existing?.tollPolicy ?: "standard",
            builtYear = existing?.builtYear ?: prev.year
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${if (existing == null) "Founded" else "Expanded"} Tier-$nextLevel Crown Trade Post in ${c.name}.", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradePosts = posts, chronicle = chr.take(140))
    }

    fun setTradePostPolicy(prev: GameState, countyId: String, policy: String): GameState {
        val post = prev.tradePosts[countyId] ?: return prev
        if (post.ownerId != prev.playerId) return prev
        val posts = prev.tradePosts.toMutableMap()
        posts[countyId] = post.copy(tollPolicy = policy)
        return prev.copy(tradePosts = posts)
    }

    fun recruitMerchantAgent(prev: GameState, templateIndex: Int? = null): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.gold < 45) return prev
        val existingNames = prev.merchants.values.map { it.name }.toSet()
        val tpl = if (templateIndex != null && templateIndex in GameCatalogs.MERCHANT_TEMPLATES.indices) {
            GameCatalogs.MERCHANT_TEMPLATES[templateIndex]
        } else {
            GameCatalogs.MERCHANT_TEMPLATES.firstOrNull { it.name !in existingNames }
                ?: GameCatalogs.MERCHANT_TEMPLATES.random()
        }
        val mid = uid("merch")
        val mm = prev.merchants.toMutableMap()
        mm[mid] = MerchantAgent(mid, tpl.name, tpl.originTitle, tpl.culture, tpl.stewardship, tpl.specialty)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 45.0))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Chartered Guild Merchant ${tpl.name} (${tpl.originTitle}).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, merchants = mm, chronicle = chr.take(140))
    }

    fun establishTradeRoute(prev: GameState, originCountyId: String, destCountyId: String, isSmuggling: Boolean = false): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val orig = prev.counties[originCountyId] ?: return prev
        val dest = prev.counties[destCountyId] ?: return prev
        if (originCountyId == destCountyId) return prev
        val metrics = getPlayerTradeNetworkMetrics(prev)
        if (metrics.ownedRoutes.size >= metrics.maxRoutes || p.gold < 55) return prev
        val destTop = getTopLiegeId(prev, dest.holderId)
        val embargoed = hasEmbargoBetween(prev, p.id, destTop)
        if (embargoed && !isSmuggling) return prev

        val info = computeRouteMonthlyProfit(prev, orig, dest, isSmuggling = isSmuggling)
        val rid = uid("route")
        val rm = prev.tradeRoutes.toMutableMap()
        rm[rid] = TradeRoute(
            id = rid,
            ownerId = p.id,
            originCountyId = originCountyId,
            destCountyId = destCountyId,
            commodity = info.commodity,
            corridorId = info.corridorId,
            monthlyProfit = info.profit,
            establishedYear = prev.year,
            isSmuggling = isSmuggling,
            arbitrageBonus = info.arbitrageMultiplier
        )
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 55.0), prestige = p.prestige + if (isSmuggling) 10.0 else 20.0)
        val tag = if (isSmuggling) "Contraband" else "Caravan"
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Opened ${GameCatalogs.TRADE_COMMODITIES[info.commodity]?.name ?: info.commodity} $tag: ${orig.name} ↔ ${dest.name} (+${info.profit}g/mo · ${info.demandReason}).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradeRoutes = rm, chronicle = chr.take(140))
    }

    fun assignMerchantToRoute(prev: GameState, routeId: String, merchantId: String?): GameState {
        val route = prev.tradeRoutes[routeId] ?: return prev
        if (route.ownerId != prev.playerId) return prev
        val rm = prev.tradeRoutes.toMutableMap()
        val mm = prev.merchants.toMutableMap()

        route.merchantId?.let { oldId -> mm[oldId]?.let { mm[oldId] = it.copy(assignedRouteId = null) } }
        if (merchantId != null && mm.containsKey(merchantId)) {
            val agent = mm[merchantId]!!
            agent.assignedRouteId?.let { prevRid -> rm[prevRid]?.let { rm[prevRid] = it.copy(merchantId = null) } }
            mm[merchantId] = agent.copy(assignedRouteId = routeId)
            rm[routeId] = route.copy(merchantId = merchantId)
        } else {
            rm[routeId] = route.copy(merchantId = null)
        }
        return prev.copy(tradeRoutes = rm, merchants = mm)
    }

    fun toggleRouteEscort(prev: GameState, routeId: String): GameState {
        val route = prev.tradeRoutes[routeId] ?: return prev
        val nextEscort = if (route.escortLevel == "armed_caravan") "unarmed" else "armed_caravan"
        val rm = prev.tradeRoutes.toMutableMap()
        rm[routeId] = route.copy(escortLevel = nextEscort)
        return prev.copy(tradeRoutes = rm)
    }

    fun toggleRouteSmuggling(prev: GameState, routeId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val route = prev.tradeRoutes[routeId] ?: return prev
        val nextSmuggle = !route.isSmuggling
        if (nextSmuggle && p.gold < 20) return prev
        val orig = prev.counties[route.originCountyId] ?: return prev
        val dest = prev.counties[route.destCountyId] ?: return prev
        val info = computeRouteMonthlyProfit(prev, orig, dest, route.escortLevel, nextSmuggle, route.volumeLevel, route.seaConvoyGalleys)
        val cm = prev.characters.toMutableMap()
        if (nextSmuggle) cm[p.id] = p.copy(gold = round1(p.gold - 20.0))
        val rm = prev.tradeRoutes.toMutableMap()
        rm[routeId] = route.copy(isSmuggling = nextSmuggle, monthlyProfit = info.profit, disrupted = if (nextSmuggle) false else route.disrupted)
        return prev.copy(characters = cm, tradeRoutes = rm)
    }

    fun upgradeRouteVolume(prev: GameState, routeId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val route = prev.tradeRoutes[routeId] ?: return prev
        if (route.volumeLevel >= 3) return prev
        val cost = 45 * route.volumeLevel
        if (p.gold < cost) return prev
        val nextLvl = route.volumeLevel + 1
        val orig = prev.counties[route.originCountyId] ?: return prev
        val dest = prev.counties[route.destCountyId] ?: return prev
        val info = computeRouteMonthlyProfit(prev, orig, dest, route.escortLevel, route.isSmuggling, nextLvl, route.seaConvoyGalleys)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - cost), prestige = p.prestige + 15.0)
        val rm = prev.tradeRoutes.toMutableMap()
        rm[routeId] = route.copy(volumeLevel = nextLvl, monthlyProfit = info.profit)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Expanded caravan fleet along ${orig.name} ↔ ${dest.name} to Volume Tier $nextLvl (+${info.profit}g/mo).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradeRoutes = rm, chronicle = chr.take(140))
    }

    fun addSeaConvoyGalley(prev: GameState, routeId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val route = prev.tradeRoutes[routeId] ?: return prev
        if (route.seaConvoyGalleys >= 3 || p.gold < 35) return prev
        val nextGalleys = route.seaConvoyGalleys + 1
        val orig = prev.counties[route.originCountyId] ?: return prev
        val dest = prev.counties[route.destCountyId] ?: return prev
        val info = computeRouteMonthlyProfit(prev, orig, dest, route.escortLevel, route.isSmuggling, route.volumeLevel, nextGalleys)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 35.0))
        val rm = prev.tradeRoutes.toMutableMap()
        rm[routeId] = route.copy(seaConvoyGalleys = nextGalleys, monthlyProfit = info.profit)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Commissioned Escort War Galley #$nextGalleys for ${orig.name} ↔ ${dest.name}.", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradeRoutes = rm, chronicle = chr.take(140))
    }

    fun sponsorTradeGuild(prev: GameState, guildId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val def = GameCatalogs.TRADE_GUILDS.find { it.id == guildId } ?: return prev
        val cost = if ((prev.guildInfluence["guild_hanseatic"] ?: 0) >= 25) (def.sponsorCost * 0.85).roundToInt() else def.sponsorCost
        val current = prev.guildInfluence[guildId] ?: 0
        if (current >= 100 || p.gold < cost) return prev

        val gm = prev.guildInfluence.toMutableMap()
        gm[guildId] = min(100, current + 25)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - cost), prestige = p.prestige + 25.0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Granted royal charters to ${def.name} (+25 Influence -> ${gm[guildId]}/100).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, guildInfluence = gm, chronicle = chr.take(140))
    }

    fun dispatchMerchantEspionage(prev: GameState, merchantId: String, targetRulerId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val agent = prev.merchants[merchantId] ?: return prev
        val tgt = prev.characters[targetRulerId] ?: return prev
        if (!tgt.isAlive || p.gold < 35) return prev

        val chance = clamp(50 + agent.stewardship * 2 + agent.missionsCompleted * 3, 45, 92)
        val success = Random.nextInt(100) < chance
        val cm = prev.characters.toMutableMap()
        val mm = prev.merchants.toMutableMap()
        val hm = prev.hooks.toMutableMap()
        val chr = prev.chronicle.toMutableList()

        if (success) {
            val haul = (40 + agent.stewardship * 2 + Random.nextInt(25)).toDouble()
            val newXp = agent.xp + 25
            val newRank = when {
                newXp >= 120 -> "Grand Merchant Prince"
                newXp >= 50 -> "Senior Guild Syndic"
                else -> agent.rankTitle
            }
            val newStew = if (newXp >= 120 && agent.xp < 120) agent.stewardship + 2 else if (newXp >= 50 && agent.xp < 50) agent.stewardship + 1 else agent.stewardship
            mm[merchantId] = agent.copy(xp = newXp, missionsCompleted = agent.missionsCompleted + 1, rankTitle = newRank, stewardship = min(28, newStew))
            cm[p.id] = p.copy(gold = round1(p.gold - 35.0 + haul))
            cm[tgt.id] = tgt.copy(gold = max(0.0, round1(tgt.gold - haul * 0.5)))
            var bonusTxt = ""
            if (Random.nextDouble() < 0.25) {
                val hid = uid("hook")
                hm[hid] = Hook(hid, p.id, tgt.id, "weak", "Intercepted Commercial Ledger of ${tgt.firstName}")
                bonusTxt = " & stole Commercial Ledger (+Minor Favor)!"
            }
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${agent.name} outmaneuvered ${tgt.firstName}'s factors, netting ${haul.toInt()}g ($newRank)$bonusTxt", "trade"))
        } else {
            cm[p.id] = p.copy(gold = round1(p.gold - 35.0))
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 18, -100, 100)
            cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${agent.name}'s commercial agents were fined at ${tgt.firstName}'s customs house (-35g).", "trade"))
        }
        return prev.copy(characters = cm, merchants = mm, hooks = hm, chronicle = chr.take(140))
    }

    fun claimCommodityMonopoly(prev: GameState, commodityId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (prev.tradeMonopolies.containsKey(commodityId) || p.gold < 95 || p.prestige < 45) return prev
        val postCount = prev.tradePosts.values.count {
            it.ownerId == p.id && prev.counties[it.countyId]?.let { c -> GameCatalogs.getCountyTradeCommodity(c) } == commodityId
        }
        val routeCount = prev.tradeRoutes.values.count { it.ownerId == p.id && it.commodity == commodityId }
        if (postCount + routeCount < 2) return prev

        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 95.0), prestige = p.prestige - 45.0)
        val tm = prev.tradeMonopolies.toMutableMap()
        tm[commodityId] = TradeMonopoly(commodityId, p.id, prev.year, "normal")
        val cName = GameCatalogs.TRADE_COMMODITIES[commodityId]?.name ?: commodityId
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} proclaimed a Royal Monopoly over $cName (+6g/mo & market control)!", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradeMonopolies = tm, chronicle = chr.take(140))
    }

    fun setMonopolyMarketMode(prev: GameState, commodityId: String, mode: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val mon = prev.tradeMonopolies[commodityId] ?: return prev
        if (mon.holderId != p.id || p.gold < 15) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 15.0))
        val tm = prev.tradeMonopolies.toMutableMap()
        tm[commodityId] = mon.copy(marketMode = mode)
        val cName = GameCatalogs.TRADE_COMMODITIES[commodityId]?.name ?: commodityId
        val desc = when (mode) {
            "hoard" -> "hoarding warehouse stocks to drive $cName prices UP"
            "flood" -> "flooding rival markets to undercut $cName prices"
            else -> "balancing $cName warehouse flows"
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Monopoly Decree: $desc.", "trade")) + prev.chronicle
        return prev.copy(characters = cm, tradeMonopolies = tm, chronicle = chr.take(140))
    }

    fun takeGuildWarLoan(prev: GameState, guildId: String, amount: Double = 150.0): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val def = GameCatalogs.TRADE_GUILDS.find { it.id == guildId } ?: return prev
        if (prev.loans.values.count { !it.isPlayerLender } >= 3) return prev
        val rateDiscount = if ((prev.guildInfluence["guild_maghrebi"] ?: 0) >= 25) 0.75 else 1.0
        val interest = round1(amount * 0.025 * rateDiscount)
        val lid = uid("loan")
        val lm = prev.loans.toMutableMap()
        lm[lid] = MerchantLoan(lid, guildId, p.id, def.name, amount, interest, 36, isPlayerLender = false)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold + amount))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Borrowed ${amount.toInt()}g War Loan from ${def.name} (${interest}g/mo interest for 36 mos).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, loans = lm, chronicle = chr.take(140))
    }

    fun issueLoanToForeignRuler(prev: GameState, targetId: String, amount: Double = 100.0): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || p.gold < amount) return prev
        val interest = round1(amount * 0.028)
        val lid = uid("loan")
        val lm = prev.loans.toMutableMap()
        lm[lid] = MerchantLoan(lid, p.id, tgt.id, "${p.titlePrefix} ${p.firstName}", amount, interest, 36, isPlayerLender = true)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - amount))
        val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 16, -100, 100)
        cm[tgt.id] = tgt.copy(gold = round1(tgt.gold + amount), opinionOverrides = ov)
        val favs = prev.diplomaticFavors.toMutableMap()
        favs[tgt.id] = (favs[tgt.id] ?: 0) + 1
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Extended ${amount.toInt()}g Sovereign Loan to ${tgt.firstName} (+${interest}g/mo interest & +1 Favor).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, loans = lm, diplomaticFavors = favs, chronicle = chr.take(140))
    }

    fun repayLoanEarly(prev: GameState, loanId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val loan = prev.loans[loanId] ?: return prev
        if (loan.isPlayerLender || p.gold < loan.principal) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - loan.principal), prestige = p.prestige + 15.0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Redeemed ${loan.principal.toInt()}g War Loan early with ${loan.lenderName} (+15 Prestige).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, loans = prev.loans.filterKeys { it != loanId }, chronicle = chr.take(140))
    }

    fun hostSeasonalTradeFair(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        if (prev.activeTradeFair != null || p.gold < 85 || p.prestige < 25) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = round1(p.gold - 85.0), prestige = p.prestige + 40.0)
        val fair = TradeFair(countyId, p.id, "Grand Royal Fair of ${c.name}", 6, 0.0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Proclaimed the 6-month Grand Royal Fair of ${c.name}! Caravans converge (+9.5g/mo & higher prices).", "trade")) + prev.chronicle
        return prev.copy(characters = cm, activeTradeFair = fair, chronicle = chr.take(140))
    }

    fun dissolveTradeRoute(prev: GameState, routeId: String): GameState {
        val route = prev.tradeRoutes[routeId] ?: return prev
        val mm = prev.merchants.toMutableMap()
        route.merchantId?.let { mid -> mm[mid]?.let { mm[mid] = it.copy(assignedRouteId = null) } }
        return prev.copy(tradeRoutes = prev.tradeRoutes.filterKeys { it != routeId }, merchants = mm)
    }

    // =========================================================================
    // SOVEREIGN CONSOLE (CHEATS — NO IMMORTALITY CHEAT)
    // =========================================================================

    fun cheatGrantResources(
        prev: GameState,
        gold: Double = 0.0,
        prestige: Double = 0.0,
        piety: Double = 0.0,
        renown: Double = 0.0,
        lifestyleXp: Int = 0
    ): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cm = prev.characters.toMutableMap()
        val nextXp = p.lifestyleXp.toMutableMap()
        if (lifestyleXp != 0) {
            for (k in nextXp.keys) nextXp[k] = (nextXp[k] ?: 0) + lifestyleXp
        }
        cm[p.id] = p.copy(
            gold = max(0.0, round1(p.gold + gold)),
            prestige = max(0.0, round1(p.prestige + prestige)),
            piety = if (prev.noFaithSystem) 0.0 else max(0.0, round1(p.piety + piety)),
            lifestyleXp = nextXp
        )
        val dm = prev.dynasties.toMutableMap()
        if (renown != 0.0) {
            dm[p.dynastyId]?.let { dm[p.dynastyId] = it.copy(renown = max(0.0, it.renown + renown), splendor = max(0.0, it.splendor + renown)) }
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: Treasury & Estates blessed.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, dynasties = dm, chronicle = chr.take(140))
    }

    fun cheatMaxRulerStats(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cm = prev.characters.toMutableMap()
        val traits = p.traits.toMutableList()
        if ("genius" !in traits) traits.add("genius")
        if ("herculean" !in traits) traits.add("herculean")
        cm[p.id] = p.copy(
            baseStats = Attributes(24, 24, 24, 24, 24, 28),
            traits = traits,
            dread = 80
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: ${p.firstName} endowed with Legendary Council Stats.", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun cheatRestoreVitals(prev: GameState, ageDelta: Int = 0): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(
            health = 100,
            stress = 0,
            age = max(16, p.age + ageDelta),
            traits = p.traits.filter { it != "wounded" },
            stressTierTriggered = 0
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: ${p.firstName}'s vitality restored (100% Health, 0 Tension).", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun cheatToggleYesman(prev: GameState): GameState {
        val next = !prev.cheatYesman
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: Diplomatic Yesman Decree ${if (next) "Enabled" else "Disabled"}.", "diplomacy")) + prev.chronicle
        return prev.copy(cheatYesman = next, chronicle = chr.take(140))
    }

    fun cheatInstantCompleteProjects(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cntMap = prev.counties.toMutableMap()
        for ((cid, c) in prev.counties) {
            if (c.holderId == p.id && c.constructing != null) {
                val proj = c.constructing
                val bList = c.buildings.toMutableList()
                val idx = bList.indexOfFirst { it.type == proj.type }
                if (idx >= 0) bList[idx] = bList[idx].copy(level = proj.targetLevel)
                else bList.add(CountyBuilding(proj.type, proj.targetLevel))
                cntMap[cid] = c.copy(buildings = bList, constructing = null)
            }
        }
        val schMap = prev.schemes.mapValues { (_, s) -> if (s.ownerId == p.id) s.copy(progress = 100) else s }
        val armiesMap = prev.armies.mapValues { (_, a) -> if (a.ownerId == p.id) a.copy(marchProgress = if (a.targetCountyId != null) 99 else a.marchProgress) else a }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: Royal constructions & schemes rushed to completion.", "realm")) + prev.chronicle
        return prev.copy(counties = cntMap, schemes = schMap, armies = armiesMap, chronicle = chr.take(140))
    }

    fun cheatMaxCounty(prev: GameState, countyId: String): GameState {
        val c = prev.counties[countyId] ?: return prev
        val cntMap = prev.counties.toMutableMap()
        val maxedBuildings = GameCatalogs.BUILDINGS.keys.map { CountyBuilding(it, 4) }
        cntMap[countyId] = c.copy(development = 50, control = 100, fortLevel = 6, buildings = maxedBuildings, constructing = null)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: ${c.name} elevated to Grand Metropolis (Dev 50, All Buildings Tier 4).", "realm")) + prev.chronicle
        return prev.copy(counties = cntMap, chronicle = chr.take(140))
    }

    fun cheatAnnexCounty(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        val cntMap = prev.counties.toMutableMap()
        cntMap[countyId] = c.copy(holderId = p.id, control = 100, occupiedByWarId = null, occupiedByRulerId = null)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: ${c.name} directly annexed to Crown Domain.", "realm")) + prev.chronicle
        return prev.copy(counties = cntMap, chronicle = chr.take(140))
    }

    fun cheatWinAllWars(prev: GameState): GameState {
        var state = prev
        for (warId in prev.wars.keys.toList()) {
            val w = state.wars[warId] ?: continue
            if (w.attackerId != state.playerId && w.defenderId != state.playerId) continue
            val isAtk = w.attackerId == state.playerId
            val wm = state.wars.toMutableMap()
            wm[warId] = w.copy(warscore = if (isAtk) 100 else -100)
            state = RealmMilitaryActions.concludeWar(state.copy(wars = wm), warId, "enforce")
        }
        return state
    }

    fun cheatSpawnRetinue(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val am = prev.armies.toMutableMap()
        val main = am.values.find { it.ownerId == p.id && !it.isMercenary && !it.isHolyOrder }
        if (main != null) {
            am[main.id] = main.copy(
                levies = main.levies + 2500,
                maxLevies = main.maxLevies + 2500,
                menAtArms = main.menAtArms + MenAtArmsRegiment(uid("maa"), "light_horsemen", "Imperial Guard Cataphracts", 500, 500, 52, 34, 2.0, 0.0)
            )
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sovereign Console: +2,500 Levies & +500 Imperial Guard Cataphracts mustered.", "war")) + prev.chronicle
        return prev.copy(armies = am, chronicle = chr.take(140))
    }
}
