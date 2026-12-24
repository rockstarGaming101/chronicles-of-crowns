package com.chronicleofcrowns.game.ui.screens

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.model.PendingBattle
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import kotlinx.coroutines.delay
import kotlin.math.max
import kotlin.math.roundToInt
import kotlin.random.Random

private data class BattleUnitBlock(
    val key: String,
    val label: String,
    val roleTag: String,
    val count: Int,
    val orderId: String
)

@Composable
fun TacticalBattleDialog(
    state: GameState,
    pendingBattle: PendingBattle,
    onAutoResolve: () -> Unit,
    onCompleteManualBattle: (
        updatedOrders: Map<String, String>,
        atkLosses: Int,
        defLosses: Int,
        atkFinalMorale: Int,
        defFinalMorale: Int,
        atkWon: Boolean,
        phaseSummary: String,
        counterNotes: List<String>,
        moraleBreak: Boolean
    ) -> Unit
) {
    val rawAtk = state.armies[pendingBattle.attackerArmyId]
    val rawDef = state.armies[pendingBattle.defenderArmyId]
    if (rawAtk == null || rawDef == null) {
        LaunchedEffect(pendingBattle.id) { onAutoResolve() }
        return
    }

    val playerIsAtk = rawAtk.ownerId == state.playerId
    val playerRawArmy = if (playerIsAtk) rawAtk else rawDef
    val enemyRawArmy = if (playerIsAtk) rawDef else rawAtk

    val county = state.counties[pendingBattle.countyId]
    val terrain = pendingBattle.terrain
    val playerCmd = (playerRawArmy.commanderId?.let { state.characters[it] }) ?: state.characters[playerRawArmy.ownerId]
    val enemyCmd = (enemyRawArmy.commanderId?.let { state.characters[it] }) ?: state.characters[enemyRawArmy.ownerId]

    // Mutable tactical orders per regiment + levies for the player
    var playerOrders by remember(pendingBattle.id) {
        val initMap = playerRawArmy.unitOrders.toMutableMap()
        if ("levies" !in initMap) initMap["levies"] = "hold_line"
        playerRawArmy.menAtArms.filter { it.size > 0 }.forEach { reg ->
            if (reg.type !in initMap) initMap[reg.type] = GameCatalogs.defaultOrderForUnit(reg.type)
        }
        mutableStateOf(initMap.toMap())
    }

    val livePlayerArmy = remember(playerRawArmy, playerOrders) {
        playerRawArmy.copy(unitOrders = playerOrders)
    }
    val atkArmyLive = if (playerIsAtk) livePlayerArmy else enemyRawArmy
    val defArmyLive = if (playerIsAtk) enemyRawArmy else livePlayerArmy

    val (atkProf, atkNotes) = remember(atkArmyLive, defArmyLive, terrain) {
        SimulationEngine.computeSideTacticalProfile(state, atkArmyLive, defArmyLive, terrain, isDefending = false, isReliefBattle = pendingBattle.isReliefBattle)
    }
    val (defProf, defNotes) = remember(atkArmyLive, defArmyLive, terrain) {
        SimulationEngine.computeSideTacticalProfile(state, defArmyLive, atkArmyLive, terrain, isDefending = true, isReliefBattle = false)
    }

    val playerProf = if (playerIsAtk) atkProf else defProf
    val enemyProf = if (playerIsAtk) defProf else atkProf
    val combinedNotes = remember(atkNotes, defNotes) { (atkNotes + defNotes).distinct().take(4) }

    // 2D Battle Phases: 0 = Deployment, 1 = Skirmish, 2 = Clash & Flanks, 3 = Rout & Verdict
    var currentPhase by remember(pendingBattle.id) { mutableIntStateOf(0) }
    var animTick by remember(pendingBattle.id) { mutableFloatStateOf(0f) }
    var phaseAnimating by remember(pendingBattle.id) { mutableStateOf(false) }

    var atkMorale by remember(pendingBattle.id) { mutableIntStateOf(atkArmyLive.morale) }
    var defMorale by remember(pendingBattle.id) { mutableIntStateOf(defArmyLive.morale) }
    var atkLosses by remember(pendingBattle.id) { mutableIntStateOf(0) }
    var defLosses by remember(pendingBattle.id) { mutableIntStateOf(0) }
    var skirmishEdgeLog by remember(pendingBattle.id) { mutableStateOf("Configure flanking, skirmish & line orders below before advancing Phase 1.") }
    var skirmishEdgeVal by remember(pendingBattle.id) { mutableDoubleStateOf(0.0) }
    var pursuitMultVal by remember(pendingBattle.id) { mutableDoubleStateOf(1.0) }
    var moraleBreakFlag by remember(pendingBattle.id) { mutableStateOf(false) }

    val labelPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            color = 0xFFFAF3E0.toInt()
        }
    }
    val subPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            color = 0xFFFFD86B.toInt()
        }
    }
    val dashFx = remember { PathEffect.dashPathEffect(floatArrayOf(8f, 6f)) }

    // Smooth ~24fps phase animation loop (only runs briefly while phaseAnimating == true)
    LaunchedEffect(phaseAnimating, currentPhase) {
        if (!phaseAnimating) return@LaunchedEffect
        val frames = 22
        for (f in 1..frames) {
            animTick = f / frames.toFloat()
            delay(42L)
        }
        // Commit phase mathematical clash results using live profiles + tactical orders
        val atkCmdChar = if (playerIsAtk) playerCmd else enemyCmd
        val defCmdChar = if (playerIsAtk) enemyCmd else playerCmd
        val atkCmd = atkCmdChar?.let { SimulationEngine.getEffectiveStats(state, it.id).martial } ?: 10
        val defCmd = defCmdChar?.let { SimulationEngine.getEffectiveStats(state, it.id).martial } ?: 10
        val atkCmdMult = 1.0 + atkCmd * 0.032 + (if (atkArmyLive.ownerId == state.playerId && SimulationEngine.hasInnovation(state, "bombards")) 0.12 else 0.0)
        val defCmdMult = 1.0 + defCmd * 0.032 + (if (defArmyLive.ownerId == state.playerId && SimulationEngine.hasInnovation(state, "bombards")) 0.12 else 0.0)

        when (currentPhase) {
            1 -> {
                val atkSkir = atkProf[0] * atkCmdMult * (0.94 + Random.nextDouble() * 0.12)
                val defSkir = defProf[0] * defCmdMult * (0.94 + Random.nextDouble() * 0.12)
                val edge = (atkSkir - defSkir) / max(900.0, atkSkir + defSkir)
                skirmishEdgeVal = edge
                val atkDrop = ((defSkir / max(1.0, atkProf[3])) * 24.0 / atkProf[4]).roundToInt()
                val defDrop = ((atkSkir / max(1.0, defProf[3])) * 24.0 / defProf[4]).roundToInt()
                atkMorale = max(12, atkMorale - atkDrop)
                defMorale = max(12, defMorale - defDrop)
                val atkSkLoss = max(12, (atkArmyLive.levies * (0.03 + max(0.0, -edge) * 0.05)).roundToInt())
                val defSkLoss = max(12, (defArmyLive.levies * (0.03 + max(0.0, edge) * 0.05)).roundToInt())
                atkLosses += atkSkLoss
                defLosses += defSkLoss
                skirmishEdgeLog = when {
                    edge > 0.12 -> "${atkArmyLive.name} skirmishers won opening barrage (-$defSkLoss foe levies, -${defDrop}% foe morale)."
                    edge < -0.12 -> "${defArmyLive.name} skirmishers held the range advantage (-$atkSkLoss friendly levies)."
                    else -> "Ranged screens traded fierce volleys across no-man's-land (-$atkSkLoss / -$defSkLoss)."
                }
            }
            2 -> {
                val atkMel = atkProf[1] * atkCmdMult * (0.85 + 0.15 * (atkMorale / 100.0)) * (1.0 + skirmishEdgeVal * 0.25) * (0.94 + Random.nextDouble() * 0.12)
                val defMel = defProf[1] * defCmdMult * (0.85 + 0.15 * (defMorale / 100.0)) * (1.0 - skirmishEdgeVal * 0.25) * (0.94 + Random.nextDouble() * 0.12)
                val ratio = atkMel / max(1.0, defMel)
                val atkMDrop = if (ratio < 1.0) ((1.0 / ratio - 1.0) * 38.0 / atkProf[4]).roundToInt() + 14 else 11
                val defMDrop = if (ratio >= 1.0) ((ratio - 1.0) * 38.0 / defProf[4]).roundToInt() + 14 else 11
                atkMorale = max(0, atkMorale - atkMDrop)
                defMorale = max(0, defMorale - defMDrop)
                val atkCLoss = max(20, (atkArmyLive.levies * (if (ratio < 1.0) 0.14 else 0.07)).roundToInt())
                val defCLoss = max(20, (defArmyLive.levies * (if (ratio >= 1.0) 0.14 else 0.07)).roundToInt())
                atkLosses += atkCLoss
                defLosses += defCLoss
                skirmishEdgeLog = if ((playerIsAtk && ratio >= 1.0) || (!playerIsAtk && ratio < 1.0)) {
                    "Your center and flanking maneuvers buckled the enemy battle line!"
                } else {
                    "Heavy melee clashing pressed your line hard—brace Reserves or adjust flank orders for Phase 3!"
                }
            }
            3 -> {
                val atkWonNow = (defMorale <= 22 && atkMorale > 22) || (atkMorale > defMorale && atkProf[1] >= defProf[1] * 0.92)
                moraleBreakFlag = (atkMorale <= 22 && defMorale > 22) || (defMorale <= 22 && atkMorale > 22)
                val winPurs = if (atkWonNow) atkProf[2] else defProf[2]
                val loseScr = if (atkWonNow) defProf[3] else atkProf[3]
                val pMult = SimulationEngine.clamp(winPurs / max(600.0, loseScr), 0.7, 1.85)
                pursuitMultVal = pMult
                if (atkWonNow) {
                    defLosses += max(20, (defArmyLive.levies * 0.14 * pMult).roundToInt())
                    defMorale = max(0, defMorale - 18)
                } else {
                    atkLosses += max(20, (atkArmyLive.levies * 0.14 * pMult).roundToInt())
                    atkMorale = max(0, atkMorale - 18)
                }
                val pWon = (atkWonNow && playerIsAtk) || (!atkWonNow && !playerIsAtk)
                skirmishEdgeLog = if (pWon) {
                    "DECISIVE BREAKTHROUGH! Enemy wings shattered; pursuit harvested ${(pMult * 100).roundToInt()}% efficiency."
                } else {
                    "Line overwhelmed in final push. Sound tactical retreat to salvage survivors."
                }
            }
        }
        phaseAnimating = false
    }

    val playerBlocks = remember(livePlayerArmy, playerOrders) {
        val list = ArrayList<BattleUnitBlock>()
        list.add(
            BattleUnitBlock(
                "levies", "Levy Foot", "LINE", livePlayerArmy.levies,
                playerOrders["levies"] ?: "hold_line"
            )
        )
        livePlayerArmy.menAtArms.filter { it.size > 0 }.forEach { reg ->
            val shortName = reg.name.split(" ").take(2).joinToString(" ")
            val role = GameCatalogs.MEN_AT_ARMS_CATALOG[reg.type]?.role?.uppercase() ?: "MAA"
            list.add(
                BattleUnitBlock(
                    reg.type, shortName, role, reg.size,
                    playerOrders[reg.type] ?: GameCatalogs.defaultOrderForUnit(reg.type)
                )
            )
        }
        list
    }

    val enemyBlocks = remember(enemyRawArmy) {
        val list = ArrayList<BattleUnitBlock>()
        list.add(
            BattleUnitBlock(
                "levies", "Enemy Levies", "LINE", enemyRawArmy.levies,
                enemyRawArmy.unitOrders["levies"] ?: "hold_line"
            )
        )
        enemyRawArmy.menAtArms.filter { it.size > 0 }.forEach { reg ->
            val shortName = reg.name.split(" ").take(2).joinToString(" ")
            val role = GameCatalogs.MEN_AT_ARMS_CATALOG[reg.type]?.role?.uppercase() ?: "MAA"
            list.add(
                BattleUnitBlock(
                    reg.type, shortName, role, reg.size,
                    enemyRawArmy.unitOrders[reg.type] ?: GameCatalogs.defaultOrderForUnit(reg.type)
                )
            )
        }
        list
    }

    Dialog(
        onDismissRequest = {},
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = ChronicleColors.BgObsidian,
            border = BorderStroke(1.6.dp, ChronicleColors.GoldRich),
            modifier = Modifier
                .fillMaxWidth(0.96f)
                .fillMaxHeight(0.93f)
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header: Commanders, Location, Auto-Resolve shortcut
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ChronicleColors.BgPanelElevated)
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "2D TACTICAL FIELD · ${county?.name?.uppercase() ?: "BORDERLANDS"} (${terrain.uppercase()})",
                            fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright
                        )
                        Text(
                            if (currentPhase == 0) "Deployment Phase — Issue Unit Tactics (Auto-Controlled Hero)"
                            else "Phase $currentPhase/3 · Live Field Engagement",
                            fontSize = 10.sp, color = ChronicleColors.TextWarmMuted
                        )
                    }
                    OutlinedButton(
                        onClick = onAutoResolve,
                        enabled = !phaseAnimating,
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                        border = BorderStroke(1.dp, ChronicleColors.GoldRich)
                    ) {
                        Text("Auto-Resolve", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                    }
                }

                // Force Comparison & Morale Gauges
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ChronicleColors.BgPanel)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CharacterPortrait(playerCmd, size = 38.dp)
                    Column(modifier = Modifier.weight(1f)) {
                        val pMorale = if (playerIsAtk) atkMorale else defMorale
                        val pLoss = if (playerIsAtk) atkLosses else defLosses
                        Text("${playerRawArmy.name} (-$pLoss)", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.Emerald)
                        LinearProgressIndicator(
                            progress = { pMorale / 100f },
                            color = if (pMorale > 35) ChronicleColors.Emerald else ChronicleColors.CrimsonBright,
                            modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp)
                        )
                        Text("Morale $pMorale% · Skir ${(playerProf[0] / 100).roundToInt()} · Melee ${(playerProf[1] / 100).roundToInt()}", fontSize = 9.sp, color = ChronicleColors.TextWarmMuted)
                    }

                    Text("VS", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)

                    Column(modifier = Modifier.weight(1f), horizontalAlignment = Alignment.End) {
                        val eMorale = if (playerIsAtk) defMorale else atkMorale
                        val eLoss = if (playerIsAtk) defLosses else atkLosses
                        Text("${enemyRawArmy.name} (-$eLoss)", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.CrimsonBright)
                        LinearProgressIndicator(
                            progress = { eMorale / 100f },
                            color = ChronicleColors.CrimsonBright,
                            modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp)
                        )
                        Text("Morale $eMorale% · Skir ${(enemyProf[0] / 100).roundToInt()} · Melee ${(enemyProf[1] / 100).roundToInt()}", fontSize = 9.sp, color = ChronicleColors.TextWarmMuted)
                    }
                    CharacterPortrait(enemyCmd, size = 38.dp)
                }

                // Interactive 2D Battlefield Canvas (Top = Enemy Wings, Bottom = Friendly Wings)
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(235.dp)
                        .background(Color(0xFF1A2218))
                ) {
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val w = size.width
                        val h = size.height

                        // Terrain Backdrop
                        val topCol = when (terrain) {
                            "plains" -> Color(0xFF425432)
                            "hills" -> Color(0xFF534E36)
                            "mountains" -> Color(0xFF494952)
                            "forest" -> Color(0xFF28422C)
                            else -> Color(0xFF2F4D5C)
                        }
                        val botCol = when (terrain) {
                            "plains" -> Color(0xFF334424)
                            "hills" -> Color(0xFF3D3927)
                            "mountains" -> Color(0xFF35353D)
                            "forest" -> Color(0xFF1C301F)
                            else -> Color(0xFF263E31)
                        }
                        drawRect(brush = Brush.verticalGradient(listOf(topCol, botCol)))

                        // Subtle terrain landmarks
                        if (terrain == "hills" || terrain == "mountains") {
                            for (i in 0..4) {
                                val cx = w * (0.12f + i * 0.2f)
                                val cy = h * (if (i % 2 == 0) 0.42f else 0.56f)
                                val hill = Path().apply {
                                    moveTo(cx - 42f, cy + 16f)
                                    lineTo(cx, cy - 18f)
                                    lineTo(cx + 42f, cy + 16f)
                                    close()
                                }
                                drawPath(hill, Color(0x331B1510))
                            }
                        } else if (terrain == "forest") {
                            for (i in 0..7) {
                                val cx = w * (0.08f + i * 0.12f)
                                val cy = h * (0.35f + (i % 3) * 0.14f)
                                drawCircle(Color(0x40122414), radius = 14f, center = Offset(cx, cy))
                            }
                        }

                        // Sector Dividers: Left Flank | Center | Right Flank
                        drawLine(Color(0x44FFD86B), Offset(w * 0.28f, 8f), Offset(w * 0.28f, h - 8f), strokeWidth = 1.5f, pathEffect = dashFx)
                        drawLine(Color(0x44FFD86B), Offset(w * 0.72f, 8f), Offset(w * 0.72f, h - 8f), strokeWidth = 1.5f, pathEffect = dashFx)
                        drawLine(Color(0x55E5D5B5), Offset(10f, h * 0.50f), Offset(w - 10f, h * 0.50f), strokeWidth = 1.5f, pathEffect = dashFx)

                        val nc = drawContext.canvas.nativeCanvas
                        subPaint.textSize = 24f
                        nc.drawText("LEFT WING", w * 0.14f, h * 0.52f, subPaint)
                        nc.drawText("CENTER CLASH LINE", w * 0.50f, h * 0.52f, subPaint)
                        nc.drawText("RIGHT WING", w * 0.86f, h * 0.52f, subPaint)

                        fun slotCenter(zone: String, idxInZone: Int, totalInZone: Int, isPlayerSide: Boolean, phaseOffsetY: Float, phaseShiftX: Float): Offset {
                            val baseX = when (zone) {
                                "left" -> w * 0.14f
                                "right" -> w * 0.86f
                                else -> w * 0.50f
                            }
                            val spreadX = when (zone) {
                                "left", "right" -> 58f
                                else -> 108f
                            }
                            val normIdx = if (totalInZone <= 1) 0f else (idxInZone - (totalInZone - 1) * 0.5f)
                            val baseY = if (isPlayerSide) {
                                when (zone) {
                                    "vanguard" -> h * 0.63f
                                    "reserve" -> h * 0.88f
                                    else -> h * 0.76f
                                }
                            } else {
                                when (zone) {
                                    "vanguard" -> h * 0.37f
                                    "reserve" -> h * 0.12f
                                    else -> h * 0.24f
                                }
                            }
                            return Offset((baseX + normIdx * spreadX + phaseShiftX).coerceIn(48f, w - 48f), (baseY + phaseOffsetY).coerceIn(24f, h - 24f))
                        }

                        val pAdvanceT = when {
                            currentPhase == 0 -> 0f
                            currentPhase == 1 && phaseAnimating -> animTick * 0.25f
                            currentPhase == 1 -> 0.25f
                            currentPhase == 2 && phaseAnimating -> 0.25f + animTick * 0.55f
                            currentPhase == 2 -> 0.80f
                            else -> 0.95f
                        }

                        // Group blocks by zone to prevent overlap
                        val pGrouped = playerBlocks.groupBy { GameCatalogs.getUnitOrderDef(it.orderId).zone }
                        val eGrouped = enemyBlocks.groupBy { GameCatalogs.getUnitOrderDef(it.orderId).zone }

                        val pPosMap = HashMap<String, Offset>()
                        val ePosMap = HashMap<String, Offset>()

                        playerBlocks.forEach { b ->
                            val z = GameCatalogs.getUnitOrderDef(b.orderId).zone
                            val group = pGrouped[z] ?: listOf(b)
                            val idx = group.indexOf(b)
                            val dy = when (b.orderId) {
                                "shock_charge" -> -h * 0.18f * pAdvanceT
                                "flank_left", "flank_right" -> -h * 0.24f * pAdvanceT
                                "skirmish_screen" -> -h * 0.08f * (if (currentPhase == 1) 1f else -0.4f)
                                "reserve_counter" -> if (currentPhase >= 2) -h * 0.16f * pAdvanceT else 0f
                                else -> -h * 0.13f * pAdvanceT
                            }
                            val dx = when {
                                b.orderId == "flank_left" && currentPhase >= 2 -> w * 0.14f * (pAdvanceT - 0.2f).coerceAtLeast(0f)
                                b.orderId == "flank_right" && currentPhase >= 2 -> -w * 0.14f * (pAdvanceT - 0.2f).coerceAtLeast(0f)
                                else -> 0f
                            }
                            pPosMap[b.key] = slotCenter(z, idx, group.size, isPlayerSide = true, phaseOffsetY = dy, phaseShiftX = dx)
                        }

                        enemyBlocks.forEach { b ->
                            val z = GameCatalogs.getUnitOrderDef(b.orderId).zone
                            val group = eGrouped[z] ?: listOf(b)
                            val idx = group.indexOf(b)
                            val routPush = if (currentPhase == 3 && ((playerIsAtk && defMorale < atkMorale) || (!playerIsAtk && atkMorale < defMorale))) -h * 0.10f else 0f
                            val dy = when (b.orderId) {
                                "shock_charge", "flank_left", "flank_right" -> h * 0.17f * pAdvanceT + routPush
                                else -> h * 0.11f * pAdvanceT + routPush
                            }
                            ePosMap[b.key] = slotCenter(z, idx, group.size, isPlayerSide = false, phaseOffsetY = dy, phaseShiftX = 0f)
                        }

                        // Draw Tactical Movement Vector Arrows for flanking & charging units
                        playerBlocks.forEach { b ->
                            val p0 = pPosMap[b.key] ?: return@forEach
                            when (b.orderId) {
                                "flank_left" -> {
                                    val arrowColor = Color(0xFFFFCA28)
                                    drawLine(arrowColor, p0, Offset(w * 0.36f, h * 0.28f), strokeWidth = 3f, pathEffect = dashFx)
                                }
                                "flank_right" -> {
                                    val arrowColor = Color(0xFFFFCA28)
                                    drawLine(arrowColor, p0, Offset(w * 0.64f, h * 0.28f), strokeWidth = 3f, pathEffect = dashFx)
                                }
                                "shock_charge" -> {
                                    drawLine(Color(0xFFFF7043), p0, Offset(p0.x, h * 0.35f), strokeWidth = 3.5f)
                                }
                                "skirmish_screen" -> {
                                    if (currentPhase >= 1) {
                                        val volleyShift = if (phaseAnimating) animTick * 40f else 22f
                                        for (v in -1..1) {
                                            drawLine(
                                                Color(0xFFFFEB3B),
                                                Offset(p0.x + v * 12f, p0.y - 16f),
                                                Offset(p0.x + v * 16f, (p0.y - 52f - volleyShift).coerceAtLeast(h * 0.16f)),
                                                strokeWidth = 2f
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        // Clash Spark Starbursts in Center during Phase 2 & 3
                        if (currentPhase >= 2) {
                            val pulse = if (phaseAnimating) (14f + animTick * 18f) else 16f
                            drawCircle(Color(0x44FF5722), radius = pulse, center = Offset(w * 0.50f, h * 0.49f))
                            drawCircle(Color(0xAAFFC107), radius = pulse * 0.45f, center = Offset(w * 0.50f, h * 0.49f), style = Stroke(2f))
                        }

                        // Draw Enemy Formation Blocks
                        val blockW = 86f
                        val blockH = 38f
                        labelPaint.textSize = 21f
                        enemyBlocks.forEach { b ->
                            val pt = ePosMap[b.key] ?: return@forEach
                            drawRoundRect(
                                color = Color(0xFF8E241E),
                                topLeft = Offset(pt.x - blockW * 0.5f, pt.y - blockH * 0.5f),
                                size = Size(blockW, blockH),
                                cornerRadius = CornerRadius(8f, 8f)
                            )
                            drawRoundRect(
                                color = Color(0xFFFF8A80),
                                topLeft = Offset(pt.x - blockW * 0.5f, pt.y - blockH * 0.5f),
                                size = Size(blockW, blockH),
                                cornerRadius = CornerRadius(8f, 8f),
                                style = Stroke(1.8f)
                            )
                            nc.drawText("${b.label.take(10)} (${b.count})", pt.x, pt.y + 6f, labelPaint)
                        }

                        // Draw Player Formation Blocks
                        playerBlocks.forEach { b ->
                            val pt = pPosMap[b.key] ?: return@forEach
                            val ordDef = GameCatalogs.getUnitOrderDef(b.orderId)
                            val fillCol = when (b.orderId) {
                                "flank_left", "flank_right" -> Color(0xFF1F5D4E)
                                "shock_charge" -> Color(0xFF7D3C12)
                                "skirmish_screen" -> Color(0xFF3E5E2A)
                                "reserve_counter" -> Color(0xFF2B4A6F)
                                else -> Color(0xFF235C3A)
                            }
                            drawRoundRect(
                                color = fillCol,
                                topLeft = Offset(pt.x - blockW * 0.5f, pt.y - blockH * 0.5f),
                                size = Size(blockW, blockH),
                                cornerRadius = CornerRadius(8f, 8f)
                            )
                            drawRoundRect(
                                color = ChronicleColors.GoldBright,
                                topLeft = Offset(pt.x - blockW * 0.5f, pt.y - blockH * 0.5f),
                                size = Size(blockW, blockH),
                                cornerRadius = CornerRadius(8f, 8f),
                                style = Stroke(2.2f)
                            )
                            nc.drawText("${b.label.take(10)} [${ordDef.shortTag}]", pt.x, pt.y + 6f, labelPaint)
                        }
                    }
                }

                // Live Battle Telemetry & Tactical Counter Banner
                Surface(
                    color = ChronicleColors.BgPanelElevated,
                    border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(skirmishEdgeLog, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.GoldBright)
                        if (combinedNotes.isNotEmpty()) {
                            Text(combinedNotes.joinToString(" · "), fontSize = 10.sp, color = ChronicleColors.Emerald)
                        }
                    }
                }

                // Interactive Per-Unit Battlefield Orders Grid
                LazyColumn(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    contentPadding = PaddingValues(10.dp),
                    verticalArrangement = Arrangement.spacedBy(7.dp)
                ) {
                    item {
                        Text(
                            "UNIT BATTLEFIELD TACTICS (Tap an order chip to reposition that unit):",
                            fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldRich
                        )
                    }
                    items(playerBlocks, key = { it.key }) { unit ->
                        Surface(
                            shape = CardShape,
                            color = ChronicleColors.BgPanel,
                            border = CardBorder,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(8.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("${unit.label} [${unit.roleTag}] · ${unit.count} men", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.TextIvory)
                                    Text(GameCatalogs.getUnitOrderDef(unit.orderId).name, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                                    horizontalArrangement = Arrangement.spacedBy(5.dp)
                                ) {
                                    GameCatalogs.BATTLE_UNIT_ORDERS.forEach { ord ->
                                        val selected = unit.orderId == ord.id
                                        Surface(
                                            shape = RoundedCornerShape(5.dp),
                                            color = if (selected) ChronicleColors.GoldRich else ChronicleColors.BgObsidian,
                                            border = BorderStroke(1.dp, if (selected) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
                                            modifier = Modifier.clickable(enabled = !phaseAnimating && currentPhase < 3) {
                                                val next = playerOrders.toMutableMap()
                                                next[unit.key] = ord.id
                                                playerOrders = next
                                            }
                                        ) {
                                            Text(
                                                text = ord.shortTag,
                                                fontSize = 10.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = if (selected) ChronicleColors.BgObsidian else ChronicleColors.TextIvory,
                                                modifier = Modifier.padding(horizontal = 9.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                }
                                Text(GameCatalogs.getUnitOrderDef(unit.orderId).effectSummary, fontSize = 9.sp, color = ChronicleColors.TextWarmMuted)
                            }
                        }
                    }
                }

                // Bottom Phase Execution Controls
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ChronicleColors.BgPanelElevated)
                        .padding(horizontal = 12.dp, vertical = 9.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (currentPhase < 3) {
                        val nextLabel = when (currentPhase) {
                            0 -> "Execute Phase 1: Skirmish Barrage"
                            1 -> "Execute Phase 2: Clash & Flank Sweep"
                            else -> "Execute Phase 3: Breakthrough & Rout"
                        }
                        Button(
                            onClick = {
                                currentPhase += 1
                                phaseAnimating = true
                            },
                            enabled = !phaseAnimating,
                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Emerald, contentColor = ChronicleColors.TextIvory),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (phaseAnimating) "Engaging Formations..." else nextLabel, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    } else {
                        val atkWon = when {
                            defMorale <= 22 && atkMorale > 22 -> true
                            atkMorale <= 22 && defMorale > 22 -> false
                            else -> atkMorale >= defMorale
                        }
                        val playerWon = (atkWon && playerIsAtk) || (!atkWon && !playerIsAtk)
                        Button(
                            onClick = {
                                val phaseSum = "2D Tactical Battle (${terrain.replaceFirstChar { it.uppercase() }}) · Pursuit ${(pursuitMultVal * 100).roundToInt()}%" +
                                    if (moraleBreakFlag) " · Enemy Morale Routed!" else "."
                                onCompleteManualBattle(
                                    playerOrders,
                                    max(30, atkLosses),
                                    max(30, defLosses),
                                    atkMorale,
                                    defMorale,
                                    atkWon,
                                    phaseSum,
                                    combinedNotes,
                                    moraleBreakFlag
                                )
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (playerWon) ChronicleColors.GoldRich else ChronicleColors.Crimson,
                                contentColor = if (playerWon) ChronicleColors.BgObsidian else ChronicleColors.TextIvory
                            ),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                if (playerWon) "Seal Victory & Seize Field Supplies" else "Seal Retreat & Reform Lines",
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                        }
                    }
                }
            }
        }
    }
}
