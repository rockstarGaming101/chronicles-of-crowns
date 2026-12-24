package com.chronicleofcrowns.game.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.DiplomacyTradeCheats
import com.chronicleofcrowns.game.engine.RealmMilitaryActions
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.County
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import kotlin.math.roundToInt

@Composable
fun CountyDetailSheet(
    state: GameState,
    county: County,
    onClose: () -> Unit,
    onUpdateState: (GameState) -> Unit,
    onOpenDiplomacyWith: (String) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val holder = state.characters[county.holderId]
    val (_, chain, topLiege) = SimulationEngine.getFeudalChainForCounty(state, county.id)
    val topLiegeId = topLiege?.id ?: county.holderId
    val metrics = SimulationEngine.getCountyMetrics(state, county)
    val inPlayerRealm = SimulationEngine.isSubjectOf(state, county.holderId, player.id)
    val isDirect = county.holderId == player.id
    val hasClaim = county.id in player.claims
    val commodityId = GameCatalogs.getCountyTradeCommodity(county)
    val commodity = GameCatalogs.TRADE_COMMODITIES[commodityId]
    val corridors = GameCatalogs.getCountyCorridors(county.id)
    val tradePost = state.tradePosts[county.id]
    val canRaid = !inPlayerRealm && player.raidCooldown <= 0 &&
        (GameCatalogs.canFaithRaid(player.faith) || SimulationEngine.getEffectiveStats(state, player.id).martial >= 12)

    val vassals = remember(state.characters, player.id) { SimulationEngine.getAllVassals(state, player.id) }
    var grantTargetExpanded by remember { mutableStateOf(false) }

    Surface(
        shape = RoundedCornerShape(topStart = 16.dp, topEnd = 16.dp),
        color = ChronicleColors.BgPanel,
        border = BorderStroke(1.5.dp, ChronicleColors.GoldRich),
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(max = 310.dp)
    ) {
        LazyColumn(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    val displayFaith = holder?.faith ?: county.faith
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "${SimulationEngine.getLocalizedTierName("county", displayFaith)} of ${county.name}",
                            style = MaterialTheme.typography.headlineSmall,
                            color = ChronicleColors.GoldBright
                        )
                        Text(
                            "${SimulationEngine.localizeTitleName(county.deJureEmpireName, displayFaith)} → " +
                                "${SimulationEngine.localizeTitleName(county.deJureKingdom, displayFaith)} → " +
                                SimulationEngine.localizeTitleName(county.duchyName, displayFaith),
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                    IconButton(onClick = onClose, modifier = Modifier.size(30.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = ChronicleColors.GoldBright)
                    }
                }
            }

            item {
                Surface(shape = CardShape, color = ChronicleColors.BgPanelElevated, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        CharacterPortrait(holder, size = 46.dp)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "Holder: ${holder?.let { SimulationEngine.formatRulerWithTier(it) } ?: "Vacant"}",
                                style = MaterialTheme.typography.titleSmall
                            )
                            Text(
                                "Feudal Chain: ${chain.joinToString(" → ") { SimulationEngine.formatRulerWithTier(it) }}",
                                style = MaterialTheme.typography.bodySmall
                            )
                            Text(
                                if (state.noFaithSystem) {
                                    "Culture: ${county.culture} · Terrain: ${county.terrain.replaceFirstChar { it.uppercase() }}"
                                } else {
                                    "Faith: ${county.faith} · Culture: ${county.culture} · Terrain: ${county.terrain.replaceFirstChar { it.uppercase() }}"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = ChronicleColors.GoldBright
                            )
                            val terrainTip = when (county.terrain) {
                                "plains" -> "Favors Horse Archers & Cataphract Shock"
                                "hills" -> "Favors Peltasts, Crossbowmen, Pikemen (+20% Def)"
                                "mountains" -> "Bastion for Pikemen & Shield Walls (+35% Def, -35% Cav)"
                                "forest" -> "Broken Ground for Peltast Ambushes (+12% Def)"
                                else -> "Balanced Coastal Engagement"
                            }
                            Text("Tactics: $terrainTip", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                            if (county.supplyCutDays > 0 || county.scorchedUntilDays > 0) {
                                Text(
                                    listOfNotNull(
                                        if (county.supplyCutDays > 0) "SUPPLY LINES SEVERED (${county.supplyCutDays}d)" else null,
                                        if (county.scorchedUntilDays > 0) "SCORCHED EARTH (${county.scorchedUntilDays}d)" else null
                                    ).joinToString(" · "),
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFFFF9800)
                                )
                            }
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    MetricBox("Tax", "${metrics.tax}g", Modifier.weight(1f))
                    MetricBox("Levies", "${metrics.levies}", Modifier.weight(1f))
                    MetricBox("Dev", "${county.development}", Modifier.weight(1f))
                    MetricBox("Control", "${county.control}%", Modifier.weight(1f))
                    MetricBox("Fort", "${metrics.fort}", Modifier.weight(1f))
                }
            }

            // Trade & Commodity Strip
            item {
                Surface(shape = CardShape, color = ChronicleColors.BgPanelElevated, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text(
                            "Trade Good: ${commodity?.name ?: commodityId} (" +
                                (if (county.isCoastal) "Naval Port T${county.portLevel}/3" else "Inland") +
                                " · Score ${GameCatalogs.getCountyTradeHubScore(county)})",
                            style = MaterialTheme.typography.titleSmall
                        )
                        if (county.navalBlockadedById != null) {
                            Text("NAVAL PORT BLOCKADED (Sea Trade & Sea Supply Severed!)", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.CrimsonBright)
                        }
                        if (corridors.isNotEmpty()) {
                            Text("Corridors: ${corridors.joinToString(", ") { it.name }}", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.GoldBright)
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                            val nextTier = (tradePost?.level ?: 0) + 1
                            val postCost = if (tradePost == null) 55 else 45 * nextTier
                            if (nextTier <= 3) {
                                Button(
                                    onClick = { onUpdateState(DiplomacyTradeCheats.buildOrUpgradeTradePost(state, county.id)) },
                                    enabled = player.gold >= postCost,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                ) {
                                    Text(if (tradePost == null) "Build Trade Post (${postCost}g)" else "Upgrade Post T$nextTier (${postCost}g)", fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                }
                            } else {
                                Text("Trade Post Max Tier 3", style = MaterialTheme.typography.labelMedium)
                            }
                            if (county.isCoastal && inPlayerRealm && county.portLevel < 3) {
                                val portCost = when (county.portLevel) { 0 -> 65; 1 -> 110; else -> 165 }
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.upgradeCoastalPort(state, county.id)) },
                                    enabled = player.gold >= portCost,
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                ) {
                                    Text("Port T${county.portLevel + 1} (${portCost}g)", fontSize = 11.sp, color = ChronicleColors.Emerald)
                                }
                            }
                            if (player.capitalCountyId != null && player.capitalCountyId != county.id) {
                                OutlinedButton(
                                    onClick = { onUpdateState(DiplomacyTradeCheats.establishTradeRoute(state, player.capitalCountyId, county.id)) },
                                    enabled = player.gold >= 55,
                                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                ) {
                                    Text("Open Caravan (55g)", fontSize = 11.sp, color = ChronicleColors.GoldBright)
                                }
                            }
                        }
                    }
                }
            }

            // Realm & Military Actions for County
            item {
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (inPlayerRealm) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                            if (isDirect && player.capitalCountyId != county.id) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.moveRealmCapital(state, county.id)) },
                                    modifier = Modifier.weight(1f)
                                ) { Text("Move Capital", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                            }
                            if (!state.noFaithSystem && county.faith != player.faith) {
                                val fCost = 45
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.setCountyFaith(state, county.id, player.faith)) },
                                    enabled = player.piety >= fCost,
                                    modifier = Modifier.weight(1f)
                                ) { Text("Set Faith (${fCost}P)", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                            }
                            if (county.culture != player.culture) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.setCountyCulture(state, county.id)) },
                                    enabled = player.prestige >= 60,
                                    modifier = Modifier.weight(1f)
                                ) { Text("Promote Culture", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                            }
                        }
                        if (isDirect && vassals.isNotEmpty()) {
                            Box {
                                OutlinedButton(
                                    onClick = { grantTargetExpanded = true },
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Grant County to Vassal (+25 Prestige)", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                                DropdownMenu(expanded = grantTargetExpanded, onDismissRequest = { grantTargetExpanded = false }) {
                                    vassals.forEach { v ->
                                        DropdownMenuItem(
                                            text = { Text("${v.titlePrefix} ${v.firstName} (${v.primaryTitle})") },
                                            onClick = {
                                                grantTargetExpanded = false
                                                onUpdateState(RealmMilitaryActions.grantCountyTitle(state, county.id, v.id))
                                            }
                                        )
                                    }
                                }
                            }
                        } else if (!isDirect) {
                            OutlinedButton(
                                onClick = { onUpdateState(RealmMilitaryActions.revokeCountyTitle(state, county.id)) },
                                enabled = state.crownAuthority >= 2 || hasClaim,
                                modifier = Modifier.fillMaxWidth()
                            ) { Text("Revoke Title ${if (hasClaim) "(Just Claim)" else "(Tyranny -18 Op)"}", fontSize = 11.sp, color = ChronicleColors.CrimsonBright) }
                        }
                        if (county.scorchedUntilDays <= 60) {
                            OutlinedButton(
                                onClick = { onUpdateState(RealmMilitaryActions.scorchCounty(state, county.id)) },
                                modifier = Modifier.fillMaxWidth()
                            ) { Text("Scorch Earth (-10Pr · Starves Invaders 120d)", fontSize = 11.sp, color = Color(0xFFFF9800)) }
                        }
                    } else {
                        // Foreign County Actions
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                            Button(
                                onClick = { onOpenDiplomacyWith(topLiegeId) },
                                colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Sapphire),
                                modifier = Modifier.weight(1f)
                            ) { Text("Diplomacy (${topLiege?.firstName ?: "Ruler"})", fontSize = 11.sp) }

                            if (!hasClaim) {
                                OutlinedButton(
                                    onClick = {
                                        onUpdateState(RealmMilitaryActions.updateCouncilTask(state, "chaplain", "fabricate_claim", county.id))
                                    },
                                    modifier = Modifier.weight(1f)
                                ) { Text("Fabricate Claim", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                            } else {
                                Button(
                                    onClick = { onUpdateState(RealmMilitaryActions.declareWar(state, topLiegeId, "claim", county.id)) },
                                    enabled = player.prestige >= 60,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Crimson),
                                    modifier = Modifier.weight(1f)
                                ) { Text("Press Claim War", fontSize = 11.sp) }
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                            Button(
                                onClick = { onUpdateState(RealmMilitaryActions.declareWar(state, topLiegeId, "duchy_conquest", county.id)) },
                                enabled = player.prestige >= 120,
                                colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Crimson),
                                modifier = Modifier.weight(1f)
                            ) { Text("Conquer ${county.duchyName.removePrefix("Duchy of ")} (120Pr)", fontSize = 11.sp) }

                            if (canRaid) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.raidNeighborCounty(state, county.id)) },
                                    modifier = Modifier.weight(1f)
                                ) { Text("Raid Loot", fontSize = 11.sp, color = ChronicleColors.GoldBright) }
                            }
                        }
                        if (county.isCoastal && state.counties.values.any { it.isCoastal && SimulationEngine.getTopLiegeId(state, it.holderId) == player.id }) {
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.setFleetMission(state, "blockade", county.id)) }
                                ) { Text("Naval Blockade", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.setFleetMission(state, "piracy", county.id)) }
                                ) { Text("Officer Piracy Raid", fontSize = 10.sp, color = Color(0xFFFFB74D)) }
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.launchNavalWar(state, county.id)) },
                                    enabled = player.prestige >= 45
                                ) { Text("Naval War (45Pr)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                            }
                        }
                        val hasMobile = state.armies.values.any {
                            it.ownerId == player.id && it.isRaised && it.menAtArms.any { r ->
                                r.size > 0 && r.type in setOf("horse_archers", "peltast_skirmishers", "scout_outriders", "light_horsemen")
                            }
                        }
                        if (hasMobile) {
                            val foeHere = state.armies.values.find {
                                it.isRaised && it.countyId == county.id && SimulationEngine.areAtWar(state, player.id, it.ownerId)
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())) {
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "cut_supply", county.id)) },
                                    enabled = player.prestige >= 15
                                ) { Text("Cut Supply Line (15Pr)", fontSize = 10.sp, color = Color(0xFFFF9800)) }
                                if (foeHere != null) {
                                    OutlinedButton(
                                        onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "harass_army", county.id, foeHere.id)) },
                                        enabled = player.prestige >= 12
                                    ) { Text("Horse-Archer Harass (12Pr)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                }
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "ambush_scouts", county.id)) },
                                    enabled = player.prestige >= 10
                                ) { Text("Set Ambush (10Pr)", fontSize = 10.sp) }
                                OutlinedButton(
                                    onClick = { onUpdateState(RealmMilitaryActions.dispatchSkirmishMission(state, "forage_convoy", county.id)) },
                                    enabled = player.prestige >= 8
                                ) { Text("Forage Raid (8Pr)", fontSize = 10.sp) }
                            }
                        }
                    }
                }
            }

            // Buildings (Direct Player Counties)
            if (isDirect) {
                item {
                    Text("Holdings & Constructions", style = MaterialTheme.typography.titleMedium)
                    county.constructing?.let { proj ->
                        Text(
                            "Under Construction: ${GameCatalogs.BUILDINGS[proj.type]?.name} Tier ${proj.targetLevel} (${proj.monthsLeft} months left)",
                            style = MaterialTheme.typography.bodySmall,
                            color = ChronicleColors.GoldBright,
                            modifier = Modifier.padding(vertical = 4.dp)
                        )
                    }
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        GameCatalogs.BUILDINGS.values.forEach { b ->
                            val curLvl = county.buildings.find { it.type == b.type }?.level ?: 0
                            val nextLvl = curLvl + 1
                            val cost = (b.baseCost * (1.0 + curLvl * 0.45)).roundToInt()
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = ChronicleColors.BgPanelElevated,
                                border = CardBorder,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${b.name} (Tier $curLvl/4)", fontWeight = FontWeight.SemiBold, fontSize = 12.sp, color = ChronicleColors.TextIvory)
                                        Text(b.description, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                    }
                                    if (nextLvl <= 4) {
                                        Button(
                                            onClick = { onUpdateState(RealmMilitaryActions.buildInCounty(state, county.id, b.type)) },
                                            enabled = county.constructing == null && player.gold >= cost,
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                        ) { Text("${cost}g · T$nextLvl", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                                    } else {
                                        Text("MAX", fontSize = 11.sp, color = ChronicleColors.GoldBright, fontWeight = FontWeight.Bold)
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

@Composable
private fun MetricBox(label: String, value: String, modifier: Modifier = Modifier) {
    Surface(
        shape = RoundedCornerShape(7.dp),
        color = ChronicleColors.BgPanelElevated,
        border = CardBorder,
        modifier = modifier
    ) {
        Column(modifier = Modifier.padding(vertical = 6.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
            Text(value, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
        }
    }
}
