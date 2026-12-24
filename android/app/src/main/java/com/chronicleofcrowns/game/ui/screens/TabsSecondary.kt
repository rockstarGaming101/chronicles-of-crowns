package com.chronicleofcrowns.game.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.RealmMilitaryActions
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors

@Composable
fun CouncilIntrigueTab(
    state: GameState,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val courtiers = remember(state.characters, player.id) {
        SimulationEngine.getCourtiers(state, player.id).filter { it.age >= 16 && it.imprisonedById == null }
    }
    val realmCounties = remember(state.counties, player.id) { SimulationEngine.getRealmCounties(state, player.id) }
    val foreignCounties = remember(state.counties, player.id) {
        state.counties.values.filter { SimulationEngine.getTopLiegeId(state, it.holderId) != player.id }.take(15)
    }
    val schemeTargets = remember(state.characters, player.id) {
        state.characters.values.filter { it.isAlive && it.id != player.id && it.rank != "Baron" }.take(15)
    }
    val prisoners = remember(state.characters, player.id) {
        state.characters.values.filter { it.isAlive && it.imprisonedById == player.id }
    }
    val knownSecrets = remember(state.secrets, player.id) {
        state.secrets.values.filter { !it.exposed && (player.id in it.knownByIds || it.ownerId == player.id) }
    }
    val activeHooks = remember(state.hooks, player.id) {
        state.hooks.values.filter { it.ownerId == player.id }
    }

    var subTab by remember { mutableStateOf("council") }
    var seatExpanded by remember { mutableStateOf<String?>(null) }
    var posExpanded by remember { mutableStateOf<String?>(null) }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        Row(
            modifier = Modifier.fillMaxWidth().background(ChronicleColors.BgPanel).horizontalScroll(rememberScrollState()).padding(8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf("council" to "Council", "intrigue" to "Plots & Intrigue", "dungeon" to "Dungeon (${prisoners.size})", "court" to "Audience Court").forEach { (id, lbl) ->
                SectionButton(lbl, subTab == id) { subTab = id }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (subTab) {
                "council" -> {
                    val seats = listOf(
                        "chancellor" to ("Chancellor" to listOf("domestic_affairs" to "Domestic Affairs", "foreign_affairs" to "Foreign Affairs")),
                        "marshal" to ("Marshal" to listOf("organize_army" to "Organize Army", "increase_control" to "Increase Control")),
                        "steward" to ("Steward" to listOf("collect_taxes" to "Collect Taxes", "increase_dev" to "Increase Development")),
                        "spymaster" to ("Spymaster" to listOf("disrupt_schemes" to "Scheme", "find_secrets" to "Study Tech / Secrets")),
                        "chaplain" to if (state.noFaithSystem) {
                            ("Grand Maester" to listOf("fabricate_claim" to "Fabricate Claim"))
                        } else {
                            ("Court Chaplain" to listOf("religious_relations" to "Religious Relations", "fabricate_claim" to "Fabricate Claim", "convert_faith" to "Convert County"))
                        }
                    )
                    items(seats, key = { it.first }) { (seatId, pair) ->
                        val (title, tasks) = pair
                        val assign = state.council[seatId]
                        val councilor = assign?.councilorId?.let { state.characters[it] }
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    CharacterPortrait(councilor, size = 44.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(title, style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                        Text(
                                            councilor?.let { "${it.titlePrefix} ${it.firstName} (Skill ${SimulationEngine.getEffectiveStats(state, it.id).getByKey(when(seatId){"chancellor"->"diplomacy";"marshal"->"martial";"steward"->"stewardship";"spymaster"->"intrigue";else->"learning"})})" }
                                                ?: "Vacant Seat",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                        if ((assign?.progress ?: 0) > 0) {
                                            LinearProgressIndicator(progress = { (assign?.progress ?: 0) / 100f }, modifier = Modifier.fillMaxWidth().padding(top = 4.dp))
                                        }
                                    }
                                    Box {
                                        OutlinedButton(onClick = { seatExpanded = seatId }) { Text("Appoint", fontSize = 10.sp) }
                                        DropdownMenu(expanded = seatExpanded == seatId, onDismissRequest = { seatExpanded = null }) {
                                            courtiers.take(12).forEach { cand ->
                                                DropdownMenuItem(
                                                    text = { Text("${cand.titlePrefix} ${cand.firstName}") },
                                                    onClick = {
                                                        seatExpanded = null
                                                        onUpdateState(RealmMilitaryActions.assignCouncilor(state, seatId, cand.id))
                                                    }
                                                )
                                            }
                                        }
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    tasks.forEach { (tid, tLbl) ->
                                        val isCur = assign?.taskId == tid
                                        SectionButton(tLbl, isCur) {
                                            val defaultTarget = when (tid) {
                                                "fabricate_claim" -> foreignCounties.firstOrNull()?.id
                                                "convert_faith" -> realmCounties.find { it.faith != player.faith }?.id ?: realmCounties.firstOrNull()?.id
                                                "increase_control", "increase_dev" -> realmCounties.firstOrNull()?.id
                                                else -> null
                                            }
                                            onUpdateState(RealmMilitaryActions.updateCouncilTask(state, seatId, tid, defaultTarget))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                "intrigue" -> {
                    item {
                        Text("Active Plots (${state.schemes.size})", style = MaterialTheme.typography.titleMedium)
                    }
                    items(state.schemes.values.toList(), key = { it.id }) { sch ->
                        val tgt = state.characters[sch.targetId]
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("${sch.type.replace('_', ' ').uppercase()} against ${tgt?.firstName ?: sch.targetId}", style = MaterialTheme.typography.titleSmall)
                                Text("Success ${sch.successChance}% · Secrecy ${sch.secrecy}% · Progress ${sch.progress}%", style = MaterialTheme.typography.bodySmall)
                                LinearProgressIndicator(progress = { sch.progress / 100f }, modifier = Modifier.fillMaxWidth())
                            }
                        }
                    }

                    item {
                        Text("Launch New Plot", style = MaterialTheme.typography.titleSmall)
                    }
                    items(schemeTargets.take(8), key = { it.id }) { tgt ->
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("${tgt.titlePrefix} ${tgt.firstName} (${tgt.primaryTitle})", style = MaterialTheme.typography.titleSmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.startScheme(state, "sway", tgt.id)) }) { Text("Sway", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.startScheme(state, "befriend", tgt.id)) }) { Text("Befriend", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.startScheme(state, "seduce", tgt.id)) }) { Text("Seduce", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.startScheme(state, "fabricate_hook", tgt.id)) }) { Text("Gain Favor", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.startScheme(state, "murder", tgt.id)) }) { Text("Murder", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    if (SimulationEngine.isSubjectOf(state, tgt.id, player.id)) {
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.attemptImprisonment(state, tgt.id)) }) { Text("Imprison", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    }
                                }
                            }
                        }
                    }

                    if (knownSecrets.isNotEmpty() || activeHooks.isNotEmpty()) {
                        item { Text("Leverage & Owed Favors (${knownSecrets.size} Secrets · ${activeHooks.size} Favors)", style = MaterialTheme.typography.titleMedium) }
                        items(knownSecrets, key = { it.id }) { sec ->
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text(sec.description, style = MaterialTheme.typography.bodyMedium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Button(
                                            onClick = { onUpdateState(RealmMilitaryActions.handleSecretAction(state, sec.id, "blackmail")) },
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                        ) { Text("Force Owed Favor", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handleSecretAction(state, sec.id, "expose")) }) {
                                            Text("Expose", fontSize = 10.sp, color = ChronicleColors.CrimsonBright)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                "dungeon" -> {
                    if (prisoners.isEmpty()) {
                        item { Text("Your royal dungeon cells stand empty.", style = MaterialTheme.typography.bodyMedium, color = ChronicleColors.TextWarmMuted) }
                    }
                    items(prisoners, key = { it.id }) { pris ->
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    CharacterPortrait(pris, size = 44.dp)
                                    Column {
                                        Text("${pris.titlePrefix} ${pris.firstName} (${pris.rank})", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            if (state.noFaithSystem) "Health ${pris.health}% · ${pris.culture}"
                                            else "Health ${pris.health}% · ${pris.faith}",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "ransom")) }) { Text("Ransom", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "release_hook")) }) { Text("Owe Favor", fontSize = 10.sp) }
                                    if (!state.noFaithSystem) {
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "convert")) }) { Text("Force Faith", fontSize = 10.sp) }
                                    }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "banish")) }) { Text("Banish", fontSize = 10.sp) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "torture")) }) { Text("Torture", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.handlePrisoner(state, pris.id, "execute")) }) { Text("Execute", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                }
                            }
                        }
                    }
                }

                "court" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Court Splendor: ${SimulationEngine.getCourtGrandeur(state)} / 10", style = MaterialTheme.typography.titleMedium)
                                Text("Court Upkeep Spending:", style = MaterialTheme.typography.bodySmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    listOf(1 to "Modest (0g)", 2 to "Fine (3.5g/m)", 3 to "Lavish (7g/m)").forEach { (lvl, lbl) ->
                                        SectionButton(lbl, state.courtAmenitiesLevel == lvl) { onUpdateState(RealmMilitaryActions.setCourtAmenities(state, lvl)) }
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.commissionArtifact(state)) },
                                        enabled = player.gold >= 75,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Commission Relic", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                                    OutlinedButton(
                                        onClick = { onUpdateState(RealmMilitaryActions.secludeCourt(state)) },
                                        enabled = player.gold >= 35 && state.secludedUntilYear < state.year,
                                        modifier = Modifier.weight(1f)
                                    ) { Text(if (state.secludedUntilYear >= state.year) "Secluded (${state.secludedUntilYear})" else "Seclude (35g)", fontSize = 11.sp) }
                                }
                            }
                        }
                    }

                    item { Text("Court Offices", style = MaterialTheme.typography.titleSmall) }
                    items(GameCatalogs.COURT_POSITIONS_CATALOG, key = { it.id }) { pos ->
                        val holder = state.courtPositions[pos.id]?.let { state.characters[it] }
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${pos.title} (${pos.monthlySalary}g/mo)", style = MaterialTheme.typography.titleSmall)
                                    Text("${holder?.let { "${it.titlePrefix} ${it.firstName}" } ?: "Vacant"} · ${pos.bonusSummary}", style = MaterialTheme.typography.bodySmall)
                                }
                                Box {
                                    OutlinedButton(onClick = { posExpanded = pos.id }) { Text("Appoint", fontSize = 10.sp) }
                                    DropdownMenu(expanded = posExpanded == pos.id, onDismissRequest = { posExpanded = null }) {
                                        courtiers.take(10).forEach { cand ->
                                            DropdownMenuItem(
                                                text = { Text("${cand.titlePrefix} ${cand.firstName}") },
                                                onClick = {
                                                    posExpanded = null
                                                    onUpdateState(RealmMilitaryActions.appointCourtPosition(state, pos.id, cand.id))
                                                }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    val myRelics = state.artifacts.values.filter { it.ownerId == player.id }
                    if (myRelics.isNotEmpty()) {
                        item { Text("Royal Treasury Relics (${myRelics.size})", style = MaterialTheme.typography.titleSmall) }
                        items(myRelics, key = { it.id }) { art ->
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text("${art.name} [${art.rarity.uppercase()}]", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text("${art.description} · +${art.monthlyPrestige} Prestige/mo · +${art.vassalOpinion} Vassal Op", style = MaterialTheme.typography.bodySmall)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun MilitaryTab(
    state: GameState,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val summary = SimulationEngine.getRealmSummary(state, player.id)
    val playerArmies = state.armies.values.filter { it.ownerId == player.id }
    val primaryArmy = playerArmies.find { !it.isMercenary && !it.isHolyOrder } ?: playerArmies.firstOrNull()
    val playerAllies = SimulationEngine.getAlliancesFor(state, player.id)
        .mapNotNull { state.characters[if (it.memberAId == player.id) it.memberBId else it.memberAId] }
    val activeWars = state.wars.values.filter { it.attackerId == player.id || it.defenderId == player.id }
    val supInfo = remember(primaryArmy, state.counties, state.wars, state.alliances, state.fleets) {
        primaryArmy?.let { SimulationEngine.computeArmySupplyLine(state, it) }
    }
    val enemyArmies = remember(state.armies, state.wars, player.id) {
        state.armies.values.filter { it.isRaised && SimulationEngine.areAtWar(state, player.id, it.ownerId) }
    }
    val playerSkirmishes = remember(state.skirmishMissions, player.id) {
        state.skirmishMissions.values.filter { it.ownerId == player.id }
    }
    val mobileSkirmisherCount = remember(playerArmies) {
        playerArmies.filter { it.isRaised }.flatMap { it.menAtArms }
            .filter { it.type in setOf("horse_archers", "peltast_skirmishers", "scout_outriders", "light_horsemen") }
            .sumOf { it.size }
    }
    val courtiers = remember(state.characters, player.id) {
        SimulationEngine.getCourtiers(state, player.id)
            .filter { it.age >= 16 && it.imprisonedById == null }
            .sortedByDescending { SimulationEngine.getEffectiveStats(state, it.id).martial }
    }
    val realmCoastalCounties = remember(state.counties, player.id) {
        SimulationEngine.getRealmCounties(state, player.id).filter { it.isCoastal }
            .sortedByDescending { it.portLevel }
    }
    val foreignCoastalTargets = remember(state.counties, player.id) {
        state.counties.values.filter {
            it.isCoastal && SimulationEngine.getTopLiegeId(state, it.holderId) != player.id
        }.sortedByDescending { it.development + it.portLevel * 8 }.take(14)
    }
    val playerFleet = remember(state.fleets, player.id) {
        state.fleets.values.find { it.ownerId == player.id }
    }

    var subTab by remember { mutableStateOf("tactics") }
    var armyCmdExpanded by remember { mutableStateOf(false) }
    var fleetCmdExpanded by remember { mutableStateOf(false) }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(ChronicleColors.BgPanel)
                .horizontalScroll(rememberScrollState())
                .padding(8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf(
                "tactics" to "Host & Tactics",
                "regiments" to "Regiments & Mercs",
                "naval" to "Naval & Piracy",
                "actions" to "Actions & Wars (${activeWars.size})"
            ).forEach { (id, lbl) ->
                SectionButton(lbl, subTab == id) { subTab = id }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (subTab) {
                "tactics" -> {
                    // 1. Royal Host Logistics, Morale & Supply Line Card
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text(
                                    "Royal Host: ${primaryArmy?.levies ?: 0}/${summary.maxLevies} Levies · ${summary.maaCount} MAA · ${summary.knights.size} Knights",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = ChronicleColors.GoldBright
                                )
                                if (primaryArmy != null) {
                                    val loc = state.counties[primaryArmy.countyId]
                                    val terrainLabel = (loc?.terrain ?: "plains").replaceFirstChar { it.uppercase() }
                                    Text(
                                        "Stationed: ${loc?.name ?: primaryArmy.countyId} ($terrainLabel) · ${if (primaryArmy.isRaised) "RAISED" else "Standby"}" +
                                            (primaryArmy.targetCountyId?.let { " · Marching to ${state.counties[it]?.name} (${primaryArmy.marchProgress}%)" } ?: "") +
                                            (primaryArmy.siegingCountyId?.let { " · Besieging ${state.counties[it]?.name} (${primaryArmy.siegeProgress.toInt()}%)" } ?: ""),
                                        style = MaterialTheme.typography.bodySmall
                                    )

                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Text("Morale: ${primaryArmy.morale}%", fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.GoldBright)
                                            LinearProgressIndicator(
                                                progress = { primaryArmy.morale / 100f },
                                                color = if (primaryArmy.morale > 40) ChronicleColors.Emerald else ChronicleColors.CrimsonBright,
                                                modifier = Modifier.fillMaxWidth()
                                            )
                                        }
                                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                            Text(
                                                "Supplies: ${primaryArmy.supplies}/100 (${supInfo?.dailyDelta?.let { if (it >= 0) "+$it" else "$it" } ?: "0"}/d)",
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.SemiBold,
                                                color = if (primaryArmy.supplies > 30) ChronicleColors.GoldBright else ChronicleColors.CrimsonBright
                                            )
                                            LinearProgressIndicator(
                                                progress = { primaryArmy.supplies / 100f },
                                                color = if (primaryArmy.supplies > 30) Color(0xFFE0A832) else ChronicleColors.CrimsonBright,
                                                modifier = Modifier.fillMaxWidth()
                                            )
                                        }
                                    }

                                    if (supInfo != null) {
                                        val statusColor = when (supInfo.status) {
                                            "connected" -> ChronicleColors.Emerald
                                            "overextended" -> Color(0xFFE69D2E)
                                            else -> ChronicleColors.CrimsonBright
                                        }
                                        val statusLbl = when (supInfo.status) {
                                            "connected" -> "SUPPLY LINE CONNECTED"
                                            "overextended" -> "SUPPLY OVEREXTENDED"
                                            else -> "SUPPLY LINES CUT OFF!"
                                        }
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(statusLbl, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = statusColor)
                                                Text(supInfo.reason, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                            }
                                            SectionButton(
                                                if (primaryArmy.forageMode) "Forage: ON" else "Forage: OFF",
                                                primaryArmy.forageMode
                                            ) {
                                                onUpdateState(RealmMilitaryActions.toggleArmyForageMode(state))
                                            }
                                        }
                                    }
                                }

                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.toggleRaiseArmy(state)) },
                                        colors = ButtonDefaults.buttonColors(containerColor = if (primaryArmy?.isRaised == true) ChronicleColors.Crimson else ChronicleColors.Emerald),
                                        modifier = Modifier.weight(1f)
                                    ) { Text(if (primaryArmy?.isRaised == true) "Disband Armies" else "Raise Royal Armies", fontSize = 11.sp, fontWeight = FontWeight.Bold) }

                                    OutlinedButton(
                                        onClick = { onUpdateState(RealmMilitaryActions.inviteKnight(state)) },
                                        enabled = player.gold >= 45,
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Invite Champion (45g)", fontSize = 11.sp) }
                                }

                                if (primaryArmy?.isRaised == true) {
                                    val neighbors = state.counties[primaryArmy.countyId]?.neighbors?.mapNotNull { state.counties[it] } ?: emptyList()
                                    if (neighbors.isNotEmpty()) {
                                        Text("March Adjacent Province:", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                            neighbors.forEach { n ->
                                                SectionButton("${n.name} (${n.terrain.take(4)})", primaryArmy.targetCountyId == n.id) {
                                                    onUpdateState(RealmMilitaryActions.orderArmyMove(state, n.id))
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // 2. Army Commander & Specialist Recruitment Card
                    if (primaryArmy != null) {
                        val cmdChar = primaryArmy.commanderId?.let { state.characters[it] } ?: player
                        val cmdStats = SimulationEngine.getEffectiveStats(state, cmdChar.id)
                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text("Army High Command & Specialist Leaders", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        CharacterPortrait(cmdChar, size = 44.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text("${cmdChar.titlePrefix} ${cmdChar.firstName}", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.TextIvory)
                                            Text(
                                                "Martial ${cmdStats.martial} · Prowess ${cmdStats.prowess} · " +
                                                    cmdChar.traits.take(3).joinToString(", ") { GameCatalogs.TRAITS[it]?.name ?: it },
                                                fontSize = 10.sp, color = ChronicleColors.Emerald
                                            )
                                        }
                                        Box {
                                            OutlinedButton(onClick = { armyCmdExpanded = true }) { Text("Appoint", fontSize = 10.sp) }
                                            DropdownMenu(expanded = armyCmdExpanded, onDismissRequest = { armyCmdExpanded = false }) {
                                                courtiers.take(12).forEach { cand ->
                                                    val cs = SimulationEngine.getEffectiveStats(state, cand.id)
                                                    DropdownMenuItem(
                                                        text = { Text("${cand.titlePrefix} ${cand.firstName} (MAR ${cs.martial}, PRW ${cs.prowess})") },
                                                        onClick = {
                                                            armyCmdExpanded = false
                                                            onUpdateState(RealmMilitaryActions.assignArmyCommander(state, primaryArmy.id, cand.id))
                                                        }
                                                    )
                                                }
                                            }
                                        }
                                    }
                                    Text("Recruit Veteran Commanders into Court:", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        GameCatalogs.COMMANDER_ARCHETYPES.forEach { arch ->
                                            OutlinedButton(
                                                onClick = {
                                                    onUpdateState(
                                                        RealmMilitaryActions.recruitSpecialistCommander(
                                                            state, arch.id, assignToFleet = (arch.id == "corsair_admiral" && playerFleet != null)
                                                        )
                                                    )
                                                },
                                                enabled = player.gold >= arch.hireCost,
                                                contentPadding = PaddingValues(horizontal = 9.dp, vertical = 4.dp)
                                            ) {
                                                Text("${arch.title} (${arch.hireCost}g)", fontSize = 10.sp, color = ChronicleColors.GoldBright)
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        // 3. Per-Unit Battlefield Orders Matrix
                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(7.dp)) {
                                    Text("Battlefield Unit Orders (2D Battle Formations)", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text(
                                        "Assign orders per regiment before combat—commanders automatically lead your deployed formations in 2D Battles.",
                                        fontSize = 10.sp, color = ChronicleColors.TextWarmMuted
                                    )
                                    val units = listOf("levies" to ("Levy Center Foot (${primaryArmy.levies})")) +
                                        primaryArmy.menAtArms.filter { it.size > 0 }.map { it.type to "${it.name} (${it.size})" }
                                    units.forEach { (uKey, uLabel) ->
                                        val curOrd = primaryArmy.unitOrders[uKey] ?: GameCatalogs.defaultOrderForUnit(uKey)
                                        Surface(shape = RoundedCornerShape(6.dp), color = ChronicleColors.BgObsidian, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                            Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                    Text(uLabel, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.TextIvory)
                                                    Text(GameCatalogs.getUnitOrderDef(curOrd).name, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                                }
                                                Row(horizontalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                                    GameCatalogs.BATTLE_UNIT_ORDERS.forEach { ord ->
                                                        SectionButton(ord.shortTag, curOrd == ord.id) {
                                                            onUpdateState(RealmMilitaryActions.assignUnitBattleOrder(state, uKey, ord.id))
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // 4. Active Siege Command Panel
                    if (primaryArmy?.isRaised == true && primaryArmy.siegingCountyId != null) {
                        val sCounty = state.counties[primaryArmy.siegingCountyId]
                        val sMetrics = sCounty?.let { SimulationEngine.getCountyMetrics(state, it) }
                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = BorderStroke(1.3.dp, Color(0xFFE67E22)), modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Text(
                                        "Siege Operations: ${sCounty?.name ?: primaryArmy.siegingCountyId} (Fort ${sMetrics?.fort ?: sCounty?.fortLevel ?: 2})",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = Color(0xFFFFB74D)
                                    )
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("Garrison: ${primaryArmy.garrisonStrength}", fontSize = 11.sp, color = ChronicleColors.TextIvory)
                                        Text("Wall Breaches: ${primaryArmy.wallBreach}/3", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = if (primaryArmy.wallBreach >= 2) ChronicleColors.Emerald else ChronicleColors.GoldBright)
                                        Text("Siege: ${primaryArmy.siegeProgress.toInt()}%", fontSize = 11.sp, color = ChronicleColors.GoldBright)
                                    }
                                    LinearProgressIndicator(progress = { (primaryArmy.siegeProgress / 100.0).toFloat() }, modifier = Modifier.fillMaxWidth())
                                    if ((sCounty?.supplyCutDays ?: 0) > 0 || sCounty?.navalBlockadedById != null) {
                                        Text(
                                            listOfNotNull(
                                                if ((sCounty?.supplyCutDays ?: 0) > 0) "Supply Lines Severed (${sCounty?.supplyCutDays}d)" else null,
                                                if (sCounty?.navalBlockadedById != null) "Naval Port Blockaded (-34 Gar/d)" else null
                                            ).joinToString(" · "),
                                            fontSize = 10.sp,
                                            color = ChronicleColors.Emerald
                                        )
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        GameCatalogs.SIEGE_TACTICS.forEach { st ->
                                            SectionButton(st.name, primaryArmy.siegeTactic == st.id) {
                                                onUpdateState(RealmMilitaryActions.setSiegeTactic(state, st.id))
                                            }
                                        }
                                    }
                                    val activeTac = GameCatalogs.SIEGE_TACTICS.find { it.id == primaryArmy.siegeTactic }
                                    if (activeTac != null) {
                                        Text(activeTac.effectSummary, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                    }
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.assaultSiegeBreach(state)) },
                                        enabled = primaryArmy.levies >= 200,
                                        colors = ButtonDefaults.buttonColors(containerColor = if (primaryArmy.wallBreach >= 1) ChronicleColors.Crimson else Color(0xFF5D4037)),
                                        modifier = Modifier.fillMaxWidth()
                                    ) {
                                        Text(
                                            if (primaryArmy.wallBreach >= 2) "Storm Breached Walls Now! (High Odds)"
                                            else if (primaryArmy.wallBreach == 1) "Assault Narrow Breach (Moderate Risk)"
                                            else "Escalade Unbreached Walls (Heavy Casualties)",
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.Bold
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // 5. Battle Doctrine Selector
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Field Battle Doctrine", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    GameCatalogs.TACTICAL_DOCTRINES.forEach { doc ->
                                        SectionButton(doc.name, (primaryArmy?.tacticStance ?: "balanced") == doc.id) {
                                            onUpdateState(RealmMilitaryActions.setArmyTacticStance(state, doc.id))
                                        }
                                    }
                                }
                                val curDoc = GameCatalogs.TACTICAL_DOCTRINES.find { it.id == (primaryArmy?.tacticStance ?: "balanced") }
                                if (curDoc != null) {
                                    Text("${curDoc.subtitle} (${curDoc.favoredTerrain})", fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.TextIvory)
                                    Text(curDoc.effectSummary, fontSize = 10.sp, color = ChronicleColors.Emerald)
                                }
                            }
                        }
                    }

                    // 6. Skirmish Operations & Supply Line Warfare
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text("Skirmishers & Supply Warfare", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text("Mobile Pool: $mobileSkirmisherCount · Active: ${playerSkirmishes.size}/3", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                }
                                if (primaryArmy?.isRaised != true) {
                                    Text("Raise your Royal Host and recruit Horse-Archers, Peltasts, or Outriders to launch deep raids and cut enemy supply lines.", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                } else if (mobileSkirmisherCount <= 0) {
                                    Text("Recruit Horse-Archers, Mountain Peltasts, Outriders, or Cataphracts in Regiments to dispatch mobile skirmish detachments.", fontSize = 11.sp, color = Color(0xFFE69D2E))
                                } else {
                                    if (playerSkirmishes.isNotEmpty()) {
                                        playerSkirmishes.forEach { sk ->
                                            val tgtName = state.counties[sk.targetCountyId]?.name ?: sk.targetCountyId
                                            Text(
                                                "• ${sk.unitName} -> $tgtName (${sk.missionType.replace('_', ' ')}): " +
                                                    if (sk.resolved) "Ambush Screen Active (${sk.daysActive}/25d)" else "${sk.progress}%",
                                                fontSize = 11.sp,
                                                color = ChronicleColors.Emerald
                                            )
                                        }
                                    }
                                    if (enemyArmies.isNotEmpty()) {
                                        Text("Enemy Field Armies:", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                        enemyArmies.take(4).forEach { ea ->
                                            val eCounty = state.counties[ea.countyId]
                                            Surface(shape = RoundedCornerShape(6.dp), color = ChronicleColors.BgObsidian, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                                Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                                    Text("${ea.name} (${ea.levies} Levies) at ${eCounty?.name ?: ea.countyId} · Sup ${ea.supplies}/100 · Morale ${ea.morale}%", fontSize = 11.sp, color = ChronicleColors.TextIvory)
                                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                                        OutlinedButton(
                                                            onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "harass_army", ea.countyId, ea.id)) },
                                                            enabled = player.prestige >= 12 && playerSkirmishes.size < 3,
                                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                                        ) { Text("Horse-Archer Harass (12Pr)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                                        OutlinedButton(
                                                            onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "cut_supply", ea.countyId, ea.id)) },
                                                            enabled = player.prestige >= 15 && playerSkirmishes.size < 3,
                                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                                        ) { Text("Cut Supply Line (15Pr)", fontSize = 10.sp, color = Color(0xFFFF9800)) }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "ambush_scouts", primaryArmy.countyId)) },
                                            enabled = player.prestige >= 10 && playerSkirmishes.size < 3,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Ambush Here (10Pr)", fontSize = 10.sp) }
                                        OutlinedButton(
                                            onClick = {
                                                val raidTarget = state.counties[primaryArmy.countyId]?.neighbors
                                                    ?.firstOrNull { nid ->
                                                        val c = state.counties[nid]
                                                        c != null && SimulationEngine.getTopLiegeId(state, c.holderId) != player.id
                                                    } ?: primaryArmy.countyId
                                                onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "forage_convoy", raidTarget))
                                            },
                                            enabled = player.prestige >= 8 && playerSkirmishes.size < 3,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Forage Raid (8Pr)", fontSize = 10.sp) }
                                    }
                                }
                            }
                        }
                    }
                }

                "regiments" -> {
                    item { Text("Specialized Men-at-Arms (${GameCatalogs.MEN_AT_ARMS_CATALOG.size} Unit Classes)", style = MaterialTheme.typography.titleMedium) }
                    items(GameCatalogs.MEN_AT_ARMS_CATALOG.values.toList(), key = { it.type }) { def ->
                        val current = primaryArmy?.menAtArms?.find { it.type == def.type }?.size ?: 0
                        val counterText = if (def.counters.isEmpty()) "Siege / Support Role"
                        else "Counters: ${def.counters.joinToString(", ") { GameCatalogs.MEN_AT_ARMS_CATALOG[it]?.name?.substringBefore(" ") ?: it }}"
                        val terrText = if (def.terrainBonuses.isEmpty()) "All Terrains"
                        else def.terrainBonuses.entries.joinToString(" · ") { (k, v) -> "${k.replaceFirstChar { it.uppercase() }} ${if (v >= 0) "+$v%" else "$v%"}" }
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    Text("${def.name} [${def.role.uppercase()}] · Active: $current", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text(def.description, fontSize = 11.sp, color = ChronicleColors.TextIvory)
                                    Text(
                                        "Skir ${def.skirmishPower} · Melee ${def.meleePower} · Purs ${def.pursuitPower} · Scr ${def.screenDefense} · Siege ${def.siegePower}",
                                        fontSize = 10.sp,
                                        color = ChronicleColors.TextWarmMuted
                                    )
                                    Text("$counterText · $terrText", fontSize = 10.sp, color = ChronicleColors.Emerald)
                                }
                                Spacer(Modifier.width(8.dp))
                                Button(
                                    onClick = { onUpdateState(RealmMilitaryActions.recruitMenAtArms(state, def.type)) },
                                    enabled = player.gold >= def.recruitCost,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                ) { Text("+${def.menPerRank}\n${def.recruitCost}g", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                            }
                        }
                    }

                    item {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                if (state.noFaithSystem) "Free Companies & Sellswords" else "Free Companies & Holy Orders",
                                style = MaterialTheme.typography.titleMedium
                            )
                            if (!state.noFaithSystem) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.raiseHolyOrder(state)) },
                                    enabled = player.piety >= 180 && !state.armies.containsKey("army_holy_order")
                                ) { Text("Holy Order (180P)", fontSize = 10.sp) }
                            }
                        }
                    }
                    items(GameCatalogs.MERCENARY_COMPANIES, key = { it.id }) { m ->
                        val hired = state.armies.containsKey("army_${m.id}")
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${m.name} (${m.levies} + ${m.maaCount} ${m.maaName})", style = MaterialTheme.typography.titleSmall)
                                    Text("Origin: ${m.origin} · 3-Year Contract", style = MaterialTheme.typography.bodySmall)
                                }
                                Button(
                                    onClick = { onUpdateState(RealmMilitaryActions.hireMercenaryCompany(state, m.id)) },
                                    enabled = !hired && player.gold >= m.hireCost && state.year >= m.minYear,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                ) { Text(if (hired) "Hired" else "Hire (${m.hireCost}g)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                            }
                        }
                    }
                }

                "naval" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Royal Armada & Admirals", style = MaterialTheme.typography.titleMedium, color = ChronicleColors.GoldBright)
                                if (realmCoastalCounties.isEmpty()) {
                                    Text("Acquire or conquer a coastal province to establish naval harbors, trade fleets, blockades, and piracy.", style = MaterialTheme.typography.bodySmall, color = Color(0xFFFFB74D))
                                } else if (playerFleet == null) {
                                    Text("You hold ${realmCoastalCounties.size} coastal harbors (${realmCoastalCounties.first().name}) ready for an active fleet.", style = MaterialTheme.typography.bodySmall)
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.ensurePlayerFleet(state).first) },
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Sapphire),
                                        modifier = Modifier.fillMaxWidth()
                                    ) { Text("Commission Royal Armada", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                                } else {
                                    val homeName = state.counties[playerFleet.portCountyId]?.name ?: playerFleet.portCountyId
                                    val tgtName = playerFleet.targetCountyId?.let { state.counties[it]?.name ?: it }
                                    val adm = playerFleet.admiralId?.let { state.characters[it] }
                                    Text(
                                        "${playerFleet.name} · Home Port: $homeName · Mission: ${playerFleet.mission.replace('_', ' ').uppercase()}" +
                                            (tgtName?.let { " -> $it" } ?: ""),
                                        style = MaterialTheme.typography.titleSmall,
                                        color = ChronicleColors.TextIvory
                                    )
                                    Text(
                                        "Warships: ${playerFleet.galleys} Galleys · ${playerFleet.dromons} Dromons · ${playerFleet.cogs} Cogs · Piracy Spoils: ${playerFleet.spoilsGold.toInt()}g",
                                        fontSize = 11.sp, color = ChronicleColors.GoldBright
                                    )

                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        CharacterPortrait(adm, size = 40.dp)
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                "Officer Commanding: ${adm?.let { "${it.titlePrefix} ${it.firstName}" } ?: "Vacant (Appoint for Piracy)"}",
                                                fontSize = 11.sp, fontWeight = FontWeight.SemiBold
                                            )
                                            if (adm != null) {
                                                val s = SimulationEngine.getEffectiveStats(state, adm.id)
                                                Text("MAR ${s.martial} · INT ${s.intrigue} · PRW ${s.prowess}", fontSize = 10.sp, color = ChronicleColors.Emerald)
                                            }
                                        }
                                        Box {
                                            OutlinedButton(onClick = { fleetCmdExpanded = true }) { Text("Officer", fontSize = 10.sp) }
                                            DropdownMenu(expanded = fleetCmdExpanded, onDismissRequest = { fleetCmdExpanded = false }) {
                                                courtiers.take(12).forEach { cand ->
                                                    val cs = SimulationEngine.getEffectiveStats(state, cand.id)
                                                    DropdownMenuItem(
                                                        text = { Text("${cand.titlePrefix} ${cand.firstName} (MAR ${cs.martial}, INT ${cs.intrigue})") },
                                                        onClick = {
                                                            fleetCmdExpanded = false
                                                            onUpdateState(RealmMilitaryActions.assignFleetOfficer(state, cand.id))
                                                        }
                                                    )
                                                }
                                            }
                                        }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.buildNavalShip(state, "galley")) },
                                            enabled = player.gold >= 55
                                        ) { Text("+4 Galleys (55g)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.buildNavalShip(state, "dromon")) },
                                            enabled = player.gold >= 95
                                        ) { Text("+2 Dromons (95g)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.buildNavalShip(state, "cog")) },
                                            enabled = player.gold >= 45
                                        ) { Text("+4 Supply Cogs (45g)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.recruitSpecialistCommander(state, "corsair_admiral", assignToFleet = true)) },
                                            enabled = player.gold >= 55
                                        ) { Text("Hire Corsair Admiral (55g)", fontSize = 10.sp, color = ChronicleColors.Emerald) }
                                    }

                                    Text("Standing Fleet Doctrine:", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        GameCatalogs.NAVAL_MISSIONS.filter { it.id in listOf("patrol", "escort_trade", "war_raid") }.forEach { nm ->
                                            SectionButton(nm.name, playerFleet.mission == nm.id) {
                                                onUpdateState(RealmMilitaryActions.setFleetMission(state, nm.id))
                                            }
                                        }
                                    }
                                    GameCatalogs.NAVAL_MISSIONS.find { it.id == playerFleet.mission }?.let { activeM ->
                                        Text(activeM.effectSummary, fontSize = 10.sp, color = ChronicleColors.Emerald)
                                    }
                                }
                            }
                        }
                    }

                    if (realmCoastalCounties.isNotEmpty()) {
                        item { Text("Your Active Coastal Trade & Naval Ports", style = MaterialTheme.typography.titleMedium) }
                        items(realmCoastalCounties, key = { "port_${it.id}" }) { port ->
                            val upgradeCost = when (port.portLevel) { 0 -> 65; 1 -> 110; else -> 165 }
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${port.name} · Naval Port Tier ${port.portLevel}/3", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                        Text(
                                            "+${SimulationEngine.round1(port.portLevel * 2.3)}g Harbor & Trade/mo" +
                                                (if (port.navalBlockadedById != null) " · BLOCKADED BY ENEMY!" else ""),
                                            fontSize = 11.sp,
                                            color = if (port.navalBlockadedById != null) ChronicleColors.CrimsonBright else ChronicleColors.Emerald
                                        )
                                    }
                                    if (port.portLevel < 3) {
                                        Button(
                                            onClick = { onUpdateState(RealmMilitaryActions.upgradeCoastalPort(state, port.id)) },
                                            enabled = player.gold >= upgradeCost,
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                        ) { Text("Upgrade T${port.portLevel + 1} (${upgradeCost}g)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                    } else {
                                        Text("MAX PORT", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                    }
                                }
                            }
                        }

                        item { Text("Foreign Ports: Blockade, Officer Piracy & Maritime War", style = MaterialTheme.typography.titleMedium) }
                        items(foreignCoastalTargets, key = { "fport_${it.id}" }) { tgt ->
                            val foeTop = state.characters[SimulationEngine.getTopLiegeId(state, tgt.holderId)]
                            val isBlockadedByMe = tgt.navalBlockadedById == player.id
                            val isPiratedByMe = playerFleet?.mission == "piracy" && playerFleet.targetCountyId == tgt.id
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                    Text(
                                        "${tgt.name} (Port T${tgt.portLevel} · Dev ${tgt.development}) · ${foeTop?.titlePrefix ?: ""} ${foeTop?.firstName ?: "Ruler"}",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = if (isBlockadedByMe) ChronicleColors.CrimsonBright else ChronicleColors.TextIvory
                                    )
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        SectionButton(if (isBlockadedByMe) "Blockading!" else "Naval Blockade", isBlockadedByMe) {
                                            onUpdateState(RealmMilitaryActions.setFleetMission(state, "blockade", tgt.id))
                                        }
                                        SectionButton(if (isPiratedByMe) "Pirating Coast!" else "Officer Piracy", isPiratedByMe) {
                                            onUpdateState(RealmMilitaryActions.setFleetMission(state, "piracy", tgt.id))
                                        }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.launchNavalWar(state, tgt.id)) },
                                            enabled = player.prestige >= 45
                                        ) { Text("Naval War (45Pr)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    }
                                }
                            }
                        }
                    }
                }

                "actions" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Live Host & Armada Status", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                if (primaryArmy != null) {
                                    val cName = state.counties[primaryArmy.countyId]?.name ?: primaryArmy.countyId
                                    val orderSummary = when {
                                        !primaryArmy.isRaised -> "Armies stood down in reserve at $cName."
                                        primaryArmy.targetCountyId != null -> "Marching from $cName -> ${state.counties[primaryArmy.targetCountyId]?.name} (${primaryArmy.marchProgress}%)."
                                        primaryArmy.siegingCountyId != null -> "Besieging ${state.counties[primaryArmy.siegingCountyId]?.name} (${primaryArmy.siegeProgress.toInt()}%, Breach ${primaryArmy.wallBreach}/3)."
                                        else -> "Holding camp at $cName (Morale ${primaryArmy.morale}%, Supplies ${primaryArmy.supplies}/100)."
                                    }
                                    Text("Army: $orderSummary", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.TextIvory)
                                }
                                if (playerFleet != null) {
                                    Text(
                                        "Fleet: ${playerFleet.name} on ${playerFleet.mission.replace('_', ' ')} mission" +
                                            (playerFleet.targetCountyId?.let { " at ${state.counties[it]?.name}" } ?: "") + ".",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = ChronicleColors.Emerald
                                    )
                                }
                            }
                        }
                    }

                    item { Text("Army & Naval Action Log (${state.armyActionsLog.size})", style = MaterialTheme.typography.titleMedium) }
                    if (state.armyActionsLog.isEmpty()) {
                        item { Text("Raise armies, recruit commanders, issue unit tactics, or sail fleets to see detailed field reports here.", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.TextWarmMuted) }
                    } else {
                        items(state.armyActionsLog.take(25)) { msg ->
                            Text("• $msg", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.TextIvory)
                        }
                    }

                    if (activeWars.isNotEmpty()) {
                        item { Text("Active Wars & Battle Reports (${activeWars.size})", style = MaterialTheme.typography.titleMedium) }
                        items(activeWars, key = { it.id }) { war ->
                            val isAtk = war.attackerId == player.id
                            val score = if (isAtk) war.warscore else -war.warscore
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = BorderStroke(1.2.dp, ChronicleColors.CrimsonBright), modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("${war.name} · Warscore: $score%", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text("Battles Won (Atk/Def): ${war.battlesWonAttacker}/${war.battlesWonDefender}", style = MaterialTheme.typography.bodySmall)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                        Button(
                                            onClick = { onUpdateState(RealmMilitaryActions.concludeWar(state, war.id, "enforce")) },
                                            enabled = score >= 80,
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Emerald)
                                        ) { Text("Enforce Demands (80%+)", fontSize = 10.sp) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.concludeWar(state, war.id, "tribute")) },
                                            enabled = score >= 55
                                        ) { Text("Tribute Peace (55%+)", fontSize = 10.sp) }
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.concludeWar(state, war.id, "white_peace")) }) {
                                            Text("White Peace", fontSize = 10.sp)
                                        }
                                        playerAllies.forEach { ally ->
                                            if (!state.armies.containsKey("army_ally_${ally.id}")) {
                                                OutlinedButton(
                                                    onClick = { onUpdateState(RealmMilitaryActions.callAllyToWar(state, war.id, ally.id)) },
                                                    enabled = player.prestige >= 40
                                                ) { Text("Call ${ally.firstName} (40Pr)", fontSize = 10.sp) }
                                            }
                                        }
                                    }
                                    if (war.recentBattles.isNotEmpty()) {
                                        HorizontalDivider(color = ChronicleColors.GoldBorder.copy(alpha = 0.5f))
                                        Text("Recent Battle Reports:", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                        war.recentBattles.take(3).forEach { b ->
                                            Surface(shape = RoundedCornerShape(6.dp), color = ChronicleColors.BgObsidian, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                                Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                                    Text(
                                                        "[${b.year}.${b.month}] ${b.countyName}: ${b.attackerName} (-${b.attackerLosses}) vs ${b.defenderName} (-${b.defenderLosses})",
                                                        fontSize = 10.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.TextIvory
                                                    )
                                                    Text(
                                                        "Doctrine: ${b.tacticUsed}" + (if (b.moraleBreak) " · MORALE ROUT!" else ""),
                                                        fontSize = 10.sp, color = if (b.moraleBreak) Color(0xFFFFB74D) else ChronicleColors.GoldRich
                                                    )
                                                    if (b.phaseSummary.isNotBlank()) Text(b.phaseSummary, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                                    if (b.counterHighlights.isNotEmpty()) Text("Tactics: ${b.counterHighlights.joinToString(" · ")}", fontSize = 9.sp, color = ChronicleColors.Emerald)
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (!state.noFaithSystem) state.greatHolyWar?.let { ghw ->
                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(ghw.name, style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                        Text("Target: ${state.counties[ghw.targetCountyId]?.name} · Score ${ghw.warscore}%", style = MaterialTheme.typography.bodySmall)
                                    }
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.pledgeToGreatHolyWar(state)) },
                                        enabled = player.gold >= 50 && player.id !in ghw.pledgedIds,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                    ) { Text(if (player.id in ghw.pledgedIds) "Pledged" else "Pledge (50g)", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                                }
                            }
                        }
                    }

                    item { Text("Royal Chronicle", style = MaterialTheme.typography.titleMedium) }
                    items(state.chronicle.take(20), key = { it.id }) { entry ->
                        Text("[${entry.year}.${entry.month}] ${entry.text}", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(vertical = 2.dp))
                    }
                }
            }
        }
    }
}

