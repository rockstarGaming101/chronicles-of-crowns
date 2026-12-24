package com.chronicleofcrowns.game.engine

import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.SimulationEngine.appendArmyAction
import com.chronicleofcrowns.game.engine.SimulationEngine.clamp
import com.chronicleofcrowns.game.engine.SimulationEngine.getActiveTruce
import com.chronicleofcrowns.game.engine.SimulationEngine.getAllVassals
import com.chronicleofcrowns.game.engine.SimulationEngine.getConvertFaithCost
import com.chronicleofcrowns.game.engine.SimulationEngine.getDeJureTitleSummaries
import com.chronicleofcrowns.game.engine.SimulationEngine.getDirectCounties
import com.chronicleofcrowns.game.engine.SimulationEngine.getEffectiveStats
import com.chronicleofcrowns.game.engine.SimulationEngine.getImprisonChance
import com.chronicleofcrowns.game.engine.SimulationEngine.getLocalizedRankTitle
import com.chronicleofcrowns.game.engine.SimulationEngine.getOpinion
import com.chronicleofcrowns.game.engine.SimulationEngine.getRankOrder
import com.chronicleofcrowns.game.engine.SimulationEngine.getRealmCounties
import com.chronicleofcrowns.game.engine.SimulationEngine.getTopLiegeId
import com.chronicleofcrowns.game.engine.SimulationEngine.hasActiveHookOn
import com.chronicleofcrowns.game.engine.SimulationEngine.hasInnovation
import com.chronicleofcrowns.game.engine.SimulationEngine.hasNonAggressionPact
import com.chronicleofcrowns.game.engine.SimulationEngine.isMuslimCaliph
import com.chronicleofcrowns.game.engine.SimulationEngine.isSubjectOf
import com.chronicleofcrowns.game.engine.SimulationEngine.killCharacter
import com.chronicleofcrowns.game.engine.SimulationEngine.localizeTitleName
import com.chronicleofcrowns.game.engine.SimulationEngine.round1
import com.chronicleofcrowns.game.engine.SimulationEngine.uid
import com.chronicleofcrowns.game.model.*
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.random.Random

object RealmMilitaryActions {

