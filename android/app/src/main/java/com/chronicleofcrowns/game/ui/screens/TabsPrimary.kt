package com.chronicleofcrowns.game.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.DiplomacyTradeCheats
import com.chronicleofcrowns.game.engine.RealmMilitaryActions
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.components.CoatOfArmsBadge
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors

@Composable
fun DynastyTab(
    state: GameState,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val dyn = state.dynasties[player.dynastyId]
    val stats = SimulationEngine.getEffectiveStats(state, player.id)
    val summary = SimulationEngine.getRealmSummary(state, player.id)
    val successionLine = SimulationEngine.getSuccessionLine(state, player.id)
    val breakdown = SimulationEngine.getSuccessionBreakdown(state, player.id)
    val fame = GameCatalogs.getLevelOfFame(player.prestige)
    val dev = GameCatalogs.getLevelOfDevotion(player.piety)

    val marriageCandidates = remember(state.characters, player.id) {
        state.characters.values.filter {
            it.isAlive && it.id != player.id && it.spouseId == null && it.age >= 16 && it.gender != player.gender && it.rank != "Baron"
        }.sortedByDescending { SimulationEngine.getRankOrder(it.rank) }.take(20)
    }
    var subSection by remember { mutableStateOf("overview") }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(ChronicleColors.BgPanel)
                .horizontalScroll(rememberScrollState())
                .padding(8.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            listOf("overview" to "Ruler & Family", "lifestyle" to "Way of Life", "legacy" to "Dynasty Honors", "marriage" to "Royal Marriage").forEach { (id, lbl) ->
                SectionButton(lbl, subSection == id) { subSection = id }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (subSection) {
                "overview" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                    CharacterPortrait(player, size = 66.dp)
                                    if (dyn != null) CoatOfArmsBadge(dyn.coatOfArms, size = 40.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${player.titlePrefix} ${player.firstName}", style = MaterialTheme.typography.titleMedium)
                                        Text("${player.primaryTitle} · House ${dyn?.name ?: ""}", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.GoldBright)
                                        Text("Age ${player.age} · Health ${player.health}% · Tension ${player.stress}/300 · Dread ${player.dread}", style = MaterialTheme.typography.bodySmall)
                                        Text(
                                            if (state.noFaithSystem) "${fame.title} · ${player.culture}"
                                            else "${fame.title} · ${dev.title} · ${player.faith} · ${player.culture}",
                                            style = MaterialTheme.typography.bodySmall
                                        )
                                    }
                                }
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    StatChip("DIP", stats.diplomacy, Modifier.weight(1f))
                                    StatChip("MAR", stats.martial, Modifier.weight(1f))
                                    StatChip("STE", stats.stewardship, Modifier.weight(1f))
                                    StatChip("INT", stats.intrigue, Modifier.weight(1f))
                                    StatChip("LRN", stats.learning, Modifier.weight(1f))
                                    StatChip("PRW", stats.prowess, Modifier.weight(1f))
                                }
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    player.traits.forEach { tid ->
                                        val td = GameCatalogs.TRAITS[tid]
                                        if (td != null) {
                                            Surface(shape = RoundedCornerShape(5.dp), color = ChronicleColors.BgPanelElevated, border = CardBorder) {
                                                Text(td.name, fontSize = 10.sp, color = ChronicleColors.GoldBright, modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp))
                                            }
                                        }
                                    }
                                }
                                if (player.stress >= 15 && player.prestige >= 15) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        if ("journaler" in player.traits) OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.copeWithStress(state, "journal")) }) { Text("Write Journal (-30 Tension)", fontSize = 11.sp) }
                                        if ("athletic" in player.traits) OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.copeWithStress(state, "exercise")) }) { Text("Exercise (-35 Tension)", fontSize = 11.sp) }
                                        if (player.friendIds.isNotEmpty()) OutlinedButton(onClick = { onUpdateState(RealmMilitaryActions.copeWithStress(state, "confide")) }) { Text("Confide (-30 Tension)", fontSize = 11.sp) }
                                    }
                                }
                            }
                        }
                    }

                    item {
                        Text("Succession & Gavelkind (${state.successionLaw.replace('_', ' ').uppercase()})", style = MaterialTheme.typography.titleMedium)
                    }
                    items(breakdown, key = { it.heir.id }) { share ->
                        val h = share.heir
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    CharacterPortrait(h, size = 44.dp)
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${h.titlePrefix} ${h.firstName} (Age ${h.age})", style = MaterialTheme.typography.titleSmall)
                                        Text("${share.primaryTitleShare} · ${share.counties.size} Counties: ${share.counties.joinToString(", ") { it.name }}", style = MaterialTheme.typography.bodySmall)
                                    }
                                }
                                if (h.fatherId == player.id || h.motherId == player.id) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        if (state.crownAuthority >= 4 || SimulationEngine.hasInnovation(state, "royal_prerogative")) {
                                            OutlinedButton(
                                                onClick = { onUpdateState(RealmMilitaryActions.designateHeir(state, h.id)) },
                                                enabled = player.prestige >= 100 && state.designatedHeirId != h.id
                                            ) { Text(if (state.designatedHeirId == h.id) "Designated" else "Designate Heir (100Pr)", fontSize = 10.sp) }
                                        }
                                        if (!state.noFaithSystem && h.spouseId == null) {
                                            OutlinedButton(
                                                onClick = { onUpdateState(RealmMilitaryActions.sendToMonastery(state, h.id)) },
                                                enabled = player.piety >= 60
                                            ) { Text("Monastic Vows (60P)", fontSize = 10.sp) }
                                        }
                                        OutlinedButton(
                                            onClick = { onUpdateState(RealmMilitaryActions.disinheritChild(state, h.id)) },
                                            enabled = player.prestige >= 120 && (dyn?.renown ?: 0.0) >= 75
                                        ) { Text("Disinherit", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    }
                                }
                                if (h.age < 16) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                        Text("Educate:", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted, modifier = Modifier.align(Alignment.CenterVertically))
                                        listOf("diplomacy" to "Dip", "martial" to "Mar", "stewardship" to "Ste", "intrigue" to "Int", "learning" to "Lrn").forEach { (k, sLbl) ->
                                            val sel = (h.educationFocus ?: "martial") == k
                                            OutlinedButton(
                                                onClick = { onUpdateState(RealmMilitaryActions.assignGuardian(state, h.id, player.id, k)) },
                                                contentPadding = PaddingValues(horizontal = 6.dp, vertical = 2.dp),
                                                border = BorderStroke(1.dp, if (sel) ChronicleColors.GoldBright else ChronicleColors.GoldBorder)
                                            ) { Text(sLbl, fontSize = 10.sp, color = if (sel) ChronicleColors.GoldBright else ChronicleColors.TextIvory) }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    if (successionLine.isEmpty()) {
                        item {
                            Text("No dynastic heir yet — arrange a Royal Marriage!", style = MaterialTheme.typography.bodySmall, color = ChronicleColors.CrimsonBright)
                        }
                    }
                }

                "lifestyle" -> {
                    item {
                        Text("Active Way of Life Focus", style = MaterialTheme.typography.titleMedium)
                    }
                    items(GameCatalogs.LIFESTYLE_INFO.values.toList(), key = { it.id }) { info ->
                        val active = player.lifestyleFocus == info.id
                        val xp = player.lifestyleXp[info.id] ?: 0
                        val branchPerks = GameCatalogs.LIFESTYLE_PERKS.filter { it.branch == info.id }
                        Surface(
                            shape = CardShape, color = ChronicleColors.BgPanel,
                            border = BorderStroke(if (active) 1.5.dp else 1.dp, if (active) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${info.name} (${info.title}) · $xp XP", style = MaterialTheme.typography.titleSmall)
                                        Text(info.description, style = MaterialTheme.typography.bodySmall)
                                    }
                                    Button(
                                        onClick = { onUpdateState(RealmMilitaryActions.setLifestyleFocus(state, info.id)) },
                                        enabled = !active,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                    ) { Text(if (active) "Active" else "Focus", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                                }
                                branchPerks.forEach { perk ->
                                    val unlocked = perk.id in player.unlockedPerks
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(perk.name, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = if (unlocked) ChronicleColors.GoldBright else ChronicleColors.TextIvory)
                                            Text(perk.summary, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                        }
                                        if (unlocked) {
                                            Text("UNLOCKED", fontSize = 10.sp, color = ChronicleColors.Emerald, fontWeight = FontWeight.Bold)
                                        } else {
                                            OutlinedButton(
                                                onClick = { onUpdateState(RealmMilitaryActions.unlockLifestylePerk(state, perk.id)) },
                                                enabled = xp >= perk.costXp,
                                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                            ) { Text("${perk.costXp} XP", fontSize = 10.sp) }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                "legacy" -> {
                    item {
                        Text("House ${dyn?.name ?: ""} Dyn. Prestige: ${dyn?.renown?.toInt() ?: 0} (+${summary.monthlyRenown}/mo)", style = MaterialTheme.typography.titleMedium)
                    }
                    items(GameCatalogs.DYNASTY_LEGACIES, key = { it.branch }) { br ->
                        val maxTier = dyn?.unlockedLegacies?.filter { it.branch == br.branch }?.maxOfOrNull { it.tier } ?: 0
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("${br.name} (Tier $maxTier/3)", style = MaterialTheme.typography.titleSmall)
                                br.tiers.forEach { t ->
                                    val owned = t.tier <= maxTier
                                    val isNext = t.tier == maxTier + 1
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text("${t.tier}. ${t.name}", fontSize = 12.sp, color = if (owned) ChronicleColors.GoldBright else ChronicleColors.TextIvory)
                                            Text(t.effect, fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                        }
                                        when {
                                            owned -> Text("SEALED", fontSize = 10.sp, color = ChronicleColors.Emerald, fontWeight = FontWeight.Bold)
                                            isNext -> Button(
                                                onClick = { onUpdateState(RealmMilitaryActions.unlockDynastyLegacy(state, br.branch)) },
                                                enabled = (dyn?.renown ?: 0.0) >= t.costRenown,
                                                colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                            ) { Text("${t.costRenown} Pr", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                            else -> Text("Locked", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                "marriage" -> {
                    item {
                        Text(
                            if (player.spouseId != null) "Current Spouse: ${state.characters[player.spouseId]?.firstName ?: ""}"
                            else "Select a Royal Spouse (+50 Prestige · +20 Opinion · Heir Line)",
                            style = MaterialTheme.typography.titleMedium
                        )
                    }
                    items(marriageCandidates, key = { it.id }) { cand ->
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                CharacterPortrait(cand, size = 44.dp)
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${cand.titlePrefix} ${cand.firstName} (Age ${cand.age})", style = MaterialTheme.typography.titleSmall)
                                    Text(
                                        if (state.noFaithSystem) "${cand.primaryTitle} · ${cand.culture}"
                                        else "${cand.primaryTitle} · ${cand.faith}",
                                        style = MaterialTheme.typography.bodySmall
                                    )
                                }
                                Button(
                                    onClick = { onUpdateState(RealmMilitaryActions.arrangeMarriage(state, player.id, cand.id)) },
                                    enabled = player.spouseId == null,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                                ) { Text("Wed", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun DiplomacyTab(
    state: GameState,
    initialTargetRulerId: String?,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val countyCountsByTopLiege = remember(state.counties, state.characters) {
        val counts = HashMap<String, Int>()
        for (c in state.counties.values) {
            val top = SimulationEngine.getTopLiegeId(state, c.holderId)
            counts[top] = (counts[top] ?: 0) + 1
        }
        counts
    }
    val independentRulers = remember(state.characters, countyCountsByTopLiege, player.id) {
        state.characters.values
            .filter { it.isAlive && it.id != player.id && it.liegeId == null && it.rank != "Baron" }
            .sortedByDescending { countyCountsByTopLiege[it.id] ?: 0 }
    }
    val topRulers = remember(independentRulers) { independentRulers.take(30) }
    val rulerOpinions = remember(
        topRulers, player.id, player.traits, player.faith, player.culture, player.prestige, player.piety,
        state.diplomaticStance, state.alliances, state.tradeEmbargoes, state.guarantees
    ) {
        topRulers.associate { it.id to SimulationEngine.getOpinion(state, it.id, player.id).total }
    }
    var selectedRulerId by remember(initialTargetRulerId, independentRulers) {
        mutableStateOf(
            initialTargetRulerId?.takeIf { id -> independentRulers.any { it.id == id } }
                ?: independentRulers.firstOrNull()?.id
        )
    }
    var useHook by remember { mutableStateOf(false) }
    var showTreatyBreakdown by remember { mutableStateOf(false) }
    var subTab by remember { mutableStateOf("chancery") }
    var leagueNameInput by remember { mutableStateOf("${player.firstName}'s Grand League") }
    var leagueTypeInput by remember { mutableStateOf("trade_league") }

    val selectedRuler = selectedRulerId?.let { state.characters[it] }
    val foreignWars = remember(state.wars, player.id) {
        state.wars.values.filter { it.attackerId != player.id && it.defenderId != player.id }
    }
    val playerPacts = remember(state.alliances, player.id) {
        state.alliances.values.filter { it.memberAId == player.id || it.memberBId == player.id }
    }
    val playerTruces = remember(state.truces, player.id, state.year) {
        state.truces.values.filter { it.untilYear > state.year && (it.partyAId == player.id || it.partyBId == player.id) }
    }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        // Chancery Header Strip
        Surface(color = ChronicleColors.BgPanel, border = BorderStroke(0.5.dp, ChronicleColors.GoldBorder), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        "Diplomatic Rep: ${state.diplomaticReputation}/100 · Threat/Infamy: ${state.infamy}/100",
                        style = MaterialTheme.typography.titleSmall,
                        color = if (state.infamy >= 42) ChronicleColors.CrimsonBright else ChronicleColors.GoldBright
                    )
                    Text(
                        "Embassies: ${state.embassies.size} · Envoys: ${state.diplomaticMissions.size}/4",
                        fontSize = 11.sp,
                        color = ChronicleColors.TextWarmMuted
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    listOf(
                        "chancery" to "Chancery & Treaties",
                        "envoys" to "Envoys & Embassies",
                        "leagues" to "Leagues & Mediation"
                    ).forEach { (id, lbl) ->
                        SectionButton(lbl, subTab == id) { subTab = id }
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            if (state.antiPlayerCoalitionIds.isNotEmpty()) {
                item {
                    val coalitionNames = state.antiPlayerCoalitionIds.mapNotNull { state.characters[it]?.let { c -> "${c.titlePrefix} ${c.firstName}" } }.joinToString(", ")
                    Surface(
                        shape = CardShape,
                        color = ChronicleColors.CrimsonDark.copy(alpha = 0.25f),
                        border = BorderStroke(1.dp, ChronicleColors.CrimsonBright),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text("ANTI-HEGEMON COALITION ACTIVE (${state.antiPlayerCoalitionIds.size} Rulers)", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.CrimsonBright)
                            Text("Members: $coalitionNames", fontSize = 11.sp, color = ChronicleColors.TextIvory)
                            Text("Lower Threat below 15 via Congress/Embassies or call Diplomatic Favors to compel withdrawals.", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                        }
                    }
                }
            }

            // Foreign Sovereign Picker Strip (shared across Chancery and Envoys)
            if (subTab == "chancery" || subTab == "envoys") {
                item {
                    Text("Foreign Sovereigns (${independentRulers.size})", style = MaterialTheme.typography.titleSmall)
                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(top = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        topRulers.forEach { r ->
                            val sel = r.id == selectedRulerId
                            val op = rulerOpinions[r.id] ?: 0
                            val favCount = state.diplomaticFavors[r.id] ?: 0
                            val hasEmb = state.embassies.containsKey("emb_${r.id}")
                            val inCoal = r.id in state.antiPlayerCoalitionIds
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = if (sel) ChronicleColors.BgPanelElevated else ChronicleColors.BgPanel,
                                border = BorderStroke(if (sel) 1.5.dp else 1.dp, if (sel) ChronicleColors.GoldBright else if (inCoal) ChronicleColors.CrimsonBright else ChronicleColors.GoldBorder),
                                modifier = Modifier.clickable { selectedRulerId = r.id }
                            ) {
                                Row(modifier = Modifier.padding(7.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    CharacterPortrait(r, size = 34.dp)
                                    Column {
                                        Text("${r.rank} ${r.firstName}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.TextIvory)
                                        Text(
                                            "${if (op >= 0) "+$op" else "$op"}${if (favCount > 0) " · ${favCount}F" else ""}${if (hasEmb) " · Emb" else ""}",
                                            fontSize = 10.sp,
                                            color = if (inCoal) ChronicleColors.CrimsonBright else if (op >= 15) ChronicleColors.Emerald else if (op <= -15) ChronicleColors.CrimsonBright else ChronicleColors.TextWarmMuted
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }

            when (subTab) {
                "chancery" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Chancery Diplomatic Stance", style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    listOf("conciliatory" to "Conciliatory", "mercantile" to "Mercantile", "aggressive" to "Bellicose").forEach { (id, lbl) ->
                                        val active = state.diplomaticStance == id
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.setDiplomaticStance(state, id)) },
                                            border = BorderStroke(1.dp, if (active) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
                                            modifier = Modifier.weight(1f),
                                            contentPadding = PaddingValues(4.dp)
                                        ) { Text(lbl, fontSize = 11.sp, color = if (active) ChronicleColors.GoldBright else ChronicleColors.TextIvory) }
                                    }
                                }
                                Button(
                                    onClick = { onUpdateState(DiplomacyTradeCheats.hostDiplomaticCongress(state)) },
                                    enabled = state.congressCooldown <= 0 && player.gold >= 75,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                    modifier = Modifier.fillMaxWidth()
                                ) {
                                    Text(
                                        if (state.congressCooldown > 0) "Congress Cooldown (${state.congressCooldown}m)" else "Host Royal Congress (75g · +12 Opinion · -10 Threat · +8 Rep)",
                                        fontSize = 11.sp, fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }

                    if (selectedRuler != null) {
                        val playerPow = remember(state.counties, state.armies, player.id) {
                            SimulationEngine.getRealmMilitaryPower(state, player.id)
                        }
                        val targetPow = remember(state.counties, state.armies, selectedRuler.id) {
                            SimulationEngine.getRealmMilitaryPower(state, selectedRuler.id)
                        }
                        val powRatio = remember(playerPow, targetPow) {
                            playerPow.toDouble() / targetPow.coerceAtLeast(1)
                        }
                        val opRes = remember(
                            selectedRuler.id, player.id, selectedRuler.opinionOverrides, state.alliances,
                            state.tradeEmbargoes, state.guarantees, state.diplomaticStance, state.diplomaticReputation
                        ) { SimulationEngine.getOpinion(state, selectedRuler.id, player.id) }
                        val evals = remember(
                            selectedRuler.id, player.id, useHook, state.cheatYesman, playerPow, targetPow,
                            state.diplomaticStance, state.diplomaticReputation, state.infamy, state.embassies,
                            state.antiPlayerCoalitionIds, state.alliances, state.tradeEmbargoes, state.hooks, opRes.total
                        ) {
                            mapOf(
                                "alliance" to SimulationEngine.evaluateDiplomaticAction(state, "alliance", selectedRuler.id, useHook, playerPow, targetPow),
                                "defensive_pact" to SimulationEngine.evaluateDiplomaticAction(state, "defensive_pact", selectedRuler.id, useHook, playerPow, targetPow),
                                "trade_charter" to SimulationEngine.evaluateDiplomaticAction(state, "trade_charter", selectedRuler.id, useHook, playerPow, targetPow),
                                "marriage" to SimulationEngine.evaluateDiplomaticAction(state, "marriage", selectedRuler.id, useHook, playerPow, targetPow),
                                "demand_hostage" to SimulationEngine.evaluateDiplomaticAction(state, "demand_hostage", selectedRuler.id, useHook, playerPow, targetPow),
                                "vassalization" to SimulationEngine.evaluateDiplomaticAction(state, "vassalization", selectedRuler.id, useHook, playerPow, targetPow),
                                "tribute" to SimulationEngine.evaluateDiplomaticAction(state, "tribute", selectedRuler.id, useHook, playerPow, targetPow),
                                "purchase_county" to SimulationEngine.evaluateDiplomaticAction(state, "purchase_county", selectedRuler.id, useHook, playerPow, targetPow)
                            )
                        }
                        val hook = SimulationEngine.hasActiveHookOn(state, player.id, selectedRuler.id)
                        val favHeld = state.diplomaticFavors[selectedRuler.id] ?: 0
                        val allied = SimulationEngine.areAllied(state, player.id, selectedRuler.id)
                        val hasNap = SimulationEngine.hasNonAggressionPact(state, player.id, selectedRuler.id)
                        val hasDef = SimulationEngine.hasDefensivePact(state, player.id, selectedRuler.id)
                        val hasCharter = SimulationEngine.hasTradeCharter(state, player.id, selectedRuler.id)
                        val hasEmbargo = SimulationEngine.hasEmbargoBetween(state, player.id, selectedRuler.id)
                        val hasGuar = state.guarantees.values.any { it.guarantorId == player.id && it.protectedId == selectedRuler.id }
                        val activeTruce = SimulationEngine.getActiveTruce(state, player.id, selectedRuler.id)
                        val isRival = selectedRuler.id in player.rivalIds || player.id in selectedRuler.rivalIds
                        val borderCounty = remember(state.counties, selectedRuler.id) {
                            SimulationEngine.getRealmCounties(state, selectedRuler.id).firstOrNull()
                        }

                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        CharacterPortrait(selectedRuler, size = 54.dp)
                                        state.dynasties[selectedRuler.dynastyId]?.let { CoatOfArmsBadge(it.coatOfArms, size = 34.dp) }
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text("${selectedRuler.titlePrefix} ${selectedRuler.firstName} of ${selectedRuler.primaryTitle}", style = MaterialTheme.typography.titleMedium)
                                            Text(
                                                if (state.noFaithSystem) "Opinion: ${opRes.total} · Banked Favors: $favHeld · ${selectedRuler.culture}"
                                                else "Opinion: ${opRes.total} · Banked Favors: $favHeld · ${selectedRuler.faith}",
                                                style = MaterialTheme.typography.bodySmall
                                            )
                                            val ratioTxt = String.format("%.2fx", powRatio)
                                            Text(
                                                "Military Leverage: $ratioTxt ($playerPow vs $targetPow)${if (powRatio >= 1.45) " · Ultimatums Likely!" else " · Need 1.45x"}",
                                                fontSize = 10.sp,
                                                color = if (powRatio >= 1.45) ChronicleColors.Emerald else ChronicleColors.TextWarmMuted
                                            )
                                        }
                                    }

                                    // Expandable Treaty & Opinion Modifier Breakdown
                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = ChronicleColors.BgPanelElevated,
                                        border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                                        modifier = Modifier.fillMaxWidth().clickable { showTreatyBreakdown = !showTreatyBreakdown }
                                    ) {
                                        Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text("Treaty & Opinion Breakdown", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                                Text(if (showTreatyBreakdown) "Hide ▲" else "Inspect ▼", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                            }
                                            if (showTreatyBreakdown) {
                                                val allyReasons = evals["alliance"]?.reasons.orEmpty()
                                                Text(
                                                    "Alliance Score (${evals["alliance"]?.score ?: 0}): " +
                                                        allyReasons.joinToString(" · ") { "${it.label} ${if (it.value >= 0) "+${it.value}" else it.value}" },
                                                    fontSize = 10.sp,
                                                    color = ChronicleColors.TextIvory
                                                )
                                                Text(
                                                    "Opinion Factors (${opRes.total}): " +
                                                        opRes.reasons.joinToString(" · ") { "${it.label} ${if (it.value >= 0) "+${it.value}" else it.value}" },
                                                    fontSize = 10.sp,
                                                    color = ChronicleColors.TextWarmMuted
                                                )
                                            } else {
                                                Text(
                                                    opRes.reasons.take(4).joinToString(" · ") { "${it.label} (${if (it.value >= 0) "+${it.value}" else it.value})" },
                                                    fontSize = 10.sp,
                                                    color = ChronicleColors.TextWarmMuted
                                                )
                                            }
                                        }
                                    }

                                    if (hook != null) {
                                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                                            Text("Call in ${hook.strength.uppercase()} Favor (${hook.reason})", fontSize = 11.sp, color = ChronicleColors.GoldBright)
                                            Switch(checked = useHook, onCheckedChange = { useHook = it })
                                        }
                                    }

                                    // Banked Diplomatic Favors Spending Row
                                    if (favHeld >= 2) {
                                        Text("Call Banked Diplomatic Favors ($favHeld Held)", style = MaterialTheme.typography.labelMedium, color = ChronicleColors.GoldBright)
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())) {
                                            if (!allied && favHeld >= 3) {
                                                Button(
                                                    onClick = { onUpdateState(DiplomacyTradeCheats.spendFavorAction(state, selectedRuler.id, "compel_alliance")) },
                                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                                                ) { Text("Compel Alliance (3F)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                            }
                                            if (selectedRuler.id in state.antiPlayerCoalitionIds) {
                                                OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.spendFavorAction(state, selectedRuler.id, "leave_coalition")) }) {
                                                    Text("Quit Coalition (2F)", fontSize = 10.sp, color = ChronicleColors.Emerald)
                                                }
                                            }
                                            OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.spendFavorAction(state, selectedRuler.id, "extract_subsidy")) }) {
                                                Text("Demand +60g (2F)", fontSize = 10.sp)
                                            }
                                            if (!hasCharter) {
                                                OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.spendFavorAction(state, selectedRuler.id, "compel_charter")) }) {
                                                    Text("Trade Charter (2F)", fontSize = 10.sp)
                                                }
                                            }
                                            if (activeTruce != null) {
                                                OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.spendFavorAction(state, selectedRuler.id, "clear_truce")) }) {
                                                    Text("Annul Truce (2F)", fontSize = 10.sp)
                                                }
                                            }
                                        }
                                    }

                                    Text("Treaties, Pacts & Sovereignty", style = MaterialTheme.typography.labelMedium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        val allyEval = evals["alliance"]!!
                                        if (allied) {
                                            OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.breakAlliance(state, selectedRuler.id)) }, modifier = Modifier.weight(1f)) {
                                                Text("Dissolve Pact (-65Pr)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright)
                                            }
                                        } else {
                                            Button(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.formAlliance(state, selectedRuler.id, useHook)) },
                                                enabled = allyEval.willAccept,
                                                colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Sapphire),
                                                modifier = Modifier.weight(1f)
                                            ) { Text("Alliance (${allyEval.score})", fontSize = 10.sp) }
                                        }
                                        val defEval = evals["defensive_pact"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.formDefensivePact(state, selectedRuler.id, useHook)) },
                                            enabled = !hasDef && defEval.willAccept,
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (hasDef) "Def. Pact Active" else "Def. Pact (${defEval.score})", fontSize = 10.sp) }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.signNonAggressionPact(state, selectedRuler.id)) },
                                            enabled = !hasNap && player.gold >= 25,
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (hasNap) "10Yr NAP Active" else "Non-Aggression (25g)", fontSize = 10.sp) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.guaranteeIndependence(state, selectedRuler.id)) },
                                            enabled = hasGuar || player.prestige >= 30,
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (hasGuar) "Revoke Guarantee" else "Guarantee (30Pr)", fontSize = 10.sp) }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        if (!state.noFaithSystem && selectedRuler.faith == player.faith) {
                                            OutlinedButton(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.signSacredConcordat(state, selectedRuler.id)) },
                                                enabled = player.piety >= 95,
                                                modifier = Modifier.weight(1f)
                                            ) { Text("Sacred Concordat (95P)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                        }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.extendPeaceTruce(state, selectedRuler.id)) },
                                            enabled = player.gold >= 40 && player.prestige >= 25,
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (activeTruce != null) "Extend Truce (${activeTruce.untilYear})" else "Peace Accord (40g)", fontSize = 10.sp) }
                                    }

                                    Text("Commercial & Courtly Diplomacy", style = MaterialTheme.typography.labelMedium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        val tcEval = evals["trade_charter"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.signTradeCharter(state, selectedRuler.id, useHook)) },
                                            enabled = !hasCharter && player.gold >= 35 && tcEval.willAccept,
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (hasCharter) "Trade Charter (+1.9g)" else "Trade Charter (35g)", fontSize = 10.sp) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.toggleTradeEmbargo(state, selectedRuler.id)) },
                                            modifier = Modifier.weight(1f)
                                        ) { Text(if (hasEmbargo) "Lift Embargo" else "Embargo Ports", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.sendGift(state, selectedRuler.id)) }, enabled = player.gold >= 40, modifier = Modifier.weight(1f)) {
                                            Text("Gift (40g)", fontSize = 10.sp)
                                        }
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.sendWarSubsidies(state, selectedRuler.id)) }, enabled = player.gold >= 90, modifier = Modifier.weight(1f)) {
                                            Text("Subsidies (90g)", fontSize = 10.sp)
                                        }
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.exchangeWards(state, selectedRuler.id)) }, enabled = player.prestige >= 20, modifier = Modifier.weight(1f)) {
                                            Text("Wards (20Pr)", fontSize = 10.sp)
                                        }
                                    }

                                    if (isRival) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.reconcileRivalry(state, selectedRuler.id)) },
                                            enabled = player.gold >= 65 && player.prestige >= 30,
                                            modifier = Modifier.fillMaxWidth()
                                        ) { Text("Host Peace Banquet & Heal Rivalry (65g · 30Pr · +6 Rep)", fontSize = 10.sp, color = ChronicleColors.Emerald) }
                                    }

                                    Text("Dynastic, Vassalage & Territory", style = MaterialTheme.typography.labelMedium)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        val marEval = evals["marriage"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.proposeDiplomaticMarriage(state, selectedRuler.id, useHook)) },
                                            enabled = marEval.willAccept,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Royal Marriage (${marEval.score})", fontSize = 10.sp) }
                                        val hosEval = evals["demand_hostage"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.demandHostage(state, selectedRuler.id, useHook)) },
                                            enabled = hosEval.willAccept && player.prestige >= 40,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Demand Hostage", fontSize = 10.sp) }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        val vasEval = evals["vassalization"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.offerVassalization(state, selectedRuler.id, useHook)) },
                                            enabled = vasEval.willAccept && SimulationEngine.getRankOrder(player.rank) > SimulationEngine.getRankOrder(selectedRuler.rank),
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Vassalize (${vasEval.score})", fontSize = 10.sp) }
                                        val tribEval = evals["tribute"]!!
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.demandTribute(state, selectedRuler.id, useHook)) },
                                            enabled = tribEval.willAccept,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Demand Tribute (${tribEval.score})", fontSize = 10.sp) }
                                    }

                                    if (borderCounty != null) {
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                            val purEval = evals["purchase_county"]!!
                                            OutlinedButton(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.negotiateBorderCountyPurchase(state, selectedRuler.id, borderCounty.id, useHook)) },
                                                enabled = purEval.willAccept && player.gold >= 260,
                                                modifier = Modifier.weight(1f)
                                            ) { Text("Buy ${borderCounty.name} (260g)", fontSize = 10.sp) }
                                            if (!state.noFaithSystem) {
                                                OutlinedButton(
                                                    onClick = { onUpdateState(DiplomacyTradeCheats.sanctionFaithClaim(state, borderCounty.id)) },
                                                    enabled = player.piety >= 110 && borderCounty.id !in player.claims,
                                                    modifier = Modifier.weight(1f)
                                                ) { Text("Sanction Claim (110P)", fontSize = 10.sp) }
                                            }
                                        }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.subornRivalBorderClaim(state, selectedRuler.id, borderCounty.id, useHook)) },
                                            enabled = player.gold >= 80 && borderCounty.id !in player.claims,
                                            modifier = Modifier.fillMaxWidth()
                                        ) { Text("Suborn Border Claim on ${borderCounty.name} (80g · Bribes Lord for Claim)", fontSize = 10.sp, color = ChronicleColors.GoldBright) }
                                    }

                                    Text("Sovereign Ultimatums (Yields or Instant War · 45Pr)", style = MaterialTheme.typography.labelMedium, color = ChronicleColors.CrimsonBright)
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        if (borderCounty != null) {
                                            OutlinedButton(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.issueSovereignUltimatum(state, selectedRuler.id, "cede_county", borderCounty.id)) },
                                                enabled = player.prestige >= 45,
                                                modifier = Modifier.weight(1f)
                                            ) { Text("Demand ${borderCounty.name}", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.issueSovereignUltimatum(state, selectedRuler.id, "force_tribute")) },
                                            enabled = player.prestige >= 45,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Force Tribute", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.issueSovereignUltimatum(state, selectedRuler.id, "lift_embargo")) },
                                            enabled = player.prestige >= 45,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Open Ports", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                    }

                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.sponsorRivalRebels(state, selectedRuler.id)) },
                                            enabled = player.gold >= 95,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Fund Rebels (95g)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.sendDiplomaticInsult(state, selectedRuler.id)) },
                                            enabled = player.prestige >= 15,
                                            modifier = Modifier.weight(1f)
                                        ) { Text("Insult (+25Pr)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        if (!state.noFaithSystem && selectedRuler.faith == player.faith) {
                                            OutlinedButton(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.excommunicateRival(state, selectedRuler.id)) },
                                                enabled = player.piety >= 140,
                                                modifier = Modifier.weight(1f)
                                            ) { Text("Anathema (140P)", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // Active Treaties, Pacts & Truces Ledger
                    if (playerPacts.isNotEmpty() || playerTruces.isNotEmpty()) {
                        item {
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("Active Treaties & Truces Ledger (${playerPacts.size + playerTruces.size})", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    playerPacts.forEach { pact ->
                                        val otherId = if (pact.memberAId == player.id) pact.memberBId else pact.memberAId
                                        val other = state.characters[otherId]
                                        val expTxt = pact.expiresYear?.let { "Until $it ${if (state.eraId == "agot") "AC" else "AD"}" } ?: "Permanent"
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text("${pact.label} — ${other?.titlePrefix ?: ""} ${other?.firstName ?: otherId}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.TextIvory)
                                                Text("${pact.pactType.replace('_', ' ').uppercase()} · $expTxt", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                            }
                                            OutlinedButton(
                                                onClick = { onUpdateState(DiplomacyTradeCheats.revokePactById(state, pact.id)) },
                                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                            ) { Text("Revoke", fontSize = 10.sp, color = ChronicleColors.CrimsonBright) }
                                        }
                                    }
                                    playerTruces.forEach { tr ->
                                        val otherId = if (tr.partyAId == player.id) tr.partyBId else tr.partyAId
                                        val other = state.characters[otherId]
                                        Text(
                                            "Truce with ${other?.titlePrefix ?: ""} ${other?.firstName ?: otherId} — Expires ${tr.untilYear} ${if (state.eraId == "agot") "AC" else "AD"}",
                                            fontSize = 11.sp,
                                            color = ChronicleColors.Emerald
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                "envoys" -> {
                    if (state.diplomaticMissions.isNotEmpty()) {
                        item { Text("Active Envoy Dispatches (${state.diplomaticMissions.size}/4)", style = MaterialTheme.typography.titleMedium) }
                        items(state.diplomaticMissions.values.toList(), key = { it.id }) { m ->
                            val tgt = state.characters[m.targetRulerId]
                            val pct = (m.progress.toFloat() / m.monthsTotal.coerceAtLeast(1)).coerceIn(0f, 1f)
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                    Text("${m.envoyName} → ${tgt?.firstName ?: m.targetRulerId} (${m.type.replace('_', ' ').uppercase()})", style = MaterialTheme.typography.titleSmall)
                                    LinearProgressIndicator(progress = { pct }, modifier = Modifier.fillMaxWidth(), color = ChronicleColors.GoldBright)
                                    Text("${m.progress}/${m.monthsTotal} Months · Discretion ${m.secrecy}%", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                }
                            }
                        }
                    }

                    if (selectedRuler != null) {
                        item { Text("Dispatch Diplomatic Mission to ${selectedRuler.titlePrefix} ${selectedRuler.firstName}", style = MaterialTheme.typography.titleMedium) }
                        items(GameCatalogs.DIPLOMATIC_MISSIONS_CATALOG, key = { it.id }) { def ->
                            val activeSame = state.diplomaticMissions.values.any { it.targetRulerId == selectedRuler.id && it.type == def.id }
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${def.name} (${def.monthsTotal}m)", style = MaterialTheme.typography.titleSmall, color = if (def.isHostile) ChronicleColors.CrimsonBright else ChronicleColors.GoldBright)
                                        Text(def.description, style = MaterialTheme.typography.bodySmall)
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    Button(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.launchDiplomaticMission(state, selectedRuler.id, def.id)) },
                                        enabled = !activeSame && player.gold >= def.goldCost && state.diplomaticMissions.size < 4,
                                        colors = ButtonDefaults.buttonColors(containerColor = if (def.isHostile) ChronicleColors.CrimsonDark else ChronicleColors.GoldRich, contentColor = if (def.isHostile) ChronicleColors.TextIvory else ChronicleColors.BgObsidian),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                    ) { Text(if (activeSame) "En Route" else "${def.goldCost}g", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                                }
                            }
                        }
                    }

                    item { Text("Permanent Foreign Embassies (${state.embassies.size})", style = MaterialTheme.typography.titleMedium) }
                    items(state.embassies.values.toList(), key = { it.id }) { emb ->
                        val host = state.characters[emb.hostRulerId]
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("Royal Legation at ${host?.primaryTitle ?: emb.hostRulerId} (Tier ${emb.level}/3)", style = MaterialTheme.typography.titleSmall)
                                    Text("Host: ${host?.firstName ?: ""} · Yielded ${emb.favorGeneratedTotal} Favors · Treaty Bonus +${emb.level * 6}", style = MaterialTheme.typography.bodySmall)
                                }
                                if (emb.level < 3 && host != null) {
                                    OutlinedButton(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.launchDiplomaticMission(state, host.id, "establish_embassy")) },
                                        enabled = player.gold >= 60 && state.diplomaticMissions.size < 4
                                    ) { Text("Upgrade (60g)", fontSize = 10.sp) }
                                }
                            }
                        }
                    }
                }

                "leagues" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Found Sovereign League (85g · 40Pr)", style = MaterialTheme.typography.titleMedium)
                                OutlinedTextField(
                                    value = leagueNameInput,
                                    onValueChange = { leagueNameInput = it },
                                    label = { Text("League Charter Name", fontSize = 11.sp) },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth()
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    SectionButton("Trade League (+2g/Member)", leagueTypeInput == "trade_league") { leagueTypeInput = "trade_league" }
                                    SectionButton("Defense League (+Rep)", leagueTypeInput == "defense_league") { leagueTypeInput = "defense_league" }
                                }
                                Button(
                                    onClick = { onUpdateState(DiplomacyTradeCheats.createTradeLeague(state, leagueNameInput, leagueTypeInput, "silk")) },
                                    enabled = player.gold >= 85 && player.prestige >= 40,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Proclaim Multilateral League (85g)", fontWeight = FontWeight.Bold, fontSize = 11.sp) }
                            }
                        }
                    }

                    if (state.leagues.isNotEmpty()) {
                        item { Text("Active Leagues (${state.leagues.size})", style = MaterialTheme.typography.titleMedium) }
                        items(state.leagues.values.toList(), key = { it.id }) { lg ->
                            val members = lg.memberIds.mapNotNull { state.characters[it]?.firstName }.joinToString(", ")
                            val inviteCandidates = independentRulers.filter { it.id !in lg.memberIds }.take(6)
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("${lg.name} (${lg.type.replace('_', ' ').uppercase()})", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text("Members (${lg.memberIds.size}): $members", style = MaterialTheme.typography.bodySmall)
                                    if (inviteCandidates.isNotEmpty()) {
                                        Text("Invite Foreign Sovereign (25Pr):", fontSize = 10.sp, color = ChronicleColors.TextWarmMuted)
                                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                            inviteCandidates.forEach { cand ->
                                                OutlinedButton(
                                                    onClick = { onUpdateState(DiplomacyTradeCheats.inviteToLeague(state, lg.id, cand.id)) },
                                                    enabled = player.prestige >= 25,
                                                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                                ) { Text("+ ${cand.firstName}", fontSize = 10.sp) }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }

                    if (foreignWars.isNotEmpty()) {
                        item { Text("Foreign Wars Open to Royal Mediation", style = MaterialTheme.typography.titleMedium) }
                        items(foreignWars, key = { it.id }) { w ->
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(w.name, style = MaterialTheme.typography.titleSmall)
                                        Text("Since ${w.startYear} AD · Warscore ${w.warscore}%", style = MaterialTheme.typography.bodySmall)
                                    }
                                    OutlinedButton(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.brokerForeignPeace(state, w.id)) },
                                        enabled = player.gold >= 65 && player.prestige >= 50
                                    ) { Text("Broker Peace (65g)", fontSize = 10.sp) }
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
fun TradeTab(
    state: GameState,
    onUpdateState: (GameState) -> Unit
) {
    val player = state.characters[state.playerId] ?: return
    val summary = remember(
        state.year, state.month, player.id, state.crownAuthority, state.diplomaticStance,
        state.tradeRoutes, state.tradePosts, state.guildInfluence, state.tradeMonopolies,
        state.activeTradeFair, state.leagues, state.loans, state.tradeEmbargoes, state.fleets,
        state.merchants, state.alliances, state.counties.size
    ) { SimulationEngine.getRealmSummary(state, player.id) }
    val metrics = remember(
        player.id, state.tradePosts, state.tradeRoutes, state.guildInfluence, state.leagues,
        state.unlockedInnovations, state.merchants, state.loans, state.tradeMonopolies, state.activeTradeFair
    ) { SimulationEngine.getPlayerTradeNetworkMetrics(state) }
    val realmCounties = remember(state.counties, player.id) { SimulationEngine.getRealmCounties(state, player.id) }
    val foreignHubs = remember(state.counties, player.id) {
        state.counties.values.filter { SimulationEngine.getTopLiegeId(state, it.holderId) != player.id }
            .sortedByDescending { GameCatalogs.getCountyTradeHubScore(it) }
            .take(16)
    }
    val foreignRulers = remember(state.characters, player.id) {
        state.characters.values.filter { it.isAlive && it.id != player.id && it.liegeId == null && it.rank != "Baron" }
            .sortedByDescending { it.gold }
            .take(12)
    }

    var selectedOriginId by remember(realmCounties) { mutableStateOf(player.capitalCountyId ?: realmCounties.firstOrNull()?.id) }
    var selectedDestId by remember(foreignHubs) { mutableStateOf(foreignHubs.firstOrNull()?.id) }
    var espionageTargetId by remember(foreignRulers) { mutableStateOf(foreignRulers.firstOrNull()?.id) }
    var subTab by remember { mutableStateOf("routes") }

    Column(modifier = Modifier.fillMaxSize().background(ChronicleColors.BgObsidian)) {
        Surface(color = ChronicleColors.BgPanel, border = BorderStroke(0.5.dp, ChronicleColors.GoldBorder), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                val navalPortsSum = realmCounties.filter { it.isCoastal }.sumOf { it.portLevel }
                val playerFleet = state.fleets.values.find { it.ownerId == player.id }
                val fleetTradeNote = when (playerFleet?.mission) {
                    "escort_trade" -> "Escort +18%"
                    "patrol" -> "Patrol +10%"
                    "blockade" -> "Blockading Port"
                    "piracy" -> "Corsair Raid"
                    else -> "Docked"
                }
                Text(
                    "Imperial Trade Net: +${summary.monthlyTradeIncome}g/mo · Routes ${metrics.ownedRoutes.size}/${metrics.maxRoutes} · Monopolies ${state.tradeMonopolies.size} · Heat ${state.smugglingHeat}%",
                    style = MaterialTheme.typography.titleSmall,
                    color = ChronicleColors.GoldBright
                )
                Text(
                    "Coastal Naval Ports: Tier Sum $navalPortsSum · Armada: $fleetTradeNote (Manage ships & raids in Military -> Naval & Piracy)",
                    fontSize = 10.sp,
                    color = ChronicleColors.TextWarmMuted
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                    listOf(
                        "routes" to "Routes & Smuggling",
                        "guilds" to "Guilds & Monopolies",
                        "posts" to "Posts & Factors",
                        "markets" to "Banking & Markets"
                    ).forEach { (id, lbl) ->
                        SectionButton(lbl, subTab == id) { subTab = id }
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            when (subTab) {
                "routes" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Charter Caravan, Sea Convoy, or Contraband Run (55g)", style = MaterialTheme.typography.titleMedium)
                                Text("Origin Hub:", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    realmCounties.forEach { rc ->
                                        SectionButton("${rc.name} (${GameCatalogs.getCountyTradeCommodity(rc)})", selectedOriginId == rc.id) { selectedOriginId = rc.id }
                                    }
                                }
                                Text("Destination Emporium:", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    foreignHubs.forEach { fh ->
                                        SectionButton("${fh.name} (${GameCatalogs.getCountyTradeCommodity(fh)})", selectedDestId == fh.id) { selectedDestId = fh.id }
                                    }
                                }
                                val orig = selectedOriginId?.let { state.counties[it] }
                                val dest = selectedDestId?.let { state.counties[it] }
                                val preview = if (orig != null && dest != null) SimulationEngine.computeRouteMonthlyProfit(state, orig, dest) else null
                                val smugglePreview = if (orig != null && dest != null) SimulationEngine.computeRouteMonthlyProfit(state, orig, dest, isSmuggling = true) else null
                                if (preview != null) {
                                    Text(
                                        "${if (preview.isMaritime) "Maritime Galley Route" else "Overland Caravan"} · Arbitrage: ${preview.demandReason}",
                                        fontSize = 11.sp,
                                        color = ChronicleColors.GoldBright
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    Button(
                                        onClick = { if (orig != null && dest != null) onUpdateState(DiplomacyTradeCheats.establishTradeRoute(state, orig.id, dest.id, isSmuggling = false)) },
                                        enabled = preview != null && player.gold >= 55 && metrics.ownedRoutes.size < metrics.maxRoutes,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text(
                                            preview?.let { "Legal (+${it.profit}g/mo)" } ?: "Select Hubs",
                                            fontWeight = FontWeight.Bold, fontSize = 11.sp
                                        )
                                    }
                                    OutlinedButton(
                                        onClick = { if (orig != null && dest != null) onUpdateState(DiplomacyTradeCheats.establishTradeRoute(state, orig.id, dest.id, isSmuggling = true)) },
                                        enabled = smugglePreview != null && player.gold >= 55 && metrics.ownedRoutes.size < metrics.maxRoutes,
                                        border = BorderStroke(1.dp, ChronicleColors.CrimsonBright),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text(
                                            smugglePreview?.let { "Smuggle (+${it.profit}g/mo)" } ?: "Contraband",
                                            fontSize = 11.sp, color = ChronicleColors.CrimsonBright
                                        )
                                    }
                                }
                            }
                        }
                    }

                    items(metrics.ownedRoutes, key = { it.id }) { route ->
                        val oName = state.counties[route.originCountyId]?.name ?: route.originCountyId
                        val dName = state.counties[route.destCountyId]?.name ?: route.destCountyId
                        val comm = GameCatalogs.TRADE_COMMODITIES[route.commodity]?.name ?: route.commodity
                        val agent = route.merchantId?.let { state.merchants[it] }
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(
                                    "$oName ↔ $dName ($comm · Vol T${route.volumeLevel}/3${if (route.seaConvoyGalleys > 0) " · ${route.seaConvoyGalleys} Galleys" else ""})",
                                    style = MaterialTheme.typography.titleSmall
                                )
                                Text(
                                    "+${route.monthlyProfit}g/mo · ${if (route.isSmuggling) "CONTRABAND" else "Legal"} · ${route.escortLevel} · ${if (route.disrupted) "EMBARGOED" else "Flowing"}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (route.disrupted) ChronicleColors.CrimsonBright else if (route.isSmuggling) ChronicleColors.GoldBright else ChronicleColors.Emerald
                                )
                                Text("Factor: ${agent?.let { "${it.name} (${it.rankTitle}, STE ${it.stewardship})" } ?: "Unassigned"}", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.toggleRouteEscort(state, route.id)) }) {
                                        Text(if (route.escortLevel == "armed_caravan") "Dismiss Escort" else "Armed Escort (-1.2g)", fontSize = 10.sp)
                                    }
                                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.toggleRouteSmuggling(state, route.id)) }) {
                                        Text(if (route.isSmuggling) "Legalize Route" else "Smuggle (+55%, 20g)", fontSize = 10.sp, color = if (route.isSmuggling) ChronicleColors.Emerald else ChronicleColors.CrimsonBright)
                                    }
                                    if (route.volumeLevel < 3) {
                                        val vCost = 45 * route.volumeLevel
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.upgradeRouteVolume(state, route.id)) }, enabled = player.gold >= vCost) {
                                            Text("Upgrade Vol (${vCost}g)", fontSize = 10.sp)
                                        }
                                    }
                                    if (route.seaConvoyGalleys < 3) {
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.addSeaConvoyGalley(state, route.id)) }, enabled = player.gold >= 35) {
                                            Text("+War Galley (35g)", fontSize = 10.sp)
                                        }
                                    }
                                    metrics.merchants.firstOrNull { it.assignedRouteId == null }?.let { freeAgent ->
                                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.assignMerchantToRoute(state, route.id, freeAgent.id)) }) {
                                            Text("Assign ${freeAgent.name.substringBefore(' ')}", fontSize = 10.sp)
                                        }
                                    }
                                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.dissolveTradeRoute(state, route.id)) }) {
                                        Text("Close", fontSize = 10.sp, color = ChronicleColors.CrimsonBright)
                                    }
                                }
                            }
                        }
                    }
                }

                "guilds" -> {
                    item {
                        val activeFair = state.activeTradeFair
                        val fairCounty = selectedOriginId?.let { state.counties[it] } ?: realmCounties.firstOrNull()
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("Seasonal Royal Trade Fair", style = MaterialTheme.typography.titleMedium)
                                if (activeFair != null) {
                                    Text("${activeFair.name} — ${activeFair.monthsRemaining} Months Remaining", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                    Text("Collected ${activeFair.revenueCollected}g so far (+9.5g/mo · Silk & Spices surge)", style = MaterialTheme.typography.bodySmall)
                                } else {
                                    Text("Host a 6-month international market fair boosting route yields, city tolls, and silk/spice prices.", style = MaterialTheme.typography.bodySmall)
                                    Button(
                                        onClick = { if (fairCounty != null) onUpdateState(DiplomacyTradeCheats.hostSeasonalTradeFair(state, fairCounty.id)) },
                                        enabled = fairCounty != null && player.gold >= 85 && player.prestige >= 25,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        modifier = Modifier.fillMaxWidth()
                                    ) { Text("Proclaim Grand Fair at ${fairCounty?.name ?: "Capital"} (85g · 25Pr)", fontWeight = FontWeight.Bold, fontSize = 11.sp) }
                                }
                            }
                        }
                    }

                    item { Text("Regional Merchant Guilds & Syndicates", style = MaterialTheme.typography.titleMedium) }
                    items(GameCatalogs.TRADE_GUILDS, key = { it.id }) { g ->
                        val inf = state.guildInfluence[g.id] ?: 0
                        val cost = if ((state.guildInfluence["guild_hanseatic"] ?: 0) >= 25) (g.sponsorCost * 0.85).toInt() else g.sponsorCost
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${g.name} ($inf/100)", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                        Text(g.perkSummary, style = MaterialTheme.typography.bodySmall)
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    Button(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.sponsorTradeGuild(state, g.id)) },
                                        enabled = inf < 100 && player.gold >= cost,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                                    ) { Text(if (inf >= 100) "Max" else "+25 (${cost}g)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                }
                                LinearProgressIndicator(progress = { inf / 100f }, modifier = Modifier.fillMaxWidth(), color = ChronicleColors.GoldRich)
                            }
                        }
                    }

                    item { Text("Royal Commodity Monopolies & Price Manipulation", style = MaterialTheme.typography.titleMedium) }
                    items(GameCatalogs.TRADE_COMMODITIES.values.toList(), key = { it.id }) { comm ->
                        val monopoly = state.tradeMonopolies[comm.id]
                        val footprint = state.tradePosts.values.count {
                            it.ownerId == player.id && state.counties[it.countyId]?.let { c -> GameCatalogs.getCountyTradeCommodity(c) } == comm.id
                        } + state.tradeRoutes.values.count { it.ownerId == player.id && it.commodity == comm.id }

                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text("${comm.name} (${footprint}/2 Posts/Routes)", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            if (monopoly != null) "MONOPOLY HELD (+6g/mo · Mode: ${monopoly.marketMode.uppercase()})"
                                            else "Hold 2+ Trade Posts or Routes in ${comm.name} to corner market.",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = if (monopoly != null) ChronicleColors.Emerald else ChronicleColors.TextWarmMuted
                                        )
                                    }
                                    if (monopoly == null) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.claimCommodityMonopoly(state, comm.id)) },
                                            enabled = footprint >= 2 && player.gold >= 95 && player.prestige >= 45
                                        ) { Text("Claim (95g)", fontSize = 10.sp) }
                                    }
                                }
                                if (monopoly != null) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        listOf("normal" to "Balanced", "hoard" to "Hoard (Price ↑)", "flood" to "Flood (Price ↓)").forEach { (m, lbl) ->
                                            SectionButton(lbl, monopoly.marketMode == m) {
                                                onUpdateState(DiplomacyTradeCheats.setMonopolyMarketMode(state, comm.id, m))
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                "posts" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Button(
                                    onClick = { onUpdateState(DiplomacyTradeCheats.recruitMerchantAgent(state)) },
                                    enabled = player.gold >= 45,
                                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                    modifier = Modifier.fillMaxWidth()
                                ) { Text("Charter Guild Merchant Factor (45g)", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
                                Text("Commercial Espionage Target (35g per Dispatch):", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    foreignRulers.forEach { fr ->
                                        SectionButton("${fr.firstName} (${fr.gold.toInt()}g)", espionageTargetId == fr.id) { espionageTargetId = fr.id }
                                    }
                                }
                            }
                        }
                    }
                    items(metrics.merchants, key = { it.id }) { m ->
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                Text("${m.name} — ${m.rankTitle}", style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                Text("Stewardship ${m.stewardship} · Specialty: ${m.specialty} · XP ${m.xp} · Missions ${m.missionsCompleted}", style = MaterialTheme.typography.bodySmall)
                                Row(horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                                    Text(m.assignedRouteId?.let { "Assigned to Route" } ?: "Idle in Guildhall", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                    OutlinedButton(
                                        onClick = { espionageTargetId?.let { tid -> onUpdateState(DiplomacyTradeCheats.dispatchMerchantEspionage(state, m.id, tid)) } },
                                        enabled = espionageTargetId != null && player.gold >= 35,
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                    ) { Text("Commercial Espionage (35g)", fontSize = 10.sp) }
                                }
                            }
                        }
                    }

                    item { Text("Crown Trade Posts (${metrics.ownedPosts.size})", style = MaterialTheme.typography.titleMedium) }
                    items(metrics.ownedPosts, key = { it.countyId }) { post ->
                        val c = state.counties[post.countyId]
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text("${c?.name ?: post.countyId} · Tier ${post.level}/3 · Tolls: ${post.tollPolicy}", style = MaterialTheme.typography.titleSmall)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    listOf("free" to "Free Port", "standard" to "Standard", "heavy" to "Heavy Tolls").forEach { (pol, lbl) ->
                                        SectionButton(lbl, post.tollPolicy == pol) { onUpdateState(DiplomacyTradeCheats.setTradePostPolicy(state, post.countyId, pol)) }
                                    }
                                    if (post.level < 3) {
                                        val cost = 45 * (post.level + 1)
                                        Button(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.buildOrUpgradeTradePost(state, post.countyId)) },
                                            enabled = player.gold >= cost,
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                        ) { Text("Upgrade (${cost}g)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                    }
                                }
                            }
                        }
                    }
                    item { Text("Found New Trade Post in Crown Counties", style = MaterialTheme.typography.titleSmall) }
                    items(realmCounties.filter { state.tradePosts[it.id] == null }.take(10), key = { it.id }) { rc ->
                        Row(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("${rc.name} (Hub Score ${GameCatalogs.getCountyTradeHubScore(rc)})", fontSize = 12.sp, color = ChronicleColors.TextIvory)
                            Button(
                                onClick = { onUpdateState(DiplomacyTradeCheats.buildOrUpgradeTradePost(state, rc.id)) },
                                enabled = player.gold >= 55,
                                colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                            ) { Text("Found Post (55g)", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                        }
                    }
                }

                "markets" -> {
                    item {
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Sovereign Banking, War Loans & Foreign Credit", style = MaterialTheme.typography.titleMedium)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                                    Button(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.takeGuildWarLoan(state, "guild_maghrebi", 150.0)) },
                                        enabled = state.loans.values.count { !it.isPlayerLender } < 3,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Borrow 150g War Loan", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                    Button(
                                        onClick = { onUpdateState(DiplomacyTradeCheats.takeGuildWarLoan(state, "guild_venetian", 300.0)) },
                                        enabled = state.loans.values.count { !it.isPlayerLender } < 3,
                                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                        modifier = Modifier.weight(1f)
                                    ) { Text("Borrow 300g War Loan", fontSize = 10.sp, fontWeight = FontWeight.Bold) }
                                }
                                Text("Lend 100g at Interest to Foreign King (+2.8g/mo · +1 Favor · Owed Favor on Default):", fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                                    foreignRulers.take(8).forEach { fr ->
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.issueLoanToForeignRuler(state, fr.id, 100.0)) },
                                            enabled = player.gold >= 100,
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                        ) { Text("Lend ${fr.firstName} 100g", fontSize = 10.sp) }
                                    }
                                }
                            }
                        }
                    }

                    if (state.loans.isNotEmpty()) {
                        item { Text("Active Credit Ledger (Net ${if (metrics.netLoanInterest >= 0) "+${metrics.netLoanInterest}" else metrics.netLoanInterest}g/mo)", style = MaterialTheme.typography.titleMedium) }
                        items(state.loans.values.toList(), key = { it.id }) { loan ->
                            val cpName = if (loan.isPlayerLender) state.characters[loan.borrowerId]?.firstName ?: loan.borrowerId else loan.lenderName
                            Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                                Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(if (loan.isPlayerLender) "Loan to $cpName (${loan.principal.toInt()}g)" else "Debt to $cpName (${loan.principal.toInt()}g)", style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            "${if (loan.isPlayerLender) "+${loan.monthlyInterest}" else "-${loan.monthlyInterest}"}g/mo · ${loan.monthsRemaining} Months to Maturity",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = if (loan.isPlayerLender) ChronicleColors.Emerald else ChronicleColors.CrimsonBright
                                        )
                                    }
                                    if (!loan.isPlayerLender) {
                                        OutlinedButton(
                                            onClick = { onUpdateState(DiplomacyTradeCheats.repayLoanEarly(state, loan.id)) },
                                            enabled = player.gold >= loan.principal
                                        ) { Text("Repay (${loan.principal.toInt()}g)", fontSize = 10.sp) }
                                    }
                                }
                            }
                        }
                    }

                    item { Text("Live Medieval Commodity Market Indices", style = MaterialTheme.typography.titleMedium) }
                    items(GameCatalogs.TRADE_COMMODITIES.values.toList(), key = { it.id }) { comm ->
                        val mult = state.marketMultipliers[comm.id] ?: 1.0
                        val mon = state.tradeMonopolies[comm.id]
                        Surface(shape = CardShape, color = ChronicleColors.BgPanel, border = CardBorder, modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(10.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${comm.name}${if (mon != null) " [MONOPOLY: ${mon.marketMode.uppercase()}]" else ""}", style = MaterialTheme.typography.titleSmall)
                                    Text(comm.description, style = MaterialTheme.typography.bodySmall)
                                }
                                Text(
                                    "${(mult * 100).toInt()}%",
                                    fontWeight = FontWeight.Bold,
                                    color = if (mult >= 1.1) ChronicleColors.Emerald else if (mult <= 0.9) ChronicleColors.CrimsonBright else ChronicleColors.GoldBright
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
internal fun SectionButton(label: String, selected: Boolean, onClick: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(6.dp),
        color = if (selected) ChronicleColors.GoldRich else ChronicleColors.BgPanelElevated,
        border = BorderStroke(1.dp, if (selected) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
        modifier = Modifier.clickable(onClick = onClick)
    ) {
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
            color = if (selected) ChronicleColors.BgObsidian else ChronicleColors.TextIvory,
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 5.dp)
        )
    }
}

@Composable
internal fun StatChip(label: String, value: Int, modifier: Modifier = Modifier) {
    Surface(shape = RoundedCornerShape(6.dp), color = ChronicleColors.BgPanelElevated, border = CardBorder, modifier = modifier) {
        Column(modifier = Modifier.padding(vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, fontSize = 9.sp, color = ChronicleColors.TextWarmMuted)
            Text("$value", fontSize = 13.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
        }
    }
}