@Composable
fun RealmLawsTab(
    state: GameState,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val summary = SimulationEngine.getRealmSummary(state, player.id)
    val deJureTitles = SimulationEngine.getDeJureTitleSummaries(state, player.id)
    val unlocked = SimulationEngine.getUnlockedInnovations(state)
    val activeFasc = SimulationEngine.getActiveFascinationId(state)
    var subTab by remember { mutableStateOf("laws") }
    var customCultureInput by remember { mutableStateOf("${player.culture}-Imperial") }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        Row(
            modifier = Modifier.fillMaxWidth().background(ChronicleColors.BgPanel).horizontalScroll(rememberScrollState()).padding(8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            val realmSubTabs = buildList {
                add("laws" to "Laws & Decisions")
                if (!state.noFaithSystem) add("faith" to "Faiths & Moral Auth.")
                add("vassals" to "Vassals & Factions")
                add("tech" to "Technology & Culture")
            }
            realmSubTabs.forEach { (id, lbl) ->
                SectionButton(lbl, subTab == id) { subTab = id }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (subTab) {
                "laws" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Crown Authority (Tier ${state.crownAuthority}/4 · 100 Prestige to Change)", style = MaterialTheme.typography.titleSmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    (1..4).forEach { lvl ->
                                        SectionButton("Level $lvl", state.crownAuthority == lvl) {
                                            onUpdateState(RealmMilitaryActions.changeCrownAuthority(state, lvl))
                                        }
                                    }
                                }
                                Text("Succession Law (150 Prestige):", style = MaterialTheme.typography.titleSmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    listOf(
                                        "confederate_partition" to "Gavelkind",
                                        "high_partition" to "High Gavelkind",
                                        "primogeniture" to "Primogeniture"
                                    ).forEach { (law, lbl) ->
                                        SectionButton(lbl, state.successionLaw == law) {
                                            onUpdateState(RealmMilitaryActions.changeSuccessionLaw(state, law))
                                        }
                                    }
                                }
                            }
                        }
                    }

                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Major Royal Decisions & Activities", style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "feast")) }, enabled = player.gold >= 60 && player.feastCooldown <= 0, modifier = Modifier.weight(1f)) {
                                        Text(if (player.feastCooldown > 0) "Feast (${player.feastCooldown}m)" else "Host Feast (60g)", fontSize = 10.sp)
                                    }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "hunt")) }, enabled = player.gold >= 45 && player.huntCooldown <= 0, modifier = Modifier.weight(1f)) {
                                        Text(if (player.huntCooldown > 0) "Hunt (${player.huntCooldown}m)" else "Grand Hunt (45g)", fontSize = 10.sp)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    if (!state.noFaithSystem) {
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "pilgrimage")) }, enabled = player.gold >= 70 && player.pilgrimageCooldown <= 0, modifier = Modifier.weight(1f)) {
                                            Text(if (player.pilgrimageCooldown > 0) "Pilgrim (${player.pilgrimageCooldown}m)" else "Pilgrimage (70g)", fontSize = 10.sp)
                                        }
                                    }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "royal_court")) }, enabled = player.gold >= 50 && player.royalCourtCooldown <= 0, modifier = Modifier.weight(1f)) {
                                        Text(if (player.royalCourtCooldown > 0) "Audience (${player.royalCourtCooldown}m)" else "Audience (50g)", fontSize = 10.sp)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "tournament")) }, enabled = player.gold >= 95 && player.tournamentCooldown <= 0, modifier = Modifier.weight(1f)) {
                                        Text(if (player.tournamentCooldown > 0) "Joust (${player.tournamentCooldown}m)" else "Tournament (95g)", fontSize = 10.sp)
                                    }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.triggerMajorDecision(state, "grand_tour")) }, enabled = player.gold >= 85 && player.grandTourCooldown <= 0, modifier = Modifier.weight(1f)) {
                                        Text(if (player.grandTourCooldown > 0) "Progress (${player.grandTourCooldown}m)" else "Royal Progress (85g)", fontSize = 10.sp)
                                    }
                                }
                                if (player.liegeId != null) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.payHomageToLiege(state)) }, enabled = player.gold >= 40, modifier = Modifier.weight(1f)) {
                                            Text("Pay Homage to Liege (40g)", fontSize = 10.sp)
                                        }
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.declareIndependence(state)) }, enabled = player.prestige >= 100, modifier = Modifier.weight(1f)) {
                                            Text("Independence War (100Pr)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright)
                                        }
                                    }
                                } else {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        if (SimulationEngine.getRankOrder(player.rank) < 2) {
                                            val duchyTier = SimulationEngine.getLocalizedTierName("duchy", player.faith)
                                            Button(onClick = { onUpdateState(RealmMilitaryActions.createOrUsurpTitle(state, "Duke")) }, colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian), modifier = Modifier.weight(1f)) {
                                                Text("Form $duchyTier (2+ · 150g)", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                        if (SimulationEngine.getRankOrder(player.rank) < 3) {
                                            val kingTier = SimulationEngine.getLocalizedTierName("kingdom", player.faith)
                                            Button(onClick = { onUpdateState(RealmMilitaryActions.createOrUsurpTitle(state, "King")) }, colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian), modifier = Modifier.weight(1f)) {
                                                Text("Crown $kingTier (7+ · 300g)", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                        if (SimulationEngine.getRankOrder(player.rank) < 4) {
                                            val empTier = SimulationEngine.getLocalizedTierName("empire", player.faith)
                                            Button(onClick = { onUpdateState(RealmMilitaryActions.createOrUsurpTitle(state, "Emperor")) }, colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian), modifier = Modifier.weight(1f)) {
                                                Text("Proclaim $empTier (16+ · 600g)", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    item {
                        val ladderRanks = listOf("Count", "Duke", "King", "Emperor")
                        val playerRankOrd = SimulationEngine.getRankOrder(player.rank)
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(
                                    "Realm Title Hierarchy (${if (SimulationEngine.isMuslimFaith(player.faith)) "Islamic" else if (SimulationEngine.isZoroastrianFaith(player.faith)) "Persian" else "Feudal"})",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = ChronicleColors.GoldBright
                                )
                                val empWord = SimulationEngine.getLocalizedTierName("empire", player.faith)
                                val kingWord = SimulationEngine.getLocalizedTierName("kingdom", player.faith)
                                val duchyWord = SimulationEngine.getLocalizedTierName("duchy", player.faith)
                                val countyWord = SimulationEngine.getLocalizedTierName("county", player.faith)
                                val plur: (String) -> String = { w -> if (w.endsWith("y")) "${w.dropLast(1)}ies" else "${w}s" }
                                Text(
                                    "$empWord consists of ${plur(kingWord)} (or ${plur(duchyWord)} directly where no $kingWord exists) · $kingWord consists of ${plur(duchyWord)} · $duchyWord consists of ${plur(countyWord)}",
                                    style = MaterialTheme.typography.bodySmall
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp), modifier = Modifier.fillMaxWidth()) {
                                    val playerIsCaliph = SimulationEngine.isMuslimCaliph(player.faith, player.isHeadOfFaith, player.primaryTitle)
                                    ladderRanks.forEachIndexed { idx, r ->
                                        val isCurr = playerRankOrd == idx + 1
                                        val showCaliph = playerIsCaliph && isCurr
                                        val rulerLbl = SimulationEngine.getLocalizedRankTitle(r, player.faith, player.gender, showCaliph)
                                        val tierLbl = SimulationEngine.getLocalizedTierName(r, player.faith, showCaliph)
                                        Surface(
                                            shape = RoundedCornerShape(8.dp),
                                            color = if (isCurr) ChronicleColors.GoldRich else ChronicleColors.BgPanelElevated,
                                            border = CardBorder,
                                            modifier = Modifier.weight(1f)
                                        ) {
                                            Column(
                                                modifier = Modifier.padding(vertical = 6.dp, horizontal = 4.dp),
                                                horizontalAlignment = Alignment.CenterHorizontally
                                            ) {
                                                Text(
                                                    rulerLbl,
                                                    fontSize = 10.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    color = if (isCurr) ChronicleColors.BgObsidian else ChronicleColors.GoldBright
                                                )
                                                Text(
                                                    tierLbl,
                                                    fontSize = 9.sp,
                                                    color = if (isCurr) ChronicleColors.BgObsidian else ChronicleColors.TextWarmMuted
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (deJureTitles.isNotEmpty()) {
                        item {
                            Text(
                                "De Jure ${SimulationEngine.getLocalizedTierName("duchy", player.faith)} / ${SimulationEngine.getLocalizedTierName("kingdom", player.faith)} / ${SimulationEngine.getLocalizedTierName("empire", player.faith)} Titles",
                                style = MaterialTheme.typography.titleSmall
                            )
                        }
                        items(deJureTitles.take(15), key = { "${it.tier}_${it.titleId}" }) { dj ->
                            val tierLabel = SimulationEngine.getLocalizedTierName(dj.tier, player.faith)
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${dj.titleName} ($tierLabel)", style = MaterialTheme.typography.titleSmall)
                                        if (dj.parentTitleName.isNotEmpty()) {
                                            Text("Part of ${dj.parentTitleName}", fontSize = 10.sp, color = ChronicleColors.GoldBright)
                                        }
                                        val detail = buildString {
                                            append("Held ${dj.heldCount}/${dj.totalCount} (Need ${dj.requiredCount})")
                                            if (dj.childSummary.isNotEmpty()) append(" · ${dj.childSummary}")
                                        }
                                        Text(detail, style = MaterialTheme.typography.bodySmall)
                                    }
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.usurpOrCreateDeJureTitle(state, dj.tier, dj.titleId)) },
                                        enabled = dj.canClaim,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                    ) { Text(if (dj.alreadyHeldByPlayer) "Held" else "${dj.goldCost}g / ${dj.prestigeCost}Pr", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                }
                            }
                        }
                    }
                }

                "faith" -> {
                    val curFaith = GameCatalogs.getFaithDef(player.faith)
                    val holyCount = SimulationEngine.getControlledHolySites(state, player.id).size
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("State Faith: ${curFaith.name} (${curFaith.family})", style = MaterialTheme.typography.titleMedium, color = ChronicleColors.GoldBright)
                                Text("Head of Faith: ${curFaith.headOfFaith} · Controlled Holy Sites: $holyCount/5", style = MaterialTheme.typography.bodySmall)
                                Text("${curFaith.bonusesSummary} · Tenets: ${curFaith.tenets.joinToString(", ")}", style = MaterialTheme.typography.bodySmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.requestHeadOfFaithAid(state)) }, enabled = player.piety >= 140, modifier = Modifier.weight(1f)) {
                                        Text("Seek Clerical Aid (+160g / 140P)", fontSize = 10.sp)
                                    }
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.enforceRealmFaithDecree(state)) }, modifier = Modifier.weight(1f)) {
                                        Text("Convert All Crown Shrines", fontSize = 10.sp)
                                    }
                                }
                            }
                        }
                    }
                    item { Text("Convert Ruler & Territory Faith (Includes Oriental Orthodox)", style = MaterialTheme.typography.titleSmall) }
                    items(GameCatalogs.FAITH_CATALOG, key = { it.id }) { f ->
                        val isCurrent = f.id == player.faith
                        val cost = SimulationEngine.getConvertFaithCost(state, f.id)
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${f.name} (${f.family})", style = MaterialTheme.typography.titleSmall, color = if (isCurrent) ChronicleColors.GoldBright else ChronicleColors.TextIvory)
                                    Text("${f.bonusesSummary} · ${f.tenets.joinToString(" · ")}", style = MaterialTheme.typography.bodySmall)
                                }
                                Button(
                                    onClick = { onUpdateState(RealmMilitaryActions.convertPlayerFaith(state, f.id)) },
                                    enabled = !isCurrent && player.piety >= cost,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                ) { Text(if (isCurrent) "State Faith" else "Adopt (${cost}P)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                            }
                        }
                    }
                }

                "vassals" -> {
                    item { Text("Realm Factions · Threat Power Ratio: ${summary.factionPowerRatio}%", style = MaterialTheme.typography.titleMedium) }
                    items(state.factions.values.toList(), key = { it.id }) { fac ->
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("${fac.name} · Members: ${fac.memberIds.size} · Discontent ${fac.discontent}%", style = MaterialTheme.typography.titleSmall)
                                LinearProgressIndicator(progress = { fac.discontent / 100f }, modifier = Modifier.fillMaxWidth().padding(top = 4.dp))
                            }
                        }
                    }

                    item { Text("Feudal Vassals & Contracts (${summary.vassals.size})", style = MaterialTheme.typography.titleMedium) }
                    items(summary.vassals, key = { it.id }) { v ->
                        val op = SimulationEngine.getOpinion(state, v.id, player.id).total
                        val vc = state.vassalContracts[v.id] ?: com.chronicleofcrowns.game.model.VassalContract()
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    CharacterPortrait(v, size = 40.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${v.titlePrefix} ${v.firstName} · ${v.primaryTitle}", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            if (state.noFaithSystem) "Opinion ${if (op >= 0) "+$op" else "$op"} · ${v.culture} · Tax ${vc.taxLevel} · Levies ${vc.levyLevel}"
                                            else "Opinion ${if (op >= 0) "+$op" else "$op"} · ${v.faith} · Tax ${vc.taxLevel} · Levies ${vc.levyLevel}",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                    if (!state.noFaithSystem && v.faith != player.faith) {
                                        OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.demandVassalConversion(state, v.id)) }) {
                                            Text("Convert", fontSize = 10.sp)
                                        }
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(5.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    SectionButton("Tax Low", vc.taxLevel == "low") { onUpdateState(RealmMilitaryActions.updateVassalContract(state, v.id, taxLevel = "low")) }
                                    SectionButton("Tax Norm", vc.taxLevel == "normal") { onUpdateState(RealmMilitaryActions.updateVassalContract(state, v.id, taxLevel = "normal")) }
                                    SectionButton("Tax High", vc.taxLevel == "high") { onUpdateState(RealmMilitaryActions.updateVassalContract(state, v.id, taxLevel = "high")) }
                                    SectionButton("Title Prot", vc.titleProtection) { onUpdateState(RealmMilitaryActions.updateVassalContract(state, v.id, titleProtection = !vc.titleProtection)) }
                                }
                            }
                        }
                    }
                }

                "tech" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Culture: ${player.culture} · Technology Progress ${state.innovationProgress}%", style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.adoptLocalCulture(state)) }, enabled = player.prestige >= 75, modifier = Modifier.weight(1f)) {
                                        Text("Adopt Capital Culture (75Pr)", fontSize = 10.sp)
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    OutlinedTextField(
                                        value = customCultureInput,
                                        onValueChange = { customCultureInput = it },
                                        singleLine = true,
                                        modifier = Modifier.weight(1f)
                                    )
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.divergeCulture(state, customCultureInput)) },
                                        enabled = player.prestige >= 140,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                    ) { Text("Diverge (140Pr)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                }
                            }
                        }
                    }
                    items(GameCatalogs.INNOVATIONS, key = { it.id }) { inn ->
                        val isDone = inn.id in unlocked
                        val isFocus = inn.id == activeFasc
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${inn.name} (${inn.eraLabel})", style = MaterialTheme.typography.titleSmall, color = if (isDone) ChronicleColors.Emerald else if (isFocus) ChronicleColors.GoldBright else ChronicleColors.TextIvory)
                                    Text("${inn.effectSummary} · Min Year ${inn.minYear} AD", style = MaterialTheme.typography.bodySmall)
                                }
                                when {
                                    isDone -> Text("UNLOCKED", fontSize = 10.sp, color = ChronicleColors.Emerald, fontWeight = FontWeight.Bold)
                                    isFocus -> Text("${state.innovationProgress}%", fontSize = 11.sp, color = ChronicleColors.GoldBright, fontWeight = FontWeight.Bold)
                                    else -> OutlinedButton(
                                        onClick = { onUpdateState(RealmMilitaryActions.setCulturalFascination(state, inn.id)) },
                                        enabled = state.year >= inn.minYear
                                    ) { Text(if (state.year >= inn.minYear) "Focus" else "${inn.minYear} AD", fontSize = 10.sp) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
