package com.chronicleofcrowns.game.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.LocalFireDepartment
import androidx.compose.material.icons.filled.Paid
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.data.SeedRepository
import com.chronicleofcrowns.game.engine.DiplomacyTradeCheats
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.EventOption
import com.chronicleofcrowns.game.model.GameEvent
import com.chronicleofcrowns.game.model.GameOverInfo
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.theme.ChronicleColors

@Composable
fun EventDialog(
    state: GameState,
    event: GameEvent,
    onSelectOption: (EventOption) -> Unit
) {
    val context = LocalContext.current
    val bmp = remember(event.illustration) { SeedRepository.loadIllustrationBitmap(context, event.illustration) }
    val pStats = remember(state.characters, state.artifacts, state.dynasties, state.playerId) {
        SimulationEngine.getEffectiveStats(state, state.playerId)
    }
    val player = state.characters[state.playerId]
    val involvedOthers = remember(event.involvedCharacterIds, state.characters, state.playerId) {
        event.involvedCharacterIds
            .filter { it != state.playerId }
            .distinct()
            .mapNotNull { state.characters[it] }
            .take(2)
    }

    Dialog(onDismissRequest = {}) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = ChronicleColors.BgPanel,
            border = BorderStroke(2.dp, ChronicleColors.GoldRich),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.verticalScroll(rememberScrollState())) {
                Box(modifier = Modifier.fillMaxWidth().height(140.dp)) {
                    if (bmp != null) {
                        Image(bitmap = bmp, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    }
                    Box(
                        modifier = Modifier.fillMaxSize().background(
                            Brush.verticalGradient(listOf(Color(0x33140F0B), Color(0xEE1E1610)))
                        )
                    )
                    if (involvedOthers.isNotEmpty()) {
                        Row(
                            modifier = Modifier.align(Alignment.TopEnd).padding(10.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            involvedOthers.forEach { ch ->
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    CharacterPortrait(ch, size = 40.dp)
                                    Text(
                                        ch.firstName,
                                        fontSize = 9.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = ChronicleColors.TextIvory
                                    )
                                }
                            }
                        }
                    }
                    Column(modifier = Modifier.align(Alignment.BottomStart).padding(12.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(event.category.uppercase(), fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                            if (event.isRare) {
                                Surface(
                                    shape = RoundedCornerShape(4.dp),
                                    color = ChronicleColors.Crimson,
                                    border = BorderStroke(0.8.dp, ChronicleColors.GoldBright)
                                ) {
                                    Text(
                                        "RARE",
                                        fontSize = 8.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = ChronicleColors.GoldBright,
                                        modifier = Modifier.padding(horizontal = 5.dp, vertical = 1.dp)
                                    )
                                }
                            }
                        }
                        Text(event.title, style = MaterialTheme.typography.headlineSmall)
                    }
                }

                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    event.flavorQuote?.takeIf { it.isNotBlank() }?.let { quote ->
                        Text(
                            "“$quote”",
                            fontSize = 11.sp,
                            fontStyle = FontStyle.Italic,
                            color = ChronicleColors.GoldRich
                        )
                    }
                    Text(event.body, style = MaterialTheme.typography.bodyMedium)

                    event.options.forEach { opt ->
                        val statOk = opt.requiredStatKey == null || pStats.getByKey(opt.requiredStatKey) >= opt.requiredStatMin
                        val traitOk = opt.requiredTrait == null || (player != null && opt.requiredTrait in player.traits)
                        val enabled = statOk && traitOk

                        val reqLabel = when {
                            opt.requiredStatKey != null -> {
                                val nice = opt.requiredStatKey.replaceFirstChar { it.uppercase() }
                                val cur = pStats.getByKey(opt.requiredStatKey)
                                if (statOk) "[$nice ${opt.requiredStatMin}+ · Met ($cur)]" else "[Requires $nice ${opt.requiredStatMin} · You: $cur]"
                            }
                            opt.requiredTrait != null -> {
                                val tName = GameCatalogs.TRAITS[opt.requiredTrait]?.name ?: opt.requiredTrait.replaceFirstChar { it.uppercase() }
                                if (traitOk) "[Trait: $tName · Active]" else "[Requires Trait: $tName]"
                            }
                            else -> null
                        }

                        Button(
                            onClick = { onSelectOption(opt) },
                            enabled = enabled,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = ChronicleColors.BgPanelElevated,
                                contentColor = ChronicleColors.TextIvory,
                                disabledContainerColor = Color(0xFF1A1410)
                            ),
                            border = BorderStroke(
                                1.dp,
                                when {
                                    !enabled -> ChronicleColors.CrimsonDark
                                    reqLabel != null -> ChronicleColors.Emerald
                                    else -> ChronicleColors.GoldRich
                                }
                            ),
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                if (opt.icon != null) {
                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = ChronicleColors.BgObsidian.copy(alpha = 0.7f),
                                        border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                                        modifier = Modifier.size(28.dp)
                                    ) {
                                        Box(contentAlignment = Alignment.Center) {
                                            Icon(
                                                imageVector = when (opt.icon) {
                                                    "coins" -> Icons.Default.Paid
                                                    "swords" -> Icons.Default.Gavel
                                                    "shield" -> Icons.Default.Security
                                                    "crown" -> Icons.Default.WorkspacePremium
                                                    "eye" -> Icons.Default.Visibility
                                                    "heart" -> Icons.Default.Favorite
                                                    "handshake" -> Icons.Default.Handshake
                                                    "flame" -> Icons.Default.LocalFireDepartment
                                                    "compass" -> Icons.Default.Explore
                                                    "skull", "ban" -> Icons.Default.Warning
                                                    else -> Icons.Default.AutoAwesome
                                                },
                                                contentDescription = null,
                                                tint = if (enabled) ChronicleColors.GoldBright else ChronicleColors.TextWarmMuted,
                                                modifier = Modifier.size(16.dp)
                                            )
                                        }
                                    }
                                }
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                    if (reqLabel != null) {
                                        Text(
                                            reqLabel,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (enabled) ChronicleColors.Emerald else ChronicleColors.CrimsonBright
                                        )
                                    }
                                    Text(opt.label, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = if (enabled) ChronicleColors.GoldBright else ChronicleColors.TextWarmMuted)
                                    Text(opt.effectSummary, fontSize = 11.sp, color = ChronicleColors.TextWarmMuted)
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
fun CheatDialog(
    state: GameState,
    selectedCountyId: String?,
    onClose: () -> Unit,
    onUpdateState: (GameState) -> Unit
) {
    val selectedCounty = selectedCountyId?.let { state.counties[it] }
    val targetCountyId = selectedCounty?.id ?: state.characters[state.playerId]?.capitalCountyId

    Dialog(onDismissRequest = onClose) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = ChronicleColors.BgPanel,
            border = BorderStroke(2.dp, ChronicleColors.GoldRich),
            modifier = Modifier.fillMaxWidth().heightIn(max = 520.dp)
        ) {
            Column(modifier = Modifier.padding(14.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Sovereign Console (Cheats)", style = MaterialTheme.typography.titleMedium)
                    IconButton(onClick = onClose, modifier = Modifier.size(28.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = ChronicleColors.GoldBright)
                    }
                }
                Text("Treasury, Estates & Sovereign Decrees", style = MaterialTheme.typography.bodySmall)

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    Button(
                        onClick = { onUpdateState(DiplomacyTradeCheats.cheatGrantResources(state, gold = 500.0)) },
                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                        modifier = Modifier.weight(1f)
                    ) { Text("+500 Gold", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                    Button(
                        onClick = { onUpdateState(DiplomacyTradeCheats.cheatGrantResources(state, gold = 2500.0)) },
                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                        modifier = Modifier.weight(1f)
                    ) { Text("+2,500 Gold", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(
                        onClick = {
                            onUpdateState(
                                DiplomacyTradeCheats.cheatGrantResources(
                                    state,
                                    prestige = 500.0,
                                    piety = if (state.noFaithSystem) 0.0 else 500.0
                                )
                            )
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text(if (state.noFaithSystem) "+500 Prestige" else "+500 Pr / +500 Piety", fontSize = 10.sp) }
                    OutlinedButton(
                        onClick = { onUpdateState(DiplomacyTradeCheats.cheatGrantResources(state, renown = 400.0, lifestyleXp = 250)) },
                        modifier = Modifier.weight(1f)
                    ) { Text("+400 Dyn. Prestige / +250 XP", fontSize = 10.sp) }
                }

                HorizontalDivider(color = ChronicleColors.GoldBorder)

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatMaxRulerStats(state)) }, modifier = Modifier.weight(1f)) {
                        Text("Max Stats (24+)", fontSize = 10.sp)
                    }
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatRestoreVitals(state)) }, modifier = Modifier.weight(1f)) {
                        Text("Heal & Clear Tension", fontSize = 10.sp)
                    }
                }

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatRestoreVitals(state, ageDelta = -5)) }, modifier = Modifier.weight(1f)) {
                        Text("Youth (-5 Yrs Age)", fontSize = 10.sp)
                    }
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatToggleYesman(state)) }, modifier = Modifier.weight(1f)) {
                        Text("Yesman: ${if (state.cheatYesman) "ON" else "OFF"}", fontSize = 10.sp, color = if (state.cheatYesman) ChronicleColors.Emerald else ChronicleColors.GoldBright)
                    }
                }

                HorizontalDivider(color = ChronicleColors.GoldBorder)

                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatInstantCompleteProjects(state)) }, modifier = Modifier.weight(1f)) {
                        Text("Rush Builds & Plots", fontSize = 10.sp)
                    }
                    OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatSpawnRetinue(state)) }, modifier = Modifier.weight(1f)) {
                        Text("+3,000 Guard Host", fontSize = 10.sp)
                    }
                }

                if (targetCountyId != null) {
                    val cname = state.counties[targetCountyId]?.name ?: targetCountyId
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                        OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatMaxCounty(state, targetCountyId)) }, modifier = Modifier.weight(1f)) {
                            Text("Max Dev $cname", fontSize = 10.sp)
                        }
                        if (selectedCounty != null && selectedCounty.holderId != state.playerId) {
                            OutlinedButton(onClick = { onUpdateState(DiplomacyTradeCheats.cheatAnnexCounty(state, targetCountyId)) }, modifier = Modifier.weight(1f)) {
                                Text("Annex $cname", fontSize = 10.sp, color = ChronicleColors.CrimsonBright)
                            }
                        }
                    }
                }

                if (state.wars.isNotEmpty()) {
                    Button(
                        onClick = { onUpdateState(DiplomacyTradeCheats.cheatWinAllWars(state)) },
                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Crimson),
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Win All Active Wars (100% Warscore)", fontSize = 11.sp, fontWeight = FontWeight.Bold) }
                }
            }
        }
    }
}

@Composable
fun GameOverDialog(
    info: GameOverInfo,
    onReturnToTitle: () -> Unit
) {
    Dialog(onDismissRequest = {}) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = ChronicleColors.BgPanel,
            border = BorderStroke(2.dp, ChronicleColors.GoldBright),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    if (info.isVictory) "END OF THE MEDIEVAL CHRONICLE" else "THE DYNASTY PASSES INTO HISTORY",
                    style = MaterialTheme.typography.titleMedium,
                    color = if (info.isVictory) ChronicleColors.GoldBright else ChronicleColors.CrimsonBright
                )
                Text(info.reason, style = MaterialTheme.typography.bodyMedium)
                Text("Final Dynastic Score: ${info.legacyScore}", style = MaterialTheme.typography.titleMedium)
                Button(
                    onClick = onReturnToTitle,
                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Return to Title Screen", fontWeight = FontWeight.Bold) }
            }
        }
    }
}