    fun buildInCounty(prev: GameState, countyId: String, buildingType: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (county.holderId != player.id || county.constructing != null) return prev
        val existing = county.buildings.find { it.type == buildingType }
        val nextLevel = (existing?.level ?: 0) + 1
        if (nextLevel > 4) return prev
        val def = GameCatalogs.BUILDINGS[buildingType] ?: return prev
        val cost = (def.baseCost * (1.0 + (nextLevel - 1) * 0.45)).roundToInt()
        if (player.gold < cost) return prev

        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - cost))
        val countiesMap = prev.counties.toMutableMap()
        countiesMap[countyId] = county.copy(constructing = ConstructingProject(buildingType, nextLevel, def.buildMonths))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Laid foundations for ${def.name} (Tier $nextLevel) in ${county.name}.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, counties = countiesMap, chronicle = chr.take(140))
    }

    fun assignCouncilor(prev: GameState, seat: String, charId: String): GameState {
        val councilMap = prev.council.toMutableMap()
        val cur = councilMap[seat] ?: return prev
        councilMap[seat] = cur.copy(councilorId = charId, progress = 0)
        return prev.copy(council = councilMap)
    }

    fun updateCouncilTask(prev: GameState, seat: String, taskId: String, targetCountyId: String? = null, targetCharId: String? = null): GameState {
        val councilMap = prev.council.toMutableMap()
        val cur = councilMap[seat] ?: return prev
        councilMap[seat] = cur.copy(taskId = taskId, targetCountyId = targetCountyId, targetCharacterId = targetCharId, progress = 0)
        return prev.copy(council = councilMap)
    }

    fun startScheme(prev: GameState, type: String, targetId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val target = prev.characters[targetId] ?: return prev
        val isHostile = type == "murder" || type == "fabricate_hook"
        val sm = prev.schemes.filterValues { !(it.ownerId == player.id && it.isHostile == isHostile) }.toMutableMap()
        val pStats = getEffectiveStats(prev, player.id)
        val tStats = getEffectiveStats(prev, target.id)
        val baseSuccess = if (isHostile) clamp(45 + (pStats.intrigue - tStats.intrigue) * 3, 15, 92) else clamp(60 + (pStats.diplomacy - tStats.intrigue) * 2, 25, 95)
        val sId = uid("sch")
        sm[sId] = Scheme(sId, type, player.id, targetId, 10, baseSuccess, clamp(65 + (pStats.intrigue - tStats.intrigue) * 2, 20, 95), emptyList(), isHostile, false)
        return prev.copy(schemes = sm)
    }

    fun declareWar(prev: GameState, targetRulerId: String, casusBelli: String, targetCountyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val defenderTop = getTopLiegeId(prev, targetRulerId)
        if (defenderTop == player.id) return prev

        val truce = getActiveTruce(prev, player.id, defenderTop)
        val hadNap = hasNonAggressionPact(prev, player.id, defenderTop)
        val costPrestige = (if (casusBelli == "duchy_conquest") 120 else 60) + (if (truce != null) 100 else 0) + (if (hadNap) 80 else 0)
        if (player.prestige < costPrestige) return prev

        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(prestige = player.prestige - costPrestige)
        val tm = if (truce != null) prev.truces.filterKeys { it != truce.id } else prev.truces
        val am = prev.alliances.filterValues {
            val samePair = (it.memberAId == player.id && it.memberBId == defenderTop) || (it.memberBId == player.id && it.memberAId == defenderTop)
            !(samePair && it.pactType in listOf("alliance", "non_aggression", "defensive_pact", "trade_charter"))
        }
        val gm = prev.guarantees.filterValues {
            !((it.guarantorId == player.id && it.protectedId == defenderTop) || (it.guarantorId == defenderTop && it.protectedId == player.id))
        }
        if (truce != null || hadNap) {
            val pen = (if (truce != null) 15 else 0) + (if (hadNap) 20 else 0)
            for (v in getAllVassals(prev, player.id)) {
                val ov = v.opinionOverrides.toMutableMap()
                ov[player.id] = clamp((ov[player.id] ?: 0) - pen, -100, 100)
                cm[v.id] = v.copy(opinionOverrides = ov)
            }
        }

        val county = prev.counties[targetCountyId]
        val wId = uid("war")
        val warName = if (casusBelli == "duchy_conquest" && county != null) "${player.firstName}'s War for ${county.duchyName}" else "${player.firstName}'s War for ${county?.name ?: "Title"}"
        val wm = prev.wars.toMutableMap()
        wm[wId] = War(wId, warName, player.id, defenderTop, casusBelli, targetCountyId, 0, prev.year)

        val armiesMap = prev.armies.toMutableMap()
        armiesMap.values.find { it.ownerId == player.id }?.let { pa -> armiesMap[pa.id] = pa.copy(isRaised = true) }

        val infGain = (if (casusBelli == "duchy_conquest") 12 else 7) + (if (truce != null) 14 else 0) + (if (hadNap) 10 else 0)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${player.titlePrefix} ${player.firstName} declared war upon ${cm[defenderTop]?.firstName} for ${if (casusBelli == "duchy_conquest" && county != null) county.duchyName else county?.name ?: "domain"}!", "war")) + prev.chronicle
        return prev.copy(characters = cm, truces = tm, alliances = am, guarantees = gm, wars = wm, armies = armiesMap, infamy = clamp(prev.infamy + infGain, 0, 100), chronicle = chr.take(140))
    }

    fun concludeWar(prev: GameState, warId: String, mode: String): GameState {
        val war = prev.wars[warId] ?: return prev
        val player = prev.characters[prev.playerId] ?: return prev
        val isPlayerAtk = war.attackerId == player.id
        val enemyId = if (isPlayerAtk) war.defenderId else war.attackerId
        val pScore = if (isPlayerAtk) war.warscore else -war.warscore

        val cm = prev.characters.toMutableMap()
        val countiesMap = prev.counties.toMutableMap()
        val dm = prev.dynasties.toMutableMap()
        val tributes = prev.tributaries.toMutableMap()
        val chr = prev.chronicle.toMutableList()

        when (mode) {
            "enforce" -> {
                if (pScore < 80) return prev
                if (war.casusBelli == "independence" && isPlayerAtk) {
                    cm[player.id] = player.copy(liegeId = null, prestige = player.prestige + 180)
                    dm[player.dynastyId]?.let { dm[player.dynastyId] = it.copy(renown = it.renown + 65) }
                    chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${player.firstName} won Sovereign Independence by sword!", "war"))
                } else if (isPlayerAtk) {
                    val tc = countiesMap[war.targetCountyId]
                    if (tc != null) {
                        if (war.casusBelli == "duchy_conquest") {
                            var cntCount = 0
                            for ((cid, c) in countiesMap.entries.toList()) {
                                if (c.duchyId == tc.duchyId && isSubjectOf(prev, c.holderId, war.defenderId)) {
                                    countiesMap[cid] = c.copy(holderId = player.id, control = 65)
                                    cntCount++
                                }
                            }
                            if (cntCount == 0) {
                                countiesMap[tc.id] = tc.copy(holderId = player.id, control = 65)
                                cntCount = 1
                            }
                            cm[player.id] = player.copy(prestige = player.prestige + 110 + cntCount * 35)
                            dm[player.dynastyId]?.let { dm[player.dynastyId] = it.copy(renown = it.renown + 40 + cntCount * 15) }
                            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Duchy Conquest! ${tc.duchyName} ceded to ${player.firstName}.", "war"))
                        } else {
                            countiesMap[tc.id] = tc.copy(holderId = player.id, control = 65)
                            cm[player.id] = player.copy(prestige = player.prestige + 120)
                            dm[player.dynastyId]?.let { dm[player.dynastyId] = it.copy(renown = it.renown + 45) }
                            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Victory! ${tc.name} was ceded to ${player.firstName}.", "war"))
                        }
                    }
                } else {
                    cm[war.attackerId]?.let { enemy -> cm[enemy.id] = enemy.copy(imprisonedById = player.id) }
                    cm[player.id] = player.copy(gold = player.gold + 100, prestige = player.prestige + 110)
                }
            }
            "tribute" -> {
                if (pScore < 55) return prev
                val enemy = cm[enemyId] ?: return prev
                val tribGold = when (enemy.rank) { "Emperor" -> 14.0; "King" -> 11.0; "Duke" -> 8.0; else -> 5.0 }
                if (tributes.values.none { it.suzerainId == player.id && it.tributaryId == enemy.id }) {
                    val pId = uid("trib")
                    tributes[pId] = TributaryPact(pId, player.id, enemy.id, tribGold)
                }
                cm[player.id] = player.copy(prestige = player.prestige + 95, gold = player.gold + 45)
                val ov = enemy.opinionOverrides.toMutableMap()
                ov[player.id] = clamp((ov[player.id] ?: 0) - 20, -100, 100)
                cm[enemy.id] = enemy.copy(opinionOverrides = ov)
                chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "Tributary Peace: ${enemy.firstName} pays ${tribGold.toInt()}g/mo to ${player.firstName}.", "diplomacy"))
            }
            else -> {
                cm[player.id] = player.copy(prestige = max(0.0, player.prestige - 25))
                chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "White Peace sealed in ${war.name}.", "diplomacy"))
            }
        }

        val truces = prev.truces.toMutableMap()
        val tId = uid("truce")
        truces[tId] = Truce(tId, war.attackerId, war.defenderId, prev.year + 5)
        for ((cid, c) in countiesMap.entries.toList()) {
            val clearOcc = c.occupiedByWarId == warId
            val clearBlockade = (c.navalBlockadedById == war.attackerId && isSubjectOf(prev, c.holderId, war.defenderId)) ||
                (c.navalBlockadedById == war.defenderId && isSubjectOf(prev, c.holderId, war.attackerId))
            if (clearOcc || clearBlockade) {
                countiesMap[cid] = c.copy(
                    occupiedByWarId = if (clearOcc) null else c.occupiedByWarId,
                    occupiedByRulerId = if (clearOcc) null else c.occupiedByRulerId,
                    navalBlockadedById = if (clearBlockade) null else c.navalBlockadedById
                )
            }
        }
        val infDelta = when {
            mode == "enforce" && isPlayerAtk && war.casusBelli == "duchy_conquest" -> 10
            mode == "enforce" && isPlayerAtk -> 5
            mode == "white_peace" -> -6
            else -> 0
        }
        val nextWars = prev.wars.filterKeys { it != warId }
        val nextSkirmishes = prev.skirmishMissions.filterValues { sk ->
            val top = getTopLiegeId(prev, sk.ownerId)
            nextWars.values.any { w -> w.attackerId == top || w.defenderId == top }
        }
        val playerStillAtWar = nextWars.values.any { it.attackerId == player.id || it.defenderId == player.id }
        val nextArmies = if (!playerStillAtWar) prev.armies.filterKeys { !it.startsWith("army_ally_") } else prev.armies
        val nextPendingBattle = if (prev.pendingBattle?.warId == warId) null else prev.pendingBattle
        val nextFleets = prev.fleets.mapValues { (_, fl) ->
            if (fl.mission == "blockade" && fl.targetCountyId != null) {
                val tc = countiesMap[fl.targetCountyId]
                if (tc != null && tc.navalBlockadedById == null &&
                    ((fl.ownerId == war.attackerId && isSubjectOf(prev, tc.holderId, war.defenderId)) ||
                        (fl.ownerId == war.defenderId && isSubjectOf(prev, tc.holderId, war.attackerId)))
                ) {
                    fl.copy(mission = "patrol", targetCountyId = null)
                } else fl
            } else fl
        }
        return prev.copy(
            characters = cm, counties = countiesMap, dynasties = dm, tributaries = tributes,
            truces = truces, wars = nextWars, skirmishMissions = nextSkirmishes,
            armies = nextArmies, fleets = nextFleets, pendingBattle = nextPendingBattle,
            infamy = clamp(prev.infamy + infDelta, 0, 100),
            chronicle = chr.take(140)
        )
    }

    fun toggleRaiseArmy(prev: GameState): GameState {
        val army = prev.armies.values.find { it.ownerId == prev.playerId && !it.isMercenary && !it.isHolyOrder }
            ?: prev.armies.values.find { it.ownerId == prev.playerId } ?: return prev
        val nextRaised = !army.isRaised
        val cap = prev.characters[prev.playerId]?.capitalCountyId ?: army.countyId
        val am = prev.armies.toMutableMap()
        am[army.id] = if (nextRaised) {
            army.copy(isRaised = true, morale = max(85, army.morale), supplies = max(85, army.supplies), wallBreach = 0, garrisonStrength = 0)
        } else {
            army.copy(
                isRaised = false, targetCountyId = null, marchProgress = 0,
                siegingCountyId = null, siegeProgress = 0.0, wallBreach = 0,
                garrisonStrength = 0, morale = 100, supplies = 100,
                supplyStatus = "connected", countyId = cap
            )
        }
        val actMsg = if (nextRaised) "Mustered ${army.name} (${army.levies} levies + Men-at-Arms)." else "Stood down ${army.name} back to ${prev.counties[cap]?.name ?: "capital"}."
        return prev.copy(armies = am, armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, actMsg))
    }

    fun orderArmyMove(prev: GameState, targetCountyId: String): GameState {
        val pArmies = prev.armies.values.filter { it.ownerId == prev.playerId }
        val primary = pArmies.find { !it.isMercenary && !it.isHolyOrder } ?: pArmies.firstOrNull() ?: return prev
        if (!primary.isRaised || primary.countyId == targetCountyId) return prev
        val curr = prev.counties[primary.countyId] ?: return prev
        if (targetCountyId !in curr.neighbors) return prev

        val am = prev.armies.toMutableMap()
        for (a in pArmies) {
            if (!a.isRaised) continue
            val aCurr = prev.counties[a.countyId]
            if (a.countyId == primary.countyId || (aCurr != null && targetCountyId in aCurr.neighbors)) {
                am[a.id] = a.copy(targetCountyId = targetCountyId, marchProgress = 0, siegingCountyId = null, siegeProgress = 0.0)
            }
        }
        val tgtName = prev.counties[targetCountyId]?.name ?: targetCountyId
        return prev.copy(armies = am, armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "${primary.name} ordered to march on $tgtName."))
    }

    fun recruitMenAtArms(prev: GameState, type: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val army = prev.armies.values.find { it.ownerId == player.id && !it.isMercenary && !it.isHolyOrder } ?: return prev
        val def = GameCatalogs.MEN_AT_ARMS_CATALOG[type] ?: return prev
        if (player.gold < def.recruitCost) return prev

        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - def.recruitCost))
        val list = army.menAtArms.toMutableList()
        val idx = list.indexOfFirst { it.type == type }
        if (idx >= 0) {
            list[idx] = list[idx].copy(maxSize = list[idx].maxSize + def.menPerRank, size = list[idx].size + def.menPerRank)
        } else {
            list.add(MenAtArmsRegiment(uid("maa"), type, def.name, def.menPerRank, def.menPerRank, def.damage, def.toughness, def.siegePower, def.monthlyUpkeep))
        }
        val am = prev.armies.toMutableMap()
        am[army.id] = army.copy(menAtArms = list)
        return prev.copy(
            characters = cm, armies = am,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Recruited +${def.menPerRank} ${def.name} (-${def.recruitCost}g).")
        )
    }

    fun assignArmyCommander(prev: GameState, armyId: String, charId: String): GameState {
        val army = prev.armies[armyId] ?: return prev
        val cmdr = prev.characters[charId] ?: return prev
        if (army.ownerId != prev.playerId || !cmdr.isAlive || cmdr.imprisonedById != null) return prev
        val am = prev.armies.toMutableMap()
        am[armyId] = army.copy(commanderId = charId)
        return prev.copy(
            armies = am,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Appointed ${cmdr.titlePrefix} ${cmdr.firstName} to command ${army.name}.")
        )
    }

    fun recruitSpecialistCommander(prev: GameState, archetypeId: String, assignToFleet: Boolean = false): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val arch = GameCatalogs.COMMANDER_ARCHETYPES.find { it.id == archetypeId } ?: return prev
        if (player.gold < arch.hireCost) return prev

        val namePool = listOf("Belisarius", "Subutai", "Roger", "Alexios", "Tughril", "Bohemond", "Guglielmo", "Tariq", "Basil", "Oleg")
        val firstName = namePool.random()
        val cId = uid("char")
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - arch.hireCost))
        cm[cId] = Character(
            id = cId,
            firstName = firstName,
            titlePrefix = if (assignToFleet) "Admiral" else "Commander",
            dynastyId = player.dynastyId,
            gender = "male",
            age = 24 + Random.nextInt(14),
            health = 94,
            isAlive = true,
            rank = "Baron",
            primaryTitle = arch.title,
            liegeId = player.id,
            capitalCountyId = player.capitalCountyId,
            culture = player.culture,
            faith = player.faith,
            traits = listOf(arch.traitId, "brave"),
            baseStats = Attributes(
                diplomacy = 7,
                martial = arch.martial,
                stewardship = 8,
                intrigue = arch.intrigue,
                learning = 7,
                prowess = arch.prowess
            ),
            gold = 15.0,
            prestige = 65.0,
            piety = 25.0,
            dread = if (arch.traitId == "raider") 12 else 5,
            opinionOverrides = mapOf(player.id to 40)
        )

        var nextState = prev.copy(characters = cm)
        if (assignToFleet) {
            val (sWithFleet, fleet) = ensurePlayerFleet(nextState)
            nextState = sWithFleet
            if (fleet != null) {
                val fm = nextState.fleets.toMutableMap()
                fm[fleet.id] = fleet.copy(admiralId = cId)
                nextState = nextState.copy(fleets = fm)
            }
        } else {
            val am = nextState.armies.toMutableMap()
            val pArmy = am.values.find { it.ownerId == player.id && !it.isMercenary && !it.isHolyOrder }
            if (pArmy != null) {
                am[pArmy.id] = pArmy.copy(commanderId = cId)
                nextState = nextState.copy(armies = am)
            }
        }

        val roleTxt = if (assignToFleet) "Royal Fleet Admiral" else "Field Commander"
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Recruited $firstName (${arch.title}) as $roleTxt.", "war")) + prev.chronicle
        return nextState.copy(
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Recruited $firstName (${arch.title}) as $roleTxt (-${arch.hireCost}g)."),
            chronicle = chr.take(140)
        )
    }

    fun assignUnitBattleOrder(prev: GameState, unitType: String, orderId: String): GameState {
        if (GameCatalogs.BATTLE_UNIT_ORDERS.none { it.id == orderId }) return prev
        val am = prev.armies.toMutableMap()
        val pArmy = am.values.find { it.ownerId == prev.playerId && !it.isMercenary && !it.isHolyOrder } ?: return prev
        val nextOrders = pArmy.unitOrders.toMutableMap()
        nextOrders[unitType] = orderId
        am[pArmy.id] = pArmy.copy(unitOrders = nextOrders)
        val unitLabel = if (unitType == "levies") "Levy Center" else (GameCatalogs.MEN_AT_ARMS_CATALOG[unitType]?.name ?: unitType)
        val orderName = GameCatalogs.getUnitOrderDef(orderId).name
        return prev.copy(
            armies = am,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Ordered $unitLabel -> $orderName.")
        )
    }

    fun ensurePlayerFleet(prev: GameState): Pair<GameState, NavalFleet?> {
        val player = prev.characters[prev.playerId] ?: return prev to null
        val existing = prev.fleets.values.find { it.ownerId == player.id }
        if (existing != null) return prev to existing

        val coastal = getRealmCounties(prev, player.id).filter { it.isCoastal }
            .sortedByDescending { it.portLevel }
            .firstOrNull()
        val homePort = coastal ?: return prev to null
        val fId = "fleet_${player.id}"
        val fleet = NavalFleet(
            id = fId,
            ownerId = player.id,
            name = "${player.firstName}'s Royal Armada",
            portCountyId = homePort.id,
            galleys = 6 + homePort.portLevel * 2,
            dromons = if (homePort.portLevel >= 2) 2 else 1,
            cogs = 4 + homePort.portLevel,
            admiralId = null,
            mission = "patrol"
        )
        val fm = prev.fleets.toMutableMap()
        fm[fId] = fleet
        return prev.copy(fleets = fm) to fleet
    }

    fun upgradeCoastalPort(prev: GameState, countyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (!county.isCoastal || getTopLiegeId(prev, county.holderId) != player.id || county.portLevel >= 3) return prev
        val cost = when (county.portLevel) {
            0 -> 65
            1 -> 110
            else -> 165
        }
        if (player.gold < cost) return prev

        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - cost))
        val cntMap = prev.counties.toMutableMap()
        val nextLevel = county.portLevel + 1
        cntMap[countyId] = county.copy(portLevel = nextLevel, development = min(50, county.development + 1))
        var nextState = prev.copy(characters = cm, counties = cntMap)
        val (withFleet, fleet) = ensurePlayerFleet(nextState)
        nextState = withFleet
        if (fleet != null) {
            val fm = nextState.fleets.toMutableMap()
            fm[fleet.id] = fleet.copy(galleys = fleet.galleys + 2, cogs = fleet.cogs + 1)
            nextState = nextState.copy(fleets = fm)
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Expanded ${county.name} Naval Arsenal & Harbor to Tier $nextLevel (+2 Galleys).", "trade")) + prev.chronicle
        return nextState.copy(
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Upgraded ${county.name} Naval Port to Tier $nextLevel (+2 Galleys, +1 Cog)."),
            chronicle = chr.take(140)
        )
    }

    fun buildNavalShip(prev: GameState, shipType: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val (withFleet, fleet) = ensurePlayerFleet(prev)
        if (fleet == null) return prev
        val cost = when (shipType) {
            "galley" -> 55
            "dromon" -> 95
            else -> 45
        }
        if (player.gold < cost) return prev
        val cm = withFleet.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - cost))
        val fm = withFleet.fleets.toMutableMap()
        val updated = when (shipType) {
            "galley" -> fleet.copy(galleys = fleet.galleys + 4)
            "dromon" -> fleet.copy(dromons = fleet.dromons + 2)
            else -> fleet.copy(cogs = fleet.cogs + 4)
        }
        fm[fleet.id] = updated
        val shipTxt = when (shipType) {
            "galley" -> "+4 War Galleys"
            "dromon" -> "+2 Greek-Fire Dromons"
            else -> "+4 Merchant/Supply Cogs"
        }
        return withFleet.copy(
            characters = cm,
            fleets = fm,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Constructed $shipTxt at ${prev.counties[fleet.portCountyId]?.name ?: "Royal Harbor"} (-${cost}g).")
        )
    }

    fun assignFleetOfficer(prev: GameState, charId: String): GameState {
        val cmdr = prev.characters[charId] ?: return prev
        if (!cmdr.isAlive || cmdr.imprisonedById != null) return prev
        val (withFleet, fleet) = ensurePlayerFleet(prev)
        if (fleet == null) return prev
        val fm = withFleet.fleets.toMutableMap()
        fm[fleet.id] = fleet.copy(admiralId = charId)
        return withFleet.copy(
            fleets = fm,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Appointed ${cmdr.titlePrefix} ${cmdr.firstName} as Officer Commanding ${fleet.name}.")
        )
    }

    fun setFleetMission(prev: GameState, mission: String, targetCountyId: String? = null): GameState {
        if (GameCatalogs.NAVAL_MISSIONS.none { it.id == mission }) return prev
        val player = prev.characters[prev.playerId] ?: return prev
        val (withFleet, rawFleet) = ensurePlayerFleet(prev)
        var fleet = rawFleet ?: return prev
        val cntMap = withFleet.counties.toMutableMap()

        // Clear any prior blockades imposed by player
        for ((cid, cnt) in cntMap.entries.toList()) {
            if (cnt.navalBlockadedById == player.id) {
                cntMap[cid] = cnt.copy(navalBlockadedById = null)
            }
        }

        val target = targetCountyId?.let { cntMap[it] }
        if ((mission == "blockade" || mission == "piracy") && (target == null || !target.isCoastal || getTopLiegeId(withFleet, target.holderId) == player.id)) {
            return prev
        }

        var admId = fleet.admiralId
        if (mission == "piracy" && (admId == null || withFleet.characters[admId]?.isAlive != true)) {
            val bestOfficer = SimulationEngine.getCourtiers(withFleet, player.id)
                .filter { it.age >= 16 && it.imprisonedById == null && it.id != player.id }
                .maxByOrNull { val s = getEffectiveStats(withFleet, it.id); s.martial + s.intrigue }
            admId = bestOfficer?.id ?: player.id
        }

        val cm = withFleet.characters.toMutableMap()
        if (mission == "blockade" && target != null) {
            cntMap[target.id] = target.copy(navalBlockadedById = player.id)
            val foeTop = getTopLiegeId(withFleet, target.holderId)
            cm[foeTop]?.let { foe ->
                val ov = foe.opinionOverrides.toMutableMap()
                ov[player.id] = clamp((ov[player.id] ?: 0) - 20, -100, 100)
                cm[foeTop] = foe.copy(opinionOverrides = ov)
            }
        }

        fleet = fleet.copy(mission = mission, targetCountyId = target?.id, admiralId = admId)
        val fm = withFleet.fleets.toMutableMap()
        fm[fleet.id] = fleet

        val mDef = GameCatalogs.NAVAL_MISSIONS.find { it.id == mission }
        val logText = when (mission) {
            "blockade" -> "Ordered ${fleet.name} to Blockade ${target?.name} harbor & sea lanes!"
            "piracy" -> "Dispatched ${cm[admId]?.firstName ?: "Corsair Officer"} with ${fleet.name} on Piracy raids off ${target?.name}."
            else -> "Ordered ${fleet.name} to ${mDef?.name ?: mission}."
        }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, logText, "trade")) + prev.chronicle
        return withFleet.copy(
            characters = cm,
            counties = cntMap,
            fleets = fm,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, logText),
            chronicle = chr.take(140)
        )
    }

    fun launchNavalWar(prev: GameState, targetCountyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val target = prev.counties[targetCountyId] ?: return prev
        if (!target.isCoastal) return prev
        val defenderTop = getTopLiegeId(prev, target.holderId)
        if (defenderTop == player.id || player.prestige < 45) return prev
        val (withFleet, fleet) = ensurePlayerFleet(prev)
        if (fleet == null) return prev

        val cm = withFleet.characters.toMutableMap()
        cm[player.id] = player.copy(prestige = round1(player.prestige - 45))
        val wId = uid("war")
        val wm = withFleet.wars.toMutableMap()
        wm[wId] = War(wId, "${player.firstName}'s Maritime War for ${target.name}", player.id, defenderTop, "naval_war", target.id, 0, prev.year)

        val am = withFleet.armies.toMutableMap()
        am.values.find { it.ownerId == player.id }?.let { pa -> am[pa.id] = pa.copy(isRaised = true) }

        val cntMap = withFleet.counties.toMutableMap()
        cntMap[target.id] = target.copy(navalBlockadedById = player.id)

        val fm = withFleet.fleets.toMutableMap()
        fm[fleet.id] = fleet.copy(mission = "blockade", targetCountyId = target.id)

        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${player.titlePrefix} ${player.firstName} declared Naval War for ${target.name} & blockaded its port!", "war")) + prev.chronicle
        return withFleet.copy(
            characters = cm,
            wars = wm,
            armies = am,
            counties = cntMap,
            fleets = fm,
            infamy = clamp(prev.infamy + 7, 0, 100),
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Declared Maritime War for ${target.name}; Armada blockaded harbor!"),
            chronicle = chr.take(140)
        )
    }

    fun hireMercenaryCompany(prev: GameState, companyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val def = GameCatalogs.MERCENARY_COMPANIES.find { it.id == companyId } ?: return prev
        val armyKey = "army_${def.id}"
        if (player.gold < def.hireCost || def.minYear > prev.year || prev.armies.containsKey(armyKey)) return prev
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold - def.hireCost))
        val am = prev.armies.toMutableMap()
        val maaType = when (def.id) {
            "merc_ghulam" -> "horse_archers"
            "merc_catalan" -> "crossbowmen"
            "merc_lombard" -> "sapper_engineers"
            else -> "armored_footmen"
        }
        val catDef = GameCatalogs.MEN_AT_ARMS_CATALOG[maaType]
        val regs = if (def.id == "merc_lombard") {
            val mang = GameCatalogs.MEN_AT_ARMS_CATALOG["mangonels"]!!
            listOf(
                MenAtArmsRegiment(uid("maa"), "sapper_engineers", "Lombard Master Sappers", 150, 150, 16, 22, 12.0, 0.0),
                MenAtArmsRegiment(uid("maa"), "mangonels", "Lombard Siege Mangonels", 50, 50, mang.damage, mang.toughness, 20.0, 0.0)
            )
        } else {
            listOf(
                MenAtArmsRegiment(
                    uid("maa"), maaType, def.maaName, def.maaCount, def.maaCount,
                    def.maaDamage, catDef?.toughness ?: 28, def.maaSiege, 0.0
                )
            )
        }
        am[armyKey] = Army(
            id = armyKey, ownerId = player.id, name = def.name,
            countyId = player.capitalCountyId ?: prev.counties.keys.first(),
            targetCountyId = null, marchProgress = 0,
            levies = def.levies, maxLevies = def.levies,
            menAtArms = regs, commanderId = player.id,
            supplies = 100, isRaised = true, siegeProgress = 0.0, siegingCountyId = null,
            isMercenary = true, expiresYear = prev.year + 3,
            tacticStance = if (maaType == "horse_archers") "feigned_retreat" else "balanced",
            siegeTactic = if (def.id == "merc_lombard") "sap" else "bombard"
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Hired the ${def.name} on a 3-year contract!", "war")) + prev.chronicle
        return prev.copy(characters = cm, armies = am, chronicle = chr.take(140))
    }

    fun setArmyTacticStance(prev: GameState, stanceId: String): GameState {
        if (GameCatalogs.TACTICAL_DOCTRINES.none { it.id == stanceId }) return prev
        val am = prev.armies.toMutableMap()
        var changed = false
        for ((aid, a) in am.entries.toList()) {
            if (a.ownerId == prev.playerId && a.tacticStance != stanceId) {
                am[aid] = a.copy(tacticStance = stanceId)
                changed = true
            }
        }
        return if (changed) prev.copy(armies = am) else prev
    }

    fun setSiegeTactic(prev: GameState, tacticId: String): GameState {
        if (GameCatalogs.SIEGE_TACTICS.none { it.id == tacticId }) return prev
        val am = prev.armies.toMutableMap()
        var changed = false
        for ((aid, a) in am.entries.toList()) {
            if (a.ownerId == prev.playerId && a.siegeTactic != tacticId) {
                am[aid] = a.copy(siegeTactic = tacticId)
                changed = true
            }
        }
        return if (changed) prev.copy(armies = am) else prev
    }

    fun toggleArmyForageMode(prev: GameState): GameState {
        val am = prev.armies.toMutableMap()
        val primary = am.values.find { it.ownerId == prev.playerId && !it.isMercenary && !it.isHolyOrder }
            ?: am.values.find { it.ownerId == prev.playerId } ?: return prev
        val nextMode = !primary.forageMode
        for ((aid, a) in am.entries.toList()) {
            if (a.ownerId == prev.playerId) am[aid] = a.copy(forageMode = nextMode)
        }
        return prev.copy(armies = am)
    }

    fun scorchCounty(prev: GameState, countyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (getTopLiegeId(prev, county.holderId) != player.id || county.scorchedUntilDays > 60) return prev
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(prestige = max(0.0, round1(player.prestige - 10)))
        val cntMap = prev.counties.toMutableMap()
        cntMap[countyId] = county.copy(scorchedUntilDays = 120, control = max(20, county.control - 15))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Scorched Earth ordered in ${county.name}! Invading armies will starve quickly.", "war")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }

    fun assaultSiegeBreach(prev: GameState): GameState {
        val army = prev.armies.values.find { it.ownerId == prev.playerId && it.isRaised && it.siegingCountyId != null } ?: return prev
        val county = prev.counties[army.siegingCountyId!!] ?: return prev
        val activeWar = SimulationEngine.findWarBetweenRulerAndCounty(prev, army.ownerId, county) ?: return prev
        if (army.levies < 200) return prev

        val breach = army.wallBreach
        val garrison = if (army.garrisonStrength > 0) army.garrisonStrength else county.fortLevel * 140
        val footPower = army.menAtArms.filter { it.type in listOf("armored_footmen", "pikemen", "sapper_engineers") }.sumOf { it.size * 1.4 }
        val assaultStrength = army.levies * (0.45 + breach * 0.25) + footPower * (1.0 + breach * 0.35)
        val successChance = clamp((assaultStrength / max(150.0, garrison.toDouble())) * (28 + breach * 24), 12.0, 96.0)

        val casualtyPct = when (breach) {
            0 -> 0.28
            1 -> 0.19
            2 -> 0.12
            else -> 0.06
        }
        val loss = max(45, (army.levies * casualtyPct).roundToInt())
        val updatedArmy = army.copy(
            levies = max(80, army.levies - loss),
            morale = clamp(army.morale - (if (breach == 0) 18 else 8), 15, 100)
        )

        if (Random.nextDouble() * 100.0 < successChance) {
            val am = prev.armies.toMutableMap()
            am[army.id] = updatedArmy
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${army.name} stormed the walls of ${county.name} (Breach $breach/3, -$loss men)!", "war")) + prev.chronicle
            return SimulationEngine.completeCountySiegeCapture(
                prev.copy(armies = am, chronicle = chr.take(140)),
                updatedArmy, county, activeWar, starvedOut = false
            )
        } else {
            val garDmg = max(40, (garrison * (0.18 + breach * 0.12)).roundToInt())
            val am = prev.armies.toMutableMap()
            am[army.id] = updatedArmy.copy(
                garrisonStrength = max(40, garrison - garDmg),
                morale = max(15, updatedArmy.morale - 12)
            )
            val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Assault on ${county.name} repulsed (-$loss men, enemy garrison -$garDmg)!", "war")) + prev.chronicle
            return prev.copy(armies = am, chronicle = chr.take(140))
        }
    }

    fun dispatchSkirmishMission(
        prev: GameState,
        missionType: String,
        targetCountyId: String,
        targetArmyId: String? = null
    ): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val def = GameCatalogs.SKIRMISH_MISSION_DEFS.find { it.id == missionType } ?: return prev
        val raisedArmies = prev.armies.values.filter { it.ownerId == player.id && it.isRaised }
        val primary = raisedArmies.find { !it.isMercenary && !it.isHolyOrder } ?: raisedArmies.firstOrNull() ?: return prev
        val targetCounty = prev.counties[targetCountyId] ?: return prev

        if (player.prestige < def.prestigeCost) return prev
        if (prev.skirmishMissions.values.count { it.ownerId == player.id } >= 3) return prev
        if (prev.skirmishMissions.values.any { it.ownerId == player.id && it.missionType == missionType && it.targetCountyId == targetCountyId }) return prev

        val mobileTypes = setOf("horse_archers", "peltast_skirmishers", "scout_outriders", "light_horsemen")
        val mobileRegs = raisedArmies.flatMap { it.menAtArms }.filter { it.type in mobileTypes && it.size > 0 }
        if (mobileRegs.isEmpty()) return prev

        var strength = 0
        var unitName = "Skirmisher Outriders"
        for (reg in mobileRegs) {
            val weight = when (reg.type) {
                "horse_archers" -> if (missionType == "harass_army" || missionType == "cut_supply") 1.55 else 1.25
                "peltast_skirmishers" -> if (targetCounty.terrain in listOf("hills", "mountains", "forest")) 1.5 else 1.15
                "scout_outriders" -> if (missionType == "ambush_scouts" || missionType == "forage_convoy") 1.4 else 1.2
                else -> 0.9
            }
            strength += (reg.size * 0.55 * weight).roundToInt()
            if (reg.type == "horse_archers") unitName = "Horse-Archer Skirmishers"
            else if (reg.type == "peltast_skirmishers" && unitName == "Skirmisher Outriders") unitName = "Peltast Raiders"
        }
        strength = strength.coerceIn(60, 420)

        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(prestige = max(0.0, round1(player.prestige - def.prestigeCost)))
        val sid = uid("skm")
        val sm = prev.skirmishMissions.toMutableMap()
        sm[sid] = SkirmishMission(
            id = sid,
            ownerId = player.id,
            unitName = unitName,
            missionType = missionType,
            originCountyId = primary.countyId,
            targetCountyId = targetCountyId,
            targetArmyId = targetArmyId,
            strength = strength,
            progress = 15,
            daysActive = 0,
            resolved = false
        )
        val chr = listOf(
            ChronicleEntry(uid("chr"), prev.year, prev.month, "Dispatched $unitName (${def.name}) toward ${targetCounty.name}.", "war")
        ) + prev.chronicle
        return prev.copy(
            characters = cm,
            skirmishMissions = sm,
            armyActionsLog = appendArmyAction(prev.armyActionsLog, prev, "Dispatched $unitName (${def.name}) to ${targetCounty.name}."),
            chronicle = chr.take(140)
        )
    }

    fun raiseHolyOrder(prev: GameState): GameState {
        if (prev.noFaithSystem) return prev
        val player = prev.characters[prev.playerId] ?: return prev
        val armyKey = "army_holy_order"
        if (player.piety < 180 || prev.armies.containsKey(armyKey)) return prev
        val orderName = when {
            "Islam" in player.faith -> "Ghazi Mujahidin Order"
            "Orthodox" in player.faith -> "Order of Saint Demetrius"
            else -> "Knights of the Sacred Sepulchre"
        }
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(piety = player.piety - 180)
        val am = prev.armies.toMutableMap()
        am[armyKey] = Army(
            armyKey, player.id, orderName, player.capitalCountyId ?: prev.counties.keys.first(), null, 0,
            850, 850,
            listOf(MenAtArmsRegiment(uid("maa"), "light_horsemen", "Templar Heavy Knights", 300, 300, 44, 32, 1.5, 0.0)),
            player.id, 100, true, 0.0, null, isHolyOrder = true, expiresYear = prev.year + 3
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Called forth the $orderName under your banner!", "war")) + prev.chronicle
        return prev.copy(characters = cm, armies = am, chronicle = chr.take(140))
    }

    fun pledgeToGreatHolyWar(prev: GameState): GameState {
        if (prev.noFaithSystem) return prev
        val player = prev.characters[prev.playerId] ?: return prev
        val ghw = prev.greatHolyWar ?: return prev
        if (player.gold < 50 || player.id in ghw.pledgedIds) return prev
        val cm = prev.characters.toMutableMap()
        val traits = if ("holy_warrior" in player.traits) player.traits else player.traits + "holy_warrior"
        cm[player.id] = player.copy(gold = player.gold - 50, piety = player.piety + 150, prestige = player.prestige + 50, traits = traits)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${player.firstName} pledged banners to the ${ghw.name}!", "war")) + prev.chronicle
        return prev.copy(characters = cm, greatHolyWar = ghw.copy(pledgedIds = ghw.pledgedIds + player.id), chronicle = chr.take(140))
    }

    fun callAllyToWar(prev: GameState, warId: String, allyId: String): GameState {
        val war = prev.wars[warId] ?: return prev
        val player = prev.characters[prev.playerId] ?: return prev
        val ally = prev.characters[allyId] ?: return prev
        if (player.prestige < 40) return prev
        val allyArmyKey = "army_ally_${ally.id}"
        if (prev.armies.containsKey(allyArmyKey)) return prev
        val aSum = SimulationEngine.getRealmSummary(prev, ally.id)
        val levies = max(500, (aSum.maxLevies * 0.7).roundToInt())
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(prestige = player.prestige - 40)
        val am = prev.armies.toMutableMap()
        am[allyArmyKey] = Army(
            allyArmyKey, player.id, "${ally.firstName}'s Allied Banner",
            ally.capitalCountyId ?: prev.counties.keys.first(), null, 0, levies, levies,
            listOf(MenAtArmsRegiment(uid("maa"), "armored_footmen", "Allied Men-at-Arms", 150, 150, 32, 26, 1.0, 0.0)),
            ally.id, 100, true, 0.0, null, isMercenary = true, expiresYear = prev.year + 2
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${ally.firstName} honored the alliance and marched ${levies + 150} men for ${war.name}!", "war")) + prev.chronicle
        return prev.copy(characters = cm, armies = am, chronicle = chr.take(140))
    }

    fun inviteKnight(prev: GameState): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        if (player.gold < 45) return prev
        val kId = uid("char")
        val name = listOf("Valerius", "Baldwin", "Sigurd", "Leo", "Vahan", "Tariq", "Geoffrey", "Rostislav", "Hugh", "Alaric").random()
        val prowess = 13 + Random.nextInt(7)
        val martial = 10 + Random.nextInt(6)
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = player.gold - 45)
        cm[kId] = Character(
            kId, name, "Sir", player.dynastyId, "male", 22 + Random.nextInt(14), 92, true, rank = "Baron",
            primaryTitle = "Sworn Royal Champion", liegeId = player.id, capitalCountyId = player.capitalCountyId,
            culture = player.culture, faith = player.faith, traits = listOf("brave", if (Random.nextBoolean()) "scarred" else "athletic"),
            baseStats = Attributes(6, martial, 6, 5, 6, prowess), gold = 10.0, prestige = 40.0, piety = 20.0, dread = 6,
            opinionOverrides = mapOf(player.id to 35)
        )
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Sir $name (Prowess $prowess) swore knightly fealty.", "war")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun raidNeighborCounty(prev: GameState, countyId: String): GameState {
        val player = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (player.raidCooldown > 0) return prev
        val targetTop = getTopLiegeId(prev, county.holderId)
        if (getTopLiegeId(prev, player.id) == targetTop) return prev
        if (SimulationEngine.areAllied(prev, player.id, targetTop) || getActiveTruce(prev, player.id, targetTop) != null) return prev
        val pStats = getEffectiveStats(prev, player.id)
        if (!GameCatalogs.canFaithRaid(player.faith) && pStats.martial < 12) return prev

        val loot = (35 + county.development * 1.8 + Random.nextDouble() * 20.0).roundToInt()
        val cm = prev.characters.toMutableMap()
        cm[player.id] = player.copy(gold = round1(player.gold + loot), prestige = player.prestige + 40, dread = clamp(player.dread + 6, 0, 100), raidCooldown = 12)
        cm[targetTop]?.let { holder ->
            val ov = holder.opinionOverrides.toMutableMap()
            ov[player.id] = clamp((ov[player.id] ?: 0) - 22, -100, 100)
            cm[targetTop] = holder.copy(opinionOverrides = ov)
        }
        val cntMap = prev.counties.toMutableMap()
        cntMap[countyId] = county.copy(control = max(15, county.control - 14))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Raiding columns plundered ${county.name}, seizing $loot gold and +40 Prestige!", "war")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }

    fun setLifestyleFocus(prev: GameState, branch: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(lifestyleFocus = branch)
        return prev.copy(characters = cm)
    }

    fun unlockLifestylePerk(prev: GameState, perkId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val perk = GameCatalogs.PERKS_BY_ID[perkId] ?: return prev
        if (perkId in p.unlockedPerks) return prev
        val curXp = p.lifestyleXp[perk.branch] ?: 0
        if (curXp < perk.costXp) return prev
        val nextXp = p.lifestyleXp.toMutableMap()
        nextXp[perk.branch] = curXp - perk.costXp
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(lifestyleXp = nextXp, unlockedPerks = p.unlockedPerks + perkId)
        return prev.copy(characters = cm)
    }

    fun unlockDynastyLegacy(prev: GameState, branch: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val dyn = prev.dynasties[p.dynastyId] ?: return prev
        val def = GameCatalogs.DYNASTY_LEGACIES.find { it.branch == branch } ?: return prev
        val curMax = dyn.unlockedLegacies.filter { it.branch == branch }.maxOfOrNull { it.tier } ?: 0
        val nextTier = def.tiers.find { it.tier == curMax + 1 } ?: return prev
        if (dyn.renown < nextTier.costRenown) return prev
        val dm = prev.dynasties.toMutableMap()
        dm[dyn.id] = dyn.copy(renown = dyn.renown - nextTier.costRenown, unlockedLegacies = dyn.unlockedLegacies + DynastyLegacyEntry(branch, nextTier.tier))
        return prev.copy(dynasties = dm)
    }

    fun arrangeMarriage(prev: GameState, charAId: String, charBId: String): GameState {
        val a = prev.characters[charAId] ?: return prev
        val b = prev.characters[charBId] ?: return prev
        if (a.spouseId != null || b.spouseId != null || a.age < 16 || b.age < 16) return prev
        val cm = prev.characters.toMutableMap()
        val ovA = a.opinionOverrides.toMutableMap(); ovA[b.id] = clamp((ovA[b.id] ?: 0) + 20, -100, 100)
        val ovB = b.opinionOverrides.toMutableMap(); ovB[a.id] = clamp((ovB[a.id] ?: 0) + 20, -100, 100)
        cm[a.id] = a.copy(spouseId = b.id, opinionOverrides = ovA)
        cm[b.id] = b.copy(spouseId = a.id, opinionOverrides = ovB)
        cm[prev.playerId]?.let { p -> cm[p.id] = (cm[p.id] ?: p).copy(prestige = p.prestige + 50) }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Royal wedding bells rang as ${a.firstName} and ${b.firstName} wed.", "dynasty")) + prev.chronicle
        val evt = GameEvent(uid("evt"), "The Marriage of ${a.firstName} & ${b.firstName}", "Royal Nuptials", "feast",
            "${a.firstName} of ${prev.dynasties[a.dynastyId]?.name} exchanged golden rings with ${b.firstName}.",
            listOf(a.id, b.id), listOf(EventOption("opt_wed", "Raise the Golden Goblet", "+40 Prestige · -15 Tension", prestigeDelta = 40.0, stressDelta = -15)))
        return prev.copy(characters = cm, chronicle = chr.take(140), pendingEvents = prev.pendingEvents + evt)
    }

    fun disinheritChild(prev: GameState, childId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val child = prev.characters[childId] ?: return prev
        val dyn = prev.dynasties[p.dynastyId] ?: return prev
        if ((child.fatherId != p.id && child.motherId != p.id) || p.prestige < 120 || dyn.renown < 75 || childId in prev.disinheritedIds) return prev
        val cm = prev.characters.toMutableMap()
        val ov = child.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 45, -100, 100)
        cm[p.id] = p.copy(prestige = p.prestige - 120, stress = if ("just" in p.traits) clamp(p.stress + 15, 0, 300) else p.stress)
        cm[child.id] = child.copy(opinionOverrides = ov)
        val dm = prev.dynasties.toMutableMap(); dm[dyn.id] = dyn.copy(renown = dyn.renown - 75)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} formally disinherited ${child.firstName}.", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, dynasties = dm, disinheritedIds = prev.disinheritedIds + childId, designatedHeirId = if (prev.designatedHeirId == childId) null else prev.designatedHeirId, chronicle = chr.take(140))
    }

    fun sendToMonastery(prev: GameState, childId: String): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val child = prev.characters[childId] ?: return prev
        if (child.spouseId != null || p.piety < 60 || childId in prev.disinheritedIds) return prev
        val cm = prev.characters.toMutableMap()
        val ov = child.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 18, -100, 100)
        val cTraits = if ("zealous" in child.traits) child.traits else child.traits + "zealous"
        cm[p.id] = p.copy(piety = p.piety - 60)
        cm[child.id] = child.copy(traits = cTraits, opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${child.firstName} took sacred monastic vows.", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, disinheritedIds = prev.disinheritedIds + childId, designatedHeirId = if (prev.designatedHeirId == childId) null else prev.designatedHeirId, chronicle = chr.take(140))
    }

    fun designateHeir(prev: GameState, childId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val child = prev.characters[childId] ?: return prev
        if (!child.isAlive || p.prestige < 100 || (prev.crownAuthority < 4 && !hasInnovation(prev, "royal_prerogative")) || childId in prev.disinheritedIds) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 100)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} proclaimed ${child.firstName} as Designated Heir.", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, designatedHeirId = childId, chronicle = chr.take(140))
    }

    fun copeWithStress(prev: GameState, method: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.stress < 15 || p.prestige < 15) return prev
        if (method == "journal" && "journaler" !in p.traits) return prev
        if (method == "exercise" && "athletic" !in p.traits) return prev
        if (method == "confide" && p.friendIds.isEmpty()) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 15, stress = max(0, p.stress - (if (method == "exercise") 35 else 30)))
        return prev.copy(characters = cm)
    }

    fun assignGuardian(prev: GameState, childId: String, guardianId: String, focus: String): GameState {
        val child = prev.characters[childId] ?: return prev
        if (!child.isAlive || child.age >= 16) return prev
        if (guardianId.isNotBlank() && prev.characters[guardianId]?.isAlive != true) return prev
        val cm = prev.characters.toMutableMap()
        cm[childId] = child.copy(guardianId = guardianId.ifBlank { null }, educationFocus = focus)
        return prev.copy(characters = cm)
    }

    fun handlePrisoner(prev: GameState, prisonerId: String, action: String): GameState {
        if (prev.noFaithSystem && action == "convert") return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val pris = prev.characters[prisonerId] ?: return prev
        if (pris.imprisonedById != p.id) return prev
        val cm = prev.characters.toMutableMap()
        val hooksMap = prev.hooks.toMutableMap()
        val countiesMap = prev.counties.toMutableMap()
        val chr = prev.chronicle.toMutableList()

        when (action) {
            "ransom" -> {
                val valGold = when (pris.rank) { "Emperor" -> 250.0; "King" -> 180.0; "Duke" -> 100.0; else -> 50.0 }
                cm[p.id] = p.copy(gold = p.gold + valGold)
                cm[pris.id] = pris.copy(imprisonedById = null)
            }
            "release_hook" -> {
                cm[pris.id] = pris.copy(imprisonedById = null)
                val hkId = uid("hook")
                hooksMap[hkId] = Hook(hkId, p.id, pris.id, "strong", "Oath sworn upon release from dungeon")
            }
            "torture" -> {
                cm[p.id] = p.copy(dread = clamp(p.dread + 18, 0, 100), stress = if ("just" in p.traits) clamp(p.stress + 20, 0, 300) else p.stress)
                val ov = pris.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 45, -100, 100)
                cm[pris.id] = pris.copy(health = max(5, pris.health - 18), opinionOverrides = ov)
                if (hasActiveHookOn(prev, p.id, pris.id) == null) {
                    val hkId = uid("hook")
                    hooksMap[hkId] = Hook(hkId, p.id, pris.id, "strong", "Confession extracted in royal dungeon")
                }
                chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${pris.firstName} endured harsh interrogation.", "intrigue"))
            }
            "convert" -> {
                val ov = pris.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 5, -100, 100)
                cm[pris.id] = pris.copy(faith = p.faith, imprisonedById = null, opinionOverrides = ov)
                cm[p.id] = p.copy(piety = p.piety + 35)
                for (c in getDirectCounties(prev, pris.id)) countiesMap[c.id] = c.copy(faith = p.faith)
                chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${pris.firstName} embraced ${p.faith} as condition of release.", "faith"))
            }
            "banish" -> {
                val seized = max(45.0, (pris.gold * 0.85).roundToInt().toDouble())
                cm[p.id] = p.copy(gold = p.gold + seized, dread = clamp(p.dread + 12, 0, 100))
                val ov = pris.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 50, -100, 100)
                cm[pris.id] = pris.copy(gold = max(0.0, pris.gold - seized), imprisonedById = null, liegeId = if (pris.liegeId == p.id && pris.rank == "Baron") null else pris.liegeId, opinionOverrides = ov)
                chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${pris.firstName} was banished and stripped of ${seized.toInt()} gold.", "intrigue"))
            }
            "execute" -> {
                cm[pris.id] = pris.copy(imprisonedById = null)
                cm[p.id] = p.copy(dread = clamp(p.dread + 22, 0, 100), stress = if ("just" in p.traits) clamp(p.stress + 30, 0, 300) else p.stress)
                for (v in getAllVassals(prev, p.id)) {
                    val ov = v.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 10, -100, 100)
                    cm[v.id] = (cm[v.id] ?: v).copy(opinionOverrides = ov)
                }
                return killCharacter(prev.copy(characters = cm), pris.id, "Royal Execution")
            }
        }
        return prev.copy(characters = cm, hooks = hooksMap, counties = countiesMap, chronicle = chr.take(140))
    }

    fun handleSecretAction(prev: GameState, secretId: String, action: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val sec = prev.secrets[secretId] ?: return prev
        val cm = prev.characters.toMutableMap()
        val hooksMap = prev.hooks.toMutableMap()
        val secretsMap = prev.secrets.toMutableMap()

        if (action == "blackmail") {
            val hId = uid("hook")
            hooksMap[hId] = Hook(hId, p.id, sec.ownerId, "strong", sec.description)
            cm[sec.ownerId]?.let { tgt ->
                val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 15, -100, 100)
                cm[tgt.id] = tgt.copy(opinionOverrides = ov)
            }
        } else {
            secretsMap[sec.id] = sec.copy(exposed = true)
            cm[sec.ownerId]?.let { tgt ->
                val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 35, -100, 100)
                cm[tgt.id] = tgt.copy(prestige = max(0.0, tgt.prestige - 90), opinionOverrides = ov)
            }
        }
        return prev.copy(characters = cm, hooks = hooksMap, secrets = secretsMap)
    }

    fun attemptImprisonment(prev: GameState, targetId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val tgt = prev.characters[targetId] ?: return prev
        if (!tgt.isAlive || tgt.imprisonedById != null || tgt.id == p.id || !isSubjectOf(prev, tgt.id, p.id)) return prev

        val hasClaim = getDirectCounties(prev, tgt.id).any { it.id in p.claims }
        val exposedCrime = prev.secrets.values.any { it.ownerId == tgt.id && it.exposed }
        val inFaction = prev.factions.values.any { tgt.id in it.memberIds }
        val hook = hasActiveHookOn(prev, p.id, tgt.id)
        val isTyranny = !hasClaim && !exposedCrime && !inFaction && hook == null

        val cm = prev.characters.toMutableMap()
        if (isTyranny) {
            for (v in getAllVassals(prev, p.id)) {
                val ov = v.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 20, -100, 100)
                cm[v.id] = v.copy(opinionOverrides = ov)
            }
        }

        val chance = getImprisonChance(prev, targetId)
        val chr = prev.chronicle.toMutableList()
        val wm = prev.wars.toMutableMap()

        if (Random.nextDouble() * 100.0 < chance) {
            cm[tgt.id] = (cm[tgt.id] ?: tgt).copy(imprisonedById = p.id)
            cm[p.id] = p.copy(dread = clamp(p.dread + 10, 0, 100))
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.firstName} was cast into the dungeon${if (isTyranny) " (Tyranny)" else ""}.", "intrigue"))
        } else {
            val ov = tgt.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 65, -100, 100)
            cm[tgt.id] = (cm[tgt.id] ?: tgt).copy(opinionOverrides = ov)
            if (getDirectCounties(prev, tgt.id).isNotEmpty()) {
                val wId = uid("war")
                wm[wId] = War(wId, "${tgt.firstName}’s War Against Tyranny", tgt.id, p.id, "liberty", tgt.capitalCountyId ?: prev.counties.keys.first(), 0, prev.year)
            }
            chr.add(0, ChronicleEntry(uid("chr"), prev.year, prev.month, "${tgt.firstName} evaded arrest and raised banners in rebellion!", "war"))
        }
        return prev.copy(characters = cm, wars = wm, chronicle = chr.take(140))
    }

    fun changeCrownAuthority(prev: GameState, level: Int): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.prestige < 100 || prev.crownAuthority == level) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 100)
        return prev.copy(characters = cm, crownAuthority = level.coerceIn(1, 4))
    }

    fun changeSuccessionLaw(prev: GameState, law: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.prestige < 150 || prev.successionLaw == law) return prev
        if (law == "primogeniture" && prev.crownAuthority < 3 && !hasInnovation(prev, "primogeniture_law")) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 150)
        return prev.copy(characters = cm, successionLaw = law)
    }

    fun triggerMajorDecision(prev: GameState, decision: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cm = prev.characters.toMutableMap()
        val evts = prev.pendingEvents.toMutableList()

        when (decision) {
            "feast" -> if (p.gold >= 60 && p.feastCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 60, feastCooldown = 18)
                for (v in getAllVassals(prev, p.id)) {
                    val ov = v.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 12, -100, 100)
                    cm[v.id] = v.copy(opinionOverrides = ov)
                }
                evts.add(GameEvent(uid("evt"), "The Grand Royal Banquet", "Courtly Decision", "feast", "Long tables groan beneath spiced venison and golden goblets while every lord raises a cup.", listOf(p.id), listOf(
                    EventOption("opt_feast_toast", "Toast Vassal Loyalty", "+55 Prestige · +12 Vassal Opinion · -25 Tension", prestigeDelta = 55.0, stressDelta = -25),
                    EventOption("opt_feast_dip", "Midnight Counsel (Diplomacy 12+)", "+85 Prestige · -20 Tension", prestigeDelta = 85.0, stressDelta = -20, requiredStatKey = "diplomacy", requiredStatMin = 12)
                )))
            }
            "hunt" -> if (p.gold >= 45 && p.huntCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 45, huntCooldown = 16)
                evts.add(GameEvent(uid("evt"), "The White Hart of the Royal Chase", "Royal Hunt", "hunt", "Deep in a sun-dappled glade stands a great white hart, antlered like a crowned king.", listOf(p.id), listOf(
                    EventOption("opt_hunt_strike", "Loose Hunting Spear", "+65 Prestige · -20 Tension", prestigeDelta = 65.0, stressDelta = -20),
                    EventOption("opt_hunt_spare", "Spare the Noble Beast", "+45 Piety · -25 Tension", pietyDelta = 45.0, stressDelta = -25)
                )))
            }
            "pilgrimage" -> if (!prev.noFaithSystem && p.gold >= 70 && p.pilgrimageCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 70, pilgrimageCooldown = 24)
                evts.add(GameEvent(uid("evt"), "Pilgrimage to the Sunlit Shrine", "Sacred Journey", "hunt", "Kneeling before the gilded reliquary, monks chant ancient hymns.", listOf(p.id), listOf(
                    EventOption("opt_pilgrim", "Keep Vigil Until Dawn", "+110 Piety · -30 Tension", pietyDelta = 110.0, stressDelta = -30)
                )))
            }
            "royal_court" -> if (p.gold >= 50 && p.royalCourtCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 50, royalCourtCooldown = 14)
                val pet = getAllVassals(prev, p.id).firstOrNull() ?: prev.characters.values.find { it.id != p.id && it.isAlive }
                evts.add(GameEvent(uid("evt"), "Audience Chamber", "Throne Audience", "throne", "Chroniclers, guildmasters, and ${pet?.firstName ?: "nobles"} kneel before the royal dais.", listOfNotNull(p.id, pet?.id), listOf(
                    EventOption("opt_c1", "Invest in Charter Roads (Stew 11+)", "+90 Prestige · +1 Capital Dev", prestigeDelta = 90.0, requiredStatKey = "stewardship", requiredStatMin = 11, customAction = "develop_capital"),
                    EventOption("opt_c2", "Make Sworn Friend", "+60 Prestige · +25 Opinion", prestigeDelta = 60.0, opinionTargetId = pet?.id, opinionDelta = 25, customAction = "make_friend"),
                    EventOption("opt_c3", "Sponsor Armory & Scriptorium", "+50 Prestige · Masterwork Relic", prestigeDelta = 50.0, customAction = "grant_artifact")
                )))
            }
            "tournament" -> if (p.gold >= 95 && p.tournamentCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 95, tournamentCooldown = 24)
                evts.add(GameEvent(uid("evt"), "The Grand Tournament", "Grand Activity", "battle", "Silk pavilions encircle the tilting lists beneath fluttering banners.", listOf(p.id), listOf(
                    EventOption("opt_t1", "Ride in Sovereign Joust (Martial 12+)", "+140 Prestige · Masterwork Relic", prestigeDelta = 140.0, requiredStatKey = "martial", requiredStatMin = 12, customAction = "grant_artifact"),
                    EventOption("opt_t2", "Award Laurel Wreath to Bards", "+85 Prestige · +60 Piety · -30 Tension", prestigeDelta = 85.0, pietyDelta = 60.0, stressDelta = -30)
                )))
            }
            "grand_tour" -> if (p.gold >= 85 && p.grandTourCooldown <= 0) {
                cm[p.id] = p.copy(gold = p.gold - 85, grandTourCooldown = 24)
                for (v in getAllVassals(prev, p.id)) {
                    val ov = v.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 8, -100, 100)
                    cm[v.id] = v.copy(opinionOverrides = ov)
                }
                evts.add(GameEvent(uid("evt"), "Royal Progress", "Grand Activity", "throne", "Your court rides from province to province auditing treasuries and holding open assizes.", listOf(p.id), listOf(
                    EventOption("opt_gt1", "Collect Scutage", "+195 Gold · +45 Prestige", goldDelta = 195.0, prestigeDelta = 45.0),
                    EventOption("opt_gt2", "Confirm Civic Charters", "+140 Prestige · +1 Capital Dev", prestigeDelta = 140.0, stressDelta = -20, customAction = "develop_capital"),
                    EventOption("opt_gt3", "Parade Heavy Cavalry", "+25 Dread · +75 Prestige", dreadDelta = 25, prestigeDelta = 75.0)
                )))
            }
        }
        return prev.copy(characters = cm, pendingEvents = evts)
    }

    fun grantCountyTitle(prev: GameState, countyId: String, recipientId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        val rec = prev.characters[recipientId] ?: return prev
        if (county.holderId != p.id || rec.id == p.id || !rec.isAlive) return prev

        val cm = prev.characters.toMutableMap()
        val ov = rec.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 40, -100, 100)
        cm[rec.id] = if (rec.rank == "Baron") {
            val recPrefix = getLocalizedRankTitle("Count", rec.faith, rec.gender)
            val recTitle = localizeTitleName("County of ${county.name}", rec.faith)
            rec.copy(liegeId = p.id, rank = "Count", titlePrefix = recPrefix, primaryTitle = recTitle, capitalCountyId = rec.capitalCountyId ?: county.id, opinionOverrides = ov)
        } else {
            rec.copy(liegeId = p.id, capitalCountyId = rec.capitalCountyId ?: county.id, opinionOverrides = ov)
        }
        cm[p.id] = p.copy(prestige = p.prestige + 25)
        val countiesMap = prev.counties.toMutableMap(); countiesMap[countyId] = county.copy(holderId = rec.id)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} granted ${county.name} to ${rec.firstName}.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, counties = countiesMap, chronicle = chr.take(140))
    }

    fun revokeCountyTitle(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        val holder = prev.characters[county.holderId] ?: return prev
        if (holder.id == p.id || !isSubjectOf(prev, holder.id, p.id)) return prev
        if (prev.crownAuthority < 2 && county.id !in p.claims) return prev

        val isTyranny = county.id !in p.claims
        val cm = prev.characters.toMutableMap()
        val ov = holder.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - 55, -100, 100)
        cm[holder.id] = holder.copy(opinionOverrides = ov)
        if (isTyranny) {
            for (v in getAllVassals(prev, p.id)) {
                if (v.id == holder.id) continue
                val vov = v.opinionOverrides.toMutableMap(); vov[p.id] = clamp((vov[p.id] ?: 0) - 18, -100, 100)
                cm[v.id] = v.copy(opinionOverrides = vov)
            }
        }
        val countiesMap = prev.counties.toMutableMap(); countiesMap[countyId] = county.copy(holderId = p.id)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} revoked ${county.name} from ${holder.firstName}${if (isTyranny) " (Tyranny)" else ""}.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, counties = countiesMap, chronicle = chr.take(140))
    }

    fun moveRealmCapital(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val county = prev.counties[countyId] ?: return prev
        if (county.holderId != p.id || p.capitalCountyId == countyId) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(capitalCountyId = countyId)
        val am = prev.armies.toMutableMap()
        am.values.find { it.ownerId == p.id && !it.isRaised }?.let { pa -> am[pa.id] = pa.copy(countyId = countyId) }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} moved the royal capital to ${county.name}.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, armies = am, chronicle = chr.take(140))
    }

    fun createOrUsurpTitle(prev: GameState, rank: String, refCountyId: String? = null): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val costGold = if (rank == "King") 300.0 else if (rank == "Emperor") 600.0 else 150.0
        val costPrestige = if (rank == "King") 250.0 else if (rank == "Emperor") 500.0 else 120.0
        if (p.gold < costGold || p.prestige < costPrestige) return prev
        val realmSize = getRealmCounties(prev, p.id).size
        val minCounties = if (rank == "Emperor") 16 else if (rank == "King") 7 else 2
        if (realmSize < minCounties || getRankOrder(rank) <= getRankOrder(p.rank)) return prev

        val cap = (refCountyId ?: p.capitalCountyId)?.let { prev.counties[it] } ?: getDirectCounties(prev, p.id).firstOrNull()
        val rawTitle = when (rank) {
            "Emperor" -> cap?.deJureEmpireName ?: "Empire of ${p.firstName}"
            "King" -> cap?.deJureKingdom ?: "Kingdom of ${cap?.name ?: p.firstName}"
            else -> cap?.duchyName ?: "Duchy of ${cap?.name ?: p.firstName}"
        }
        val isCaliph = isMuslimCaliph(p.faith, p.isHeadOfFaith, p.primaryTitle)
        val newTitle = localizeTitleName(rawTitle, p.faith, isCaliph)
        val newPrefix = getLocalizedRankTitle(rank, p.faith, p.gender, isCaliph)
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(
            gold = p.gold - costGold, prestige = p.prestige - costPrestige,
            rank = rank, titlePrefix = newPrefix, primaryTitle = newTitle,
            liegeId = if (p.liegeId != null && prev.characters[p.liegeId]?.let { getRankOrder(rank) >= getRankOrder(it.rank) } == true) null else p.liegeId
        )
        val dm = prev.dynasties.toMutableMap()
        dm[p.dynastyId]?.let { dm[p.dynastyId] = it.copy(renown = it.renown + if (rank == "Emperor") 150 else 80) }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "$newPrefix ${p.firstName} proclaimed $newTitle!", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, dynasties = dm, chronicle = chr.take(140))
    }

    fun usurpOrCreateDeJureTitle(prev: GameState, tier: String, titleId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val s = getDeJureTitleSummaries(prev, p.id).find { it.tier == tier && it.titleId == titleId } ?: return prev
        if (!s.canClaim) return prev
        val newRank = when (tier) {
            "empire" -> "Emperor"
            "kingdom" -> "King"
            else -> "Duke"
        }
        val isCaliph = isMuslimCaliph(p.faith, p.isHeadOfFaith, s.titleName)
        val newPrefix = getLocalizedRankTitle(newRank, p.faith, p.gender, isCaliph)
        val cm = prev.characters.toMutableMap()
        var upd = p.copy(gold = p.gold - s.goldCost, prestige = p.prestige - s.prestigeCost)
        if (getRankOrder(newRank) >= getRankOrder(p.rank)) {
            upd = upd.copy(rank = newRank, titlePrefix = newPrefix, primaryTitle = s.titleName)
        }
        if ((tier == "kingdom" || tier == "empire" || tier == "duchy") && upd.liegeId != null) {
            val l = prev.characters[upd.liegeId]
            if (l != null && getRankOrder(l.rank) <= getRankOrder(newRank)) upd = upd.copy(liegeId = null)
        }
        cm[p.id] = upd
        val dm = prev.dynasties.toMutableMap()
        dm[p.dynastyId]?.let { dm[p.dynastyId] = it.copy(renown = it.renown + when (tier) { "empire" -> 150; "kingdom" -> 75; else -> 40 }) }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${upd.titlePrefix} ${p.firstName} created De Jure title of ${s.titleName}!", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, dynasties = dm, chronicle = chr.take(140))
    }

    fun requestHeadOfFaithAid(prev: GameState): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.piety < 140) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(piety = p.piety - 140, gold = p.gold + 160)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${GameCatalogs.getFaithDef(p.faith).headOfFaith} granted 160 gold to ${p.firstName}.", "faith")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun updateVassalContract(prev: GameState, vassalId: String, taxLevel: String? = null, levyLevel: String? = null, titleProtection: Boolean? = null): GameState {
        val vassal = prev.characters[vassalId] ?: return prev
        if (vassal.liegeId != prev.playerId) return prev
        val cur = prev.vassalContracts[vassalId] ?: VassalContract()
        val next = cur.copy(
            taxLevel = taxLevel ?: cur.taxLevel,
            levyLevel = levyLevel ?: cur.levyLevel,
            titleProtection = titleProtection ?: cur.titleProtection
        )
        val vcMap = prev.vassalContracts.toMutableMap(); vcMap[vassalId] = next
        return prev.copy(vassalContracts = vcMap)
    }

    fun payHomageToLiege(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val liege = p.liegeId?.let { prev.characters[it] } ?: return prev
        if (p.gold < 40) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(gold = p.gold - 40, prestige = p.prestige + 60)
        val ov = liege.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) + 25, -100, 100)
        cm[liege.id] = liege.copy(gold = liege.gold + 40, opinionOverrides = ov)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} knelt in solemn homage before ${liege.firstName}.", "diplomacy")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun declareIndependence(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val liege = p.liegeId?.let { prev.characters[it] } ?: return prev
        if (p.prestige < 100) return prev
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(prestige = p.prestige - 100)
        val wm = prev.wars.toMutableMap()
        val wId = uid("war")
        wm[wId] = War(wId, "${p.firstName}'s War of Independence", p.id, liege.id, "independence", p.capitalCountyId ?: prev.counties.keys.first(), 0, prev.year)
        val am = prev.armies.toMutableMap()
        am.values.find { it.ownerId == p.id }?.let { pa -> am[pa.id] = pa.copy(isRaised = true) }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} defied ${liege.firstName} and declared a War of Independence!", "war")) + prev.chronicle
        return prev.copy(characters = cm, wars = wm, armies = am, chronicle = chr.take(140))
    }

    fun setCulturalFascination(prev: GameState, innovationId: String): GameState {
        val def = GameCatalogs.INNOVATIONS.find { it.id == innovationId } ?: return prev
        if (def.minYear > prev.year || hasInnovation(prev, innovationId)) return prev
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Scholars redirected fascination toward ${def.name}.", "realm")) + prev.chronicle
        return prev.copy(activeFascinationId = innovationId, chronicle = chr.take(140))
    }

    fun setCourtAmenities(prev: GameState, level: Int): GameState =
        if (prev.courtAmenitiesLevel == level) prev else prev.copy(courtAmenitiesLevel = level.coerceIn(1, 3))

    fun appointCourtPosition(prev: GameState, posId: String, charId: String?): GameState {
        val map = prev.courtPositions.toMutableMap()
        if (charId == null) map.remove(posId)
        else {
            val ch = prev.characters[charId] ?: return prev
            if (!ch.isAlive || ch.imprisonedById != null) return prev
            map[posId] = charId
        }
        return prev.copy(courtPositions = map)
    }

    fun commissionArtifact(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val hasAnt = prev.courtPositions["antiquarian"]?.let { prev.characters[it]?.isAlive } == true
        val cost = if (hasAnt) 75 else 110
        if (p.gold < cost) return prev
        val pool = listOf(
            Triple("Silver-Chased Astrolabe", "book", mapOf("learning" to 3, "stewardship" to 1)),
            Triple("Enameled Coronation Scepter", "regalia", mapOf("diplomacy" to 3, "martial" to 1)),
            Triple("Toledo-Forged Longsword", "weapon", mapOf("prowess" to 5, "martial" to 2)),
            Triple("Purple Silk Banner", "banner", mapOf("diplomacy" to 2, "prowess" to 2))
        )
        val (name, slot, mods) = pool.random()
        val artId = uid("art")
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(gold = p.gold - cost, prestige = p.prestige + 45)
        val am = prev.artifacts.toMutableMap()
        am[artId] = Artifact(artId, name, slot, if (hasAnt) "illustrious" else "masterwork", "Commissioned in the royal workshop.", p.id, mods, if (hasAnt) 0.6 else 0.35, if (hasAnt) 6 else 3)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Royal artisans completed the $name.", "dynasty")) + prev.chronicle
        return prev.copy(characters = cm, artifacts = am, chronicle = chr.take(140))
    }

    fun secludeCourt(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.gold < 35) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(gold = p.gold - 35)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} secluded the royal court until ${prev.year + 2} AD.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, secludedUntilYear = prev.year + 2, chronicle = chr.take(140))
    }

    fun convertPlayerFaith(prev: GameState, targetFaith: String): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        if (p.faith == targetFaith) return prev
        val cost = getConvertFaithCost(prev, targetFaith)
        if (p.piety < cost) return prev

        val oldFaith = p.faith
        val cm = prev.characters.toMutableMap()
        cm[p.id] = p.copy(piety = round1(p.piety - cost), faith = targetFaith)
        var followers = 0
        for ((cid, ch) in prev.characters) {
            if (!ch.isAlive || cid == p.id) continue
            val directFam = cid == p.spouseId || cid in p.childIds || (ch.liegeId == p.id && ch.rank == "Baron")
            if (directFam || (ch.liegeId == p.id && getOpinion(prev, cid, p.id).total >= 15)) {
                cm[cid] = ch.copy(faith = targetFaith)
                followers++
            }
        }
        val countiesMap = prev.counties.toMutableMap()
        p.capitalCountyId?.let { capId ->
            countiesMap[capId]?.let { if (it.holderId == p.id) countiesMap[capId] = it.copy(faith = targetFaith) }
        }
        val evt = GameEvent(uid("evt"), "Confession of Faith: $targetFaith", "Sacred Conversion", "throne",
            "Leaving $oldFaith behind, ${p.firstName} embraces $targetFaith. $followers household nobles followed.",
            listOf(p.id), listOf(EventOption("opt_fc", "Proclaim $targetFaith Across Realm", "+50 Prestige · Capital Converted", prestigeDelta = 50.0)))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} converted from $oldFaith to $targetFaith ($followers joined).", "faith")) + prev.chronicle
        return prev.copy(characters = cm, counties = countiesMap, pendingEvents = prev.pendingEvents + evt, chronicle = chr.take(140))
    }

    fun setCountyFaith(prev: GameState, countyId: String, targetFaith: String? = null): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        if (getTopLiegeId(prev, c.holderId) != p.id) return prev
        val desired = targetFaith ?: p.faith
        if (c.faith == desired) return prev
        val cost = if (desired == p.faith) 45 else 75
        if (p.piety < cost) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(piety = round1(p.piety - cost))
        val cntMap = prev.counties.toMutableMap(); cntMap[countyId] = c.copy(faith = desired, control = max(40, c.control - 4))
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Established $desired across the shrines of ${c.name}.", "faith")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }

    fun enforceRealmFaithDecree(prev: GameState): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val targets = getDirectCounties(prev, p.id).filter { it.faith != p.faith }
        if (targets.isEmpty()) return prev
        val cost = min(220, targets.size * 40)
        if (p.piety < cost) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(piety = round1(p.piety - cost))
        val cntMap = prev.counties.toMutableMap()
        for (c in targets) cntMap[c.id] = c.copy(faith = p.faith)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Royal Edict established ${p.faith} across ${targets.size} crown provinces.", "faith")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }

    fun demandVassalConversion(prev: GameState, vassalId: String, useHook: Boolean = false): GameState {
        if (prev.noFaithSystem) return prev
        val p = prev.characters[prev.playerId] ?: return prev
        val v = prev.characters[vassalId] ?: return prev
        if (!v.isAlive || v.faith == p.faith || !isSubjectOf(prev, v.id, p.id)) return prev
        val hook = if (useHook) hasActiveHookOn(prev, p.id, v.id) else null
        val op = getOpinion(prev, v.id, p.id).total
        val score = op + getEffectiveStats(prev, p.id).learning * 2 + (if (hook != null) 65 else 0) - (if ("zealous" in v.traits) 35 else 0)
        if (score < 10) return prev
        val hooksMap = if (hook != null) prev.hooks.filterKeys { it != hook.id } else prev.hooks
        val cm = prev.characters.toMutableMap()
        val ov = v.opinionOverrides.toMutableMap(); ov[p.id] = clamp((ov[p.id] ?: 0) - (if (hook != null) 5 else 10), -100, 100)
        cm[v.id] = v.copy(faith = p.faith, opinionOverrides = ov)
        val cntMap = prev.counties.toMutableMap()
        v.capitalCountyId?.let { capId -> cntMap[capId]?.let { cntMap[capId] = it.copy(faith = p.faith) } }
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${v.firstName} accepted conversion to ${p.faith}.", "faith")) + prev.chronicle
        return prev.copy(characters = cm, hooks = hooksMap, counties = cntMap, chronicle = chr.take(140))
    }

    fun setCountyCulture(prev: GameState, countyId: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val c = prev.counties[countyId] ?: return prev
        if (getTopLiegeId(prev, c.holderId) != p.id || c.culture == p.culture || p.prestige < 60) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(prestige = p.prestige - 60)
        val cntMap = prev.counties.toMutableMap(); cntMap[countyId] = c.copy(culture = p.culture)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "Promoted ${p.culture} customs across ${c.name}.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }

    fun adoptLocalCulture(prev: GameState): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val cap = p.capitalCountyId?.let { prev.counties[it] } ?: return prev
        if (cap.culture == p.culture || p.prestige < 75) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(prestige = p.prestige - 75, culture = cap.culture)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "${p.firstName} adopted local ${cap.culture} courtly culture.", "realm")) + prev.chronicle
        return prev.copy(characters = cm, chronicle = chr.take(140))
    }

    fun divergeCulture(prev: GameState, customName: String): GameState {
        val p = prev.characters[prev.playerId] ?: return prev
        val clean = customName.trim().take(28)
        if (clean.isBlank() || clean == p.culture || p.prestige < 140) return prev
        val cm = prev.characters.toMutableMap(); cm[p.id] = p.copy(prestige = p.prestige - 140, culture = clean)
        val cntMap = prev.counties.toMutableMap()
        for (c in getDirectCounties(prev, p.id)) cntMap[c.id] = c.copy(culture = clean)
        val chr = listOf(ChronicleEntry(uid("chr"), prev.year, prev.month, "A distinct $clean culture emerged from ${p.firstName}'s court!", "realm")) + prev.chronicle
        return prev.copy(characters = cm, counties = cntMap, chronicle = chr.take(140))
    }
}
